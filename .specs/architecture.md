# B3 Homebroker Dashboard - Architecture Specification

This document describes the technical architecture, data flow, and file layout of the B3 Homebroker Dashboard.

## 1. High-Level Architecture

The system is split into three main layers running in isolated containers via Docker Compose:

```mermaid
graph TD
    Client[Browser Frontend - React] <-->|HTTP / JWT| Backend[FastAPI Backend]
    Backend <-->|SQLAlchemy| DB[(SQLite Database)]
    Backend <-->|yfinance API| Yahoo[Yahoo Finance API]
```

### 1.1 Frontend (React + Vite)
- **Framework:** React SPA (Single Page Application) built with Vite.
- **Styling:** Vanilla CSS styled components/modules. High-fidelity glassmorphism theme using custom HSL design tokens.
- **Charts:** TradingView Lightweight Charts (`lightweight-charts`), drawing performance-oriented canvas graphs.
- **Icons:** `lucide-react`.

### 1.2 Backend (FastAPI)
- **Framework:** FastAPI (Python 3.11/3.12).
- **ORM:** SQLAlchemy with asynchronous or standard DB session mappings.
- **Authentication:** OAuth2 with password flow, issuing signed JWTs (`python-jose`). Passwords hashed using `passlib[bcrypt]`.
- **Data Scraper:** Wrapper over the `yfinance` library. Includes an in-memory cache layer to prevent IP blocking and reduce API call delays.

### 1.3 Database (SQLite)
- **Type:** SQLite 3, mapping local file storage inside a persistent Docker volume (`/data/homebroker.db`).
- **Tables:**
  - `users`: User registration data (id, username, password_hash, created_at, cash_balance).
  - `watchlists`: Ticker strings favorited by each user (id, user_id, ticker, created_at).
  - `alerts`: Alert configurations (id, user_id, ticker, threshold_type ["above", "below"], threshold_val, triggered, created_at).
  - `portfolio_holdings`: Current user simulated stock positions (id, user_id, ticker, quantity, average_price, updated_at).

---

## 2. API Schema Definitions

### 2.1 Authentication
- `POST /api/auth/register`: Create a new user account.
- `POST /api/auth/token`: OAuth2-compatible token login. Returns JWT token and user info.
- `GET /api/auth/me`: Fetch current authenticated user info (including current cash balance).

### 2.2 Stocks & Market Data
- `GET /api/stocks/search?q={query}`: Search B3 tickers.
- `GET /api/stocks/quote/{ticker}`: Get current quote detail (cached, yfinance).
- `GET /api/stocks/history/{ticker}?range={1mo|3mo|6mo|1y}`: Get historical candlestick data (ohlcv format).

### 2.3 Watchlist
- `GET /api/watchlist`: Retrieve user's active watchlist.
- `POST /api/watchlist`: Add ticker to user's watchlist.
- `DELETE /api/watchlist/{ticker}`: Remove ticker from watchlist.

### 2.4 Portfolio & Boleta
- `GET /api/portfolio`: Retrieve all virtual stock holdings and P&L calculations.
- `POST /api/portfolio/order`: Execute buy or sell order. Updates cash balance and stock holdings.

### 2.5 Alerts
- `GET /api/alerts`: List user alerts.
- `POST /api/alerts`: Create price alert threshold.
- `DELETE /api/alerts/{id}`: Delete alert.
