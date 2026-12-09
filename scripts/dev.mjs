import 'dotenv/config';
import { spawn } from 'node:child_process';
import { createConnection } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const php=process.env.PHP_CLI||'C:/xampp/php/php.exe';
const apiPort=Number(process.env.PHP_API_PORT||5182), webPort=Number(process.env.VITE_PORT||5180), host='127.0.0.1';
function portInUse(port){return new Promise((done)=>{const s=createConnection({host,port});s.once('connect',()=>{s.destroy();done(true)});s.once('error',()=>done(false));});}
async function health(){try{const r=await fetch(`http://${host}:${apiPort}/api/health.php`,{signal:AbortSignal.timeout(1200)});return r.ok?await r.json():null}catch{return null}}
if(!await import('node:fs').then(({existsSync})=>existsSync(php))){console.error(`PHP CLI was not found at ${php}. Set PHP_CLI in .env to your XAMPP php.exe path.`);process.exit(1)}
const [apiBusy,webBusy]=await Promise.all([portInUse(apiPort),portInUse(webPort)]);const status=apiBusy?await health():null;
if(webBusy){if(status?.backend==='php'){console.log(`ShopSuki PHP is already running at http://${host}:${webPort}.`);process.exit(0)}console.error(`Port ${webPort} is occupied by the old frontend. Stop the old terminal with Ctrl+C, then run npm run dev once.`);process.exit(1)}
if(apiBusy&&status?.backend!=='php'){console.error(`Port ${apiPort} is occupied by another service. Stop it or set PHP_API_PORT in .env.`);process.exit(1)}
const env={...process.env,PHP_API_PORT:String(apiPort)};const backend=apiBusy?null:spawn(php,['-S',`${host}:${apiPort}`,'-t',resolve(root,'backend/public'),resolve(root,'backend/public/router.php')],{cwd:root,stdio:'inherit',env});const frontend=spawn(process.execPath,[resolve(root,'node_modules/vite/bin/vite.js'),'--host','0.0.0.0','--port',String(webPort),'--strictPort'],{cwd:root,stdio:'inherit',env});let stopping=false;function stop(code=0){if(stopping)return;stopping=true;if(backend)backend.kill('SIGTERM');frontend.kill('SIGTERM');process.exitCode=code;}backend?.on('error',(e)=>{console.error('PHP API could not start:',e.message);stop(1)});frontend.on('error',(e)=>{console.error('Vite could not start:',e.message);stop(1)});backend?.on('exit',(code)=>{if(!stopping&&code!==0)stop(code||1)});frontend.on('exit',(code)=>{if(!stopping)stop(code||0)});process.on('SIGINT',()=>stop(0));process.on('SIGTERM',()=>stop(0));
