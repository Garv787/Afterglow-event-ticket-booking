import React,{useEffect,useMemo,useState} from 'react';import{createRoot}from'react-dom/client';import'./styles/main.css';import'./styles/checkout.css';import'./styles/event-images.css';import Header from'./components/Header';import CheckoutDialog from'./components/CheckoutDialog';import EventCard from'./components/EventCard';import{api,currentUser,logout,saveSession,token}from'./services/api';
const fallback=[
{id:'demo-1',event_code:'LIVE-001',name:'Neon Nights: Live in Concert',description:'An electrifying night of live music, immersive lights and unforgettable performances. Doors open 60 minutes before the show.',venue:'Jawaharlal Nehru Stadium, New Delhi',category_name:'Concerts',event_date:'2027-02-14T19:00:00+05:30',ticket_price:1499,available_seats:850,image_url:'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1400'},
{id:'demo-2',event_code:'SPORT-001',name:'Champions League: Fan Experience',description:'Experience the atmosphere of a major football night with fan activities and live match screenings.',venue:'Indira Gandhi Arena, New Delhi',category_name:'Sports',event_date:'2027-02-20T18:30:00+05:30',ticket_price:799,available_seats:1200,image_url:'https://images.unsplash.com/photo-1522778119026-d647f0596c20?w=1400'},
{id:'demo-3',event_code:'THEAT-001',name:'The Midnight Stage',description:'A contemporary theatre production blending powerful storytelling, music and visual spectacle.',venue:'Kamani Auditorium, New Delhi',category_name:'Theatre',event_date:'2027-03-02T19:30:00+05:30',ticket_price:999,available_seats:300,image_url:'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=1400'},
{id:'demo-4',event_code:'FEST-001',name:'City Lights Music Festival',description:'A full-day festival featuring emerging artists, food experiences and multiple stages.',venue:'NSIC Exhibition Grounds, New Delhi',category_name:'Festivals',event_date:'2027-03-18T15:00:00+05:30',ticket_price:1999,available_seats:2000,image_url:'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1400'}];
function App(){const[user,setUser]=useState<any>(currentUser());const[path,setPath]=useState(location.pathname+location.search);const[events,setEvents]=useState<any[]>([]);const[categories,setCategories]=useState<any[]>([]);const[loading,setLoading]=useState(false);const[notice,setNotice]=useState('');const[error,setError]=useState('');
 const navigate=(p:string)=>{history.pushState({},'',p);setPath(p);setError('');setNotice('');window.scrollTo(0,0)};useEffect(()=>{const fn=()=>setPath(location.pathname+location.search);addEventListener('popstate',fn);return()=>removeEventListener('popstate',fn)},[]);
 const load=async()=>{setLoading(true);try{const q=new URLSearchParams(location.search);const [ev,cat]=await Promise.all([api<any>(`/events?${q.toString()}`),api<any>('/events/categories')]);setEvents(ev.events);setCategories(cat.categories)}catch(e:any){setEvents(fallback);setError(e.message+' Showing preview events until the API is connected.')}finally{setLoading(false)}};
 useEffect(()=>{if(path==='/'||path.startsWith('/?'))load()},[path]);
 const signOut=()=>{logout();setUser(null);navigate('/');setNotice('You have been logged out.')};
 const goEvent=(id:string)=>navigate(`/events/${id}`);
 let content:React.ReactNode;
 if(path==='/login'||path==='/register')content=<AuthPage mode={path==='/login'?'login':'register'} onSuccess={(d)=>{saveSession(d);setUser(d.user);navigate('/');setNotice('Welcome to Afterglow. You are signed in.')}} onSwitch={()=>navigate(path==='/login'?'/register':'/login')}/>;
 else if(path.startsWith('/events/'))content=<EventPage id={path.split('/')[2]} onBack={()=>navigate('/')} user={user} onLogin={()=>navigate('/login')} notify={setNotice}/>;
 else if(path==='/bookings')content=<BookingsPage user={user} onLogin={()=>navigate('/login')}/>;
 else if(path==='/admin')content=<AdminPage user={user} categories={categories} notify={setNotice}/>;
 else content=<Home events={events} categories={categories} loading={loading} error={error} activeCategory={new URLSearchParams(path.includes('?')?path.slice(path.indexOf('?')+1):'').get('category')||'all'} onEvent={goEvent} onCategory={(slug)=>navigate(`/?category=${slug}`)} onAll={()=>navigate('/')}/>;
 return <><Header user={user} onNavigate={navigate} onLogout={signOut}/>{notice&&<div className="toast success">{notice}<button onClick={()=>setNotice('')}>×</button></div>}{content}<footer className="footer"><div className="footer-brand">✳ afterglow</div><p>Make room for moments that stay with you.</p><div className="footer-links"><span>Discover</span><span>My tickets</span><span>Support</span><span>Terms & privacy</span></div><small>© 2026 Afterglow Events. Built for live moments.</small></footer></>}
