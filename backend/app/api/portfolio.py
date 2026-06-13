import io
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models.models import PortfolioHolding, User, WatchlistItem, Alert
from app.schemas.schemas import OrderCreate, PortfolioSummaryResponse, UpdateCashBalance
from app.core import security
from app.services.market_data import market_data_service

router = APIRouter(prefix="/portfolio", tags=["portfolio"])

@router.get("", response_model=PortfolioSummaryResponse)
def get_portfolio(
    db: Session = Depends(get_db),
    current_user: User = Depends(security.get_current_user)
):
    holdings = db.query(PortfolioHolding).filter(PortfolioHolding.user_id == current_user.id).all()
    
    holdings_value = 0.0
    holdings_details = []
    
    for holding in holdings:
        quote = market_data_service.get_quote(holding.ticker)
        current_price = quote.get("price", 0.0)
        
        # If market data failed, fallback to average price to avoid crashing portfolio valuations
        if current_price <= 0:
            current_price = holding.average_price
            
        current_val = holding.quantity * current_price
        total_cost = holding.quantity * holding.average_price
        profit_loss = current_val - total_cost
        profit_loss_pct = (profit_loss / total_cost) * 100 if total_cost > 0 else 0.0
        
        holdings_value += current_val
        holdings_details.append({
            "ticker": holding.ticker,
            "quantity": holding.quantity,
            "average_price": holding.average_price,
            "current_price": current_price,
            "current_value": round(current_val, 2),
            "total_cost": round(total_cost, 2),
            "profit_loss": round(profit_loss, 2),
            "profit_loss_pct": round(profit_loss_pct, 2),
            "updated_at": holding.updated_at
        })
        
    total_equity = current_user.cash_balance + holdings_value
    
    return {
        "cash_balance": round(current_user.cash_balance, 2),
        "holdings_value": round(holdings_value, 2),
        "total_equity": round(total_equity, 2),
        "holdings": holdings_details
    }

@router.post("/order")
def execute_order(
    order_in: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(security.get_current_user)
):
    ticker = order_in.ticker.strip().upper()
    action = order_in.action.strip().upper()
    quantity = order_in.quantity
    
    if action not in ["BUY", "SELL"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Action must be either 'BUY' or 'SELL'."
        )
        
    # Get current stock price
    quote = market_data_service.get_quote(ticker)
    price = quote.get("price", 0.0)
    
    if price <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not fetch market price for '{ticker}'. Order rejected."
        )
        
    total_value = quantity * price
    
    # Check if holding already exists
    holding = db.query(PortfolioHolding).filter(
        PortfolioHolding.user_id == current_user.id,
        PortfolioHolding.ticker == ticker
    ).first()
    
    if action == "BUY":
        if current_user.cash_balance < total_value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient funds. Order requires R$ {total_value:.2f}, you have R$ {current_user.cash_balance:.2f}."
            )
            
        # Deduct cash
        current_user.cash_balance -= total_value
        
        if holding:
            # Recalculate average price
            new_qty = holding.quantity + quantity
            new_avg_price = ((holding.quantity * holding.average_price) + total_value) / new_qty
            holding.quantity = new_qty
            holding.average_price = round(new_avg_price, 4)
        else:
            # Create new holding
            holding = PortfolioHolding(
                user_id=current_user.id,
                ticker=ticker,
                quantity=quantity,
                average_price=round(price, 4)
            )
            db.add(holding)
            
    elif action == "SELL":
        if not holding or holding.quantity < quantity:
            available = holding.quantity if holding else 0
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient holdings. You own {available} shares of '{ticker}', trying to sell {quantity}."
            )
            
        # Add proceeds to cash
        current_user.cash_balance += total_value
        
        if holding.quantity == quantity:
            # Sold entire position
            db.delete(holding)
        else:
            # Deduct quantity
            holding.quantity -= quantity
            
    db.commit()
    db.refresh(current_user)
    
    # Return updated portfolio summary
    return get_portfolio(db=db, current_user=current_user)

@router.put("/cash", response_model=PortfolioSummaryResponse)
def update_cash_balance(
    cash_in: UpdateCashBalance,
    db: Session = Depends(get_db),
    current_user: User = Depends(security.get_current_user)
):
    current_user.cash_balance = cash_in.cash_balance
    db.commit()
    db.refresh(current_user)
    return get_portfolio(db=db, current_user=current_user)

