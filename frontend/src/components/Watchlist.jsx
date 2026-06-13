import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';

export default function Watchlist({ activeTicker, setActiveTicker, watchlist, refreshWatchlist, selectedCharts = [], toggleChartSelection }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Trigger search on query change
  useEffect(() => {
    const delayDebounce = setTimeout(async () => {
      if (searchQuery.trim().length >= 1) {
        try {
          const results = await api.searchStocks(searchQuery);
          setSearchResults(results);
          setIsSearching(true);
        } catch (err) {
          console.error(err);
        }
      } else {
        setSearchResults([]);
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const handleAddTicker = async (ticker) => {
    try {
      await api.addToWatchlist(ticker);
      setSearchQuery('');
      setSearchResults([]);
      setIsSearching(false);
      refreshWatchlist();
      setActiveTicker(ticker);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRemoveTicker = async (e, ticker) => {
    e.stopPropagation(); // Avoid selecting ticker when clicking delete
    try {
      await api.removeFromWatchlist(ticker);
      refreshWatchlist();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header">
        <span>GRADE DE COTAÇÕES (B3)</span>
      </div>

      {/* Search Bar */}
      <div style={{ padding: '10px', borderBottom: '1px solid var(--border-color)', position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-color)', borderRadius: '4px', padding: '2px 8px' }}>
          <Search size={14} color="var(--text-muted)" style={{ marginRight: '6px' }} />
          <input
            type="text"
            placeholder="Pesquisar ativo (ex: PETR4)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#fff',
              width: '100%',
              padding: '6px 0',
              fontSize: '0.85rem'
            }}
          />
        </div>

        {/* Autocomplete Results */}
        {isSearching && searchResults.length > 0 && (
          <div style={{
            position: 'absolute',
            top: '48px',
            left: '10px',
            right: '10px',
            background: '#111827',
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
            zIndex: 10,
            maxHeight: '200px',
            overflowY: 'auto',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)'
          }}>
            {searchResults.map((item) => (
              <div
                key={item.ticker}
                onClick={() => handleAddTicker(item.ticker)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  cursor: 'pointer',
                  borderBottom: '1px solid rgba(255,255,255,0.02)',
                  fontSize: '0.8rem'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <span style={{ fontWeight: 'bold', color: 'var(--color-blue)' }}>{item.ticker}</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px' }}>{item.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Watchlist Grid */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {watchlist.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            Nenhum ativo adicionado. Digite no campo acima para pesquisar.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', textAlign: 'left', fontFamily: 'var(--font-mono)' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '8px 4px', width: '24px', textAlign: 'center' }}></th>
                <th style={{ padding: '8px 4px', fontWeight: '500' }}>Ativo</th>
                <th style={{ padding: '8px 4px', fontWeight: '500', textAlign: 'right' }}>Último</th>
                <th style={{ padding: '8px 4px', fontWeight: '500', textAlign: 'right' }}>Var%</th>
                <th style={{ padding: '8px 4px', width: '24px' }}></th>
              </tr>
            </thead>
            <tbody>
              {watchlist.map((item) => {
                const isActive = item.ticker === activeTicker;
                const isPositive = item.change_pct >= 0;
                const isChecked = selectedCharts.includes(item.ticker);
                return (
                  <tr
                    key={item.ticker}
                    onClick={() => setActiveTicker(item.ticker)}
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.02)',
                      cursor: 'pointer',
                      background: isActive ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                      transition: 'background 0.1s'
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)';
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    <td style={{ padding: '6px 4px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleChartSelection(item.ticker)}
                        style={{ cursor: 'pointer', accentColor: 'var(--color-blue)' }}
                      />
                    </td>
                    <td style={{ padding: '10px 4px', fontWeight: 'bold', color: isActive ? '#fff' : 'var(--text-primary)' }}>{item.ticker}</td>
                    <td style={{ padding: '10px 4px', textAlign: 'right', fontWeight: '500' }}>
                      R$ {item.price.toFixed(2)}
                    </td>
                    <td style={{
                      padding: '10px 4px',
                      textAlign: 'right',
                      fontWeight: 'bold',
                      color: isPositive ? 'var(--color-green)' : 'var(--color-red)'
                    }}>
                      {isPositive ? '+' : ''}{item.change_pct.toFixed(2)}%
                    </td>
                    <td style={{ padding: '10px 4px', textAlign: 'center' }}>
                      <Trash2
                        size={12}
                        color="var(--text-muted)"
                        className="delete-icon"
                        onClick={(e) => handleRemoveTicker(e, item.ticker)}
                        style={{ cursor: 'pointer' }}
                        onMouseEnter={(e) => e.target.style.color = 'var(--color-red)'}
                        onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
