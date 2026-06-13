import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

/**
 * Changelog:
 * - Cotação Rápida Row Fix: Replaced hardcoded row constraints in Cotação Rápida (market mode) media queries to prevent trailing empty vertical layout gaps on portrait view screens.
 * - Desktop Chart Scrolling: When more than 4 charts are selected on desktop, the workspace grid transitions from stretching mode to vertical scrolling (overflowY: 'auto'), with each row sized at 320px to prevent charts from squishing into tiny unreadable heights.
 * - Overlapping Boleta Fix: Resolved a CSS flexbox height bug where flex: 1 on the charts grid wrapper inside a height: auto parent container (.center-area) caused the parent height to collapse to minimums. The grid container overflowed, causing the Boleta panel to render directly over the bottom charts. Overriding the child style to flex: none and height: auto inside the portrait media query allows the charts grid to determine the parent height, pushing the Boleta panel cleanly underneath the charts.
 */

export default function Boleta({ activeTicker, portfolio, refreshPortfolio, refreshWatchlist, refreshAlerts, activePrice }) {
  const [ticker, setTicker] = useState(activeTicker);
  const [quantity, setQuantity] = useState(100);
  const [action, setAction] = useState('BUY'); // 'BUY' or 'SELL'
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [isEditingCash, setIsEditingCash] = useState(false);
  const [cashInput, setCashInput] = useState('');
  const [activeTab, setActiveTab] = useState('table'); // 'table' or 'allocation'
  const [isCollapsed, setIsCollapsed] = useState(false);

  const startEditingCash = () => {
    setCashInput(portfolio.cash_balance?.toString() || '0');
    setIsEditingCash(true);
  };

  const saveCashBalance = async () => {
    try {
      const parsed = parseFloat(cashInput);
      if (isNaN(parsed) || parsed < 0) {
        setError('Saldo inválido.');
        return;
      }
      await api.updateCashBalance(parsed);
      setIsEditingCash(false);
      refreshPortfolio();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleClearPortfolio = async () => {
    if (!window.confirm("Deseja realmente limpar todos os ativos da carteira e zerar o saldo em conta?")) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      await api.clearPortfolio();
      setSuccess('Carteira limpa com sucesso!');
      refreshPortfolio();
      if (refreshWatchlist) {
        refreshWatchlist();
      }
      if (refreshAlerts) {
        refreshAlerts();
      }
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFileImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setError('');
    setSuccess('');

    try {
      await api.importPortfolio(file);
      setSuccess('Planilha B3 importada com sucesso!');
      refreshPortfolio();
      if (refreshWatchlist) {
        refreshWatchlist();
      }
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    }
  };

  const renderDonutChart = () => {
    const holdings = portfolio.holdings || [];
    const total = holdings.reduce((sum, h) => sum + h.current_value, 0);
    if (total <= 0) {
      return (
        <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
          Nenhum ativo para alocação.
        </div>
      );
    }

    let accumulatedPercent = 0;
    const colors = [
      '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', 
      '#ec4899', '#06b6d4', '#14b8a6', '#f43f5e', '#a855f7'
    ];

    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '15px 10px 20px 10px', overflowY: 'auto', flex: 1 }}>
        <div style={{ position: 'relative', width: '120px', height: '120px', flexShrink: 0 }}>
          <svg width="120" height="120" viewBox="0 0 42 42" style={{ transform: 'rotate(-90deg)', width: '100%', height: '100%' }}>
            <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="rgba(255,255,255,0.03)" strokeWidth="4.5" />
            {holdings.map((h, idx) => {
              const percent = (h.current_value / total) * 100;
              const strokeDasharray = `${percent} ${100 - percent}`;
              const strokeDashoffset = 100 - accumulatedPercent;
              accumulatedPercent += percent;
              return (
                <circle
                  key={h.ticker}
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="transparent"
                  stroke={colors[idx % colors.length]}
                  strokeWidth="4.5"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={strokeDashoffset}
                  style={{ transition: 'stroke-dashoffset 0.3s' }}
                />
              );
            })}
          </svg>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', fontSize: '0.62rem', color: 'var(--text-secondary)', textAlign: 'center', pointerEvents: 'none' }}>
            <span>Total Alocado</span>
            <strong style={{ color: '#fff', fontSize: '0.72rem', fontFamily: 'var(--font-mono)' }}>R$ {total.toFixed(0)}</strong>
          </div>
        </div>

        {/* Legend Grid */}
        <div style={{ width: '100%', marginTop: '15px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 12px', fontSize: '0.68rem', padding: '0 5px' }}>
          {holdings.map((h, idx) => (
            <div key={h.ticker} style={{ display: 'flex', alignItems: 'center', gap: '4px', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
              <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: colors[idx % colors.length], flexShrink: 0 }} />
              <span style={{ fontWeight: 'bold', flexShrink: 0 }}>{h.ticker}</span>
              <span style={{ color: 'var(--text-secondary)', marginLeft: 'auto' }}>{((h.current_value / total) * 100).toFixed(1)}%</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Sync ticker with active selection
  useEffect(() => {
    setTicker(activeTicker);
  }, [activeTicker]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!ticker) {
      setError('Por favor, informe o ativo.');
      return;
    }
    if (quantity <= 0) {
      setError('A quantidade deve ser maior que zero.');
      return;
    }

    try {
      await api.executeOrder(ticker, action, quantity);
      setSuccess(`Ordem de ${action === 'BUY' ? 'COMPRA' : 'VENDA'} executada com sucesso!`);
      refreshPortfolio();
      
      // Auto fade success message
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.message);
    }
  };

  const estimatedValue = activePrice ? quantity * activePrice : 0;

  return (
    <div className="panel" style={{ height: isCollapsed ? 'auto' : '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header">
        <span>BOLETA & SIMULADOR FINANCEIRO</span>
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--color-blue)',
            cursor: 'pointer',
            fontSize: '0.75rem',
            fontWeight: 'bold',
            padding: '2px 6px',
            textTransform: 'none'
          }}
        >
          {isCollapsed ? '[Mostrar]' : '[Ocultar]'}
        </button>
      </div>

      {!isCollapsed && (
        <>
          {/* Simulated Order Form */}
          <form onSubmit={handleSubmit} style={{ padding: '12px', borderBottom: '1px solid var(--border-color)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Ativo</label>
                <input
                  type="text"
                  className="input-field"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase().trim())}
                  style={{ fontWeight: 'bold' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Quantidade</label>
                <input
                  type="number"
                  className="input-field"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 0))}
                  style={{ fontFamily: 'var(--font-mono)' }}
                />
              </div>
            </div>

            {/* Action Toggle */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
              <button
                type="button"
                className="btn"
                onClick={() => setAction('BUY')}
                style={{
                  flex: 1,
                  background: action === 'BUY' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255,255,255,0.02)',
                  border: `1px solid ${action === 'BUY' ? 'var(--color-green)' : 'var(--border-color)'}`,
                  color: action === 'BUY' ? 'var(--color-green)' : 'var(--text-secondary)',
                  padding: '6px'
                }}
              >
                COMPRA
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => setAction('SELL')}
                style={{
                  flex: 1,
                  background: action === 'SELL' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255,255,255,0.02)',
                  border: `1px solid ${action === 'SELL' ? 'var(--color-red)' : 'var(--border-color)'}`,
                  color: action === 'SELL' ? 'var(--color-red)' : 'var(--text-secondary)',
                  padding: '6px'
                }}
              >
                VENDA
              </button>
            </div>

            {/* Estimate box */}
            {activePrice > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '10px', background: 'rgba(0,0,0,0.15)', padding: '6px 8px', borderRadius: '4px' }}>
                <span>Preço Ref: R$ {activePrice.toFixed(2)}</span>
                <span>Est. Total: <strong style={{ color: '#fff' }}>R$ {estimatedValue.toFixed(2)}</strong></span>
              </div>
            )}

            {error && <div style={{ color: 'var(--color-red)', fontSize: '0.75rem', marginBottom: '8px', fontWeight: '500' }}>{error}</div>}
            {success && <div style={{ color: 'var(--color-green)', fontSize: '0.75rem', marginBottom: '8px', fontWeight: '500' }}>{success}</div>}

            <button
              type="submit"
              className="btn"
              style={{
                width: '100%',
                background: action === 'BUY' ? 'var(--color-green)' : 'var(--color-red)',
                color: '#fff',
                fontWeight: 'bold',
                padding: '8px'
              }}
            >
              ENVIAR ORDEM DE {action === 'BUY' ? 'COMPRA' : 'VENDA'}
            </button>
          </form>

          {/* Virtual Balances */}
          <div style={{ padding: '12px', borderBottom: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.1)', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', fontSize: '0.75rem', textAlign: 'center' }}>
            <div>
              <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.62rem', marginBottom: '2px' }}>SALDO EM CONTA</span>
              {isEditingCash ? (
                <div style={{ display: 'flex', gap: '4px', flexDirection: 'column', alignItems: 'center' }}>
                  <input
                    type="number"
                    value={cashInput}
                    onChange={(e) => setCashInput(e.target.value)}
                    style={{
                      background: 'rgba(0,0,0,0.5)',
                      border: '1px solid var(--color-blue)',
                      color: '#fff',
                      borderRadius: '3px',
                      padding: '2px 4px',
                      fontSize: '0.7rem',
                      width: '70px',
                      textAlign: 'center',
                      fontFamily: 'var(--font-mono)'
                    }}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveCashBalance();
                      if (e.key === 'Escape') setIsEditingCash(false);
                    }}
                  />
                  <div style={{ display: 'flex', gap: '3px' }}>
                    <span onClick={saveCashBalance} style={{ color: 'var(--color-green)', cursor: 'pointer', fontSize: '0.65rem', fontWeight: 'bold' }}>✓</span>
                    <span onClick={() => setIsEditingCash(false)} style={{ color: 'var(--color-red)', cursor: 'pointer', fontSize: '0.65rem', fontWeight: 'bold', marginLeft: '5px' }}>✗</span>
                  </div>
                </div>
              ) : (
                <div 
                  style={{ display: 'flex', gap: '4px', justifyContent: 'center', alignItems: 'center', cursor: 'pointer' }} 
                  onClick={startEditingCash} 
                  title="Clique para editar o saldo virtual"
                >
                  <strong style={{ fontFamily: 'var(--font-mono)' }}>R$ {portfolio.cash_balance?.toFixed(2) || '0.00'}</strong>
                  <span style={{ color: 'var(--color-blue)', fontSize: '0.6rem' }}>✎</span>
                </div>
              )}
            </div>
            <div>
              <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.62rem', marginBottom: '2px' }}>VALOR ATIVOS</span>
              <strong style={{ fontFamily: 'var(--font-mono)' }}>R$ {portfolio.holdings_value?.toFixed(2) || '0.00'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--text-secondary)', display: 'block', fontSize: '0.62rem', marginBottom: '2px' }}>PATRIMÔNIO</span>
              <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-blue)' }}>R$ {portfolio.total_equity?.toFixed(2) || '0.00'}</strong>
            </div>
          </div>

          {/* Portfolio Holdings */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            <div className="panel-header" style={{ borderTop: 'none', borderBottom: '1px solid var(--border-color)', fontSize: '0.75rem', background: 'rgba(0,0,0,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>ATIVOS EM CARTEIRA</span>
              <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                <button
                  onClick={handleClearPortfolio}
                  style={{
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: '3px',
                    color: 'var(--color-red)',
                    padding: '2px 6px',
                    fontSize: '0.65rem',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  Limpar
                </button>
                <label
                  htmlFor="b3-import-file"
                  style={{
                    background: 'rgba(59, 130, 246, 0.15)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '3px',
                    color: 'var(--color-blue)',
                    padding: '2px 6px',
                    fontSize: '0.65rem',
                    cursor: 'pointer',
                    fontWeight: 'bold',
                    display: 'inline-block'
                  }}
                >
                  Importar B3
                </label>
                <input
                  id="b3-import-file"
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={handleFileImport}
                  style={{ display: 'none' }}
                />
              </div>
            </div>

            {/* Tab Headers */}
            {portfolio.holdings && portfolio.holdings.length > 0 && (
              <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', background: 'rgba(0,0,0,0.08)', fontSize: '0.7rem' }}>
                <button
                  onClick={() => setActiveTab('table')}
                  style={{
                    flex: 1,
                    padding: '6px 0',
                    background: activeTab === 'table' ? 'rgba(255,255,255,0.02)' : 'transparent',
                    border: 'none',
                    color: activeTab === 'table' ? 'var(--color-blue)' : 'var(--text-secondary)',
                    borderBottom: activeTab === 'table' ? '2px solid var(--color-blue)' : 'none',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  Tabela
                </button>
                <button
                  onClick={() => setActiveTab('allocation')}
                  style={{
                    flex: 1,
                    padding: '6px 0',
                    background: activeTab === 'allocation' ? 'rgba(255,255,255,0.02)' : 'transparent',
                    border: 'none',
                    color: activeTab === 'allocation' ? 'var(--color-blue)' : 'var(--text-secondary)',
                    borderBottom: activeTab === 'allocation' ? '2px solid var(--color-blue)' : 'none',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  Alocação
                </button>
              </div>
            )}

            {/* Tab Content */}
            {(!portfolio.holdings || portfolio.holdings.length === 0) ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                Nenhum ativo em carteira. Simule uma compra acima ou importe a planilha B3!
              </div>
            ) : activeTab === 'allocation' ? (
              renderDonutChart()
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', textAlign: 'left', fontFamily: 'var(--font-mono)' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '6px 8px', fontWeight: '500' }}>Ativo</th>
                    <th style={{ padding: '6px 8px', fontWeight: '500', textAlign: 'right' }}>Qtd</th>
                    <th style={{ padding: '6px 8px', fontWeight: '500', textAlign: 'right' }}>PMédio</th>
                    <th style={{ padding: '6px 8px', fontWeight: '500', textAlign: 'right' }}>Lucro/Prej</th>
                  </tr>
                </thead>
                <tbody>
                  {portfolio.holdings.map((holding) => {
                    const isProfit = holding.profit_loss >= 0;
                    return (
                      <tr
                        key={holding.ticker}
                        style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.02)' }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.01)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '8px', fontWeight: 'bold' }}>{holding.ticker}</td>
                        <td style={{ padding: '8px', textAlign: 'right' }}>{holding.quantity}</td>
                        <td style={{ padding: '8px', textAlign: 'right' }}>R$ {holding.average_price.toFixed(2)}</td>
                        <td style={{
                          padding: '8px',
                          textAlign: 'right',
                          fontWeight: 'bold',
                          color: isProfit ? 'var(--color-green)' : 'var(--color-red)'
                        }}>
                          {isProfit ? '+' : ''}{holding.profit_loss_pct.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}
