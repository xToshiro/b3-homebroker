# B3 Homebroker Dashboard 📊

A modern, high-performance web-based trading terminal and portfolio simulator designed for Brazilian stock market (B3) investors. Features premium dark-mode aesthetics, responsive layouts for vertical/portrait monitors, real-time-like simulations, and direct B3 spreadsheet import parsing.

> [!WARNING]
> **SIMULATION ONLY / APENAS SIMULAÇÃO:** This application is a **sandbox portfolio simulator**. It **does NOT execute real buying or selling orders** on the actual B3 exchange. All transactions, cash adjustments, and portfolios are simulated using virtual balances and live yfinance market data for tracking and educational purposes.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688.svg?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/Frontend-React-61DAFB.svg?logo=react&logoColor=black)
![Docker](https://img.shields.io/badge/Deployment-Docker-2496ED.svg?logo=docker&logoColor=white)

---

## 📷 Interface Previews

| Desktop (Horizontal Layout) | Vertical Monitor (Portrait Layout) |
| :---: | :---: |
| ![Desktop Horizontal Layout](Horizontal-mode.png) | ![Portrait Vertical Layout](Vertical-mode.png) |

---

## 🌟 Key Features

*   📈 **Multi-Chart Grid:** High-performance lightweight interactive TradingView canvas charts rendering candlesticks and volume histograms. Dynamically adjust rows/columns based on viewport and selected items.
*   💵 **Preço Médio (Average Cost Lines):** Dashed line indicating your average purchase cost is drawn directly on the corresponding lightweight chart for precise entry/exit visibility.
*   📊 **SVG Asset Allocation Donut:** Smooth donut allocation breakdown of active portfolio assets inside the portfolio panel.
*   📎 **B3 Spreadsheet Importer:** Import custody statements and chronological transactions directly from the B3 Investor Portal (`Area do Investidor`). Automatically calculates average price and asset quantity.
*   💵 **Editable Cash Balance:** Interactive balance fields to manually adjust virtual cash holdings by clicking on the edit icon (`✎`).
*   🔔 **Visual Alarm alerts:** Set trigger thresholds (e.g., above or below specific price values). Active triggers trigger a blinking glow around the console boundary.
*   🔍 **Detailed Quotes (Cotação Rápida):** Detailed quotes tab reflecting B3 terminal standards. Generates live CALL/PUT option chain tables mapped to the active B3 ticker symbol.
*   🖥️ **Portrait Screen Responsiveness:** Specific CSS grid overrides for vertical monitors. Fixed sticky top headers and page-level smooth scrolling prevents layout overlap or charts squishing.

---

## 🛠️ Technology Stack

*   **Backend:**
    *   Python & FastAPI (Asynchronous REST API)
    *   SQLAlchemy & SQLite (Local database persistence)
    *   JWT & Cryptography (OAuth2 password hashing and secure token sessions)
    *   yfinance (B3 Yahoo Finance data fetcher with in-memory caching)
*   **Frontend:**
    *   React.js (Vite)
    *   Vanilla CSS (Premium Glassmorphism & Slate theme design system)
    *   Lucide React (Modern icons)
    *   Lightweight Charts (TradingView)
*   **DevOps & Deployment:**
    *   Docker & Docker Compose

---

## ⚙️ Quick Start (Docker Deployment)

The easiest way to run the B3 Homebroker Dashboard locally or on a homelab server is using Docker Compose.

### Prerequisites

*   [Docker](https://www.docker.com/get-started) installed.
*   [Docker Compose](https://docs.docker.com/compose/install/) installed.

### Steps to Run

1.  Clone the repository:
    ```bash
    git clone https://github.com/xToshiro/b3-homebroker.git
    cd b3-homebroker
    ```
2.  Launch the Docker containers:
    ```bash
    docker compose up --build -d
    ```
3.  Access the application:
    *   **Frontend Client:** Open [http://localhost:3000](http://localhost:3000)
    *   **Backend API Docs:** Open [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 📖 First User Tutorial

Follow these steps to set up your simulator:

1.  **Register a Profile:**
    *   Access the web app at `http://localhost:3000`.
    *   Click **"Cadastre-se aqui"** (Register here) at the bottom of the login box.
    *   Choose a custom username and password, then click **"Registrar Conta"**.
    *   Switch back to the login screen and connect using your credentials.
2.  **Add Watchlist Assets:**
    *   In the **Grade de Cotações** panel on the left, use the search input to find B3 assets (e.g., type `PETR4`, `VALE3`, or `ITUB4`).
    *   Press Enter or click the search result to add the ticker to your active watchlist.
3.  **Open Charts:**
    *   Mark the checkbox next to the added tickers.
    *   An interactive TradingView chart will dynamically appear in the center workspace grid. You can check multiple assets to load them side-by-side or stacked.
4.  **Set Cash Balance or Import B3 Data:**
    *   Under **Boleta & Simulador**, click the pencil edit icon (`✎`) next to **SALDO EM CONTA** to input a virtual starting cash balance.
    *   Alternatively, click **"Importar B3"** and upload your exported custody Excel spreadsheet directly from the B3 Investor Portal to automatically populate your active positions, quantities, purchase costs, and remaining cash.
5.  **Simulate Trades:**
    *   Select an active stock from your watchlist.
    *   In the Boleta, select **"COMPRA"** or **"VENDA"**, specify the quantity, and click **"Enviar Ordem"** to execute the trade at real-time market price.
6.  **Create Alarms:**
    *   In the **Configuração de Alertas** panel, select your target price threshold (e.g. `Preço Acima de R$ 42.00` for `PETR4`) and click **"Ativar Alerta"**.
    *   If the price breaches the threshold, the alarm alert triggers visual cues on the dashboard.

---

## 🔒 Security & Exclusions

This repository is set up with a secure `.gitignore` to prevent any local databases (`.db`), credentials, spreadsheet statements containing private portfolio holdings (`*.xlsx`), or development host connection scripts (`deploy.py`) from being committed to public spaces.

---

## 📄 License

This project is licensed under the MIT License.
