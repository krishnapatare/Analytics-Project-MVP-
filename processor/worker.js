require('dotenv').config();
const IORedis = require('ioredis');
const { Client } = require('pg');

const redis = new IORedis(process.env.REDIS_URL);
const pg = new Client({ connectionString: process.env.PG_CONN });
const BATCH_SIZE = parseInt(process.env.BATCH_SIZE || '50', 10);
const BATCH_WAIT_MS = parseInt(process.env.BATCH_WAIT_MS || '2000', 10);

(async ()=>{
  await pg.connect();
  console.log('Processor connected to Postgres');

  while(true){
    try{
      // BLPOP with timeout 1 second to let us batch
      const batch = [];
      // first blocking pop - wait for one item
      const res = await redis.brpop('analytics:queue', 5); // 5 sec timeout
      if (!res) {
        // nothing, continue loop
        continue;
      }
      batch.push(JSON.parse(res[1]));

      // try to drain up to BATCH_SIZE-1 items without blocking
      for (let i=1; i < BATCH_SIZE; i++){
        const item = await redis.rpop('analytics:queue'); // non-blocking
        if (!item) break;
        batch.push(JSON.parse(item));
      }

      // If batch small, optionally wait a bit to accumulate
      if (batch.length < BATCH_SIZE) {
        await new Promise(r => setTimeout(r, BATCH_WAIT_MS));
        // drain again
        for (let i=batch.length; i < BATCH_SIZE; i++){
          const item = await redis.rpop('analytics:queue');
          if (!item) break;
          batch.push(JSON.parse(item));
        }
      }

      // prepare bulk insert
      const values = [];
      const placeholders = [];
      batch.forEach((ev, idx) => {
        const base = idx * 5;
        placeholders.push(`($${base+1}, $${base+2}, $${base+3}, $${base+4}, $${base+5})`);
        values.push(ev.site_id, ev.event_type, ev.path || null, ev.user_id || null, ev.timestamp);
      });

      if (values.length > 0) {
        const insertQuery = `
          INSERT INTO events (site_id, event_type, path, user_id, occurred_at)
          VALUES ${placeholders.join(',')}
        `;
        await pg.query(insertQuery, values);
        console.log(`Inserted batch of ${batch.length} events`);
      }
    }catch(err){
      console.error('Worker error', err);
      // small delay before retry
      await new Promise(r => setTimeout(r, 1000));
    }
  }

})().catch(err => {
  console.error('Fatal worker error', err);
  process.exit(1);
});
