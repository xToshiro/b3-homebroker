from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

# User Schemas
class UserBase(BaseModel):
    username: str

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=6)

class UserResponse(UserBase):
    id: int
    cash_balance: float
    created_at: datetime

    class Config:
        from_attributes = True

# Watchlist Schemas
class WatchlistCreate(BaseModel):
    ticker: str = Field(..., min_length=1)

class WatchlistResponse(BaseModel):
    id: int
    ticker: str
    created_at: datetime

    class Config:
        from_attributes = True

# Alert Schemas
class AlertCreate(BaseModel):
    ticker: str = Field(..., min_length=1)
    threshold_type: str  # "above" or "below"
    threshold_val: float = Field(..., gt=0)

class AlertResponse(BaseModel):
    id: int
    ticker: str
    threshold_type: str
    threshold_val: float
    triggered: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Portfolio/Order Schemas
class OrderCreate(BaseModel):
    ticker: str = Field(..., min_length=1)
    action: str  # "BUY" or "SELL"
    quantity: int = Field(..., gt=0)

class PortfolioHoldingResponse(BaseModel):
    ticker: str
    quantity: int
    average_price: float
    current_price: float
    current_value: float
    total_cost: float
    profit_loss: float
    profit_loss_pct: float
    updated_at: datetime

    class Config:
        from_attributes = True

class PortfolioSummaryResponse(BaseModel):
    cash_balance: float
    holdings_value: float
    total_equity: float
    holdings: List[PortfolioHoldingResponse]

class UpdateCashBalance(BaseModel):
    cash_balance: float = Field(..., ge=0)
