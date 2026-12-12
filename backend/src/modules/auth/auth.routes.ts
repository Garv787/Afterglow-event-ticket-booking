import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../../config/db';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errors';
const router = Router();
const emailOk = (s:string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
router.post('/register', async (req,res,next) => { try {
  const name=String(req.body.name||'').trim(), email=String(req.body.email||'').trim().toLowerCase(), password=String(req.body.password||'');
  if(name.length<2 || name.length>100) throw new AppError(400,'Name must be between 2 and 100 characters');
  if(!emailOk(email)) throw new AppError(400,'Enter a valid email address');
  if(password.length<8 || password.length>72) throw new AppError(400,'Password must be between 8 and 72 characters');
  const hash=await bcrypt.hash(password,12);
  const result=await query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,name,email,role',[name,email,hash,'user']);
  res.status(201).json({success:true,user:result.rows[0]});
 } catch(e:any){ if(e.code==='23505') return next(new AppError(409,'An account with this email already exists')); next(e); } });
router.post('/login', async(req,res,next)=>{try{
 const email=String(req.body.email||'').trim().toLowerCase(), password=String(req.body.password||'');
 if(!emailOk(email)||!password) throw new AppError(400,'Email and password are required');
 const result=await query('SELECT id,name,email,password_hash,role FROM users WHERE email=$1',[email]);
 const user=result.rows[0]; if(!user || !(await bcrypt.compare(password,user.password_hash))) throw new AppError(401,'Invalid email or password');
 const token=jwt.sign({id:user.id,email:user.email,role:user.role},env.jwtSecret,{expiresIn:env.jwtExpiresIn as any});
 res.json({success:true,token,user:{id:user.id,name:user.name,email:user.email,role:user.role}});
}catch(e){next(e);}});
export default router;
