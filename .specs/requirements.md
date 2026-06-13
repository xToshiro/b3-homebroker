# B3 Homebroker Dashboard - Requirements Specification

This document details the functional and non-functional requirements for the self-hosted B3 Homebroker Dashboard.

## 1. Functional Requirements

### 1.1 Authentication & Security
- **Secure Login:** Users must authenticate using a username and password.
- **Session Management:** Auth must use secure JWT (JSON Web Tokens) with an expiration time. Protected API endpoints must reject requests with missing, invalid, or expired tokens.
- **Environment Safety:** Password hashes must be stored using strong bcrypt hashing in the SQLite database.

### 1.2 B3 Asset Tracking & Market Data
- **Asset Queries:** The dashboard must allow querying Brazilian stock market tickers (e.g. `PETR4`, `VALE3`, `BOVA11`). The backend should map these search strings by appending `.SA` when calling the yfinance API.
- **Historical Data:** The backend must retrieve historical stock price data (1-day intervals or shorter) to plot candlestick charts.
- **Data Caching:** The backend must implement a local memory cache for stock quotes and historical prices to prevent exceeding Yahoo Finance rate limits and ensure sub-second response times.

### 1.3 Customizable Dashboard (UI/UX)
- **Watchlist (Grade de Cotações):** A customizable grid of favorited stocks showing the ticker, current price, daily percentage change (vibrant green for positive, vibrant red for negative), and high/low values. Users can add or remove tickers from this watchlist.
- **Interactive Candlestick Chart:** A TradingView-style candlestick chart showing daily price movements and volume bars.
- **Quick Quote Widget:** Display detailed stock info for the currently selected stock, including opening price, daily high/low, last trade volume, and close price.
- **Responsive Layout:** The grid layout must adapt smoothly to desktop and laptop screens, utilizing a premium Dark Theme (slate/carbon gray with glassmorphism effects).

### 1.4 Virtual Portfolio & Mock Boleta (Trading Simulator)
- **Virtual Cash Balance:** Each user starts with a mock balance (e.g., R$ 100.000,00).
- **Mock Boleta (Order Pad):** An interactive form to simulate Buying and Selling shares of B3 stocks at their current cached market price.
- **Holdings Table:** A list of currently owned virtual stocks, showing average price, quantity, current value, and unrealized profit/loss (P&L).

### 1.5 Visual Alerts System
- **Alert Creation:** Users can configure alerts for specific B3 tickers (e.g., "Alert me if PETR4 goes above R$ 35.00" or "below R$ 25.00").
- **Visual Indicators:** When an asset price triggers an alert threshold, the UI must flash a visual alarm (glow/animation) and highlight the asset in the dashboard.

---

## 2. Non-Functional Requirements

- **Self-Hosted Deployment:** Fully containerized using Docker and Docker Compose, designed to run with low CPU/RAM overhead on the Chernobyl home server.
- **Performance:** Sub-second API responses for cached data. Charts must render smoothly at 60 FPS using GPU-accelerated canvas/SVG layouts.
- **Database:** Standard SQLite database, stored inside a Docker volume for zero-configuration persistent storage.
- **Design Language:** Modern dark-theme UI with high contrast, using modern typography, clean CSS grid columns, and glassmorphic micro-shadows.
