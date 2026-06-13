from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models.models import WatchlistItem, User
from app.schemas.schemas import WatchlistCreate, WatchlistResponse
from app.core import security
from app.services.market_data import market_data_service

router = APIRouter(prefix="/watchlist", tags=["watchlist"])

@router.get("")
def get_watchlist(
    db: Session = Depends(get_db),
    current_user: User = Depends(security.get_current_user)
):
    items = db.query(WatchlistItem).filter(WatchlistItem.user_id == current_user.id).all()
    
    # Decorate watchlist tickers with their live price and daily variation %
    result = []
    for item in items:
        quote = market_data_service.get_quote(item.ticker)
        result.append({
            "id": item.id,
            "ticker": item.ticker,
            "price": quote.get("price", 0.0),
            "change": quote.get("change", 0.0),
            "change_pct": quote.get("change_pct", 0.0),
            "high": quote.get("high", 0.0),
            "low": quote.get("low", 0.0),
            "open": quote.get("open", 0.0),
            "volume": quote.get("volume", 0),
            "created_at": item.created_at
        })
    return result

@router.post("", response_model=WatchlistResponse)
def add_to_watchlist(
    watchlist_in: WatchlistCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(security.get_current_user)
):
    ticker = watchlist_in.ticker.strip().upper()
    
    # Check if already in watchlist
    existing = db.query(WatchlistItem).filter(
        WatchlistItem.user_id == current_user.id,
        WatchlistItem.ticker == ticker
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Ticker '{ticker}' is already in your watchlist."
        )
        
    # Verify ticker exists or can be fetched via market data
    quote = market_data_service.get_quote(ticker)
    if "error" in quote and quote["price"] == 0.0:
         raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticker '{ticker}' is invalid or could not be fetched from B3."
        )
    
    db_item = WatchlistItem(user_id=current_user.id, ticker=ticker)
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@router.delete("/{ticker}")
def remove_from_watchlist(
    ticker: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(security.get_current_user)
):
    ticker = ticker.strip().upper()
    item = db.query(WatchlistItem).filter(
        WatchlistItem.user_id == current_user.id,
        WatchlistItem.ticker == ticker
    ).first()
    
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticker '{ticker}' not found in your watchlist."
        )
        
    db.delete(item)
    db.commit()
    return {"message": f"Ticker '{ticker}' removed from watchlist successfully."}
