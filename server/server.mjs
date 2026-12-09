import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync, createReadStream, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import bcrypt from 'bcrypt';
import { db, initDatabase } from './db.js';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dataDir = resolve(projectRoot, 'server/data');
const storePath = resolve(dataDir, 'store.json');
const productsPath = resolve(projectRoot, 'public/data/products.json');
const distRoot = resolve(projectRoot, 'dist');
const port = Number(process.env.API_PORT || 5181);
const AUTH_COOKIE = 'shopsuki_auth';
const SESSION_DAYS = 30;
const host = process.env.API_HOST || '127.0.0.1';
const contentTypes = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon' };
let store = { carts: {}, favorites: {}, orders: [] };
let writeQueue = Promise.resolve();
let productsCache;

await mkdir(dataDir, { recursive: true });
await initDatabase();
try { store = { ...store, ...JSON.parse(await readFile(storePath, 'utf8')) }; }
catch { await persistStore(); }

function persistStore() {
  const snapshot = JSON.stringify(store, null, 2);
  writeQueue = writeQueue.then(() => writeFile(storePath, snapshot, 'utf8'));
  return writeQueue;
}
async function getProducts() {
  if (!productsCache) {
    const data = JSON.parse(await readFile(productsPath, 'utf8'));
    productsCache = Array.isArray(data) ? data : data.products || [];
  }
  return productsCache;
}
function send(response, status, payload, headers = {}) {
  response.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', ...headers });
  response.end(JSON.stringify(payload));
}
async function bodyJson(request) {
  let raw = '';
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > 1_000_000) throw Object.assign(new Error('Request body is too large.'), { status: 413 });
  }
  try { return raw ? JSON.parse(raw) : {}; }
  catch { throw Object.assign(new Error('Request body must be valid JSON.'), { status: 400 }); }
}
function validSession(value) { return typeof value === 'string' && /^[a-zA-Z0-9_-]{8,100}$/.test(value); }
const normalizeEmail = (value) => String(value || '').trim().toLowerCase();
const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 190;
const validPassword = (value) => typeof value === 'string' && value.length >= 10 && value.length <= 72 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value);
const safeUser = (row) => ({ id:String(row.id), fullName:row.name, email:row.email, createdAt:row.created_at });
const tokenHash = (token) => createHash('sha256').update(token).digest('hex');
function requestToken(request) { const item=(request.headers.cookie||'').split(';').map((part)=>part.trim()).find((part)=>part.startsWith(AUTH_COOKIE+'=')); return item ? decodeURIComponent(item.slice(AUTH_COOKIE.length+1)) : ''; }
function cookieHeader(token,maxAge=SESSION_DAYS*86400) { return `${AUTH_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${process.env.NODE_ENV==='production'?'; Secure':''}`; }
async function currentUser(request) { const token=requestToken(request); if(!token)return null; const [rows]=await db.execute('SELECT u.id,u.name,u.email,u.created_at FROM auth_sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>NOW() LIMIT 1',[tokenHash(token)]); return rows[0]?safeUser(rows[0]):null; }
async function requireUser(request) { const user=await currentUser(request); if(!user)throw Object.assign(new Error('Please sign in to continue.'),{status:401}); return user; }
async function makeSession(userId,response,user) { const token=randomBytes(32).toString('base64url'); const expires=new Date(Date.now()+SESSION_DAYS*86400000); await db.execute('INSERT INTO auth_sessions (token_hash,user_id,expires_at) VALUES (?,?,?)',[tokenHash(token),userId,expires]); return send(response,200,{success:true,user},{'Set-Cookie':cookieHeader(token)}); }
function cleanName(value) { const name=String(value||'').trim().replace(/\s+/g,' '); if(name.length<2||name.length>100)throw Object.assign(new Error('Enter your full name (2â€“100 characters).'),{status:400}); return name; }
function normalizeCart(items) {
  if (!Array.isArray(items)) throw Object.assign(new Error('Cart items must be an array.'), { status: 400 });
  return items.slice(0, 200).map((item) => {
    const quantity = Math.max(1, Math.min(999, Math.floor(Number(item.quantity) || 1)));
    const price = Number(item.price);
    if (!item.id || !item.name || !Number.isFinite(price) || price < 0) throw Object.assign(new Error('A cart item is invalid.'), { status: 400 });
    return { id: String(item.id), productId: item.productId ? String(item.productId) : null, variantId: item.variantId ? String(item.variantId) : null, name: String(item.name).slice(0, 250), brand: String(item.brand || 'ShopSuki').slice(0, 120), variantName: String(item.variantName || '').slice(0, 250), image: String(item.image || '').slice(0, 2000), price, quantity };
  });
}

