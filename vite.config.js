import 'dotenv/config';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
const phpTarget=`http://127.0.0.1:${process.env.PHP_API_PORT||5182}`;
const prefixes=['/api','/admin','/superadmin','/login.php','/assets'];
export default defineConfig({plugins:[react()],server:{host:'0.0.0.0',port:Number(process.env.VITE_PORT||5180),strictPort:true,proxy:Object.fromEntries(prefixes.map(prefix=>[prefix,{target:phpTarget,changeOrigin:true}]))}});
