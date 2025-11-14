# Analytics Project (MVP)
Stack: Node.js (Express), Redis (queue), Postgres (DB), Docker Compose

## Start services
1. Start Redis + Postgres:
   docker-compose up -d

2. Run DB migrations:
   psql -h localhost -U analytics -d analytics -f sql/schema.sql
   (password: analyticspass)

3. Start ingestion:
   cd ingestion-service
   npm start

4. Start processor:
   cd processor
   npm start

5. Start reporting:
   cd reporting-service
   npm start

## API Examples
Ingest event:
curl -X POST http://localhost:3000/event \
 -H "Content-Type: application/json" \
 -d '{"site_id":"site-abc-123","event_type":"page_view","path":"/pricing","user_id":"user-xyz-789","timestamp":"2025-11-12T19:30:01Z"}'

Get stats:
curl "http://localhost:4000/stats?site_id=site-abc-123&date=2025-11-12"

## Notes
- Ingestion pushes events into Redis quickly.
- Processor batches and inserts into Postgres.
- Reporting aggregates using SQL.
