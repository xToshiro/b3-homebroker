from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models.models import Alert, User
from app.schemas.schemas import AlertCreate, AlertResponse
from app.core import security
from app.services.market_data import market_data_service

router = APIRouter(prefix="/alerts", tags=["alerts"])

@router.get("", response_model=List[AlertResponse])
def get_alerts(
    db: Session = Depends(get_db),
    current_user: User = Depends(security.get_current_user)
):
    alerts = db.query(Alert).filter(Alert.user_id == current_user.id).all()
    
    # Evaluate alerts on the fly with latest market price
    updated = False
    for alert in alerts:
        if not alert.triggered:
            quote = market_data_service.get_quote(alert.ticker)
            price = quote.get("price", 0.0)
            if price > 0:
                if alert.threshold_type == "above" and price >= alert.threshold_val:
                    alert.triggered = True
                    updated = True
                elif alert.threshold_type == "below" and price <= alert.threshold_val:
                    alert.triggered = True
                    updated = True
                    
    if updated:
        db.commit()
        # Re-fetch from db to get updated states
        alerts = db.query(Alert).filter(Alert.user_id == current_user.id).all()
        
    return alerts

@router.post("", response_model=AlertResponse)
def create_alert(
    alert_in: AlertCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(security.get_current_user)
):
    ticker = alert_in.ticker.strip().upper()
    
    # Validate threshold type
    if alert_in.threshold_type not in ["above", "below"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Threshold type must be either 'above' or 'below'."
        )
        
    # Verify ticker exists or can be fetched
    quote = market_data_service.get_quote(ticker)
    if "error" in quote and quote["price"] == 0.0:
         raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticker '{ticker}' is invalid or could not be fetched from B3."
        )
         
    db_alert = Alert(
        user_id=current_user.id,
        ticker=ticker,
        threshold_type=alert_in.threshold_type,
        threshold_val=alert_in.threshold_val,
        triggered=False
    )
    db.add(db_alert)
    db.commit()
    db.refresh(db_alert)
    return db_alert

@router.delete("/{alert_id}")
def delete_alert(
    alert_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(security.get_current_user)
):
    alert = db.query(Alert).filter(
        Alert.id == alert_id,
        Alert.user_id == current_user.id
    ).first()
    
    if not alert:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Alert with ID {alert_id} not found."
        )
        
    db.delete(alert)
    db.commit()
    return {"message": f"Alert {alert_id} deleted successfully."}
