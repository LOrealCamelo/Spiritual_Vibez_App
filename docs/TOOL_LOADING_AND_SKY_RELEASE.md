# Connected tools and sky update

This review branch fixes frontend loading and selected tool screens. It does not
change account storage, payment verification, database migrations, homepage
artwork, the mobile portal, app icons, navigation destinations, or production
hosting settings. No deployment is part of this pull request.

## Changes

- Independent tools no longer refuse to run because a Tarot startup request
  failed. GET requests retry once for network/timeout or HTTP 502/503/504 failures.
  POST requests and membership authorization failures are never retried.
- Birthplace-directory failures offer an explicit retry using Search cities.
  Natal Moon text explains the birth moment and historical time-zone conversion.
- Cosmos shows today's date, current Moon phase and sign, and ten planetary
  placements. Personal horoscope, personal sign and zodiac-system selectors are
  removed from this screen. Monthly Moon browsing remains optional, preserves
  its open state, and cannot replace today's sky with a historical date.
  Native Cosmos mirrors the current-sky presentation.
- Love discovery uses a typed town/city search with disambiguated GeoNames
  matches and optional dates. There is no activity-category dropdown. A single
  bounded Overpass request searches the existing activity groups. Event date
  bounds use the selected city's timezone, including daylight-saving time.
  Existing category API clients remain compatible; caches distinguish dates.
- Rituals Around the World supports typed, accent-insensitive country search
  alongside the existing A–Z directory and book/journal controls. Historical
  country articles remain unfinished and explicitly labeled as research.
- The 13-month calendar explains the custom March-equinox, thirteen 28-day
  months and intercalary days, with history and scientific context. It does not
  claim a universally used ancient calendar or synchronized menstrual cycles.
- Sound Frequencies gets an original purple-and-gold sanctuary illustration,
  scoped only to that page, plus frequency/listening explanations. Existing
  Play/Stop controls and comfortable-volume limits remain. Browser asset
  versions change so old cached scripts/styles can refresh after release.

## Local verification

- PASS: `npm run build` — Postgres-only Neon config; static frontend built;
  all 78 original Tarot card images included; no hosted deployment triggered.
- PASS: `npm test` — existing frontend suites plus bounded retry, authorization
  and no-duplicate-POST regression tests.
- PASS: `python -m pytest backend/tests -q` — 310 passed, 2 skipped. The two
  PostgreSQL opt-in checks require POSTGRES_TEST_URL; no production URL was used.
- PASS: connected Chromium checks for all 19 tools, six tabs, birth reports,
  Moon calendar, astrocartography, sharing, Journal, icons and homepage layouts.
- PASS: targeted recovery checks with deliberately failed Tarot and birthplace
  requests, country search, and Sound layout at 320/375/390/430/1440 widths.
- PASS: Love questionnaire/Journal, real typed city selection, broad date-query
  parameters and provider rendering at 320/375/390/430/1280/1440/1920 widths.
- PASS: membership signup/login, all three manual payment plans, verified owner
  approval, renewal, lifetime, gifts, private saves and logout.
- PASS: checkout provider fixtures, signed fulfillment and account binding.
  No live payment was made; Stripe remains absent from customer checkout.
- PASS: native TypeScript check and 43 Jest tests.

The membership browser test now waits for the verified lifetime UI update
before asserting that its payment form disappears. It retains the assertion.
GitHub Actions provide additional PostgreSQL, Firefox/WebKit and native builds.

## Release prerequisites and one coordinated deployment

Read-only inspection found the Render API healthy, while Netlify still published
commit `52ebc804b7db0565956433167432f4f3e2c43927` and had no custom domain configured.
The custom app domain returned HTTP 403 to this automated inspection, so its
current browser behavior could not be verified. Do not change DNS or the
separate root-domain landing page based on this probe.

1. Review the PR and all checks, then explicitly approve a release and merge.
2. Deploy that merged commit to Render once. Keep the existing Neon and payment
   configuration. No new database schema or paid storage is required here.
3. Once API health and authenticated tools work, build/publish the same main
   commit to Netlify once. Verify the frontend uses the intended API proxy.
4. Confirm the actual custom-domain routing and public-site access with the
   owner before making any domain or access-control changes. Verify the final
   `app.neurospicymystic.com` URL in a signed-in phone browser/Home Screen app.
5. Perform one real-owner-controlled PayPal subscription/cancellation check
   before promotion. No actual payment is authorized by this PR.

Scheduled events need the existing optional server-only TICKETMASTER_API_KEY.
Without it, mapped places and external search links work, but the page honestly
states that scheduled event listings are not connected. Coverage is limited;
OSM venues are not verified opening hours and no provider covers every local
class, rental or festival. Live event coverage still needs manual verification.
No production merge, build, DNS edit or deployment was performed for this review.
