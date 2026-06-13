import React, { useState, useEffect, useCallback } from 'react';
import { LogOut, User as UserIcon, Bell, TrendingUp, RefreshCw, AlertOctagon, Eye, EyeOff } from 'lucide-react';
import { api } from './services/api';
import Watchlist from './components/Watchlist';
import HomebrokerChart from './components/HomebrokerChart';
import QuickQuote from './components/QuickQuote';
import Boleta from './components/Boleta';
import AlertsPanel from './components/AlertsPanel';
import DetailedQuote from './components/DetailedQuote';

export default function App() {
  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [registerMode, setRegisterMode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Dashboard state
  const [activeTicker, setActiveTicker] = useState('PETR4');
  const [quote, setQuote] = useState(null);
  const [watchlist, setWatchlist] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [portfolio, setPortfolio] = useState({ cash_balance: 100000, holdings_value: 0, total_equity: 100000, holdings: [] });
  const [selectedCharts, setSelectedCharts] = useState([]);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [hasInitializedCharts, setHasInitializedCharts] = useState(false);
  
  // UI helpers
  const [globalError, setGlobalError] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState(10000); // default 10s (in ms)

  // Layout states
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [rightPanelMode, setRightPanelMode] = useState('trading'); // 'trading' or 'market'

  // Handle window resizing to recalculate chart grid cols/rows
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sync selected charts with watchlist items (remove deleted tickers)
  useEffect(() => {
    const watchlistTickers = watchlist.map(item => item.ticker);
    setSelectedCharts(prev => prev.filter(ticker => watchlistTickers.includes(ticker)));
  }, [watchlist]);

  // Reset chart initialization when watchlist becomes empty (e.g. cleared)
  useEffect(() => {
    if (watchlist.length === 0) {
      setHasInitializedCharts(false);
    }
  }, [watchlist]);

  // Initial load check: default check the activeTicker once watchlist is ready
  useEffect(() => {
    if (watchlist.length > 0 && !hasInitializedCharts) {
      const watchlistTickers = watchlist.map(item => item.ticker);
      const defaultTicker = watchlistTickers.includes(activeTicker) ? activeTicker : watchlistTickers[0];
      setSelectedCharts([defaultTicker]);
      setHasInitializedCharts(true);
    }
  }, [watchlist, hasInitializedCharts, activeTicker]);

  const toggleChartSelection = (ticker) => {
    setSelectedCharts(prev => {
      if (prev.includes(ticker)) {
        return prev.filter(t => t !== ticker);
      } else {
        return [...prev, ticker];
      }
    });
  };

  const getGridStyle = () => {
    const count = selectedCharts.length;
    if (count <= 1) {
      return { display: 'grid', gridTemplateColumns: '1fr', gridTemplateRows: '1fr', gap: '10px', height: '100%' };
    }
    const isVertical = windowWidth <= 1200 || window.innerHeight > windowWidth;
    if (isVertical) {
      const cols = count >= 2 ? 2 : 1;
      return {
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridAutoRows: '320px',
        gap: '10px',
        height: 'auto'
      };
    } else {
      let cols = 2;
      if (count === 3) cols = 3;
      if (count >= 5) cols = 3;
      const rows = Math.ceil(count / cols);
      const shouldScroll = count > 4;
      if (shouldScroll) {
        return {
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridAutoRows: '320px',
          gap: '10px',
          height: 'auto'
        };
      }
      return {
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
        gap: '10px',
        height: '100%'
      };
    }
  };

  // Check token on mount
  useEffect(() => {
    const checkToken = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const userData = await api.getMe();
          setUser(userData);
          setIsAuthenticated(true);
        } catch (err) {
          api.logout();
        }
      }
    };
    checkToken();
  }, []);

  // Auth actions
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      await api.login(username, password);
      const userData = await api.getMe();
      setUser(userData);
      setIsAuthenticated(true);
      setUsername('');
      setPassword('');
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    try {
      await api.register(username, password);
      setAuthSuccess('Usuário cadastrado com sucesso! Faça o login.');
      setRegisterMode(false);
      setPassword('');
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleLogout = () => {
    api.logout();
    setIsAuthenticated(false);
    setUser(null);
    setQuote(null);
    setWatchlist([]);
    setAlerts([]);
    setPortfolio({ cash_balance: 100000, holdings_value: 0, total_equity: 100000, holdings: [] });
  };

  // Data loading subroutines
  const refreshWatchlist = useCallback(async () => {
    try {
      const data = await api.getWatchlist();
      setWatchlist(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const refreshAlerts = useCallback(async () => {
    try {
      const data = await api.getAlerts();
      setAlerts(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const refreshPortfolio = useCallback(async () => {
    try {
      const data = await api.getPortfolio();
      setPortfolio(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const refreshMarketData = useCallback(async () => {
    if (!activeTicker) return;
    try {
      const quoteData = await api.getQuote(activeTicker);
      setQuote(quoteData);
    } catch (err) {
      setGlobalError(`Falha ao obter cotação para ${activeTicker}: ${err.message}`);
      setTimeout(() => setGlobalError(''), 5000);
    }
  }, [activeTicker]);

  const refreshAllData = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsRefreshing(true);
    await Promise.all([
      refreshWatchlist(),
      refreshAlerts(),
      refreshPortfolio(),
      refreshMarketData()
    ]);
    setIsRefreshing(false);
  }, [isAuthenticated, refreshWatchlist, refreshAlerts, refreshPortfolio, refreshMarketData]);

  // Load dashboard data on login or ticker change
  useEffect(() => {
    if (isAuthenticated) {
      refreshAllData();
    }
  }, [isAuthenticated, activeTicker]);

  // Set up periodic polling for real-time simulation
  useEffect(() => {
    if (!isAuthenticated || refreshInterval <= 0) return;
    const interval = setInterval(() => {
      refreshMarketData();
      refreshWatchlist();
      refreshAlerts();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [isAuthenticated, refreshInterval, refreshMarketData, refreshWatchlist, refreshAlerts]);

  // Check if any alert is triggered
  const hasTriggeredAlert = alerts.some(alert => alert.triggered);

  // Authentication screens
  if (!isAuthenticated) {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
            <TrendingUp size={28} color="var(--color-blue)" />
            <h2 style={{ fontSize: '1.4rem', fontWeight: 'bold', letterSpacing: '0.05em' }}>B3 HOMEBROKER</h2>
          </div>
          
          <h3 style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginBottom: '20px' }}>
            {registerMode ? 'Criar Nova Conta' : 'Área de Monitoramento Privada'}
          </h3>

          <form onSubmit={registerMode ? handleRegister : handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input
              type="text"
              className="input-field"
              placeholder="Usuário"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <input
              type="password"
              className="input-field"
              placeholder="Senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {authError && <div style={{ color: 'var(--color-red)', fontSize: '0.8rem', textAlign: 'left', fontWeight: '500' }}>{authError}</div>}
            {authSuccess && <div style={{ color: 'var(--color-green)', fontSize: '0.8rem', textAlign: 'left', fontWeight: '500' }}>{authSuccess}</div>}

            <button type="submit" className="btn btn-primary" style={{ padding: '10px', fontWeight: 'bold' }}>
              {registerMode ? 'REGISTRAR CONTA' : 'CONECTAR AO HOMEBROKER'}
            </button>
          </form>

          <div style={{ marginTop: '20px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {registerMode ? (
              <p>Já possui cadastro? <span onClick={() => { setRegisterMode(false); setAuthError(''); }} style={{ color: 'var(--color-blue)', cursor: 'pointer', fontWeight: '500' }}>Faça login aqui</span></p>
            ) : (
              <p>Não possui cadastro? <span onClick={() => { setRegisterMode(true); setAuthError(''); }} style={{ color: 'var(--color-blue)', cursor: 'pointer', fontWeight: '500' }}>Cadastre-se aqui</span></p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Dashboard Dashboard View
  return (
    <div className={`homebroker-layout ${hasTriggeredAlert ? 'triggered-alert-active' : ''}`}>
      
      {/* Header Bar */}
      <header className="top-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          <TrendingUp size={22} color="var(--color-blue)" />
          <span style={{ fontSize: '1rem', fontWeight: 'bold', letterSpacing: '0.05em' }}>B3 HOMELAB</span>
          {hasTriggeredAlert && (
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'var(--color-red)', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: 'bold', marginLeft: '10px', boxShadow: '0 0 8px var(--color-red)' }}>
              <AlertOctagon size={12} /> ALERTA DE PREÇO ATIVADO
            </span>
          )}
        </div>

        {/* Global Error Banner */}
        {globalError && (
          <div style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid var(--color-red)', color: 'var(--color-red)', padding: '4px 12px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: '500' }}>
            {globalError}
          </div>
        )}

        {/* Empty space in header tape is now a flex child */}
        <div style={{ flex: 1 }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexShrink: 0 }}>
          {/* Refresh Interval Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Atualizar:</span>
            <select
              value={refreshInterval}
              onChange={(e) => setRefreshInterval(parseInt(e.target.value))}
              style={{
                background: 'rgba(0,0,0,0.3)',
                border: '1px solid var(--border-color)',
                borderRadius: '4px',
                color: '#fff',
                fontSize: '0.7rem',
                padding: '2px 4px',
                cursor: 'pointer'
              }}
            >
              <option value={5000}>5s</option>
              <option value={10000}>10s</option>
              <option value={30000}>30s</option>
              <option value={60000}>1m</option>
              <option value={0}>Manual</option>
            </select>
          </div>

          <button
            onClick={refreshAllData}
            disabled={isRefreshing}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.75rem'
            }}
          >
            <RefreshCw size={14} className={isRefreshing ? 'spin-animation' : ''} />
            <span>Atualizar</span>
          </button>
          
          {/* Layout Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', borderRight: '1px solid var(--border-color)', paddingRight: '15px', marginRight: '5px' }}>
            <button
              onClick={() => setShowRightPanel(!showRightPanel)}
              className="toggle-sidebar-btn"
              style={{
                background: 'transparent',
                border: 'none',
                color: showRightPanel ? 'var(--color-blue)' : 'var(--text-secondary)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.75rem',
                fontWeight: '500'
              }}
              title={showRightPanel ? "Ocultar Painel Lateral" : "Mostrar Painel Lateral"}
            >
              {showRightPanel ? <EyeOff size={14} /> : <Eye size={14} />}
              <span>{showRightPanel ? "Ocultar Lateral" : "Mostrar Lateral"}</span>
            </button>
            
            {showRightPanel && (
              <select
                value={rightPanelMode}
                onChange={(e) => setRightPanelMode(e.target.value)}
                style={{
                  background: 'rgba(0,0,0,0.3)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '4px',
                  color: '#fff',
                  fontSize: '0.7rem',
                  padding: '2px 4px',
                  cursor: 'pointer'
                }}
              >
                <option value="trading">Boleta & Alertas</option>
                <option value="market">Cotação Rápida</option>
              </select>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <UserIcon size={14} />
            <span>Olá, <strong style={{ color: '#fff' }}>{user?.username}</strong></span>
          </div>

          <button
            onClick={handleLogout}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--color-red)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.8rem',
              fontWeight: '500'
            }}
          >
            <LogOut size={14} />
            <span>Sair</span>
          </button>
        </div>
      </header>

      {/* Ticker Tape Ribbon (standalone row below header) */}
      {watchlist.length > 0 && (
        <div className="ticker-tape-ribbon">
          <div className="ticker-tape">
            {[...watchlist, ...watchlist].map((item, index) => {
              const isUp = item.change_pct >= 0;
              return (
                <div key={`${item.ticker}-${index}`} className="ticker-tape-item" onClick={() => setActiveTicker(item.ticker)}>
                  <span className="ticker-tape-symbol">{item.ticker}</span>
                  <span className="ticker-tape-price">R$ {item.price.toFixed(2)}</span>
                  <span className={`ticker-tape-change ${isUp ? 'up' : 'down'}`}>
                    {isUp ? '▲' : '▼'} {Math.abs(item.change_pct).toFixed(2)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Grid Workspace */}
      <main className={`main-content ${!showRightPanel ? 'hide-right-panel' : ''} ${rightPanelMode === 'market' ? 'market-mode' : ''}`}>
        
        {/* Left Side watchlist column */}
        <div className="watchlist-panel">
          <Watchlist
            activeTicker={activeTicker}
            setActiveTicker={setActiveTicker}
            watchlist={watchlist}
            refreshWatchlist={refreshWatchlist}
            selectedCharts={selectedCharts}
            toggleChartSelection={toggleChartSelection}
          />
        </div>

        {/* Central chart area */}
        <div className="center-area">
          <div style={{ height: '50px' }}>
            <QuickQuote quote={quote} />
          </div>
          <div style={
            (windowWidth <= 1200 || window.innerHeight > windowWidth)
              ? { height: 'auto' }
              : { height: '100%', overflowY: 'auto' }
          }>
            {selectedCharts.length === 0 ? (
              <div className="panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', padding: '20px', textAlign: 'center' }}>
                <span style={{ fontWeight: 'bold', fontSize: '1rem', color: '#fff', marginBottom: '8px' }}>Nenhum gráfico aberto</span>
                <span>Selecione um ativo marcando a caixa de seleção na Grade de Cotações.</span>
              </div>
            ) : (
              <div className="charts-grid" style={getGridStyle()}>
                {selectedCharts.map(ticker => (
                  <HomebrokerChart
                    key={ticker}
                    ticker={ticker}
                    holdings={portfolio.holdings}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side components rendered directly for CSS grid mapping */}
        {showRightPanel && rightPanelMode === 'trading' && (
          <div className="boleta-panel-container">
            <Boleta
              activeTicker={activeTicker}
              portfolio={portfolio}
              refreshPortfolio={refreshPortfolio}
              refreshWatchlist={refreshWatchlist}
              refreshAlerts={refreshAlerts}
              activePrice={quote?.price || 0}
            />
          </div>
        )}

        {showRightPanel && rightPanelMode === 'trading' && (
          <div className="alerts-panel-container">
            <AlertsPanel
              activeTicker={activeTicker}
              alerts={alerts}
              refreshAlerts={refreshAlerts}
            />
          </div>
        )}

        {showRightPanel && rightPanelMode === 'market' && (
          <div className="detailed-quote-panel-container">
            <DetailedQuote quote={quote} />
          </div>
        )}
      </main>
    </div>
  );
}