function Home({events,categories,loading,error,activeCategory,onEvent,onCategory,onAll}:any){const[search,setSearch]=useState('');const active=activeCategory||'all';const visible=events.filter((e:any)=>(active==='all'||e.category_name?.toLowerCase()===active||e.category_slug===active)&&(!search||`${e.name} ${e.venue}`.toLowerCase().includes(search.toLowerCase())));return <main>
 <section className="hero"><div className="hero-shade"></div><div className="hero-copy"><span className="pill"><i/> THE CITY IS YOURS</span><h1>Make tonight<br/> <em>unforgettable.</em></h1><p>From front-row energy to stories worth telling. Find the experiences you'll talk about long after the lights go down.</p><div className="hero-buttons"><button className="primary-btn" onClick={()=>document.getElementById('discover')?.scrollIntoView({behavior:'smooth'})}>Explore events <span>↗</span></button><span className="hero-note">✦ Curated experiences, one place.</span></div><div className="hero-stats"><div><b>500<span>+</span></b><small>Live experiences</small></div><div><b>50k<span>+</span></b><small>Tickets booked</small></div><div><b>4.9<span>/5</span></b><small>Event rating</small></div></div></div><div className="hero-side-note">LIVE LOUD · FEEL MORE</div></section>
 <div className="ticker"><span>✳ LIVE MUSIC</span><span>✳ SPORTING MOMENTS</span><span>✳ THEATRE & ARTS</span><span>✳ CITY FESTIVALS</span><span>✳ ONE-OF-A-KIND NIGHTS</span></div>
 <section className="section" id="discover"><div className="section-heading"><div><span className="eyebrow">FIND YOUR NEXT YES</span><h2>Events worth <em>showing up for.</em></h2><p>Handpicked experiences happening near you and beyond.</p></div><button className="text-link" onClick={onAll}>View all events ↗</button></div><div className="filters"><div className="search-box"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search events, artists or venues"/></div><div className="category-pills"><button className={active==='all'?'selected':''} aria-pressed={active==='all'} onClick={onAll}>All events</button>{categories.map((c:any)=><button key={c.id} className={active===c.slug?'selected':''} aria-pressed={active===c.slug} onClick={()=>onCategory(c.slug)}>{c.name}</button>)}</div></div>{error&&<div className="inline-warning">{error}</div>}<div className="event-grid">{visible.map((e:any)=><EventCard key={e.id} event={e} onClick={()=>onEvent(e.id)}/>)}</div>{!visible.length&&!loading&&<div className="empty">No events match those filters. Try another search.</div>}{loading&&<div className="empty">Finding your next experience…</div>}</section>
 <section className="feature-band"><div><span className="eyebrow">YOUR KIND OF NIGHT</span><h2>Big energy.<br/><em>Better memories.</em></h2><p>Whether it's the crowd singing in sync or the final whistle, the best moments are the ones you experience together.</p><button className="primary-btn" onClick={()=>document.getElementById('discover')?.scrollIntoView({behavior:'smooth'})}>Find your event ↗</button></div><div className="feature-image"></div></section>
 <section className="section category-section"><div className="section-heading"><div><span className="eyebrow">FOLLOW THE FEELING</span><h2>What are you <em>into?</em></h2></div></div><div className="category-grid">{[{name:'Concerts',slug:'concerts',img:'photo-1501386761578-eac5c94b800a'},{name:'Sports',slug:'sports',img:'photo-1522778119026-d647f0596c20'},{name:'Theatre',slug:'theatre',img:'photo-1507676184212-d03ab07a01bf'},{name:'Festivals',slug:'festivals',img:'photo-1459749411175-04bf5292ceea'}].map(c=><button key={c.slug} onClick={()=>onCategory(c.slug)} style={{backgroundImage:`linear-gradient(0deg,rgba(7,6,18,.8),transparent),url(https://images.unsplash.com/${c.img}?w=800)`}}><span>{c.name}</span><b>Explore ↗</b></button>)}</div></section>
 </main>}
