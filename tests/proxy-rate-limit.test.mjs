import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const serverEntry = path.join(rootDir, 'dist-server', 'index.js');

const TEST_PORT = 5099;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

function startServer() {
  const logs = [];
  const child = spawn(process.execPath, [serverEntry], {
    cwd: rootDir,
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      NODE_ENV: 'test',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (chunk) => logs.push(chunk.toString()));
  child.stderr.on('data', (chunk) => logs.push(chunk.toString()));

  return { child, logs };
}

async function waitForServer(logs) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) return;
    } catch {
      // Server not listening yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Server failed to start within 15s. Logs:\n${logs.join('')}`);
}

test('Express trust proxy (1 hop) handles X-Forwarded-For without ERR_ERL_UNEXPECTED_X_FORWARDED_FOR and prevents IP spoofing', async (t) => {
  const { child, logs } = startServer();

  t.after(() => {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  });

  await waitForServer(logs);

  // 1. Single-hop X-Forwarded-For on apiLimiter (/api/health)
  const res1 = await fetch(`${BASE_URL}/api/health`, {
    headers: { 'X-Forwarded-For': '203.0.113.42' },
  });
  assert.equal(res1.status, 200);
  const rem1 = Number(res1.headers.get('ratelimit-remaining'));
  assert.equal(Number.isFinite(rem1), true);
  assert.equal(rem1, 179);

  // 2. Spoofed leftmost IP in X-Forwarded-For must still resolve to rightmost proxy-appended IP (203.0.113.42)
  const res2 = await fetch(`${BASE_URL}/api/health`, {
    headers: { 'X-Forwarded-For': '198.51.100.99, 203.0.113.42' },
  });
  assert.equal(res2.status, 200);
  const rem2 = Number(res2.headers.get('ratelimit-remaining'));
  assert.equal(rem2, 178);

  // 3. Different real client IP gets its own rate-limit bucket
  const res3 = await fetch(`${BASE_URL}/api/health`, {
    headers: { 'X-Forwarded-For': '203.0.113.77' },
  });
  assert.equal(res3.status, 200);
  const rem3 = Number(res3.headers.get('ratelimit-remaining'));
  assert.equal(rem3, 179);

  // 4. authAttemptLimiter (/api/auth/login) also respects 1-hop trust proxy and resists spoofing
  const authRes1 = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-For': '203.0.113.88',
    },
    body: JSON.stringify({}),
  });
  assert.equal(authRes1.status, 400);
  assert.equal(Number(authRes1.headers.get('ratelimit-remaining')), 29);

  const authRes2 = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-For': '10.0.0.1, 203.0.113.88',
    },
    body: JSON.stringify({}),
  });
  assert.equal(authRes2.status, 400);
  assert.equal(Number(authRes2.headers.get('ratelimit-remaining')), 28);

  const combinedLogs = logs.join('');
  assert.equal(combinedLogs.includes('ERR_ERL_UNEXPECTED_X_FORWARDED_FOR'), false);
  assert.equal(combinedLogs.includes('ERR_ERL_PERMISSIVE_TRUST_PROXY'), false);
});
