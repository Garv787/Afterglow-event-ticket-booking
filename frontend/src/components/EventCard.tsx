import React from 'react';
export default function EventCard({event,onClick}:{event:any;onClick:()=>void}){
 const date=new Date(event.event_date);
 const image=event.image_url||'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=900';
 return <button className="event-card" onClick={onClick}>
  <div className="event-image">
   <img className="event-photo" src={image} alt="" loading="lazy" decoding="async" onError={e=>{e.currentTarget.style.display='none';}}/>
   <span className="date-badge"><b>{date.toLocaleDateString('en-IN',{day:'2-digit'})}</b>{date.toLocaleDateString('en-IN',{month:'short'}).toUpperCase()}</span>
   <span className="image-arrow">↗</span>
  </div>
  <div className="event-card-body"><div className="eyebrow">{event.category_name||'LIVE EVENT'}</div><h3>{event.name}</h3><p>⌖ {event.venue}</p><div className="card-bottom"><strong>₹{Number(event.ticket_price).toLocaleString('en-IN')}</strong><span>{event.available_seats} seats left</span></div></div>
 </button>;
}
