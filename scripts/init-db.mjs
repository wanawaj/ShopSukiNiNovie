import { db, initDatabase } from '../server/db.js';
try { await initDatabase(); console.log('ShopSuki auth tables are ready.'); }
finally { await db.end(); }
