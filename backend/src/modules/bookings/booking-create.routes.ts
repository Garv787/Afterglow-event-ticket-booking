import { Router } from 'express';
import { pool } from '../../config/db';
import { authenticate, AuthRequest } from '../../middleware/auth';
import { AppError } from '../../middleware/errors';
const router=Router();
router.post('/:id/book',authenticate,async(req:AuthRequest,res,next)=>{
 const tickets=Number(req.body.tickets);if(!Number.isInteger(tickets)||tickets<1||tickets>10)return next(new AppError(400,'Ticket quantity must be a whole number between 1 and 10'));
 const client=await pool.connect();try{
 await client.query('BEGIN');const event=await client.query('SELECT id,event_date,ticket_price,available_seats FROM events WHERE id=$1 FOR UPDATE',[req.params.id]);if(!event.rowCount)throw new AppError(404,'Event not found');const e=event.rows[0];if(new Date(e.event_date)<=new Date())throw new AppError(409,'This event has already started');if(e.available_seats<tickets)throw new AppError(409,`Only ${e.available_seats} tickets are available`);
 await client.query('UPDATE events SET available_seats=available_seats-$2 WHERE id=$1',[e.id,tickets]);const total=Number(e.ticket_price)*tickets;
 const booking=await client.query(`INSERT INTO bookings(user_id,event_id,tickets,unit_price,total_price,status) VALUES($1,$2,$3,$4,$5,'confirmed') RETURNING *`,[req.user!.id,e.id,tickets,e.ticket_price,total]);await client.query('COMMIT');res.status(201).json({success:true,booking:booking.rows[0],payment:{status:'pending',message:'Demo checkout: connect a payment provider before accepting real payments.'}});
}catch(e){await client.query('ROLLBACK').catch(()=>{});next(e);}finally{client.release();}});
export default router;
