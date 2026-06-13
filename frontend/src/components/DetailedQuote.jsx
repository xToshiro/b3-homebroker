import React, { useState } from 'react';
import { api } from '../services/api';

export default function DetailedQuote({ quote }) {
  const [activeSubTab, setActiveSubTab] = useState('quote'); // 'quote' or 'options'

  if (!quote || !quote.ticker) {
    return (
      <div className="panel" style={{ height: '100%', justifyContent: 'center', alignItems: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', padding: '20px' }}>
        Selecione um ativo na grade para ver detalhes.
      </div>
    );
  }

  const isPositive = quote.change_pct >= 0;
  
  // Calculate mock bid/ask based on current price
  const bidPrice = quote.price > 0 ? quote.price - 0.01 : 0;
  const askPrice = quote.price > 0 ? quote.price + 0.01 : 0;
  
  // Calculate businesses count and financial volume
  const volume = quote.volume || 0;
  const financialVolume = volume * quote.price;
  const businessCount = volume > 0 ? Math.floor(volume / 120) : 0;

  const formatBRL = (val) => {
    if (!val) return 'R$ 0,00';
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const formatVolume = (val) => {
    if (!val) return '0';
    if (val >= 1.0e9) return (val / 1.0e9).toFixed(2) + 'B';
    if (val >= 1.0e6) return (val / 1.0e6).toFixed(2) + 'M';
    if (val >= 1.0e3) return (val / 1.0e3).toFixed(1) + 'K';
    return val.toLocaleString('pt-BR');
  };

  // Generate mock options dynamically based on ticker prefix (e.g. PETR4 -> PETR)
  const getMockOptions = (ticker) => {
    const prefix = ticker.replace(/[0-9]/g, '').slice(0, 4);
    return [
      { code: `${prefix}G410`, type: 'CALL', strike: quote.price * 1.02, price: quote.price * 0.04, expiry: '17/07/2026' },
      { code: `${prefix}S410`, type: 'PUT', strike: quote.price * 0.98, price: quote.price * 0.035, expiry: '17/07/2026' },
      { code: `${prefix}G420`, type: 'CALL', strike: quote.price * 1.05, price: quote.price * 0.02, expiry: '17/07/2026' },
      { code: `${prefix}S420`, type: 'PUT', strike: quote.price * 0.95, price: quote.price * 0.015, expiry: '17/07/2026' },
    ];
  };

  const options = getMockOptions(quote.ticker);

  return (
    <div className="panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header" style={{ padding: '4px 10px 0 10px', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', fontSize: '0.75rem' }}>
          <span>COTAÇÃO RÁPIDA - {quote.ticker}</span>
        </div>
        
        {/* Sub-Tabs */}
        <div style={{ display: 'flex', gap: '15px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <button
            onClick={() => setActiveSubTab('quote')}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: activeSubTab === 'quote' ? '2px solid var(--color-blue)' : '2px solid transparent',
              color: activeSubTab === 'quote' ? '#fff' : 'var(--text-secondary)',
              padding: '6px 4px',
              fontSize: '0.8rem',
              fontWeight: activeSubTab === 'quote' ? 'bold' : 'normal',
              cursor: 'pointer'
            }}
          >
            Cotação
          </button>
          <button
            onClick={() => setActiveSubTab('options')}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: activeSubTab === 'options' ? '2px solid var(--color-blue)' : '2px solid transparent',
              color: activeSubTab === 'options' ? '#fff' : 'var(--text-secondary)',
              padding: '6px 4px',
              fontSize: '0.8rem',
              fontWeight: activeSubTab === 'options' ? 'bold' : 'normal',
              cursor: 'pointer'
            }}
          >
            Opções
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
        {activeSubTab === 'quote' ? (
          <div>
            {/* Header banner */}
            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '10px', borderRadius: '4px', border: '1px solid var(--border-color)', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ fontSize: '0.9rem', color: '#fff', display: 'block' }}>{quote.ticker}</strong>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>B3 S/A Ordinárias/Preferenciais</span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <strong style={{ fontSize: '1rem', color: '#fff', fontFamily: 'var(--font-mono)' }}>
                  R$ {quote.price.toFixed(2)}
                </strong>
                <span style={{
                  display: 'block',
                  fontSize: '0.75rem',
                  fontWeight: 'bold',
                  color: isPositive ? 'var(--color-green)' : 'var(--color-red)'
                }}>
                  {isPositive ? '▲' : '▼'} {isPositive ? '+' : ''}{quote.change_pct.toFixed(2)}%
                </span>
              </div>
            </div>

            {/* Grid Metrics */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              
              {/* Quotes columns */}
              <div>
                <h4 style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '4px', marginBottom: '8px', fontWeight: 'bold' }}>COTAÇÕES</h4>
                <table style={{ width: '100%', fontSize: '0.75rem', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)' }}>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.01)' }}>
                      <td style={{ padding: '4px 0', color: 'var(--text-secondary)' }}>Abertura</td>
                      <td style={{ padding: '4px 0', textAlign: 'right', color: '#fff' }}>R$ {quote.open.toFixed(2)}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.01)' }}>
                      <td style={{ padding: '4px 0', color: 'var(--text-secondary)' }}>Máxima</td>
                      <td style={{ padding: '4px 0', textAlign: 'right', color: 'var(--color-green)' }}>R$ {quote.high.toFixed(2)}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.01)' }}>
                      <td style={{ padding: '4px 0', color: 'var(--text-secondary)' }}>Mínima</td>
                      <td style={{ padding: '4px 0', textAlign: 'right', color: 'var(--color-red)' }}>R$ {quote.low.toFixed(2)}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.01)' }}>
                      <td style={{ padding: '4px 0', color: 'var(--text-secondary)' }}>Oferta Compra</td>
                      <td style={{ padding: '4px 0', textAlign: 'right', color: 'var(--color-green)' }}>R$ {bidPrice.toFixed(2)}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '4px 0', color: 'var(--text-secondary)' }}>Oferta Venda</td>
                      <td style={{ padding: '4px 0', textAlign: 'right', color: 'var(--color-red)' }}>R$ {askPrice.toFixed(2)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Volume Column */}
              <div>
                <h4 style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '4px', marginBottom: '8px', fontWeight: 'bold' }}>VOLUME</h4>
                <table style={{ width: '100%', fontSize: '0.75rem', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)' }}>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.01)' }}>
                      <td style={{ padding: '4px 0', color: 'var(--text-secondary)' }}>Financeiro</td>
                      <td style={{ padding: '4px 0', textAlign: 'right', color: '#fff' }}>{formatBRL(financialVolume)}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.01)' }}>
                      <td style={{ padding: '4px 0', color: 'var(--text-secondary)' }}>Quantidade</td>
                      <td style={{ padding: '4px 0', textAlign: 'right', color: '#fff' }}>{formatVolume(volume)}</td>
                    </tr>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.01)' }}>
                      <td style={{ padding: '4px 0', color: 'var(--text-secondary)' }}>Negócios</td>
                      <td style={{ padding: '4px 0', textAlign: 'right', color: '#fff' }}>{businessCount.toLocaleString('pt-BR')}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '4px 0', color: 'var(--text-secondary)' }}>Última Cot.</td>
                      <td style={{ padding: '4px 0', textAlign: 'right', color: 'var(--color-blue)' }}>
                        {quote.updated_at ? new Date(quote.updated_at).toLocaleTimeString() : '--:--:--'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

            </div>
          </div>
        ) : (
          <div>
            <h4 style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '4px', marginBottom: '10px', fontWeight: 'bold' }}>
              OPÇÕES DISPONÍVEIS ({quote.ticker})
            </h4>
            <table style={{ width: '100%', fontSize: '0.7rem', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)', textAlign: 'left' }}>
                  <th style={{ padding: '4px 0', fontWeight: '500' }}>Série</th>
                  <th style={{ padding: '4px 0', fontWeight: '500' }}>Tipo</th>
                  <th style={{ padding: '4px 0', fontWeight: '500', textAlign: 'right' }}>Strike</th>
                  <th style={{ padding: '4px 0', fontWeight: '500', textAlign: 'right' }}>Preço</th>
                </tr>
              </thead>
              <tbody>
                {options.map((opt) => (
                  <tr key={opt.code} style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.01)' }}>
                    <td style={{ padding: '6px 0', fontWeight: 'bold', color: 'var(--color-blue)' }}>{opt.code}</td>
                    <td style={{ padding: '6px 0', color: opt.type === 'CALL' ? 'var(--color-green)' : 'var(--color-amber)' }}>{opt.type}</td>
                    <td style={{ padding: '6px 0', textAlign: 'right' }}>R$ {opt.strike.toFixed(2)}</td>
                    <td style={{ padding: '6px 0', textAlign: 'right', fontWeight: 'bold', color: '#fff' }}>R$ {opt.price.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
