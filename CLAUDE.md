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
  &past_days=1&forecast_days=1
```
Returns yesterday + today; index 1 is today, index 0 feeds the "vs yesterday" delta.
Top-level `utc_offset_seconds` (location's offset) is kept as `DaylightToday.utcOffsetSeconds`.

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

### Polar Night / Midnight Sun
- Open-Meteo has no flag: polar night = sunrise and sunset both `T00:00` on the same day (0 s),
  midnight sun = `T00:00` → next day `T00:00` (86400 s). Detect via duration:
  `getPolarState(durationMinutes)` in `src/utils/polar.ts`.
- Cards show `—` (screen readers: "none") for sunrise/sunset via `ui/SunTime.tsx`, plus a
  `ui/PolarNotice.tsx` pill: "Polar night · sun returns 15.1.2027" / "Midnight sun · first sunset …".
- End date from `polarPeriodEnd()` (local solar calc, scans ≤ 366 days); matches the Open-Meteo
  archive's end dates for Tromsø exactly.

### Sunrise / Sunset Notifications
- Only while the app is open (tab, background tab or installed PWA window): no push server, and
  browsers can't schedule notifications for closed pages. The settings hint says so.
- `src/utils/notify.ts`: `nextSunEvent(now, lat, lon, utcOffset)` from the local solar calc
  (looks −1…+3 local days; `null` in polar night/day) and `sunNotification` (title/body/tag in the
  location's clock time). Tag `daylight-<type>-<date>` makes several open tabs show one notification.
- `useSunNotifications` (App): one `setTimeout` to the next event, capped at 6 h and re-planned on
  `visibilitychange`; notifications more than 10 min late (sleep) are skipped.
- `src/utils/browserNotify.ts`: permission helpers; `showNotification` uses the active service
  worker registration (required on Android Chrome) else `new Notification`. `public/
  notification-click.js` is pulled into the Workbox SW via `importScripts` → click focuses/opens.
- Settings checkbox requests permission on tick; denied → stays off with a "Blocked" note;
  no API (iOS Safari tab) → disabled, "Not supported".
- Testing tip: Playwright `page.clock.runFor()` drives the timer chain; stub
  `navigator.serviceWorker` so the async registration lookup doesn't skew fake-clock timestamps.

### Year at a Glance (stats panel)
- `src/utils/stats.ts` `yearStats(today, lat)`: upcoming June/December solstice day lengths from
  the local solar calc (offline, no year data needed) → longest/shortest (June wins an equator
  tie), next equinox, yearly swing. `today` is the location-local date from the forecast API.
- Polar extremes report the whole period via `polarPeriodBounds` (scan ≤ 366 days each way) and
  `startsIn` (< 0 = under way → "now"). Cross-year ranges show both years (`formatDateRangeEu`).
- Values can differ by ~1 min from the API figures in the today card (calc vs API).

### Share Links
- Format `/?lat=60.17&lon=24.94&name=Helsinki&country=Finland` (`src/utils/share.ts`); coordinates
  rounded to 2 decimals (~1 km) so geolocated users don't leak an exact spot. Name is optional.
- Comparison city uses the same fields with a `c` prefix (`clat`, `clon`, `cname`, `ccountry`).
  Shared only while the compare flag is on and a city is set; an invalid/partial `c…` part is
  dropped without affecting the main city. Opening such a link turns the compare flag on.
- `ShareButton` (today card header): `navigator.share` where available (cancel = AbortError,
  ignored), else clipboard → "Link copied"; if both fail it shows the link to copy by hand.
  Polar days share "Polar night in X today".
- `useSharedLocation` (App): on load applies the link as the main location (persisted), then
  `history.replaceState` strips share params (both prefixes) — also invalid ones. Lat/lon-only links are set at
  once with a coordinate name (so geolocation can't win the race) and renamed via reverse geocode.

### Chart Details Readout
- No floating tooltip — it covered the curve once twilight/compare/mirror rows were added.
  `ChartReadout` sits under the plot in fixed lines (date + daylight / twilight / compare +
  same-daylight), showing the hovered day or **today** when idle, so its height doesn't jump.
- Recharts `<Tooltip content={() => null}>` stays only for the cursor line and active dots.
- Selection: `onMouseMove` (mouse, touch drag, keyboard via `accessibilityLayer`), `onClick`
  (tap). Chromium fires `mouseleave` right after a tap, so `onMouseLeave` is ignored when the
  last pointer was touch (tracked via `onPointerDown/Move` on a wrapper div).
- Readout is `aria-live="polite"` so keyboard/screen-reader users hear the selected day.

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

- **Zustand** — persisted global state only. Current stores: `location` (`{ lat, lon, cityName, country }`),
  `theme`, `settings` (feature flags), `favorites`, `compare`.
  New stores get their own file in `src/store/` and a `daylight-*` localStorage key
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

- Zero TypeScript errors (`npm run typecheck` clean — checks both `tsconfig.app.json` and `tsconfig.node.json`; plain `tsc --noEmit` on the root config checks nothing)
- ESLint: zero warnings
- Vitest coverage >80% on `src/utils/`
- Lighthouse: Performance >90, Accessibility >95
- Works offline after first load (PWA cache)

---

## Feature Roadmap (planned — implement in phase order)

One branch + PR per phase: `burntsocket/feat/<short-desc>`. Phase 2 (toggles) comes early so every
later feature is gated behind a flag from day one. Update README (structure, test table, PWA
table) and this file as each phase lands; mark the phase ✅ here when merged.

| Phase | Feature                  | Branch                           | New deps                    |
|-------|--------------------------|----------------------------------|-----------------------------|
| 1 ✅  | European date format     | `burntsocket/feat/eu-dates`      | none                        |
| 2 ✅  | Feature toggles          | `burntsocket/feat/feature-flags` | none                        |
| 3 ✅  | Twilight overlay         | `burntsocket/feat/twilight`      | none                        |
| 4 ✅  | Mirror day on hover      | `burntsocket/feat/mirror-hover`  | none                        |
| 5 ✅  | Favorite places          | `burntsocket/feat/favorites`     | none                        |
| 6 ✅  | Compare with other city  | `burntsocket/feat/compare`       | none                        |
| 7 ✅  | Pick location from map   | `burntsocket/feat/map-picker`    | leaflet, react-leaflet      |

### Cross-cutting rules
- Chart logic moves out of `DaylightChart/index.tsx` into pure, tested utils
  (`src/utils/chartData.ts`, `solar.ts`, `mirror.ts`); the component only composes.
- **Recharts 2 gotcha**: it only recognises its own element types as *direct* children of a chart.
  Custom wrapper components around `<Area>`/`<ReferenceLine>` won't render — use helper
  *functions* that return element arrays (`{renderTwilightAreas(...)}`), not `<TwilightAreas/>`.
- A feature switched off must cost nothing: no rendering, no queries (`enabled: false`).
- `LocationSearch` gains `placeholder` / `ariaLabel` props so it can be reused for compare.
- All picking flows (search, favorites, map) take a `target: 'main' | 'compare'`.

### Phase 1 — European date format (`d.M.yyyy`, e.g. `20.12.2026`, `4.12.2026`)
- `src/utils/format.ts`: `formatDateEu(iso)` → `4.12.2026`, `formatDayMonthEu(iso)` → `4.12.`,
  `formatWeekdayDateEu(iso)` → `Friday 4.12.2026`. One `EU_DATE` pattern constant so leading
  zeros (`dd.MM.yyyy`) are a one-line change.
- Apply to: panel header (was `EEEE, MMMM d, yyyy`), chart tooltip (was `MMM d`), season marker
  labels (`Mar Eq` → `Eq 20.3.`, `Jun Sol` → `Sol 21.6.`), footer (`Built 4.12.2026 10:00 UTC`).
- Times stay 24 h `HH:mm`. X-axis month numbers unchanged.
- Tests: single-digit day/month, Dec 31, Feb 29 (leap), invalid input.

### Phase 2 — Feature toggles
- `src/utils/features.ts`: `FEATURES` registry (`key`, `label`, `defaultOn`); `FeatureKey` is derived
  from it. **Each later phase appends its own entry** — the menu lists only registered features,
  so no checkbox appears before its feature exists.
- `src/store/settingsStore.ts` (key `daylight-settings`): `features`, `setFeature(key, on)`, plus
  `useFeature(key)` hook. `persist` `merge` runs `mergeFeatureFlags` on every load, so flags added
  later fall back to their defaults and removed ones are dropped.

Planned registry entries (✅ = registered):

| `FeatureKey`    | Label in UI                       | Default |
|-----------------|-----------------------------------|---------|
| `twilight`      | Twilight bands ✅                 | on      |
| `mirrorHover`   | Same-daylight day on hover ✅     | on      |
| `seasonMarkers` | Solstice & equinox markers ✅     | on      |
| `favorites`     | Favorite places ✅                | on      |
| `compare`       | Compare with another city ✅      | off     |
| `mapPicker`     | Choose location from map ✅       | on      |
| `share`         | Share button ✅                   | on      |
| `stats`         | Year at a glance ✅               | on      |
| `notifications` | Sunrise & sunset notifications ✅ | off     |

- `src/components/SettingsMenu/`: gear button (`aria-expanded`, `aria-controls`) opening a popover
  with a `<fieldset><legend>Features</legend>` of native checkboxes. Esc / outside click closes
  (shared `src/hooks/useDismiss.ts` — reuse for the favorites menu), Esc returns focus to the button.
- Header is `flex-wrap`: controls drop to a right-aligned second row on narrow screens.
- Existing solstice/equinox markers move behind `seasonMarkers`.

### Phase 3 — Twilight overlay
- Open-Meteo daily has no twilight variables → compute locally (no extra requests, works offline).
- `src/utils/solar.ts` (NOAA low-precision algorithm, ±1–2 min):
  `solarDeclination(date)`, `equationOfTime(date)`,
  `dayLengthMinutes(date, lat, altitudeDeg)` → 0 if the sun never reaches the altitude,
  1440 if it never drops below it (polar day / white nights),
  `eventTimesUtc(date, lat, lon, altitudeDeg)` → `{ rise: Date | null, set: Date | null }`.
- Altitudes: sunrise/sunset −0.833°, civil −6°, nautical −12°, astronomical −18°.
- Chart: stacked `<Area stackId="sky">` bands on top of the API daylight value:
  daylight → +civil → +nautical → +astronomical, indigo shades with falling opacity; Y domain
  fixed `[0, 24]` while bands are shown. Band height = `len(alt) − len(next higher alt)` from the
  local calc, so mixing API daylight + calc twilight stays consistent.
- Details readout (`DaylightChart/ChartReadout.tsx`, replaced the floating tooltip): daylight +
  cumulative "with twilight: civil / nautical / astronomical" totals; HTML legend
  (`ChartLegend.tsx`); colours in `chartTheme.ts`.
- Band tops are clamped to `[daylight, 1440]`; Y axis `[0, 24]` with `allowDataOverflow` hides
  rounding spill. Chart areas have animation off (stacked areas animate out of sync).
- Panel: civil dawn / civil dusk times (`—` when not occurring). Needs location's UTC offset →
  add `utcOffsetSeconds` (Open-Meteo `utc_offset_seconds`) to `DaylightToday`; format via
  offset like `parseAsUtc`, never the browser timezone.
- Tests: equator ≈ 12 h, Helsinki Jun 21 (astronomical night absent → 1440), Tromsø Dec 21
  (polar night: daylight 0, civil > 0), Dec 31 → Jan 1, Feb 29, sunrise cross-check against
  a recorded Open-Meteo value within ±3 min.

### Phase 4 — Mirror day on hover
- Purpose: show the other date with the *same* day length ("when is daylight equally long?").
  Day length is symmetric around the solstices, so: hovered date `D`, nearest solstice `S`
  (Jun 21 / Dec 21, also previous/next year); mirror `M = S + (S − D)`. E.g. hover 1.2. → line at
  ~9.11.; hover 1.5. → ~11.8. The mirror lands on the other side of the equinox. Tie → later solstice.
- If `M` falls outside the chart range, shift ±1 year (day length repeats yearly).
- `src/utils/mirror.ts`: `getMirrorDate(date, rangeStart, rangeEnd): string | null`.
- Chart keeps `hoveredDate` in local state via `onMouseMove` (`activeLabel`) / `onMouseLeave`;
  renders a dashed violet `ReferenceLine` at `M` with label `d.M.`. The readout adds the
  mirror date + hours. Enable Recharts `accessibilityLayer` so arrow keys drive the same state.
- Implemented: `nearestSolstice` + `getMirrorDate` reuse `getSolsticesAndEquinoxes` dates; line label
  flips to the left side in the last 15 % of the range; chart rows are `useMemo`'d since hover
  re-renders the chart.
- Tests: solstice itself (mirror = self), equinox ↔ other equinox, Dec 31, leap year,
  out-of-range wrap; mirrored day length within a few minutes of the hovered one.

### Phase 5 — Favorite places
- `src/store/favoritesStore.ts` (key `daylight-favorites`): `favorites: Location[]`, `add`, `remove`,
  max 10. Dedupe via `locationKey(loc)` (lat/lon rounded to 2 decimals) in `src/utils/location.ts`.
- Star toggle in `DaylightPanel` header (`aria-pressed`, label "Add Helsinki to favorites").
- `src/components/FavoritesMenu/`: header menu button → list; selecting sets the main location,
  per-row remove button; when `compare` is on, each row also has a "Compare" action.
- Pure list ops (`addFavorite`, `removeFavorite`, `isFavorite`, `MAX_FAVORITES`) live in
  `src/utils/location.ts`; the store only wraps them. `FavoriteToggle` disables at the limit.
- Removing a row moves focus to the first remaining button (otherwise it drops to `<body>`).
- Header icon buttons share `ICON_BUTTON_CLASS` (`src/components/ui/iconButton.ts`).
- Tests: `locationKey` rounding/negatives/−0, add/dedupe/limit/remove.

### Phase 6 — Compare with another city
- `src/store/compareStore.ts` (key `daylight-compare`): `compareLocation: Location | null`.
- Data: reuse `useDaylightYear` / `useDaylightToday` with compare coords (query keys already
  include coords, so caching is free); `enabled` only when flag on and location set.
- `src/utils/chartData.ts`: `mergeSeries(main, compare)` → `{ date, hours, compareHours? }[]`,
  joined by local date (zones may differ by a day at the edges → leave gaps, not zeros).
- Chart: compare series as a `<Line>` (no fill, sky/teal, passes contrast in both themes) with a
  legend naming both cities. Twilight bands and mirror line stay main-location only.
- `src/components/CompareCard/`: below the main panel — picker (search / favorites / map) when
  empty; otherwise city, sunrise, sunset, duration, difference vs main ("+2h 13m vs Helsinki"),
  swap and close buttons.
- Implemented: `addCompareSeries` (instead of `mergeSeries`) in `chartData.ts`; compare series is an
  unfilled `<Area>` (AreaChart ignores `<Line>`); `useCompare` hook bundles store + both queries;
  "Change" clears the city back to the picker (search + favorite chips); turning the flag off hides
  the card and line. Legend is now generic `ChartLegend.tsx`. Light teal is `#0f766e` (AA on white).
