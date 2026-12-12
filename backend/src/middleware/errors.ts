import { Request, Response, NextFunction } from 'express';
export class AppError extends Error { constructor(public status: number, message: string) { super(message); } }
export function notFound(_req: Request, res: Response) { res.status(404).json({ success:false, message:'Route not found' }); }
export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  const status = err instanceof AppError ? err.status : 500;
  console.error(JSON.stringify({ level:'error', message:err?.message || 'Unknown error', stack:process.env.NODE_ENV === 'production' ? undefined : err?.stack, time:new Date().toISOString() }));
  res.status(status).json({ success:false, message:status === 500 ? 'An unexpected server error occurred' : err.message });
}
