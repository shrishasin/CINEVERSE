import type { NextFunction, Request, Response } from 'express';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = 'ApiError';
  }
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', `Endpoint ${req.method} ${req.originalUrl} not found.`));
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ApiError) {
    if (err.status >= 500) {
      console.error(`[API Error] ${req.method} ${req.originalUrl}:`, err.message);
    }
    res.status(err.status).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        status: err.status,
      },
    });
    return;
  }

  // Handle malformed JSON request bodies cleanly
  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as SyntaxError & { status?: unknown }).status === 400
  ) {
    res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request payload.',
        status: 400,
      },
    });
    return;
  }

  console.error(
    `[Unhandled Error] ${req.method} ${req.originalUrl}:`,
    err instanceof Error ? err.message : 'Unknown error'
  );
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred.',
      status: 500,
    },
  });
}
