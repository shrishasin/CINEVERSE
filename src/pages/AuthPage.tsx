import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { CinematicStage3D } from '@/components/three/CinematicStage3D';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface AuthPageProps {
  mode: 'login' | 'register';
}

const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  const validateClientForm = (): string | null => {
    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }

    if (mode === 'register') {
      const trimmedName = name.trim();
      const trimmedUsername = username.trim();

      if (trimmedName.length < 2) {
        return 'Full name must be at least 2 characters.';
      }
      if (trimmedUsername.length < 3 || trimmedUsername.length > 30) {
        return 'Username must be between 3 and 30 characters.';
      }
      if (!USERNAME_PATTERN.test(trimmedUsername)) {
        return 'Username may only use letters, numbers, dots, underscores, and hyphens.';
      }
      if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
        return 'Password must be at least 8 characters and include both a letter and a number.';
      }
    } else if (!password) {
      return 'Please enter your password.';
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const validationError = validateClientForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    const result =
      mode === 'login'
        ? await login(email, password)
        : await register({ name, username, email, password });

    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? 'Authentication failed.');
      return;
    }

    showToast({
      type: 'success',
      title: mode === 'login' ? 'Welcome back to CINEVERSE' : 'Account created',
      description: 'Your encrypted session is active and synced with CINEVERSE.',
    });
    navigate(redirectPath, { replace: true });
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 pt-24 pb-16">
      <CinematicStage3D variant="ambient" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-[#11131A]/90 shadow-cinematic backdrop-blur-xl md:grid-cols-[1.05fr_1fr]"
      >
        {/* Left Editorial Brand Panel */}
        <div className="relative hidden flex-col justify-between bg-gradient-to-br from-[#171A24] via-[#11131A] to-[#08090D] p-8 md:flex">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(245,196,81,0.16),transparent_55%),radial-gradient(circle_at_80%_85%,rgba(56,189,248,0.14),transparent_50%)]" />
          <div className="relative z-10 space-y-6">
            <BrandLogo size="md" />
            <h2 className="font-display text-3xl font-extrabold leading-tight text-white">
              Your personal cinema universe, curated in gold & glass.
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Sync your profile, curate discovery preferences, track watched films, and personalize
              live TMDB recommendations across sessions.
            </p>
          </div>
          <div className="relative z-10 flex items-start gap-2.5 rounded-2xl border border-white/10 bg-black/40 p-4 text-xs text-zinc-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#F5C451]" />
            <span>
              Protected by PostgreSQL-backed sessions, rotated HttpOnly refresh cookies, and
              short-lived in-memory access tokens.
            </span>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-8">
          <div className="mb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#F5C451]">
              {mode === 'login' ? 'Member Access' : 'Join CINEVERSE'}
            </span>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-white">
              {mode === 'login' ? 'Sign in to your account' : 'Create your account'}
            </h1>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aria Kapoor"
                      className="w-full rounded-xl border border-white/10 bg-[#08090D] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="auth-username" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                    Username
                  </label>
                  <input
                    id="auth-username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={30}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ariacinephile"
                    className="w-full rounded-xl border border-white/10 bg-[#08090D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/10 bg-[#08090D] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold text-zinc-300">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? '8+ chars with letters & numbers' : 'Enter your password'}
                  className="w-full rounded-xl border border-white/10 bg-[#08090D] py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-zinc-500 focus:border-[#F5C451]/60 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#F5C451] py-3 text-sm font-bold text-[#08090D] shadow-goldGlow transition hover:bg-[#FFD97D] disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-zinc-400">
            {mode === 'login' ? (
              <>
                New to CINEVERSE?{' '}
                <Link to="/register" className="font-semibold text-[#F5C451] hover:underline">
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-[#F5C451] hover:underline">
                  Sign in
                </Link>
              </>
            )}
          </p>
        </div>
      </motion.div>
    </div>
  );
};
