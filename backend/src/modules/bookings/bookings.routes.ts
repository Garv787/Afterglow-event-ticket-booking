import { Router } from 'express';
import { pool, query } from '../../config/db';
import { authenticate, AuthRequest } from '../../middleware/auth';
import { AppError } from '../../middleware/errors';
const router=Router(); router.use(authenticate);
router.get('/me',async(req:AuthRequest,res,next)=>{try{const r=await query(`SELECT b.*,e.name AS event_name,e.venue,e.event_date,e.image_url FROM bookings b JOIN events e ON e.id=b.event_id WHERE b.user_id=$1 ORDER BY b.booked_at DESC`,[req.user!.id]);res.json({success:true,bookings:r.rows});}catch(e){next(e);}});
router.post('/:id/cancel',async(req:AuthRequest,res,next)=>{const client=await pool.connect();try{
 await client.query('BEGIN'); const b=await client.query('SELECT * FROM bookings WHERE id=$1 FOR UPDATE',[req.params.id]);if(!b.rowCount)throw new AppError(404,'Booking not found');const booking=b.rows[0];if(booking.user_id!==req.user!.id)throw new AppError(403,'You can only cancel your own bookings');if(booking.status!=='confirmed')throw new AppError(409,'Booking has already been cancelled');
 const e=await client.query('SELECT event_date FROM events WHERE id=$1 FOR UPDATE',[booking.event_id]);if(!e.rowCount||new Date(e.rows[0].event_date)<=new Date())throw new AppError(409,'Bookings cannot be cancelled after the event starts');
 await client.query("UPDATE bookings SET status='cancelled',cancelled_at=NOW() WHERE id=$1",[booking.id]);await client.query('UPDATE events SET available_seats=available_seats+$2 WHERE id=$1',[booking.event_id,booking.tickets]);await client.query('COMMIT');res.json({success:true,message:'Booking cancelled and seats restored'});
}catch(e){await client.query('ROLLBACK').catch(()=>{});next(e);}finally{client.release();}});
export default router;