- Tests: `addCompareSeries` (join, gaps, out-of-range, real zero, empty), `formatDurationDiff`.

### Phase 7 — Choose location from map
- **New deps — ask the user to run**: `npm install leaflet react-leaflet` and
  `npm install -D @types/leaflet` (react-leaflet v5 supports React 19).
- `src/components/MapPicker/` loaded via `React.lazy` + `Suspense` so Leaflet (+ its CSS) stays
  out of the main bundle (Lighthouse Performance > 90).
- Native `<dialog>` + `showModal()` (focus trap, Esc). Centred on current location; click places a
  `CircleMarker` (avoids Leaflet's broken default marker image paths under Vite); "Use this
  location" → `reverseGeocode` → `onSelect(target)`. Lat/lon number inputs as keyboard fallback.
- Tiles: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, attribution "© OpenStreetMap
  contributors" required. OSM tile policy: no bulk prefetch — Workbox `CacheFirst`,
  `maxEntries: 200`, 7 days. Offline: show "Map needs a connection" instead of blank tiles.
  Dark mode: CSS filter on the tile pane.
- `reverseGeocode` fallback when no city (sea, wilderness): coordinate label `60.17°N 24.94°E`
  via `formatCoords()` in `src/utils/location.ts` instead of `Unknown`.
- Implemented: `MapPicker/index.tsx` (button + `<dialog>`, main bundle) lazy-loads `MapView.tsx`
  (Leaflet + CSS, own ~46 kB gzip chunk). `TileLayer crossOrigin="anonymous"` so tile responses are
  CORS (status 200), not opaque — opaque responses would inflate cache quota. `reverseGeocode`
  tolerates Nominatim's address-less `{ "error": … }`; if the proxy fails the dialog still selects
  the point, named by coordinates. Header search shrinks to `w-36` below `sm` so five controls fit
  at 360 px. Compare card gets a "Pick on map" text button.
- Dev note: plain `npm run dev` serves `/api/reverse-geocode` as the `.ts` source (Vite error
  overlay) — use `vercel dev`, or mock the route in Playwright checks.

### Backlog (unplanned)
- **Push notifications when the app is closed**: needs Web Push — VAPID keys, a subscription
  store (no DB today) and a scheduled sender (e.g. Vercel cron). Current alerts only run while open.
- `solar.ts` could replace both archive requests entirely (fully offline curve) — revisit after Phase 3

---

## Package Management
- Always use `apt` or `apt-get` for installing packages
- Prefer `apt` over other package managers unless the project explicitly requires otherwise
- Use `snap` only as a last resort, if `apt` is not available
- If `apt` installation fails because a sudo password is required, stop and show the user the exact command(s) to run manually, then wait for confirmation before continuing
