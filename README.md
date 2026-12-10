# BostadsKoll – Swedish PropTech MVP

Next.js 15 + TypeScript + App Router. Swedish-first UI with a property-analysis flow, local-area POIs, police event context, lead capture, privacy policy and SEO guides.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. Import it in Vercel as a Next.js project.
3. Add environment variables from `.env.example`.
4. Deploy.

## Features implemented

- Address lookup through OpenStreetMap Nominatim on form submit (no public Nominatim autocomplete).
- Independent report APIs: address and price (`/api/analyze`), schools (`/api/analyze/schools`), nearby amenities (`/api/analyze/amenities`), police events (`/api/analyze/police`) and parcel data (`/api/analyze/parcel`).
- The four report domains load concurrently after geocoding; each section has its own skeleton, status, error state and retry action.
- Nearby amenities from Overpass: counts within 1,000 metres and nearest registered options within 5,000 metres (public transport, shops, healthcare, parks and recreation); schools and preschools are fetched independently.
- Municipality-level recent event notices from the Swedish Police API, clearly distinguished from address-level crime statistics.
- Price per square metre from user-entered asking price and floor area, compared with a configurable national reference value.
- GDPR consent checkbox and email webhook.
- `/integritetspolicy` privacy policy starter.
- `/guider` and three Swedish SEO articles with metadata, canonical URLs and Article JSON-LD.
- Sitemap and robots routes.
- 7-day Next.js data cache for geocoding and Overpass; 15-minute cache for police events.
- Per-IP rate limits for base analysis and each independent data endpoint, plus 5 email signups/minute.
- Security headers and `X-Powered-By` disabled.

## Environment variables

See `.env.example`.

`LEAD_WEBHOOK_URL` is required for email signups. The webhook receives JSON:
`email`, `gdprConsent`, `consentTextVersion`, `consentedAt`, `source`.

Configure Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) for rate limits shared across Vercel serverless instances. Without it, the limiter uses an in-memory development fallback and is not reliable across multiple instances.

## Important data and launch notes

### OpenStreetMap
- Nominatim public service is not suitable for autocomplete and has a strict 1 request/second application-wide limit. For commercial production, consider a paid geocoding provider or self-hosting.
- The app uses user-triggered address lookup, server-side requests, caching and an identifying User-Agent.
- Show OSM attribution. Check ODbL obligations and current usage policies before commercial use.
- Overpass is a community service, not an SLA-backed production API. For scale, use a commercial OSM provider or a maintained own instance.
- POI coverage depends on local mapping completeness; absence from OSM does not prove a service does not exist.

### Swedish Police API
- Events are municipality/county context, not precise incident locations. The API coordinates are approximate area-centre coordinates.
- Police API policy requires at least 10 seconds between requests, a descriptive User-Agent, HTTPS, and a maximum 60 calls/hour. The implementation caches successful upstream responses for 15 minutes and uses a shared 10-second request lock when Upstash Redis is configured. Without Redis, the lock is only per server process.
- Cite Polismyndigheten and link to the source documentation.

### National price comparison
The default `46,000 SEK/m²` is a configurable illustrative benchmark based on a Hemnet 2025 annual overview, not a live 2026 nationwide average. Update `NEXT_PUBLIC_NATIONAL_PRICE_PER_SQM`, `NATIONAL_PRICE_SOURCE`, and `NATIONAL_PRICE_SOURCE_URL` using the newest source and make the property type and time period explicit. A national average is only a rough reference, not a valuation.

### GDPR and privacy
The privacy page is a starter template, not legal advice. Before launch, replace the example company/contact details, document actual processors and retention, review international transfers, and put appropriate processor agreements in place. The email form requires explicit consent; provide an unsubscribe mechanism in actual email campaigns.

### Commercial readiness
This is an MVP. The price comparison is not an AVM, and amenity scores are transparent heuristic indicators, not objective quality/safety ratings. Review API terms, service limits, accessibility, monitoring, error handling and legal compliance before production.
