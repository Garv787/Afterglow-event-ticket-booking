/* Afterglow DB-01..DB-08 real PostgreSQL integration suite.
 * Uses only uniquely tagged records and deletes only records created by this run.
 * Run from project root: npm run test:db:all
 */
const { Pool } = require('pg');
const fs = require('node:fs');
const path = require('node:path');
require('dotenv').config({ path: path.resolve(process.cwd(), '.env') });

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is missing. Configure it in the project-root .env file.');
const isLocal = /localhost|127\.0\.0\.1/.test(url);
const caPath = path.resolve(process.cwd(), 'backend/certs/prod-ca-2021.crt');
const ssl = isLocal ? false : (fs.existsSync(caPath)
  ? { ca: fs.readFileSync(caPath, 'utf8'), rejectUnauthorized: true }
  : { rejectUnauthorized: true });
const pool = new Pool({ connectionString: url, ssl, max: 12, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000, application_name: 'afterglow-db-integration-tests' });
const tag = `dbsuite_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
const report = [];
const startedAt = new Date().toISOString();
let userId, categoryId, eventId, secondUserId, secondEventId;

function log(name, status, detail = '', ms = 0) {
  const item = { test: name, status, durationMs: Number(ms.toFixed(2)), detail: String(detail).slice(0, 500) };
  report.push(item); console.log(`${status.padEnd(6)} ${name} (${item.durationMs}ms)${detail ? ` — ${item.detail}` : ''}`);
}
async function test(name, fn) {
  const start = performance.now();
  try { const detail = await fn(); log(name, 'PASS', detail || '', performance.now() - start); }
  catch (e) { log(name, 'FAIL', `${e.code || e.name || 'ERROR'}: ${e.message}`, performance.now() - start); }
}
function assert(ok, message) { if (!ok) throw new Error(message); }
async function expectReject(promise, codes, label) {
  try { await promise; throw new Error(`${label}: expected query to fail`); }
  catch (e) { if (e.message.includes('expected query to fail')) throw e; if (codes && !codes.includes(e.code)) throw new Error(`${label}: expected ${codes.join('/')} but got ${e.code || e.message}`); }
}
async function createFixtures() {
  const c = await pool.query(`INSERT INTO categories(name,slug) VALUES($1,$2) RETURNING id`, [`${tag}_category`, `${tag}_category`]); categoryId = c.rows[0].id;
  const u = await pool.query(`INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,'integration-test-hash','user') RETURNING id`, [`${tag} user`, `${tag}@example.invalid`]); userId = u.rows[0].id;
  const u2 = await pool.query(`INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,'integration-test-hash','user') RETURNING id`, [`${tag} user2`, `${tag}_2@example.invalid`]); secondUserId = u2.rows[0].id;
  const e = await pool.query(`INSERT INTO events(event_code,name,venue,category_id,event_date,ticket_price,total_seats,available_seats) VALUES($1,$2,'Integration Venue',$3,NOW()+INTERVAL '30 days',100,20,20) RETURNING id`, [`${tag}_event`, `${tag} Event`, categoryId]); eventId = e.rows[0].id;
  const e2 = await pool.query(`INSERT INTO events(event_code,name,venue,category_id,event_date,ticket_price,total_seats,available_seats) VALUES($1,$2,'Integration Venue 2',$3,NOW()+INTERVAL '30 days',50,1,1) RETURNING id`, [`${tag}_event2`, `${tag} Concurrency Event`, categoryId]); secondEventId = e2.rows[0].id;
}
async function cleanup() {
  // Delete only this invocation's exact prefix. LEFT avoids LIKE wildcard
  // matching, so underscores in the unique run tag stay literal.
  await pool.query(`DELETE FROM bookings b WHERE EXISTS (SELECT 1 FROM users u WHERE u.id=b.user_id AND LEFT(u.email,LENGTH($1))=$1) OR EXISTS (SELECT 1 FROM events e WHERE e.id=b.event_id AND LEFT(e.event_code,LENGTH($1))=$1)`, [tag]);
  await pool.query(`DELETE FROM events WHERE LEFT(event_code,LENGTH($1))=$1`, [tag]);
  await pool.query(`DELETE FROM users WHERE LEFT(email,LENGTH($1))=$1`, [tag]);
  await pool.query(`DELETE FROM categories WHERE LEFT(slug,LENGTH($1))=$1`, [tag]);
  const remaining = await pool.query(`SELECT
    (SELECT COUNT(*)::int FROM bookings b WHERE EXISTS (SELECT 1 FROM users u WHERE u.id=b.user_id AND LEFT(u.email,LENGTH($1))=$1) OR EXISTS (SELECT 1 FROM events e WHERE e.id=b.event_id AND LEFT(e.event_code,LENGTH($1))=$1)) AS bookings,
    (SELECT COUNT(*)::int FROM events WHERE LEFT(event_code,LENGTH($1))=$1) AS events,
    (SELECT COUNT(*)::int FROM users WHERE LEFT(email,LENGTH($1))=$1) AS users,
    (SELECT COUNT(*)::int FROM categories WHERE LEFT(slug,LENGTH($1))=$1) AS categories`, [tag]);
  assert(Object.values(remaining.rows[0]).every(count => Number(count) === 0), 'Tagged test rows remain after cleanup');
  return 'Verified zero run-tagged rows remain';
}
async function testConcurrentLoad() {
  const capacity = 162;
  const event = await pool.query(`INSERT INTO events(event_code,name,venue,category_id,event_date,ticket_price,total_seats,available_seats) VALUES($1,$2,'Load Test Venue',$3,NOW()+INTERVAL '30 days',1,$4,$4) RETURNING id`, [`${tag}_load`, `${tag} Load Test`, categoryId, capacity]);
  const id = event.rows[0].id;
  const results = [];
  let totalAccepted = 0;
  for (const concurrency of [2, 10, 50, 100]) {
    const start = performance.now();
    const outcomes = await Promise.allSettled(Array.from({ length: concurrency }, (_, i) => bookWithLock(id, i % 2 ? userId : secondUserId, 1)));
    const accepted = outcomes.filter(item => item.status === 'fulfilled').length;
    const rejected = outcomes.filter(item => item.status === 'rejected').length;
    totalAccepted += accepted;
    const state = await pool.query('SELECT total_seats,available_seats FROM events WHERE id=$1', [id]);
    const bookings = await pool.query(`SELECT COUNT(*)::int AS count, COALESCE(SUM(tickets),0)::int AS sold FROM bookings WHERE event_id=$1 AND status='confirmed'`, [id]);
    const errors = {};
    for (const outcome of outcomes.filter(item => item.status === 'rejected')) {
      const error = outcome.reason;
      const label = error.code || error.message || error.name || 'UNKNOWN';
      errors[label] = (errors[label] || 0) + 1;
    }
    assert(totalAccepted + Number(state.rows[0].available_seats) === capacity && Number(bookings.rows[0].count) === totalAccepted && Number(bookings.rows[0].sold) === totalAccepted, `Seat or booking invariant failed at concurrency ${concurrency}: accepted=${accepted}, rejected=${rejected}, remaining=${state.rows[0].available_seats}, confirmed=${bookings.rows[0].count}`);
    results.push({ requests: concurrency, accepted, rejected, errors, durationMs: Number((performance.now() - start).toFixed(2)), remaining: Number(state.rows[0].available_seats) });
  }
  return JSON.stringify(results);
}
async function bookWithLock(event, user, quantity, failBeforeCommit = false) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const r = await client.query('SELECT id,available_seats,ticket_price,event_date FROM events WHERE id=$1 FOR UPDATE', [event]);
    if (!r.rowCount) throw new Error('event missing');
    if (Number(r.rows[0].available_seats) < quantity) throw Object.assign(new Error('insufficient seats'), { code: 'INSUFFICIENT_SEATS' });
    await client.query('UPDATE events SET available_seats=available_seats-$2 WHERE id=$1', [event, quantity]);
    const total = Number(r.rows[0].ticket_price) * quantity;
    const b = await client.query(`INSERT INTO bookings(user_id,event_id,tickets,unit_price,total_price,status) VALUES($1,$2,$3,$4,$5,'confirmed') RETURNING id`, [user,event,quantity,r.rows[0].ticket_price,total]);
    if (failBeforeCommit) throw new Error('intentional rollback probe');
    await client.query('COMMIT'); return b.rows[0].id;
  } catch (e) { await client.query('ROLLBACK').catch(()=>{}); throw e; }
  finally { client.release(); }
}

(async () => {
  try {
    await test('DB-01.1 Supabase connection and server identity', async () => { const r=await pool.query('SELECT current_database() AS db, current_user AS usr, version() AS version'); assert(r.rowCount===1,'No identity row returned'); return 'PostgreSQL connection and identity query succeeded'; });
    await test('DB-01.2 Pool acquires and releases concurrent connections', async () => { const rs=await Promise.all(Array.from({length:8},()=>pool.connect())); assert(rs.length===8,'Could not acquire eight clients'); await Promise.all(rs.map(c=>c.query('SELECT 1').finally(()=>c.release()))); return '8 clients acquired, queried and released'; });
    await test('DB-01.3 Parameterized query round-trip', async () => { const r=await pool.query('SELECT $1::text AS value',[tag]); assert(r.rows[0].value===tag,'Round-trip mismatch'); return 'Parameterized query returned expected value'; });

    await test('DB-02.1 Create tagged fixtures (users/category/events)', createFixtures);
    await test('DB-02.2 Read and update tagged event', async()=>{ await pool.query('UPDATE events SET name=$2 WHERE id=$1',[eventId,`${tag} Updated`]); const r=await pool.query('SELECT name FROM events WHERE id=$1',[eventId]); assert(r.rows[0].name===`${tag} Updated`,'Update not persisted'); return 'Read-after-update succeeded'; });
    await test('DB-02.3 Insert/read/delete booking CRUD', async()=>{ const b=await pool.query(`INSERT INTO bookings(user_id,event_id,tickets,unit_price,total_price) VALUES($1,$2,1,100,100) RETURNING id`,[userId,eventId]); const r=await pool.query('SELECT tickets,total_price FROM bookings WHERE id=$1',[b.rows[0].id]); assert(r.rows[0].tickets===1 && Number(r.rows[0].total_price)===100,'Booking read mismatch'); await pool.query('DELETE FROM bookings WHERE id=$1',[b.rows[0].id]); const d=await pool.query('SELECT 1 FROM bookings WHERE id=$1',[b.rows[0].id]); assert(!d.rowCount,'Booking delete failed'); return 'Booking insert/read/delete succeeded'; });

    await test('DB-03.1 Unique email and event code constraints', async()=>{ await expectReject(pool.query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3)',[tag,`${tag}@example.invalid`,'x']),['23505'],'duplicate email'); await expectReject(pool.query(`INSERT INTO events(event_code,name,venue,event_date,ticket_price,total_seats,available_seats) VALUES($1,'x','x',NOW()+INTERVAL '1 day',1,1,1)`,[`${tag}_event`]),['23505'],'duplicate event code'); return 'Both unique constraints rejected duplicates'; });
    await test('DB-03.2 CHECK constraints reject invalid role, ticket count, price and seat count', async()=>{ await expectReject(pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)',[tag,`${tag}_bad@example.invalid`,'x','root']),['23514'],'invalid role'); await expectReject(pool.query(`INSERT INTO bookings(user_id,event_id,tickets,unit_price,total_price) VALUES($1,$2,0,1,0)`,[userId,eventId]),['23514'],'zero tickets'); await expectReject(pool.query(`UPDATE events SET available_seats=total_seats+1 WHERE id=$1`,[eventId]),['23514'],'available seats greater than total'); await expectReject(pool.query(`UPDATE events SET ticket_price=-1 WHERE id=$1`,[eventId]),['23514'],'negative ticket price'); return 'Invalid values rejected by PostgreSQL'; });
    await test('DB-03.3 NOT NULL and foreign-key constraints', async()=>{ await expectReject(pool.query(`INSERT INTO events(event_code,name,venue,event_date,ticket_price,total_seats,available_seats) VALUES($1,NULL,'x',NOW()+INTERVAL '1 day',1,1,1)`,[`${tag}_null`]),['23502'],'null event name'); await expectReject(pool.query(`INSERT INTO bookings(user_id,event_id,tickets,unit_price,total_price) VALUES($1,$2,1,1,1)`,['00000000-0000-0000-0000-000000000001',eventId]),['23503'],'invalid user FK'); return 'NOT NULL and FK constraints enforced'; });

    await test('DB-04.1 Foreign-key joins and relationship integrity', async()=>{ const r=await pool.query(`SELECT e.id,c.slug FROM events e JOIN categories c ON c.id=e.category_id WHERE e.id=$1`,[eventId]); assert(r.rowCount===1 && r.rows[0].slug===`${tag}_category`,'Event/category join failed'); return 'Event-category relationship verified'; });
    await test('DB-04.2 Category ON DELETE SET NULL behaviour', async()=>{ const temp=await pool.query(`INSERT INTO categories(name,slug) VALUES($1,$2) RETURNING id`,[`${tag}_temp`,`${tag}_temp`]); await pool.query('UPDATE events SET category_id=$2 WHERE id=$1',[eventId,temp.rows[0].id]); await pool.query('DELETE FROM categories WHERE id=$1',[temp.rows[0].id]); const r=await pool.query('SELECT category_id FROM events WHERE id=$1',[eventId]); assert(r.rows[0].category_id===null,'Expected category_id to be NULL'); await pool.query('UPDATE events SET category_id=$2 WHERE id=$1',[eventId,categoryId]); return 'ON DELETE SET NULL verified'; });
    await test('DB-04.3 Booking ownership and event references', async()=>{ const b=await pool.query(`INSERT INTO bookings(user_id,event_id,tickets,unit_price,total_price) VALUES($1,$2,1,100,100) RETURNING id`,[userId,eventId]); const r=await pool.query('SELECT user_id,event_id FROM bookings WHERE id=$1',[b.rows[0].id]); assert(r.rows[0].user_id===userId && r.rows[0].event_id===eventId,'Booking references mismatch'); await pool.query('DELETE FROM bookings WHERE id=$1',[b.rows[0].id]); return 'Booking user/event references verified'; });

    await test('DB-05.1 Transaction commit updates seats and inserts booking atomically', async()=>{ const before=(await pool.query('SELECT available_seats FROM events WHERE id=$1',[eventId])).rows[0].available_seats; await bookWithLock(eventId,userId,2); const after=(await pool.query('SELECT available_seats FROM events WHERE id=$1',[eventId])).rows[0].available_seats; const b=await pool.query(`SELECT COUNT(*)::int AS n FROM bookings WHERE user_id=$1 AND event_id=$2 AND status='confirmed'`,[userId,eventId]); assert(Number(before)-Number(after)===2 && b.rows[0].n>=1,'Commit state mismatch'); return '2 seats deducted and booking committed'; });
    await test('DB-05.2 Forced failure rolls back both seat update and booking insert', async()=>{ const before=Number((await pool.query('SELECT available_seats FROM events WHERE id=$1',[eventId])).rows[0].available_seats); try { await bookWithLock(eventId,userId,3,true); throw new Error('Expected intentional failure'); } catch(e) { if(e.message==='Expected intentional failure') throw e; } const after=Number((await pool.query('SELECT available_seats FROM events WHERE id=$1',[eventId])).rows[0].available_seats); assert(before===after,'Seat count changed after rollback'); return 'Forced error rolled back; seat count unchanged'; });
    await test('DB-05.3 Insufficient-seat failure leaves state unchanged', async()=>{ const before=Number((await pool.query('SELECT available_seats FROM events WHERE id=$1',[secondEventId])).rows[0].available_seats); try { await bookWithLock(secondEventId,userId,2); throw new Error('Expected insufficient seats'); } catch(e) { if(e.message==='Expected insufficient seats') throw e; assert(e.code==='INSUFFICIENT_SEATS','Unexpected failure: '+e.message); } const after=Number((await pool.query('SELECT available_seats FROM events WHERE id=$1',[secondEventId])).rows[0].available_seats); assert(before===after,'Seat count changed on rejected booking'); return 'Over-capacity request rejected without mutation'; });

    await test('DB-06.1 Concurrent bookings cannot oversell final seat', async()=>{ const outcomes=await Promise.allSettled([bookWithLock(secondEventId,userId,1),bookWithLock(secondEventId,secondUserId,1)]); const ok=outcomes.filter(x=>x.status==='fulfilled').length; const failed=outcomes.filter(x=>x.status==='rejected').length; const state=await pool.query('SELECT available_seats FROM events WHERE id=$1',[secondEventId]); assert(ok===1 && failed===1 && Number(state.rows[0].available_seats)===0,'Expected exactly one winner and zero remaining seats'); return 'Two simultaneous requests: one committed, one rejected; no oversell'; });
    await test('DB-06.2 Concurrent booking attempts preserve seat invariants', async()=>{ const e=await pool.query(`INSERT INTO events(event_code,name,venue,category_id,event_date,ticket_price,total_seats,available_seats) VALUES($1,$2,'Concurrency Venue',$3,NOW()+INTERVAL '30 days',10,5,5) RETURNING id`,[`${tag}_race`,`${tag} Race`,categoryId]); const id=e.rows[0].id; const outcomes=await Promise.allSettled(Array.from({length:12},(_,i)=>bookWithLock(id,i%2?userId:secondUserId,1))); const state=await pool.query('SELECT total_seats,available_seats FROM events WHERE id=$1',[id]); const count=await pool.query(`SELECT COUNT(*)::int AS n,COALESCE(SUM(tickets),0)::int AS sold FROM bookings WHERE event_id=$1 AND status='confirmed'`,[id]); assert(Number(state.rows[0].available_seats)>=0 && Number(state.rows[0].available_seats)+count.rows[0].sold===5 && count.rows[0].n===5,'Seat invariant violated'); return `${outcomes.filter(x=>x.status==='fulfilled').length} accepted / ${outcomes.filter(x=>x.status==='rejected').length} rejected; exactly 5 tickets sold`; });

    await test('DB-06.3 Concurrent booking load at 2, 10, 50 and 100 requests', testConcurrentLoad);
    await test('DB-07.1 Query latency baseline (100 indexed event lookups)', async()=>{ const start=performance.now(); for(let i=0;i<100;i++) await pool.query('SELECT id,event_date,ticket_price FROM events WHERE id=$1',[eventId]); const elapsed=performance.now()-start; assert(elapsed<15000,`100 lookups exceeded 15s (${elapsed.toFixed(0)}ms)`); return `100 indexed lookups in ${elapsed.toFixed(1)}ms (environment-dependent)`; });
    await test('DB-07.2 Required indexes exist', async()=>{ const r=await pool.query(`SELECT indexname FROM pg_indexes WHERE schemaname=current_schema() AND tablename IN ('events','bookings')`); const names=new Set(r.rows.map(x=>x.indexname)); const required=['idx_events_date','idx_events_category','idx_bookings_user_date','idx_bookings_event']; const missing=required.filter(x=>!names.has(x)); assert(!missing.length,`Missing indexes: ${missing.join(', ')}`); return required.join(', '); });
    await test('DB-07.3 Query plan is available for event date lookup', async()=>{ const r=await pool.query('EXPLAIN (FORMAT TEXT) SELECT id FROM events WHERE event_date > NOW() ORDER BY event_date LIMIT 20'); assert(r.rows.length>0,'No query plan returned'); return r.rows.map(x=>x['QUERY PLAN']).join(' | ').slice(0,300); });

    await test('DB-08.1 SQL error does not poison pool; next query succeeds', async()=>{ await expectReject(pool.query('SELECT * FROM afterglow_intentionally_missing_table'),['42P01'],'missing relation'); const r=await pool.query('SELECT 42::int AS recovered'); assert(r.rows[0].recovered===42,'Pool did not recover after query error'); return 'Expected SQL error handled; subsequent query succeeded'; });
    await test('DB-08.2 Client rollback and release recover connection for reuse', async()=>{ const c=await pool.connect(); try { await c.query('BEGIN'); await c.query('SELECT 1'); await c.query('ROLLBACK'); } finally { c.release(); } const r=await pool.query('SELECT 1 AS ok'); assert(r.rows[0].ok===1,'Connection reuse failed'); return 'Transaction rolled back and pooled connection reused'; });
    await test('DB-08.3 Database invariants after all tests', async()=>{ const r=await pool.query(`SELECT COUNT(*)::int AS invalid FROM events WHERE available_seats<0 OR available_seats>total_seats`); assert(r.rows[0].invalid===0,'Found invalid seat counts'); return 'No events have invalid seat counts'; });
  } catch (e) {
    console.error('FATAL SUITE ERROR:', e);
  } finally {
    try { log('CLEANUP', 'PASS', await cleanup()); } catch (e) { log('CLEANUP', 'FAIL', e.message); }
    await pool.end();
    const passed=report.filter(x=>x.status==='PASS').length, failed=report.filter(x=>x.status==='FAIL').length;
    const output={suite:'Afterglow DB-01 through DB-08',tag,startedAt,finishedAt:new Date().toISOString(),summary:{passed,failed,total:report.length},tests:report};
    const outDir=path.resolve(process.cwd(),'test-results'); fs.mkdirSync(outDir,{recursive:true});
    const outFile=path.join(outDir,`db-integration-${tag}.json`); fs.writeFileSync(outFile,JSON.stringify(output,null,2));
    console.log(`\nRESULT: ${passed}/${report.length} passed, ${failed} failed`); console.log(`JSON report: ${path.relative(process.cwd(),outFile)}`);
    if (failed) process.exitCode=1;
  }
})();
