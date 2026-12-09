import 'dotenv/config';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const php=process.env.PHP_CLI||'C:/xampp/php/php.exe';
const port=Number(process.env.APP_PORT||5180);
const host='127.0.0.1';
const {existsSync}=await import('node:fs');
if(!existsSync(php)){console.error(`PHP CLI was not found at ${php}. Set PHP_CLI in .env to your XAMPP php.exe path.`);process.exit(1)}
const server=spawn(php,['-S',`${host}:${port}`,'-t',resolve(root,'backend/public'),resolve(root,'backend/public/router.php')],{cwd:root,stdio:'inherit',env:process.env});
let stopping=false;function stop(code=0){if(stopping)return;stopping=true;server.kill('SIGTERM');process.exitCode=code}server.on('error',e=>{console.error('PHP server could not start:',e.message);stop(1)});server.on('exit',code=>{if(!stopping)process.exitCode=code||0});process.on('SIGINT',()=>stop(0));process.on('SIGTERM',()=>stop(0));
