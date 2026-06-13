import time
from datetime import datetime, timedelta
import yfinance as yf
from typing import Dict, Any, List, Optional

class MarketDataService:
    def __init__(self):
        # In-memory caches to avoid hitting Yahoo Finance rate limits
        self.quote_cache: Dict[str, Dict[str, Any]] = {}
        self.history_cache: Dict[str, Dict[str, Any]] = {}
        
        # Expiry times
        self.quote_cache_duration = 30  # 30 seconds for current prices
        self.history_cache_duration = 3600  # 1 hour for historical data

    def _normalize_ticker(self, ticker: str) -> str:
        # Ticker input normalization
        ticker = ticker.strip().upper()
        if not ticker.endswith(".SA") and not ticker.startswith("^"):
            ticker = f"{ticker}.SA"
        return ticker

    def get_quote(self, raw_ticker: str) -> Dict[str, Any]:
        ticker = self._normalize_ticker(raw_ticker)
        now = time.time()
        
        # Check cache
        if ticker in self.quote_cache:
            cache_entry = self.quote_cache[ticker]
            if now - cache_entry["timestamp"] < self.quote_cache_duration:
                return cache_entry["data"]

        try:
            # Fetch using yfinance
            ticker_obj = yf.Ticker(ticker)
            
            # yfinance fast_info contains real-time/latest trade details
            fast_info = ticker_obj.fast_info
            
            # Fallback values from history if fast_info fails or has missing values
            price = fast_info.last_price
            open_price = fast_info.open or price
            high = fast_info.day_high or price
            low = fast_info.day_low or price
            volume = fast_info.last_volume or 0
            prev_close = fast_info.previous_close or open_price
            
            # If fast_info doesn't return sensible prices, pull a tiny bit of history
            if price is None or price <= 0:
                hist = ticker_obj.history(period="5d")
                if not hist.empty:
                    last_row = hist.iloc[-1]
                    price = float(last_row["Close"])
                    open_price = float(last_row["Open"])
                    high = float(last_row["High"])
                    low = float(last_row["Low"])
                    volume = int(last_row["Volume"])
                    if len(hist) > 1:
                        prev_close = float(hist.iloc[-2]["Close"])
                    else:
                        prev_close = open_price
                else:
                    raise Exception("No data returned by yfinance")

            change = price - prev_close
            change_pct = (change / prev_close) * 100 if prev_close else 0.0

            result = {
                "ticker": raw_ticker.strip().upper(),
                "full_ticker": ticker,
                "price": round(price, 2) if price else 0.0,
                "change": round(change, 2) if change else 0.0,
                "change_pct": round(change_pct, 2) if change_pct else 0.0,
                "open": round(open_price, 2) if open_price else 0.0,
                "high": round(high, 2) if high else 0.0,
                "low": round(low, 2) if low else 0.0,
                "volume": int(volume) if volume else 0,
                "prev_close": round(prev_close, 2) if prev_close else 0.0,
                "updated_at": datetime.now().isoformat()
            }
            
            # Cache it
            self.quote_cache[ticker] = {
                "timestamp": now,
                "data": result
            }
            return result
            
        except Exception as e:
            # Return empty/fallback values with ticker name in case of failures
            print(f"Error fetching quote for {ticker}: {str(e)}")
            return {
                "ticker": raw_ticker.strip().upper(),
                "full_ticker": ticker,
                "price": 0.0,
                "change": 0.0,
                "change_pct": 0.0,
                "open": 0.0,
                "high": 0.0,
                "low": 0.0,
                "volume": 0,
                "prev_close": 0.0,
                "error": f"Failed to fetch market data: {str(e)}",
                "updated_at": datetime.now().isoformat()
            }

    def get_history(self, raw_ticker: str, time_range: str = "3mo") -> List[Dict[str, Any]]:
        ticker = self._normalize_ticker(raw_ticker)
        now = time.time()
        cache_key = f"{ticker}_{time_range}"
        
        # Check cache
        if cache_key in self.history_cache:
            cache_entry = self.history_cache[cache_key]
            if now - cache_entry["timestamp"] < self.history_cache_duration:
                return cache_entry["data"]

        # Map frontend ranges to yfinance periods
        # Front-end inputs: '1mo', '3mo', '6mo', '1y'
        period = "3mo"
        if time_range in ["1mo", "3mo", "6mo", "1y", "2y", "5y", "max"]:
            period = time_range

        try:
            ticker_obj = yf.Ticker(ticker)
            # Fetch daily data
            df = ticker_obj.history(period=period)
            
            history_data = []
            if not df.empty:
                for index, row in df.iterrows():
                    # Parse index timestamp (usually timezone-aware datetime index)
                    # We convert to Unix timestamp (seconds) or 'YYYY-MM-DD'
                    dt_str = index.strftime("%Y-%m-%d")
                    # TradingView Lightweight Charts requires time in seconds or string format
                    history_data.append({
                        "time": dt_str,
                        "open": round(float(row["Open"]), 2),
                        "high": round(float(row["High"]), 2),
                        "low": round(float(row["Low"]), 2),
                        "close": round(float(row["Close"]), 2),
                        "volume": int(row["Volume"])
                    })

            # Cache the result
            self.history_cache[cache_key] = {
                "timestamp": now,
                "data": history_data
            }
            return history_data

        except Exception as e:
            print(f"Error fetching history for {ticker}: {str(e)}")
            return []

# Singleton instance of the service
market_data_service = MarketDataService()
