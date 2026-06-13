import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.db.session import Base, get_db
from app.main import app
from app.models.models import User, WatchlistItem, Alert, PortfolioHolding
from app.services.market_data import market_data_service

# Setup test database (temporary file SQLite)
SQLALCHEMY_DATABASE_URL = "sqlite:///./test_temp.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Override get_db dependency in fastapi
def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

# Create mock data in market data service to avoid calling yfinance during tests
@pytest.fixture(autouse=True)
def mock_market_data(monkeypatch):
    def mock_get_quote(self, ticker):
        return {
            "ticker": ticker.upper(),
            "price": 30.0,
            "change": 1.5,
            "change_pct": 5.26,
            "open": 28.5,
            "high": 31.0,
            "low": 28.0,
            "volume": 1000000,
            "prev_close": 28.5,
            "updated_at": "2026-06-13T09:00:00"
        }
        
    def mock_get_history(self, ticker, range="3mo"):
        return [
            {"time": "2026-06-11", "open": 27.5, "high": 29.0, "low": 27.0, "close": 28.5, "volume": 900000},
            {"time": "2026-06-12", "open": 28.5, "high": 31.0, "low": 28.0, "close": 30.0, "volume": 1000000}
        ]

    monkeypatch.setattr(market_data_service, "get_quote", mock_get_quote.__get__(market_data_service))
    monkeypatch.setattr(market_data_service, "get_history", mock_get_history.__get__(market_data_service))

@pytest.fixture(name="client")
def client_fixture():
    # Setup tables
    Base.metadata.create_all(bind=engine)
    yield TestClient(app)
    # Tear down tables
    Base.metadata.drop_all(bind=engine)

def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "B3 Homebroker API"}

def test_auth_registration_and_login(client):
    # Register a new user
    reg_response = client.post(
        "/api/auth/register",
        json={"username": "testuser", "password": "password123"}
    )
    assert reg_response.status_code == 200
    data = reg_response.json()
    assert data["username"] == "testuser"
    assert "id" in data
    assert data["cash_balance"] == 100000.0

    # Try to register same username again
    dup_response = client.post(
        "/api/auth/register",
        json={"username": "testuser", "password": "password123"}
    )
    assert dup_response.status_code == 400

    # Login and get token
    login_response = client.post(
        "/api/auth/token",
        data={"username": "testuser", "password": "password123"}
    )
    assert login_response.status_code == 200
    token_data = login_response.json()
    assert "access_token" in token_data
    assert token_data["token_type"] == "bearer"

def test_protected_routes_without_auth(client):
    # Tries to access watchlist without JWT
    response = client.get("/api/watchlist")
    assert response.status_code == 401

@pytest.fixture
def auth_headers(client):
    client.post(
        "/api/auth/register",
        json={"username": "user1", "password": "securepassword"}
    )
    res = client.post(
        "/api/auth/token",
        data={"username": "user1", "password": "securepassword"}
    )
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_watchlist_operations(client, auth_headers):
    # Get empty watchlist
    get_res = client.get("/api/watchlist", headers=auth_headers)
    assert get_res.status_code == 200
    assert len(get_res.json()) == 0

    # Add PETR4
    add_res = client.post(
        "/api/watchlist",
        json={"ticker": "PETR4"},
        headers=auth_headers
    )
    assert add_res.status_code == 200
    assert add_res.json()["ticker"] == "PETR4"

    # Get watchlist containing PETR4
    get_res2 = client.get("/api/watchlist", headers=auth_headers)
    assert len(get_res2.json()) == 1
    assert get_res2.json()[0]["ticker"] == "PETR4"
    assert get_res2.json()[0]["price"] == 30.0  # From mock

    # Remove PETR4
    del_res = client.delete("/api/watchlist/PETR4", headers=auth_headers)
    assert del_res.status_code == 200

    # Get empty watchlist again
    get_res3 = client.get("/api/watchlist", headers=auth_headers)
    assert len(get_res3.json()) == 0

