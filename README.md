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

## Open-data intelligence (branch: feature/bostadskoll-open-data)

A new Swedish-language report is available at `/rapport`. It adds a shared `DataSection<T>` contract with explicit statuses (`success`, `partial`, `no_data`, `unavailable`, `error`), sources, retrieval timestamp, geographic level, period, and error/note fields.

### Report API
- `POST /api/analyze/intelligence` – aggregate report
- `POST /api/analyze/market` – SCB market section
- `POST /api/analyze/education` – schools / Kolada
- `POST /api/analyze/safety` – Police / optional Brå dataset
- `POST /api/analyze/environment` – SMHI / optional SGU and MCF layers
- `POST /api/analyze/mobility` – OSM stops / optional Trafiklab
- `POST /api/analyze/building` – optional Boverket / radon integrations
- `POST /api/analyze/ownership-costs` – input-based price-per-m² calculation
- `POST /api/analyze/brf` – BRF annual-report upload requirement

All requests take `lat`, `lon`, and `municipality`; optional fields are `address`, `askingPrice`, and `areaSqm`. The aggregate endpoint runs provider groups concurrently. Individual section routes currently reuse the aggregate service, so they may perform more upstream work than strictly necessary; this is a follow-up optimization before high-volume production.

### SCB statistical-area matching (DeSO/RegSO 2025)

The address coordinates are matched against SCB's official DeSO 2025 and RegSO 2025 polygon boundaries through the SCB WFS service. The municipality code is resolved from the official SCB market-table metadata; the WFS query is restricted to that municipality. DeSO/RegSO codes are returned as geographic join keys for future area-level statistics. Boundary responses are server-side cached for 24 hours. These statistical areas are not guaranteed to match colloquial neighbourhood names, and the area match itself is not a demographic or safety score. See [the area-data implementation notes](docs/v2.7-scb-statistical-areas.md).

### Provider and data-quality policy
- **Market / transaction prices:** SCB PxWebApi v2 is queried automatically using table TAB1169 (sold permanent houses by municipality and property type). The adapter resolves the municipality code from SCB metadata and retrieves annual average purchase price and transaction count for the latest available years. This is a municipal mean for permanent houses, not apartment sales, individual deed records, or a street-level valuation. The source table documents its transaction-price filters and exclusions.
- **Education:** school locations and coordinates are now requested from Skolverket's official compact-school-units API within 5 km. The report requests published statistics for up to eight nearby units. Missing or suppressed values remain missing. Kolada municipality metadata is shown separately and is not described as school quality.
- **Crime:** Police event notices are not Brå crime statistics and are not address-level incidents. Brå explicitly states it has no public open-data API; its official statistics are published through downloadable tables (including Excel) and SCB-hosted tables. A live Brå data adapter is not claimed until a supported machine-readable delivery and its schema have been implemented. See https://bra.se/om-bra/om-webbplatsen/data-fran-bra.
- SMHI point forecast is live public data. SGU and MCF publish open geodata through map and OGC services; the current report still requires a verified layer/query before it can claim a location-specific geology or flood result.
- Radon inside a building requires a measurement. Regional radon maps must not be presented as an indoor test.
- Trafiklab requires an API key and a selected product endpoint. OSM stop locations are not departure boards or journey times.
- Boverket energy declaration access may require an authorized integration and a verified building identifier.
- BRF financial analysis requires the actual annual report; no balance sheet or debt ratio is fabricated.
- A missing response is never converted to zero. The report shows its source, geographic scope, timestamp and limitation.

The SCB and Skolverket integrations do not require environment variables. Optional provider URLs remain disabled until their exact schemas, spatial query semantics, licenses and authorization are verified. Boverket states that automated energy-declaration API access requires a company agreement; it cannot be enabled by guessing a public endpoint. The report is not a certified valuation, safety assessment, building inspection or investment recommendation.
