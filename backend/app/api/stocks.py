from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from app.core import security
from app.services.market_data import market_data_service

router = APIRouter(prefix="/stocks", tags=["stocks"])

# Predefined popular B3 assets to offer autocompletion and clean default list
B3_POPULAR_STOCKS = [
    {"ticker": "PETR4", "name": "Petrobras PN"},
    {"ticker": "VALE3", "name": "Vale ON"},
    {"ticker": "ITUB4", "name": "Itaú Unibanco PN"},
    {"ticker": "BBDC4", "name": "Bradesco PN"},
    {"ticker": "BBAS3", "name": "Banco do Brasil ON"},
    {"ticker": "ABEV3", "name": "Ambev ON"},
    {"ticker": "MGLU3", "name": "Magazine Luiza ON"},
    {"ticker": "WEGE3", "name": "Weg ON"},
    {"ticker": "B3SA3", "name": "B3 ON"},
    {"ticker": "BOVA11", "name": "iShares Ibovespa Index ETF"},
    {"ticker": "SMAL11", "name": "iShares BM&FBOVESPA Small Cap ETF"},
    {"ticker": "MXRF11", "name": "Maxi Renda FII"},
    {"ticker": "HGLG11", "name": "CGG HGLG Logística FII"},
    {"ticker": "XPML11", "name": "XP Malls FII"},
    {"ticker": "RENT3", "name": "Localiza ON"},
    {"ticker": "LREN3", "name": "Lojas Renner ON"},
    {"ticker": "SUZB3", "name": "Suzano ON"},
    {"ticker": "GGBR4", "name": "Gerdau PN"},
    {"ticker": "ITSA4", "name": "Itaúsa PN"},
    {"ticker": "CSAN3", "name": "Cosan ON"},
    {"ticker": "EQTL3", "name": "Equatorial ON"},
    {"ticker": "RADL3", "name": "Raia Drogasil ON"},
    {"ticker": "VBBR3", "name": "Vibra Energia ON"},
    {"ticker": "EGIE3", "name": "Engie Brasil ON"},
    {"ticker": "CPLE6", "name": "Copel PNB"},
    {"ticker": "CMIG4", "name": "Cemig PN"},
    {"ticker": "PRIO3", "name": "PetroRio ON"},
    {"ticker": "EMBR3", "name": "Embraer ON"},
    {"ticker": "CIEL3", "name": "Cielo ON"}
]

@router.get("/search")
def search_stocks(
    q: Optional[str] = Query(None),
    current_user=Depends(security.get_current_user)
):
    if not q:
        return B3_POPULAR_STOCKS
    
    q_lower = q.lower().strip()
    filtered = [
        item for item in B3_POPULAR_STOCKS
        if q_lower in item["ticker"].lower() or q_lower in item["name"].lower()
    ]
    
    # If no results found, dynamically suggest the searched keyword as a valid ticker (e.g. US stocks or custom B3 tickers)
    if not filtered and len(q_lower) >= 3:
        clean_ticker = q.upper().strip()
        filtered.append({
            "ticker": clean_ticker,
            "name": f"Ativo Customizado ({clean_ticker})"
        })
        
    return filtered

@router.get("/quote/{ticker}")
def get_quote(
    ticker: str,
    current_user=Depends(security.get_current_user)
):
    quote = market_data_service.get_quote(ticker)
    if "error" in quote:
        # Check if we got an error but also price. If price is 0, we can report bad ticker
        if quote["price"] == 0.0:
            raise HTTPException(status_code=404, detail=quote["error"])
    return quote

@router.get("/history/{ticker}")
def get_history(
    ticker: str,
    range: str = Query("3mo", description="Range: 1mo, 3mo, 6mo, 1y"),
    current_user=Depends(security.get_current_user)
):
    history = market_data_service.get_history(ticker, range)
    if not history:
        raise HTTPException(
            status_code=404, 
            detail=f"No historical data found for ticker '{ticker}' or connection failed."
        )
    return history
