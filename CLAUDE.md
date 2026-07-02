# Daylight Tracker

React PWA showing a location's sunrise/sunset, daylight duration, and a 12-month
daylight curve. See [README.md](README.md) for setup, commands, and project structure.

---

## Tech Stack

- React 19 + Vite, TypeScript strict (`noUncheckedIndexedAccess: true`)
- Tailwind CSS v4 (CSS-based config via `@import "tailwindcss"` — no `tailwind.config.ts`)
- Recharts (chart), React Query (async state), Zustand (persisted global state), date-fns, axios
- vite-plugin-pwa + Workbox (`generateSW`, `registerType: 'autoUpdate'`)
- Open-Meteo (forecast/archive/geocoding) + Nominatim (reverse geocoding, proxied — see below)
- Vercel (hosting + edge functions)

---

## API Endpoints

### Open-Meteo — today's sunrise/sunset
```
GET https://api.open-meteo.com/v1/forecast
  ?latitude={lat}&longitude={lon}
  &daily=sunrise,sunset
  &timezone=auto
  &forecast_days=2
```
Returns today + tomorrow; use index 0 for today.

### Open-Meteo — 12-month chart data (two requests in parallel)

The archive API only serves historical data up to today — future dates return a 400 error.
Future months are proxied from the previous year's archive (day length is stable year-to-year),
with dates shifted forward by one year in the UI.

**Request 1 — past 6 months (real data):**
```
GET https://archive-api.open-meteo.com/v1/archive
  ?latitude={lat}&longitude={lon}
  &daily=sunrise,sunset
  &timezone=auto
  &start_date={today - 6 months}&end_date={today}
```

**Request 2 — future 6 months (proxied from last year):**
```
GET https://archive-api.open-meteo.com/v1/archive
  ?latitude={lat}&longitude={lon}
  &daily=sunrise,sunset
  &timezone=auto
  &start_date={tomorrow - 1 year}&end_date={today + 6 months - 1 year}
```
Dates from request 2 are shifted +1 year before display. Both requests run via `Promise.all`.

### Open-Meteo — geocoding (city search)
```
GET https://geocoding-api.open-meteo.com/v1/search
  ?name={query}&count=5&language=en&format=json
```

### Reverse geocoding (coords → city name)

The client calls the same-origin `/api/reverse-geocode` Vercel edge function
(`api/reverse-geocode.ts`), which proxies to Nominatim server-side with the required
`User-Agent` header and sets `Cache-Control: s-maxage=86400` so the CDN caches repeated
lookups. The browser never calls `nominatim.openstreetmap.org` directly.

---

## Implementation Notes

### 12-Month Daylight Curve
- X-axis: numeric month labels (1–12, no names); Y-axis: hours of daylight
- Vertical `ReferenceLine` at today separates past from forecast
- Vertical `ReferenceLine` markers for solstices (orange, Jun 21 + Dec 21) and equinoxes
  (green, Mar 20 + Sep 22), labelled and filtered to the visible date range only
- `getSolsticesAndEquinoxes(year)` in `src/utils/daylight.ts` returns fixed approximate
  dates; the chart queries currentYear-1/currentYear/currentYear+1 and filters to range

### Build Date Footer
- `vite.config.ts` injects `__BUILD_DATE__` via Vite's `define`; declared in `vite-env.d.ts`
- Footer shows the build timestamp (`Built YYYY-MM-DD HH:MM UTC`), not the runtime clock

### PWA
- Build requires Node.js 20+ — Workbox's terser minifier needs the global `crypto` API
- Runtime caching strategies and icon list are in [README.md](README.md#pwa--offline)

### UI/UX
- No UI component library — custom components with Tailwind only
- Light mode: warm sunrise oranges/yellows; dark mode: deep navy/indigo
- Accessible: ARIA labels, keyboard navigation, WCAG AA color contrast

---

## State Management Patterns

- **Zustand** — persisted global state only: `{ lat, lon, cityName }` and `{ theme }`
- **React Query** — all async data fetching; cache today's data for 10 min, year data for 1 hour
- Keep component state local unless it needs to survive navigation or be shared

---

## Testing Guidelines

- Every function added to `src/utils/` needs a Vitest unit test (coverage gate: >80%)
- Cover date edge cases (Dec 31, leap years) when touching daylight/date calculations
- Mock `fetch`/`axios` in tests — never hit real APIs in the test suite
- Test files live alongside source: `daylight.test.ts` next to `daylight.ts`

---

## Automated Workflow Requirements

Claude Code should:
1. Create feature branches per major feature (e.g. `feat/geolocation`, `feat/chart`)
2. Make atomic commits with conventional messages after each logical unit
3. Run `npm run lint && npm run typecheck && npm run test:ci` before every commit — fix all errors first
4. For larger changes, open a PR (`gh pr create`); small changes may push directly to `main`
5. PR description should summarize changes and link related issues

---

## Quality Gates (must pass before merging)

- Zero TypeScript errors (`tsc --noEmit` clean)
- ESLint: zero warnings
- Vitest coverage >80% on `src/utils/`
- Lighthouse: Performance >90, Accessibility >95
- Works offline after first load (PWA cache)

---

## Recommended Additional Features (not yet implemented)

- **Share button**: `/?lat=60.17&lon=24.93` URL encoding
- **Notifications**: optional browser notification at sunrise/sunset
- **Multi-location compare**: pin up to 3 locations, overlay curves
- **Stats panel**: longest/shortest day, days until next solstice

---

## Package Management
- Always use `apt` or `apt-get` for installing packages
- Prefer `apt` over other package managers unless the project explicitly requires otherwise
- Use `snap` only as a last resort, if `apt` is not available
- If `apt` installation fails because a sudo password is required, stop and show the user the exact command(s) to run manually, then wait for confirmation before continuing
