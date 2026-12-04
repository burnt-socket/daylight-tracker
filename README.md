# Daylight Tracker

Shows your location's sunrise, sunset, and daylight duration for today, plus a 12-month daylight curve (6 months past + 6 months forecast). Works offline after first load — installable as a PWA on mobile and desktop.

Live: https://daylight-tracker-pi.vercel.app

---

## Required tools

| Tool       | Version | Install                     |
|------------|---------|-----------------------------|
| Node.js    | 20+     | https://nodejs.org or `nvm` |
| npm        | 10+     | bundled with Node.js        |
| Git        | any     | `sudo apt install git`      |
| GitHub CLI | any     | `sudo apt install gh`       |
| Vercel CLI | any     | `npm i -g vercel`           |

No API keys required. The app uses [Open-Meteo](https://open-meteo.com) (free, no auth) for weather data and proxies [Nominatim](https://nominatim.openstreetmap.org) reverse geocoding through a Vercel edge function so the public API is never called directly from users' browsers.

---

## External services

| Service                                               | Purpose                                                          | Auth                      |
|-------------------------------------------------------|------------------------------------------------------------------|---------------------------|
| [Open-Meteo](https://open-meteo.com)                  | Sunrise/sunset data, city search                                 | None                      |
| [Nominatim](https://nominatim.openstreetmap.org)      | Reverse geocoding (coords → city name) — called server-side only | None                      |
| [OpenStreetMap tiles](https://tile.openstreetmap.org) | Map picker background (attribution shown)                        | None                      |
| [GitHub](https://github.com)                          | Source control, CI via GitHub Actions                            | SSH key or token          |
| [Vercel](https://vercel.com)                          | Hosting, edge functions, production deploys                      | Account + project secrets |

Vercel secrets required in the GitHub repository (`Settings → Secrets → Actions`):

```
VERCEL_TOKEN       # from vercel.com → Account Settings → Tokens
VERCEL_ORG_ID      # from .vercel/project.json after first `vercel link`
VERCEL_PROJECT_ID  # from .vercel/project.json after first `vercel link`
```

---

## Local development

```bash
# Clone and install
git clone https://github.com/burnt-socket/daylight-tracker.git
cd daylight-tracker
npm install
```

### Dev server

There are two ways to run locally depending on what you're working on:

**Frontend only** (chart, panel, city search, theme):
```bash
npm run dev        # Vite dev server at http://localhost:5173
```

**Full stack including the reverse-geocode edge function** (needed when testing geolocation → city name):
```bash
vercel dev         # Runs Vite + edge functions together at http://localhost:3000
```

`vercel dev` requires a one-time `vercel link` to associate the local repo with your Vercel project.

### Environment variables

Copy `.env.example` to `.env.local` and adjust as needed:

```
VITE_APP_NAME=DaylightTracker
VITE_NOMINATIM_USER_AGENT=daylight-tracker/1.0
```

No values are required to run the app locally — defaults work out of the box.

### Available commands

```bash
npm run dev            # Vite dev server with hot reload (frontend only)
npm run build          # Type-check + production build → dist/
npm run preview        # Serve the production build locally
npm run lint           # ESLint (zero warnings required)
npm run typecheck      # tsc --noEmit
npm run test           # Vitest in watch mode
npm run test:ci        # Vitest single run (used in CI)
npm run test:coverage  # Coverage report (target: >80% on src/utils/)
```

Run this before every commit:

```bash
npm run lint && npm run typecheck && npm run test:ci
```

---

## Testing

Tests live alongside source files (e.g. `daylight.test.ts` next to `daylight.ts`).

### Run the suite

```bash
npm run test:ci        # single run, exit code 0 = all pass
npm run test           # watch mode — reruns on file save
npm run test:coverage  # generates coverage/index.html
```

### What is tested

| File                              | Tests | What they cover                                                                                                           |
|-----------------------------------|-------|---------------------------------------------------------------------------------------------------------------------------|
| `src/utils/daylight.test.ts`      | 40    | `calcDurationMinutes`, `formatDuration(Diff)`, `formatDelta`, `minutesToHours`, solstices/equinoxes, `getMonthStartTicks` |
| `src/utils/format.test.ts`        | 21    | European dates (`d.M.yyyy`), date ranges, `formatClockAtOffset`, `formatDaysUntil`                                        |
| `src/utils/solar.test.ts`         | 20    | Solar position, day length per sun altitude, twilight event times, polar day/night, pole and leap-day edges               |
| `src/utils/chartData.test.ts`     | 13    | Chart rows: API daylight + stacked twilight bands, 24 h cap, compare-city join by date                                    |
| `src/utils/features.test.ts`      | 7     | Feature flag defaults and persisted-state merging                                                                         |
| `src/utils/mirror.test.ts`        | 15    | Nearest solstice, same-daylight mirror date, range shifting, leap day                                                     |
| `src/utils/polar.test.ts`         | 13    | Polar night / midnight sun detection, end date and full period bounds (Tromsø, Antarctica, North Pole)                    |
| `src/utils/share.test.ts`         | 18    | Share link build/parse round-trip incl. comparison city, rounding, escaping, range checks, param stripping                |
| `src/utils/stats.test.ts`         | 9     | Upcoming solstices/equinoxes, longest/shortest day per hemisphere, polar periods, equator tie                             |
| `src/utils/notify.test.ts`        | 11    | Next sunrise/sunset scheduling (both hemispheres, New Year, polar), notification text/tag                                 |
| `src/utils/browserNotify.test.ts` | 8     | Permission helpers, service-worker vs constructor notifications (mocked globals)                                          |
| `src/utils/location.test.ts`      | 13    | `locationKey` (rounding, sign, −0), favorites list add/dedupe/limit/remove, `formatCoords`                                |
| `src/utils/geocoding.test.ts`     | 12    | `searchCities`, `reverseGeocode` (mocked axios; town/village/municipality fallbacks, address-less sea response)           |

Tests use [Vitest](https://vitest.dev). No real API calls are made — the utility layer is pure functions with no network dependency.

### Coverage

```bash
npm run test:coverage
open coverage/index.html
```

The CI quality gate requires >80% statement coverage on `src/utils/`. Adding a new utility function without a test will fail CI.

### What is not tested yet

- Component smoke tests (`DaylightPanel`, `DaylightChart`) — these render Recharts which requires a DOM
- Hook tests (`useDaylightToday`, `useDaylightYear`) — need React Query + mocked `fetch`
- Edge function (`api/reverse-geocode.ts`) — requires a Vercel runtime mock or an integration test

---

## Publishing a new version

Deployment is fully automated via GitHub Actions. Every push to `main` triggers:

1. **CI** — lint, typecheck, tests
2. **Deploy Production** — Vercel build and deploy

```bash
# 1. Verify everything passes
npm run lint && npm run typecheck && npm run test:ci

# 2. Commit
git add <files>
git commit -m "feat|fix|chore: short description"

# 3. Push — triggers CI and production deploy automatically
git push origin main
```

Monitor the deploy:

```bash
gh run list --repo burnt-socket/daylight-tracker
gh run watch <run-id>
```

### Pull request flow

For larger changes, open a PR instead of pushing directly to `main`. A preview deploy is posted as a PR comment automatically.

```bash
git checkout -b feat/my-feature
# ... make changes ...
git push -u origin feat/my-feature
gh pr create --fill
```

Merging to `main` triggers production deploy.

---

## Project structure

```
api/
  reverse-geocode.ts        # Vercel edge function — proxies Nominatim, cached 24 h at CDN
public/
  icon.svg                  # SVG favicon
  icon-192.png              # PWA icon 192×192
  icon-512.png              # PWA icon 512×512
  icon-maskable-192.png     # Maskable PWA icon 192×192
  icon-maskable-512.png     # Maskable PWA icon 512×512
  apple-touch-icon.png      # iOS home screen icon 180×180
  notification-click.js     # Imported into the service worker: notification click focuses the app
src/
  components/
    DaylightPanel/     # Today's sunrise/sunset card + civil dawn/dusk
    FavoriteToggle/    # Star button: save/unsave the current place
    FavoritesMenu/     # Header popover listing saved places
    ShareButton/       # Share link (incl. comparison city): native share sheet or copy to clipboard
    StatsPanel/        # Year at a glance: longest/shortest day, next equinox, yearly swing
    DaylightChart/     # 12-month area chart: twilight bands, compare line, same-daylight hover line, markers, details readout, legend
    CompareCard/       # Second city: picker (search + favorite chips + map) or today's figures vs main
    MapPicker/         # Map dialog (Leaflet + OSM tiles, lazy-loaded) with lat/lon inputs
    LocationSearch/    # City search with autocomplete
    SettingsMenu/      # Gear popover with feature on/off checkboxes
    ThemeToggle/       # Dark/light mode button
    ui/                # Skeleton, ErrorBoundary, StarIcon, SunTime, PolarNotice, shared icon-button class
  hooks/
    useGeolocation.ts      # Browser geolocation
    useDaylightToday.ts    # Today's data via React Query
    useDaylightYear.ts     # 12-month data via React Query
    useDismiss.ts          # Esc / outside-click close for popovers
    useCompare.ts          # Compare city store + its today/year queries (off when flag off)
    useOnline.ts           # Live navigator.onLine
    useSharedLocation.ts   # Applies share links (main + optional c-prefixed comparison city) on load
    useSunNotifications.ts # Timer for sunrise/sunset notifications while the app is open
  store/
    locationStore.ts   # Zustand: coordinates + city name (persisted)
    themeStore.ts      # Zustand: dark/light preference (persisted)
    settingsStore.ts   # Zustand: feature on/off flags (persisted)
    favoritesStore.ts  # Zustand: saved places, max 10 (persisted)
    compareStore.ts    # Zustand: comparison city (persisted)
  utils/
    daylight.ts        # Pure functions: duration, delta, formatting, astronomical events
    daylight.test.ts   # unit tests
    format.ts          # European date formatting (d.M.yyyy)
    features.ts        # Feature registry, default + merged flags
    solar.ts           # Local solar position: day length per sun altitude, twilight times
    chartData.ts       # Chart rows (daylight + stacked twilight bands)
    mirror.ts          # Same-daylight date: reflection across the nearest solstice
    location.ts        # Location identity key, favorites list operations, coordinate labels
    polar.ts           # Polar night / midnight sun detection and end date
    share.ts           # Share link build / parse / strip
    stats.ts           # Year stats: upcoming solstices/equinoxes, extremes, polar periods
    notify.ts          # Next sunrise/sunset event + notification text
    browserNotify.ts   # Notification permission + show via service worker or constructor
    geocoding.ts       # Open-Meteo city search + reverse geocoding via /api proxy
  types/index.ts
  App.tsx
  main.tsx
```

---

## PWA / Offline

After the first load, the app works fully offline — all static assets are precached by the Workbox service worker generated by `vite-plugin-pwa`. Open-Meteo API responses are cached at the service worker layer with these TTLs:

| Endpoint                         | Strategy                  | TTL      |
|----------------------------------|---------------------------|----------|
| Open-Meteo forecast              | NetworkFirst              | 10 min   |
| Open-Meteo archive               | StaleWhileRevalidate      | 1 hour   |
| Open-Meteo geocoding             | StaleWhileRevalidate      | 24 hours |
| OpenStreetMap tiles (map picker) | CacheFirst, max 200 tiles | 7 days   |

`/api/reverse-geocode` is not service-worker-cached (no offline fallback for a fresh
reverse-geocode lookup), but the edge function sets `Cache-Control: s-maxage=86400` so
Vercel's CDN serves repeated coordinate lookups without hitting Nominatim again.

On Chrome/Edge the browser will offer an install prompt. On iOS, use **Share → Add to Home Screen**.
