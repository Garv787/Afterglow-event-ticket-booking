import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './errors';
export interface AuthRequest extends Request { user?: { id:string; email:string; role:'user'|'admin' } }
export function authenticate(req: AuthRequest, _res: Response, next: NextFunction) {
  const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : '';
  if (!token) return next(new AppError(401,'Authentication required'));
  try { req.user = jwt.verify(token, env.jwtSecret) as AuthRequest['user']; next(); }
  catch { next(new AppError(401,'Invalid or expired token')); }
}
export function adminOnly(req: AuthRequest, _res: Response, next: NextFunction) { if (req.user?.role !== 'admin') return next(new AppError(403,'Administrator access required')); next(); }
