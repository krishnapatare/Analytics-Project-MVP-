require('dotenv').config();
const express = require('express');
const { Client } = require('pg');

const app = express();
const pg = new Client({ connectionString: process.env.PG_CONN });

(async ()=>{
  await pg.connect();
  console.log('Reporting connected to Postgres');
})().catch(err => {
  console.error('Reporting DB connect error', err);
  process.exit(1);
});

app.get('/stats', async (req, res) => {
  const site_id = req.query.site_id;
  const date = req.query.date; // YYYY-MM-DD
  if (!site_id) return res.status(400).json({ error: 'site_id required' });

  const dt = date || new Date().toISOString().slice(0,10);

  try {
    const totalQ = `SELECT COUNT(*)::int as total_views FROM events WHERE site_id=$1 AND occurred_at::date = $2`;
    const uniqueQ = `SELECT COUNT(DISTINCT user_id)::int as unique_users FROM events WHERE site_id=$1 AND occurred_at::date = $2`;
    const topPathsQ = `
      SELECT COALESCE(path, '/') as path, COUNT(*)::int as views
      FROM events
      WHERE site_id=$1 AND occurred_at::date = $2
      GROUP BY path
      ORDER BY views DESC
      LIMIT 10
    `;

    const [totalRes, uniqueRes, topRes] = await Promise.all([
      pg.query(totalQ, [site_id, dt]),
      pg.query(uniqueQ, [site_id, dt]),
      pg.query(topPathsQ, [site_id, dt])
    ]);

    return res.json({
      site_id,
      date: dt,
      total_views: totalRes.rows[0].total_views,
      unique_users: uniqueRes.rows[0].unique_users,
      top_paths: topRes.rows.map(r => ({ path: r.path, views: r.views }))
    });
  } catch (err) {
    console.error('reporting error', err);
    return res.status(500).json({ error: 'internal' });
  }
});

const port = process.env.PORT || 4000;
app.listen(port, ()=> console.log(`reporting service listening on ${port}`));
