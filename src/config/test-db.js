import { Pool } from 'pg';

const pool = new Pool({
  user: 'postgres',
  host: 'japri.dnstech.co.id',
  database: 'cms-db',
  password: 's3cUr3P&@C3m3S#',
  port: 31400,
  ssl: false, // set true jika server butuh SSL
  connectionTimeoutMillis: 10000,
});

pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('DB Error:', err);
  } else {
    console.log('DB Time:', res.rows[0]);
  }
  pool.end();
});