def test_portfolio_mock_trading(client, auth_headers):
    # Get portfolio details
    port_res = client.get("/api/portfolio", headers=auth_headers)
    assert port_res.status_code == 200
    assert port_res.json()["cash_balance"] == 100000.0
    assert port_res.json()["holdings_value"] == 0.0

    # Buy 100 shares of VALE3 (price is R$ 30.00 in mock, total cost R$ 3000)
    buy_res = client.post(
        "/api/portfolio/order",
        json={"ticker": "VALE3", "action": "BUY", "quantity": 100},
        headers=auth_headers
    )
    assert buy_res.status_code == 200
    data = buy_res.json()
    assert data["cash_balance"] == 97000.0
    assert data["holdings_value"] == 3000.0
    assert len(data["holdings"]) == 1
    assert data["holdings"][0]["ticker"] == "VALE3"
    assert data["holdings"][0]["quantity"] == 100

    # Sell 50 shares of VALE3
    sell_res = client.post(
        "/api/portfolio/order",
        json={"ticker": "VALE3", "action": "SELL", "quantity": 50},
        headers=auth_headers
    )
    assert sell_res.status_code == 200
    data2 = sell_res.json()
    assert data2["cash_balance"] == 98500.0
    assert data2["holdings_value"] == 1500.0
    assert data2["holdings"][0]["quantity"] == 50

def test_update_cash_balance(client, auth_headers):
    res = client.get("/api/portfolio", headers=auth_headers)
    assert res.json()["cash_balance"] == 100000.0

    update_res = client.put(
        "/api/portfolio/cash",
        json={"cash_balance": 50000.0},
        headers=auth_headers
    )
    assert update_res.status_code == 200
    assert update_res.json()["cash_balance"] == 50000.0

    err_res = client.put(
        "/api/portfolio/cash",
        json={"cash_balance": -100.0},
        headers=auth_headers
    )
    assert err_res.status_code == 422

def test_clear_portfolio(client, auth_headers):
    client.post(
        "/api/portfolio/order",
        json={"ticker": "VALE3", "action": "BUY", "quantity": 100},
        headers=auth_headers
    )
    client.post(
        "/api/watchlist",
        json={"ticker": "VALE3"},
        headers=auth_headers
    )
    client.post(
        "/api/alerts",
        json={"ticker": "VALE3", "threshold_type": "above", "threshold_val": 80.0},
        headers=auth_headers
    )
    
    res_port = client.get("/api/portfolio", headers=auth_headers)
    assert len(res_port.json()["holdings"]) == 1
    
    res_watch = client.get("/api/watchlist", headers=auth_headers)
    assert len(res_watch.json()) == 1
    
    res_alerts = client.get("/api/alerts", headers=auth_headers)
    assert len(res_alerts.json()) == 1
    
    clear_res = client.post("/api/portfolio/clear", headers=auth_headers)
    assert clear_res.status_code == 200
    
    data_port = clear_res.json()
    assert data_port["cash_balance"] == 0.0
    assert len(data_port["holdings"]) == 0
    
    res_watch2 = client.get("/api/watchlist", headers=auth_headers)
    assert len(res_watch2.json()) == 0
    
    res_alerts2 = client.get("/api/alerts", headers=auth_headers)
    assert len(res_alerts2.json()) == 0

def test_import_and_clear_b3_portfolio(client, auth_headers):
    import io
    import pandas as pd
    
    client.post("/api/portfolio/clear", headers=auth_headers)
    
    data = {
        "Entrada/Saída": ["Credito", "Credito"],
        "Data": ["10/06/2026", "11/06/2026"],
        "Movimentação": ["Transferência - Liquidação", "Transferência - Liquidação"],
        "Produto": ["PETR4 - PETROLEO BRASILEIRO S.A.", "VALE3 - VALE S.A."],
        "Instituição": ["CORRETORA MOCK", "CORRETORA MOCK"],
        "Quantidade": [10, 5],
        "Preço unitário": [30.0, 70.0],
        "Valor da Operação": [300.0, 350.0]
    }
    df = pd.DataFrame(data)
    
    excel_file = io.BytesIO()
    df.to_excel(excel_file, index=False)
    excel_file.seek(0)
    
    import_res = client.post(
        "/api/portfolio/import",
        files={"file": ("movimentacao.xlsx", excel_file, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
        headers=auth_headers
    )
    assert import_res.status_code == 200
    import_data = import_res.json()
    assert len(import_data["holdings"]) == 2
    
    watchlist_res = client.get("/api/watchlist", headers=auth_headers)
    assert len(watchlist_res.json()) == 2
    
    clear_res = client.post("/api/portfolio/clear", headers=auth_headers)
    assert clear_res.status_code == 200
    
    watchlist_res2 = client.get("/api/watchlist", headers=auth_headers)
    assert len(watchlist_res2.json()) == 0
