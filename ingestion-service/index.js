require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const IORedis = require('ioredis');

const app = express();
app.use(bodyParser.json());

const redis = new IORedis(process.env.REDIS_URL);

app.post('/event', async (req, res) => {
  try {
    const { site_id, event_type, path, user_id, timestamp } = req.body || {};
    if (!site_id || !event_type || !timestamp) {
      return res.status(400).json({ error: 'site_id, event_type and timestamp required' });
    }

    const event = {
      site_id,
      event_type,
      path: path || null,
      user_id: user_id || null,
      timestamp
    };

    // push to Redis list (fast) - do NOT await heavy ops
    await redis.rpush('analytics:queue', JSON.stringify(event));

    // immediate response
    return res.status(200).json({ status: 'accepted' });
  } catch (err) {
    console.error('ingestion error', err);
    return res.status(500).json({ error: 'internal_error' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, ()=> console.log(`ingestion service listening on ${port}`));
