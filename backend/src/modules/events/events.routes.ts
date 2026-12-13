import { Router } from 'express';
import { query, pool } from '../../config/db';
import { authenticate, adminOnly, AuthRequest } from '../../middleware/auth';
import { AppError } from '../../middleware/errors';
const router=Router();
router.get(['/','/search'],async(req,res,next)=>{try{
 const search=String(req.query.search||'').trim(), category=String(req.query.category||'').trim(), from=String(req.query.from||''), to=String(req.query.to||''), minPrice=String(req.query.minPrice||''), maxPrice=String(req.query.maxPrice||'');
 const page=Math.max(1,Number(req.query.page)||1), limit=Math.min(24,Math.max(1,Number(req.query.limit)||12)), offset=(page-1)*limit;
 const minPriceValue=minPrice===''?null:Number(minPrice), maxPriceValue=maxPrice===''?null:Number(maxPrice);
 if((minPriceValue!==null&&(!Number.isFinite(minPriceValue)||minPriceValue<0))||(maxPriceValue!==null&&(!Number.isFinite(maxPriceValue)||maxPriceValue<0)))throw new AppError(400,'Price filters must be valid non-negative numbers');
 if(minPriceValue!==null&&maxPriceValue!==null&&minPriceValue>maxPriceValue)throw new AppError(400,'Minimum price cannot exceed maximum price');
 const result=await query(`SELECT e.*, c.name AS category_name FROM events e LEFT JOIN categories c ON c.id=e.category_id WHERE e.event_date>NOW() AND ($1='' OR e.name ILIKE '%'||$1||'%' OR e.venue ILIKE '%'||$1||'%') AND ($2='' OR c.slug=$2) AND ($3='' OR e.event_date >= NULLIF($3,'')::timestamptz) AND ($4='' OR e.event_date <= NULLIF($4,'')::timestamptz) AND ($5='' OR e.ticket_price >= NULLIF($5,'')::numeric) AND ($6='' OR e.ticket_price <= NULLIF($6,'')::numeric) ORDER BY e.event_date LIMIT $7 OFFSET $8`,[search,category,from,to,minPrice,maxPrice,limit,offset]);
 res.json({success:true,events:result.rows,page,limit});
}catch(e){next(e);}});
router.get('/categories',async(_req,res,next)=>{try{const r=await query('SELECT id,name,slug FROM categories ORDER BY name');res.json({success:true,categories:r.rows});}catch(e){next(e);}});
router.get('/:id',async(req,res,next)=>{try{const r=await query('SELECT e.*,c.name AS category_name FROM events e LEFT JOIN categories c ON c.id=e.category_id WHERE e.id=$1',[req.params.id]);if(!r.rowCount)throw new AppError(404,'Event not found');res.json({success:true,event:r.rows[0]});}catch(e){next(e);}});
router.post('/',authenticate,adminOnly,async(req:AuthRequest,res,next)=>{try{
 const b=req.body; const required=['event_code','name','venue','event_date','ticket_price','total_seats']; for(const k of required) if(b[k]===undefined||b[k]==='') throw new AppError(400,`${k} is required`);
 const seats=Number(b.total_seats),price=Number(b.ticket_price),date=new Date(b.event_date); if(!Number.isInteger(seats)||seats<0||!Number.isFinite(price)||price<0||isNaN(date.getTime()))throw new AppError(400,'Invalid seats, price or event date');
 const r=await query(`INSERT INTO events(event_code,name,description,venue,category_id,event_date,ticket_price,total_seats,available_seats,image_url) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$8,$9) RETURNING *`,[String(b.event_code).trim(),String(b.name).trim(),b.description||'',String(b.venue).trim(),b.category_id||null,date.toISOString(),price,seats,b.image_url||null]);res.status(201).json({success:true,event:r.rows[0]});
}catch(e:any){if(e.code==='23505')return next(new AppError(409,'Event code already exists'));next(e);}});
router.put('/:id',authenticate,adminOnly,async(req,res,next)=>{try{const b=req.body;const r=await query(`UPDATE events SET name=COALESCE($2,name),description=COALESCE($3,description),venue=COALESCE($4,venue),event_date=COALESCE($5,event_date),ticket_price=COALESCE($6,ticket_price),image_url=COALESCE($7,image_url) WHERE id=$1 RETURNING *`,[req.params.id,b.name??null,b.description??null,b.venue??null,b.event_date??null,b.ticket_price??null,b.image_url??null]);if(!r.rowCount)throw new AppError(404,'Event not found');res.json({success:true,event:r.rows[0]});}catch(e){next(e);}});
router.delete('/:id',authenticate,adminOnly,async(req,res,next)=>{try{const r=await query('DELETE FROM events WHERE id=$1',[req.params.id]);if(!r.rowCount)throw new AppError(404,'Event not found');res.json({success:true,message:'Event deleted'});}catch(e:any){if(e.code==='23503')return next(new AppError(409,'Events with booking history cannot be deleted'));next(e);}});
router.post('/:id/add-seats',authenticate,adminOnly,async(req,res,next)=>{try{const seats=Number(req.body.seats);if(!Number.isInteger(seats)||seats<1)throw new AppError(400,'Seats must be a positive whole number');const r=await query('UPDATE events SET total_seats=total_seats+$2,available_seats=available_seats+$2 WHERE id=$1 RETURNING *',[req.params.id,seats]);if(!r.rowCount)throw new AppError(404,'Event not found');res.json({success:true,event:r.rows[0]});}catch(e){next(e);}});
export default router;
