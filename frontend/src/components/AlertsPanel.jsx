import React, { useState } from 'react';
import { Bell, Trash2, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';

export default function AlertsPanel({ activeTicker, alerts, refreshAlerts }) {
  const [thresholdType, setThresholdType] = useState('above'); // 'above' or 'below'
  const [thresholdVal, setThresholdVal] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!activeTicker) {
      setError('Selecione um ativo para configurar um alerta.');
      return;
    }
    if (!thresholdVal || parseFloat(thresholdVal) <= 0) {
      setError('Informe um valor de preço válido.');
      return;
    }

    try {
      await api.createAlert(activeTicker, thresholdType, thresholdVal);
      setSuccess(`Alerta para ${activeTicker} configurado com sucesso!`);
      setThresholdVal('');
      refreshAlerts();
      
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteAlert = async (alertId) => {
    try {
      await api.deleteAlert(alertId);
      refreshAlerts();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header">
        <span>CONFIGURAÇÃO DE ALERTAS</span>
      </div>

      {/* Alert Creator Form */}
      <form onSubmit={handleCreateAlert} style={{ padding: '12px', borderBottom: '1px solid var(--border-color)' }}>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
          Configurar alerta para o ativo selecionado: <strong style={{ color: 'var(--color-blue)' }}>{activeTicker || 'Nenhum'}</strong>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '8px', marginBottom: '8px' }}>
          <select
            className="input-field"
            value={thresholdType}
            onChange={(e) => setThresholdType(e.target.value)}
            style={{ fontSize: '0.8rem' }}
          >
            <option value="above">Preço Acima de</option>
            <option value="below">Preço Abaixo de</option>
          </select>
          <input
            type="number"
            step="0.01"
            className="input-field"
            placeholder="Preço (R$)"
            value={thresholdVal}
            onChange={(e) => setThresholdVal(e.target.value)}
            style={{ fontFamily: 'var(--font-mono)' }}
          />
        </div>

        {error && <div style={{ color: 'var(--color-red)', fontSize: '0.75rem', marginBottom: '6px', fontWeight: '500' }}>{error}</div>}
        {success && <div style={{ color: 'var(--color-green)', fontSize: '0.75rem', marginBottom: '6px', fontWeight: '500' }}>{success}</div>}

        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '0.8rem', padding: '6px' }}
        >
          <Bell size={14} /> Ativar Alerta
        </button>
      </form>

      {/* Alerts List */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {alerts.length === 0 ? (
          <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
            Nenhum alerta ativo no momento.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.75rem', textAlign: 'left', fontFamily: 'var(--font-mono)' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '6px 8px', fontWeight: '500' }}>Ativo</th>
                <th style={{ padding: '6px 8px', fontWeight: '500' }}>Condição</th>
                <th style={{ padding: '6px 8px', fontWeight: '500', textAlign: 'center' }}>Status</th>
                <th style={{ padding: '6px 8px', width: '30px' }}></th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((alert) => (
                <tr
                  key={alert.id}
                  style={{
                    borderBottom: '1px solid rgba(255, 255, 255, 0.02)',
                    background: alert.triggered ? 'rgba(239, 68, 68, 0.08)' : 'transparent'
                  }}
                >
                  <td style={{ padding: '8px', fontWeight: 'bold' }}>{alert.ticker}</td>
                  <td style={{ padding: '8px', color: 'var(--text-primary)' }}>
                    {alert.threshold_type === 'above' ? '≥' : '≤'} R$ {alert.threshold_val.toFixed(2)}
                  </td>
                  <td style={{ padding: '8px', textAlign: 'center' }}>
                    {alert.triggered ? (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '2px',
                        background: 'rgba(239, 68, 68, 0.2)',
                        color: 'var(--color-red)',
                        padding: '2px 6px',
                        borderRadius: '10px',
                        fontSize: '0.65rem',
                        fontWeight: 'bold'
                      }}>
                        <AlertTriangle size={10} /> ATIVADO
                      </span>
                    ) : (
                      <span style={{
                        color: 'var(--text-muted)',
                        fontSize: '0.65rem'
                      }}>
                        MONITORANDO
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '8px', textAlign: 'center' }}>
                    <Trash2
                      size={12}
                      color="var(--text-muted)"
                      onClick={() => handleDeleteAlert(alert.id)}
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={(e) => e.target.style.color = 'var(--color-red)'}
                      onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
