import app from './app'; import { env } from './config/env'; import { pool } from './config/db';
const server=app.listen(env.port,()=>console.log(JSON.stringify({level:'info',message:'server_started',port:env.port,environment:env.nodeEnv})));
async function shutdown(signal:string){console.log(`${signal} received; shutting down`);server.close(async()=>{await pool.end();process.exit(0);});setTimeout(()=>process.exit(1),10000).unref();}
process.on('SIGTERM',()=>shutdown('SIGTERM'));process.on('SIGINT',()=>shutdown('SIGINT'));
