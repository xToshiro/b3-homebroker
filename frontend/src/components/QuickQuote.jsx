import React from 'react';
import { TrendingUp, TrendingDown, Clock } from 'lucide-react';

export default function QuickQuote({ quote }) {
  if (!quote || !quote.ticker) {
    return (
      <div className="panel" style={{ height: '100%', justifyContent: 'center', padding: '0 20px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        Selecione um ativo na grade de cotações para iniciar o monitoramento.
      </div>
    );
  }

  const isPositive = quote.change_pct >= 0;
  const formatVolume = (vol) => {
    if (!vol) return '0';
    if (vol >= 1.0e9) return (vol / 1.0e9).toFixed(2) + 'B';
    if (vol >= 1.0e6) return (vol / 1.0e6).toFixed(2) + 'M';
    if (vol >= 1.0e3) return (vol / 1.0e3).toFixed(1) + 'K';
    return vol.toString();
  };

  return (
    <div className="panel" style={{ height: '100%', display: 'flex', flexDirection: 'row', alignItems: 'center', padding: '0 15px', justifyContent: 'space-between' }}>
      
      {/* Ticker and variation info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
        <div>
          <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#fff' }}>{quote.ticker}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginLeft: '8px' }}>B3 S/A</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '1.2rem', fontWeight: 'bold', fontFamily: 'var(--font-mono)' }}>
            R$ {quote.price.toFixed(2)}
          </span>
          <span style={{
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
            fontSize: '0.85rem',
            fontWeight: 'bold',
            color: isPositive ? 'var(--color-green)' : 'var(--color-red)'
          }}>
            {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {isPositive ? '+' : ''}{quote.change.toFixed(2)} ({isPositive ? '+' : ''}{quote.change_pct.toFixed(2)}%)
          </span>
        </div>
      </div>

      {/* Grid details (Open, High, Low, Volume) */}
      <div style={{ display: 'flex', gap: '25px', fontSize: '0.75rem', fontFamily: 'var(--font-mono)' }}>
        <div>
          <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.65rem' }}>ABERTURA</span>
          <span style={{ color: 'var(--text-primary)' }}>R$ {quote.open.toFixed(2)}</span>
        </div>
        <div>
          <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.65rem' }}>MÁXIMA</span>
          <span style={{ color: 'var(--color-green)' }}>R$ {quote.high.toFixed(2)}</span>
        </div>
        <div>
          <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.65rem' }}>MÍNIMA</span>
          <span style={{ color: 'var(--color-red)' }}>R$ {quote.low.toFixed(2)}</span>
        </div>
        <div>
          <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.65rem' }}>VOLUME</span>
          <span style={{ color: 'var(--text-primary)' }}>{formatVolume(quote.volume)}</span>
        </div>
        <div>
          <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.65rem' }}>FECH. ANTERIOR</span>
          <span style={{ color: 'var(--text-secondary)' }}>R$ {quote.prev_close.toFixed(2)}</span>
        </div>
      </div>

      {/* Updated Clock tag */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.65rem', color: 'var(--text-muted)' }}>
        <Clock size={12} />
        <span>ATUALIZADO: {quote.updated_at ? new Date(quote.updated_at).toLocaleTimeString() : '--:--'}</span>
      </div>

    </div>
  );
}