@router.post("/clear", response_model=PortfolioSummaryResponse)
def clear_portfolio(
    db: Session = Depends(get_db),
    current_user: User = Depends(security.get_current_user)
):
    db.query(PortfolioHolding).filter(PortfolioHolding.user_id == current_user.id).delete()
    db.query(WatchlistItem).filter(WatchlistItem.user_id == current_user.id).delete()
    db.query(Alert).filter(Alert.user_id == current_user.id).delete()
    current_user.cash_balance = 0.0
    db.commit()
    db.refresh(current_user)
    return get_portfolio(db=db, current_user=current_user)


@router.post("/import", response_model=PortfolioSummaryResponse)
async def import_b3_portfolio(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(security.get_current_user)
):
    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="O arquivo deve ser uma planilha Excel (.xlsx ou .xls)."
        )
        
    try:
        contents = await file.read()
        df = pd.read_excel(io.BytesIO(contents))
        
        if len(df.columns) < 8:
            raise ValueError("O arquivo não possui o número mínimo de colunas exportado pela B3.")
            
        df.columns = [
            'direction', 'date', 'movement_type', 'product', 'institution', 
            'quantity', 'unit_price', 'total_value'
        ] + list(df.columns[8:])
        
        df['parsed_date'] = pd.to_datetime(df['date'], format='%d/%m/%Y', errors='coerce')
        df = df.dropna(subset=['parsed_date'])
        df = df.sort_values(by='parsed_date', ascending=True)
        
        calculated_holdings = {}
        net_cash_spent = 0.0
        
        for idx, row in df.iterrows():
            m_type = str(row['movement_type'])
            
            if "Transfer" not in m_type and "Bonific" not in m_type:
                continue
                
            product = str(row['product'])
            if " - " not in product:
                continue
                
            ticker = product.split(" - ")[0].strip().upper()
            
            try:
                qty = float(row['quantity'])
                price_str = str(row['unit_price']).replace(',', '.').strip()
                price = float(price_str) if price_str != '-' else 0.0
            except ValueError:
                continue
                
            if qty <= 0:
                continue
                
            direction = str(row['direction']).strip().lower()
            
            if "credito" in direction: # Buy
                net_cash_spent += qty * price
                if ticker in calculated_holdings:
                    current_qty = calculated_holdings[ticker]['quantity']
                    current_avg = calculated_holdings[ticker]['average_price']
                    
                    new_qty = current_qty + qty
                    new_avg = ((current_qty * current_avg) + (qty * price)) / new_qty
                    calculated_holdings[ticker] = {
                        'quantity': new_qty,
                        'average_price': round(new_avg, 4)
                    }
                else:
                    calculated_holdings[ticker] = {
                        'quantity': qty,
                        'average_price': round(price, 4)
                    }
                    
            elif "debito" in direction: # Sell
                net_cash_spent -= qty * price
                if ticker in calculated_holdings:
                    current_qty = calculated_holdings[ticker]['quantity']
                    current_avg = calculated_holdings[ticker]['average_price']
                    
                    new_qty = current_qty - qty
                    if new_qty <= 0:
                        if ticker in calculated_holdings:
                            del calculated_holdings[ticker]
                    else:
                        calculated_holdings[ticker] = {
                            'quantity': new_qty,
                            'average_price': current_avg
                        }

        db.query(PortfolioHolding).filter(PortfolioHolding.user_id == current_user.id).delete()
        
        for ticker, data in calculated_holdings.items():
            db_holding = PortfolioHolding(
                user_id=current_user.id,
                ticker=ticker,
                quantity=int(data['quantity']),
                average_price=data['average_price']
            )
            db.add(db_holding)
            
            watchlist_item = db.query(WatchlistItem).filter(
                WatchlistItem.user_id == current_user.id,
                WatchlistItem.ticker == ticker
            ).first()
            if not watchlist_item:
                db_item = WatchlistItem(user_id=current_user.id, ticker=ticker)
                db.add(db_item)
                
        # Keep existing cash balance untouched during B3 Excel import
        # current_user.cash_balance = max(0.0, 100000.0 - net_cash_spent)
        
        db.commit()
        db.refresh(current_user)
        
        return get_portfolio(db=db, current_user=current_user)
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Erro ao processar a planilha da B3: {str(e)}"
        )