function AuthPage({mode,onSuccess,onSwitch}:any){const[name,setName]=useState('');const[email,setEmail]=useState('');const[password,setPassword]=useState('');const[busy,setBusy]=useState(false);const[error,setError]=useState('');async function submit(e:any){e.preventDefault();setError('');setBusy(true);try{if(mode==='register'){await api('/auth/register',{method:'POST',body:JSON.stringify({name,email,password})});setError('Account created. Please log in with your new credentials.');}else{const d=await api<any>('/auth/login',{method:'POST',body:JSON.stringify({email,password})});onSuccess(d)}}catch(e:any){setError(e.message)}finally{setBusy(false)}}return <main className="auth-page"><div className="auth-backdrop"></div><div className="auth-card"><div className="auth-symbol">✳</div><span className="eyebrow">WELCOME TO AFTERGLOW</span><h1>{mode==='login'?'Your next moment':'Join the experience'}</h1><p>{mode==='login'?'Sign in and pick up where the good times begin.':'Create an account to save your tickets and experiences.'}</p><form onSubmit={submit}>{mode==='register'&&<label>Your name<input required minLength={2} value={name} onChange={e=>setName(e.target.value)} placeholder="Alex Morgan"/></label>}<label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>{error&&<div className="form-message">{error}</div>}<button className="primary-btn full" disabled={busy}>{busy?'Please wait…':mode==='login'?'Log in →':'Create account →'}</button></form><div className="auth-switch">{mode==='login'?"New around here?":"Already have an account?"} <button onClick={onSwitch}>{mode==='login'?'Create account':'Log in'}</button></div><small className="secure-note">Protected sign-in · Your details stay private</small></div></main>}
function EventPage({id,onBack,user,onLogin,notify}:any){const[event,setEvent]=useState<any>(null);const[checkoutOpen,setCheckoutOpen]=useState(false);const[qty,setQty]=useState(1);const[busy,setBusy]=useState(false);const[error,setError]=useState('');const[done,setDone]=useState<any>(null);useEffect(()=>{api<any>(`/events/${id}`).then(d=>setEvent(d.event)).catch(()=>{const e=fallback.find(x=>x.id===id);if(e)setEvent(e);else setError('This event could not be found.');})},[id]);if(!event)return <main className="loading-page">{error||'Loading event…'} <button className="text-link" onClick={onBack}>Back to events</button></main>;const date=new Date(event.event_date),total=Number(event.ticket_price)*qty;async function book(){if(!user){onLogin();return}setBusy(true);setError('');try{const d=await api<any>(`/events/${id}/book`,{method:'POST',body:JSON.stringify({tickets:qty})});setDone(d.booking);setCheckoutOpen(false);notify('Booking confirmed in demo mode. No payment was collected.')}catch(e:any){setError(e.message);setCheckoutOpen(false)}finally{setBusy(false)}}return <main className="event-detail"><button className="back-link" onClick={onBack}>← Back to discover</button><div className="detail-hero" style={{backgroundImage:`linear-gradient(90deg,rgba(7,6,18,.94),rgba(7,6,18,.35)),url(${event.image_url||fallback[0].image_url})`}}><div><span className="pill">{event.category_name||'LIVE EXPERIENCE'}</span><h1>{event.name}</h1><p>{event.description}</p><div className="detail-facts"><span>◷ {date.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} · {date.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</span><span>⌖ {event.venue}</span><span>₹{Number(event.ticket_price).toLocaleString('en-IN')} / ticket</span></div></div></div><div className="booking-layout"><div className="about-event"><span className="eyebrow">THE EXPERIENCE</span><h2>A moment you'll <em>remember.</em></h2><p>{event.description}</p><p>Arrive early to make the most of the experience. Please keep your booking confirmation available when you arrive at the venue.</p><div className="event-info-row"><span>EVENT CODE</span><b>{event.event_code}</b></div><div className="event-info-row"><span>AVAILABILITY</span><b>{event.available_seats} tickets remaining</b></div></div><aside className="booking-card"><span className="eyebrow">MAKE IT YOURS</span><h3>Book your tickets</h3><p>Choose how many people are joining.</p><div className="quantity"><span>Tickets</span><div><button disabled={qty<=1} onClick={()=>setQty(q=>q-1)}>−</button><b>{qty}</b><button disabled={qty>=Math.min(10,event.available_seats)} onClick={()=>setQty(q=>q+1)}>+</button></div></div><div className="price-line"><span>₹{Number(event.ticket_price).toLocaleString('en-IN')} × {qty}</span><b>₹{total.toLocaleString('en-IN')}</b></div><div className="total-line"><span>Total</span><strong>₹{total.toLocaleString('en-IN')}</strong></div>{error&&<div className="form-message">{error}</div>}{done?<div className="booking-success"><b>✓ Booking confirmed</b><span>Reference: {done.id}</span><small>Demo checkout only — no payment was taken.</small></div>:<button className="primary-btn full" onClick={()=>user?setCheckoutOpen(true):onLogin()} disabled={busy||event.available_seats<1}>{busy?'Confirming…':user?'Continue to checkout →':'Log in to book →'}</button>}<small className="secure-note">Secure booking · Payment gateway not connected</small></aside></div>{checkoutOpen&&<CheckoutDialog event={event} quantity={qty} total={total} busy={busy} onClose={()=>setCheckoutOpen(false)} onConfirm={book}/>}</main>}
function BookingsPage({ user, onLogin }: any) {
  const [data, setData] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [pendingCancel, setPendingCancel] = useState<any>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (user) {
      api<any>('/bookings/me')
        .then(d => setData(d.bookings))
        .catch(e => setError(e.message));
    }
  }, [user, refresh]);

  async function confirmCancellation() {
    if (!pendingCancel || cancelling) return;
    setCancelling(true);
    setError('');
    try {
      await api(`/bookings/${pendingCancel.id}/cancel`, { method: 'POST' });
      setPendingCancel(null);
      setRefresh(x => x + 1);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCancelling(false);
    }
  }

  if (!user) {
    return (
      <main className="section">
        <div className="empty">
          <h2>Your tickets live here.</h2>
          <p>Log in to view and manage your bookings.</p>
          <button className="primary-btn" onClick={onLogin}>Log in →</button>
        </div>
      </main>
    );
  }

  return (
    <main className="section bookings-page">
      <span className="eyebrow">YOUR PLANS, ALL IN ONE PLACE</span>
      <h1>My <em>tickets.</em></h1>
      <p className="section-sub">Your upcoming experiences and booking history.</p>

      {error && <div className="form-message">{error}</div>}

      {data.length === 0 ? (
        <div className="empty">No bookings yet. Your next great night is waiting.</div>
      ) : (
        <div className="booking-list">
          {data.map(b => (
            <article className="booking-row" key={b.id}>
              <div className="booking-thumb" style={{ backgroundImage: `url(${b.image_url})` }} />
              <div className="booking-main">
                <span className="eyebrow">
                  {new Date(b.event_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
                <h3>{b.event_name}</h3>
                <p>{b.venue} · {b.tickets} ticket(s)</p>
                <small>Booking ref: {b.id}</small>
              </div>
              <div className="booking-meta">
                <b>₹{Number(b.total_price).toLocaleString('en-IN')}</b>
                <span className={`status ${b.status}`}>{b.status}</span>
                {b.status === 'confirmed' && new Date(b.event_date) > new Date() && (
                  <button className="cancel-btn" onClick={() => setPendingCancel(b)}>
                    <span>✕</span> Cancel booking
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {pendingCancel && (
        <div className="cancel-backdrop" onMouseDown={e => {
          if (e.target === e.currentTarget && !cancelling) setPendingCancel(null);
        }}>
          <section className="cancel-dialog" role="alertdialog" aria-modal="true" aria-labelledby="cancel-title" aria-describedby="cancel-description">
            <button className="cancel-close" onClick={() => setPendingCancel(null)} disabled={cancelling} aria-label="Close dialog">×</button>
            <div className="cancel-icon">!</div>
            <span className="eyebrow">BOOKING MANAGEMENT</span>
            <h2 id="cancel-title">Cancel your booking?</h2>
            <p id="cancel-description" className="cancel-intro">
              Are you sure you want to cancel this experience? This action cannot be undone.
            </p>

            <div className="cancel-details">
              <div><span>EVENT</span><b>{pendingCancel.event_name}</b></div>
              <div><span>BOOKING REFERENCE</span><b>{pendingCancel.id}</b></div>
              <div><span>TICKETS</span><b>{pendingCancel.tickets}</b></div>
              <div className="cancel-total">
                <span>BOOKING VALUE</span>
                <b>₹{Number(pendingCancel.total_price).toLocaleString('en-IN')}</b>
              </div>
            </div>

            <p className="cancel-note">
              Your booking will be marked as cancelled and the reserved seats will be released. This confirmation does not imply a payment refund.
            </p>

            <div className="cancel-actions">
              <button className="keep-booking-btn" onClick={() => setPendingCancel(null)} disabled={cancelling}>Keep booking</button>
              <button className="confirm-cancel-btn" onClick={confirmCancellation} disabled={cancelling}>
                {cancelling ? 'Cancelling…' : 'Yes, cancel booking'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
function AdminPage({user,categories,notify}:any){const[form,setForm]=useState<any>({event_code:'',name:'',description:'',venue:'',event_date:'',ticket_price:'',total_seats:'',category_id:'',image_url:''});const[error,setError]=useState('');const[events,setEvents]=useState<any[]>([]);const[refresh,setRefresh]=useState(0);useEffect(()=>{if(user?.role==='admin')api<any>('/events').then(d=>setEvents(d.events)).catch(e=>setError(e.message))},[user,refresh]);if(!user||user.role!=='admin')return <main className="section"><div className="empty"><h2>Admin access required</h2><p>Sign in with an administrator account to manage events.</p></div></main>;async function submit(e:any){e.preventDefault();setError('');try{await api('/events',{method:'POST',body:JSON.stringify({...form,ticket_price:Number(form.ticket_price),total_seats:Number(form.total_seats),event_date:new Date(form.event_date).toISOString()})});notify('Event created successfully.');setForm({event_code:'',name:'',description:'',venue:'',event_date:'',ticket_price:'',total_seats:'',category_id:'',image_url:''});setRefresh(x=>x+1)}catch(e:any){setError(e.message)}}async function addSeats(id:string){const value=prompt('How many additional seats should be added?');if(value===null)return;try{await api(`/events/${id}/add-seats`,{method:'POST',body:JSON.stringify({seats:Number(value)})});notify('Event capacity updated.');setRefresh(x=>x+1)}catch(e:any){setError(e.message)}}async function removeEvent(id:string){if(!confirm('Delete this event? Events with booking history cannot be deleted.'))return;try{await api(`/events/${id}`,{method:'DELETE'});notify('Event deleted.');setRefresh(x=>x+1)}catch(e:any){setError(e.message)}}async function editEvent(ev:any){const name=prompt('Event name',ev.name);if(name===null)return;const venue=prompt('Venue',ev.venue);if(venue===null)return;try{await api(`/events/${ev.id}`,{method:'PUT',body:JSON.stringify({name,venue})});notify('Event updated.');setRefresh(x=>x+1)}catch(e:any){setError(e.message)}}return <main className="section admin-page"><span className="eyebrow">CONTROL ROOM</span><h1>Manage the <em>line-up.</em></h1><p className="section-sub">Create events and manage the live event catalogue.</p>{error&&<div className="form-message">{error}</div>}<div className="admin-events">{events.map((ev:any)=><div className="admin-event-row" key={ev.id}><div><b>{ev.name}</b><small>{ev.venue} · {ev.available_seats} / {ev.total_seats} seats available</small></div><div><button onClick={()=>editEvent(ev)}>Edit</button><button onClick={()=>addSeats(ev.id)}>+ Seats</button><button className="danger-action" onClick={()=>removeEvent(ev.id)}>Delete</button></div></div>)}</div><h2 className="admin-subhead">Add a new event</h2><form className="admin-form" onSubmit={submit}>{[['event_code','Event code'],['name','Event name'],['venue','Venue'],['event_date','Date and time'],['ticket_price','Ticket price (INR)'],['total_seats','Total seats'],['image_url','Event image URL']].map(([k,l])=><label key={k}>{l}<input required value={form[k]} type={k==='event_date'?'datetime-local':'text'} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}<label>Category<select value={form.category_id} onChange={e=>setForm({...form,category_id:e.target.value})}><option value="">Choose category</option>{categories.map((c:any)=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="wide">Description<textarea rows={4} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><button className="primary-btn">Publish event ↗</button></form></main>}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
