# B3 Homebroker Dashboard - Context Log

This is the central context log for developers maintaining the B3 Homebroker Dashboard. It documents structural updates, deployment parameters, API choices, and configuration paths.

## Project Metadata
- **Project Location:** `c:/Users/jairo/homelab/b3-homebroker`
- **Target Host:** Chernobyl Server (`192.168.0.104`)
- **Container Architecture:** FastAPI (backend) + React SPA (frontend served via Nginx) + SQLite DB (persistent volume)
- **Deployment Endpoint:** `http://192.168.0.104:<port>`

## Environment Variables
- `DATABASE_URL`: `sqlite:///data/homebroker.db` (Mapped to persistent host path on Chernobyl)
- `JWT_SECRET_KEY`: Auto-generated random string for session signing
- `ACCESS_TOKEN_EXPIRE_MINUTES`: `120` minutes (2 hours session)

## Current Progress
- **2026-06-13:** Project fully implemented, tested, and deployed to production.
  - Setup requirements and architecture plans under `.specs/` detailing all constraints.
  - Built secure FastAPI backend supporting token-based login (PBKDF2 security), SQLite integrations, and yfinance caches.
  - Verified backend endpoints (5/5 unit tests passing cleanly).
  - Built dark-themed React + Vite dashboard displaying TradingView Lightweight Charts, customizable grid layout, simulated order book (boleta), and alert visual hooks.
  - Containerized components with Docker and launched successfully on Chernobyl server (`192.168.0.104`).
  - Fixed Windows encoding crashes on the deploy script for smooth subsequent runs.
  - Added toggle controls in the header to show/hide the right sidebar (expanding the chart to full screen).
  - Implemented the "Cotação Rápida" tabbed panel containing detailed B3 quote metrics (financial volumes, transactions count, bid/ask spreads) and dynamic B3 CALL/PUT option chains linked to active assets.
  - Linked the watchlist refresh callback to the B3 spreadsheet importer inside the Boleta component, and hid the sidebar toggle button on portrait and narrow screens.
  - Restructured the dashboard layout on vertical screens/portrait monitors (placing Watchlist and Alerts side-by-side at the top, enabling a sticky top header with page-level vertical scrolling on the main content, and placing Boleta/DetailedQuote at the bottom).
  - Implemented portfolio clearing endpoint and "Limpar" button in the portfolio UI to allow resetting holdings and cash balance back to 0.0.
  - Added a tab toggle in the portfolio holdings panel to switch between tabular list and an SVG-based Donut chart representing asset allocations.
  - Added horizontal dashed lines showing user average cost ("Preço Médio") on TradingView Lightweight Charts for owned assets.
  - Fixed portrait layout bugs: changed central chart area from fixed 750px height to dynamic automatic height (minimum 400px) so charts expand naturally and push the boleta down. Removed hardcoded three-row constraints in Cotação Rápida (market mode) to eliminate trailing empty layout gaps.
  - Implemented collapsible Boleta panel: added an `[Ocultar]/[Mostrar]` header button to collapse the simulator form/balances/holdings and shrink the panel's vertical footprint.
  - Fixed state synchronization issues: resolved `setHistoryData` ReferenceError crashes on logout. Added active hooks to reset chart initialization flags when watchlist is cleared, ensuring charts reload correctly on re-import. Ensured alerts are refreshed and cleared immediately on portfolio clear.
  - Added interactive stock ticker ribbon as a standalone full-width row between the top bar header and the main content, displaying current prices and changes from the user's active watchlist. Clicking any ticker loads it on the homebroker console. Ticker hides dynamically on narrow views and portrait configurations.
  - Implemented top bar refresh interval settings selector (5s, 10s, 30s, 1m, or Manual) to customize yfinance polling frequencies.
  - Optimized desktop grid scrolling: configured the charts layout to automatically switch to vertical scrolling with stable 320px rows when more than 4 charts are active, preventing layout squishing.
  - Removed all user-facing references to "Chernobyl" across document titles, login blocks, and header labels, renaming them to "B3 HOMEBROKER" and "B3 HOMELAB" to prepare for public GitHub sharing.
  - Verified and passed all 8 backend test cases.

---

## Folder Layout Map

```
b3-homebroker/
├── .specs/                    # Requirements & Design specifications
├── context.md                 # Developer context log
├── backend/                   # Python backend code
└── frontend/                  # React frontend code
```

## Running Tests
- Backend tests will be executed with `pytest` inside the backend directory.
- Frontend compilation will be verified using Vite build output.
