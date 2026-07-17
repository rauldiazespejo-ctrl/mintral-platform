import { readFileSync } from 'node:fs';
import { Pool } from '@neondatabase/serverless';

const sql = readFileSync('./db/migrations/0000_dizzy_ma_gnuci.sql', 'utf-8');
const url = process.env.DATABASE_URL || process.env.DATABASE_PUBLIC_URL;
if (!url) {
  console.error('No DATABASE_URL found in env');
  process.exit(1);
}
console.log('Connecting to DB...');
const pool = new Pool({ connectionString: url });
try {
  const statements = sql.split('--> statement-breakpoint').map(s => s.trim()).filter(Boolean);
  console.log(`Executing ${statements.length} statements...`);
  for (let i = 0; i < statements.length; i++) {
    await pool.query(statements[i]);
    console.log(`  Statement ${i + 1}/${statements.length} OK`);
  }
  console.log('Migration completed successfully!');
} catch (e) {
  console.error('Migration failed:', e.message);
  process.exit(1);
} finally {
  await pool.end();
}