async function handleApi(request, response, url) {
  const path = url.pathname;
  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    return response.end();
  }
  if (request.method === 'GET' && path === '/api/health') return send(response, 200, { status:'ok', service:'shopsuki-api', storage:'mysql-and-persistent-json', timestamp:new Date().toISOString() });
  if (request.method === 'POST' && path === '/api/auth/register') {
    const payload=await bodyJson(request), fullName=cleanName(payload.fullName), email=normalizeEmail(payload.email);
    if(!validEmail(email))return send(response,400,{error:'Enter a valid email address.'});
    if(!validPassword(payload.password))return send(response,400,{error:'Use at least 10 characters with an uppercase letter, lowercase letter, and number.'});
    try { const [result]=await db.execute("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)",[fullName,email,await bcrypt.hash(payload.password,12),'customer']); return await makeSession(result.insertId,response,{id:String(result.insertId),fullName,email,createdAt:new Date().toISOString()}); }
    catch(error) { if(error.code==='ER_DUP_ENTRY')return send(response,409,{error:'An account with that email already exists.'}); throw error; }
  }
  if (request.method === 'POST' && path === '/api/auth/login') {
    const payload=await bodyJson(request), email=normalizeEmail(payload.email);
    if(!validEmail(email)||typeof payload.password!=='string')return send(response,400,{error:'Enter your email and password.'});
    const [rows]=await db.execute('SELECT id,name,email,password_hash,created_at,role FROM users WHERE email=? LIMIT 1',[email]);
    if(!rows[0]||rows[0].role!=='customer'||!(await bcrypt.compare(payload.password,rows[0].password_hash)))return send(response,401,{error:'Email or password is incorrect.'});
    return await makeSession(rows[0].id,response,safeUser(rows[0]));
  }
  if (request.method === 'POST' && path === '/api/auth/logout') { const token=requestToken(request); if(token)await db.execute('DELETE FROM auth_sessions WHERE token_hash=?',[tokenHash(token)]); return send(response,200,{success:true},{'Set-Cookie':cookieHeader('',0)}); }
  if (request.method === 'GET' && path === '/api/auth/me') { const user=await currentUser(request); return user?send(response,200,{user}):send(response,401,{error:'You are not signed in.'}); }
  if (request.method === 'PUT' && path === '/api/auth/profile') {
    const user=await requireUser(request), payload=await bodyJson(request), fullName=cleanName(payload.fullName), email=normalizeEmail(payload.email);
    if(!validEmail(email))return send(response,400,{error:'Enter a valid email address.'});
    try { await db.execute('UPDATE users SET name=?,email=? WHERE id=?',[fullName,email,user.id]); const [rows]=await db.execute('SELECT id,name,email,created_at FROM users WHERE id=?',[user.id]); return send(response,200,{success:true,user:safeUser(rows[0])}); }
    catch(error) { if(error.code==='ER_DUP_ENTRY')return send(response,409,{error:'That email is already used by another account.'}); throw error; }
  }
  if (request.method === 'PUT' && path === '/api/auth/change-password') {
    const user=await requireUser(request), payload=await bodyJson(request);
    if(!validPassword(payload.newPassword))return send(response,400,{error:'Use at least 10 characters with an uppercase letter, lowercase letter, and number.'});
    const [rows]=await db.execute('SELECT password_hash FROM users WHERE id=?',[user.id]);
    if(!rows[0]||!(await bcrypt.compare(String(payload.currentPassword||''),rows[0].password_hash)))return send(response,400,{error:'Your current password is incorrect.'});
    await db.execute('UPDATE users SET password_hash=? WHERE id=?',[await bcrypt.hash(payload.newPassword,12),user.id]); return send(response,200,{success:true,message:'Password updated.'});
  }
  if (request.method === 'GET' && path === '/api/orders/my-orders') {
    const user=await requireUser(request);
    const [legacy]=await db.execute('SELECT id,status,total,created_at FROM orders WHERE user_id=? ORDER BY created_at DESC',[user.id]);
    const legacyOrders=[];
    for(const order of legacy){const [items]=await db.execute('SELECT id,product_id,product_name,unit_price,quantity FROM order_items WHERE order_id=?',[order.id]);legacyOrders.push({id:`SS-DB-${order.id}`,status:order.status,total:Number(order.total),createdAt:order.created_at,items:items.map((item)=>({id:String(item.id),productId:item.product_id?String(item.product_id):null,name:item.product_name,price:Number(item.unit_price),quantity:item.quantity}))});}
    const [rows]=await db.execute('SELECT order_number,status,total,order_data,created_at FROM customer_orders WHERE user_id=? ORDER BY created_at DESC',[user.id]);
    const saved=rows.map((row)=>({...((typeof row.order_data==='string')?JSON.parse(row.order_data):row.order_data),id:row.order_number,status:row.status,total:Number(row.total),createdAt:row.created_at}));
    return send(response,200,{orders:[...legacyOrders,...saved].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt))});
  }
  if (request.method === 'GET' && path === '/api/products') {
    const products = await getProducts();
    return send(response, 200, { products, count:products.length });
  }
  const cartMatch = path.match(/^\/api\/cart\/([^/]+)$/);
  if (cartMatch && validSession(cartMatch[1])) {
    const id = cartMatch[1];
    if (request.method === 'GET') return send(response, 200, { items:store.carts[id] ?? null });
    if (request.method === 'PUT') {
      const payload = await bodyJson(request);
      store.carts[id] = normalizeCart(payload.items);
      await persistStore();
      return send(response, 200, { success:true, items:store.carts[id] });
    }
  }
  const favoritesMatch = path.match(/^\/api\/favorites\/([^/]+)$/);
  if (favoritesMatch && validSession(favoritesMatch[1])) {
    const id = favoritesMatch[1];
    if (request.method === 'GET') return send(response, 200, { favorites:store.favorites[id] ?? null });
    if (request.method === 'PUT') {
      const payload = await bodyJson(request);
      if (!Array.isArray(payload.favorites)) return send(response, 400, { error:'Favorites must be an array.' });
      store.favorites[id] = [...new Set(payload.favorites.map(String))].slice(0, 5000);
      await persistStore();
      return send(response, 200, { success:true, favorites:store.favorites[id] });
    }
  }
  if (request.method === 'POST' && path === '/api/orders') {
    const payload = await bodyJson(request);
    if (!validSession(payload.sessionId)) return send(response, 400, { error:'A valid sessionId is required.' });
    const items = normalizeCart(payload.items);
    if (!items.length) return send(response, 400, { error:'Your cart is empty.' });
    const catalog = await getProducts();
    const verifiedItems = items.map((item) => {
      const product = item.productId ? catalog.find((entry) => String(entry.id) === item.productId) : null;
      const variant = product?.variants?.find((entry) => String(entry.id) === item.variantId);
      const unitPrice = variant ? Number(variant.price) : product ? Number(product.price) : item.price;
      if (product && (product.available === false || variant?.available === false)) throw Object.assign(new Error(`${product.name} is currently unavailable.`), { status: 409 });
      return { ...item, name:product?.name || item.name, brand:product?.brand || item.brand, price:Number.isFinite(unitPrice) ? unitPrice : item.price };
    });
    const total = verifiedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const order = { id:`SS-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 6).toUpperCase()}`, sessionId:payload.sessionId, items:verifiedItems, itemCount:verifiedItems.reduce((sum, item) => sum + item.quantity, 0), total, status:'received', createdAt:new Date().toISOString(), customer:payload.customer && typeof payload.customer === 'object' ? payload.customer : {} };
    const user = await currentUser(request);
    if (user) { order.userId=user.id; await db.execute('INSERT INTO customer_orders (order_number,user_id,total,status,order_data) VALUES (?,?,?,?,?)',[order.id,user.id,total,order.status,JSON.stringify(order)]); }
    store.orders.push(order);
    await persistStore();
    return send(response, 201, { success:true, order });
  }
  if (request.method === 'GET' && path.startsWith('/api/orders/')) {
    const orderId = decodeURIComponent(path.slice('/api/orders/'.length));
    const order = store.orders.find((entry) => entry.id === orderId);
    if (order?.userId) { const user=await currentUser(request); if(!user||String(user.id)!==String(order.userId))return send(response,404,{error:'Order not found.'}); }
    return order ? send(response, 200, { order }) : send(response, 404, { error:'Order not found.' });
  }
  return send(response, 404, { error:'API route not found.' });
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) return await handleApi(request, response, url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return send(response, 405, { error:'Method not allowed.' });
    if (!existsSync(distRoot)) return send(response, 503, { error:'Frontend build not found. Run npm run build first, or use the Vite development server.' });
    const relative = decodeURIComponent(url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, ''));
    let filePath = resolve(distRoot, relative);
    if (filePath !== distRoot && !filePath.startsWith(distRoot + sep)) return send(response, 403, { error:'Forbidden' });
    if (!existsSync(filePath) || !statSync(filePath).isFile()) filePath = resolve(distRoot, 'index.html');
    response.writeHead(200, { 'Content-Type':contentTypes[extname(filePath).toLowerCase()] || 'application/octet-stream', 'Cache-Control':'no-cache' });
    if (request.method === 'HEAD') return response.end();
    createReadStream(filePath).pipe(response);
  } catch (error) {
    console.error('[ShopSuki API]', error);
    if (!response.headersSent) send(response, error.status || 500, { error:error.message || 'Internal server error.' });
    else response.destroy();
  }
});
server.listen(port, host, () => console.log(`ShopSuki backend listening at http://${host}:${port}`));

