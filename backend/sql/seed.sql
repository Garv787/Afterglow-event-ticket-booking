-- Optional sample events. Run after schema.sql. Safe to execute more than once.
INSERT INTO events(event_code,name,description,venue,category_id,event_date,ticket_price,total_seats,available_seats,image_url)
SELECT v.code,v.name,v.description,v.venue,c.id,v.event_date::timestamptz,v.price,v.seats,v.seats,v.image
FROM (VALUES
 ('LIVE-001','Neon Nights: Live in Concert','An electrifying night of live music, immersive lights and unforgettable performances. Doors open 60 minutes before the show.','Jawaharlal Nehru Stadium, New Delhi','concerts','2027-02-14 19:00:00+05:30',1499,850,'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1400'),
 ('SPORT-001','Champions League: Fan Experience','Experience the atmosphere of a major football night with fan activities and live match screenings.','Indira Gandhi Arena, New Delhi','sports','2027-02-20 18:30:00+05:30',799,1200,'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=1400'),
 ('THEAT-001','The Midnight Stage','A contemporary theatre production blending powerful storytelling, music and visual spectacle.','Kamani Auditorium, New Delhi','theatre','2027-03-02 19:30:00+05:30',999,300,'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=1400'),
 ('FEST-001','City Lights Music Festival','A full-day festival featuring emerging artists, food experiences and multiple stages.','NSIC Exhibition Grounds, New Delhi','festivals','2027-03-18 15:00:00+05:30',1999,2000,'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1400'),
 ('COM-001','The Big Laugh Show','A night of sharp observational comedy and crowd-favourite stand-up performers.','The Habitat, Mumbai','comedy','2027-04-04 20:00:00+05:30',699,180,'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?w=1400'),
 ('CONF-001','Future Forward Technology Summit','Ideas, conversations and practical insights from people building the next generation of technology.','Yashobhoomi, New Delhi','conferences','2027-04-16 10:00:00+05:30',2499,500,'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1400')
) AS v(code,name,description,venue,category_slug,event_date,price,seats,image)
JOIN categories c ON c.slug=v.category_slug ON CONFLICT(event_code) DO NOTHING;
