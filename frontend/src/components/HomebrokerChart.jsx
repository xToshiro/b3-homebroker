import React, { useEffect, useRef, useState } from 'react';
import { createChart } from 'lightweight-charts';
import { api } from '../services/api';

export default function HomebrokerChart({ ticker, holdings = [] }) {
  const [timeRange, setTimeRange] = useState('3mo');
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const candlestickSeriesRef = useRef(null);
  const volumeSeriesRef = useRef(null);
  const priceLineRef = useRef(null);

  // Initialize TradingView Chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Create the chart instance
    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight || 300,
      layout: {
        background: { color: '#0d111a' },
        textColor: '#9ca3af',
        fontSize: 11,
        fontFamily: "'JetBrains Mono', monospace",
      },
      grid: {
        vertLines: { color: 'rgba(255, 255, 255, 0.03)' },
        horzLines: { color: 'rgba(255, 255, 255, 0.03)' },
      },
      crosshair: {
        mode: 1, // Normal crosshair
        vertLine: {
          color: '#3b82f6',
          width: 1,
          style: 3, // Dotted
          labelBackgroundColor: '#1e3a8a',
        },
        horzLine: {
          color: '#3b82f6',
          width: 1,
          style: 3,
          labelBackgroundColor: '#1e3a8a',
        },
      },
      timeScale: {
        borderColor: 'rgba(255, 255, 255, 0.08)',
        timeVisible: false,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: 'rgba(255, 255, 255, 0.08)',
      },
    });

    chartRef.current = chart;

    // Add Candlestick Series
    const candlestickSeries = chart.addCandlestickSeries({
      upColor: '#10b981',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    });
    candlestickSeriesRef.current = candlestickSeries;

    // Add Volume Series (Histogram)
    const volumeSeries = chart.addHistogramSeries({
      color: '#26a69a',
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: '', // overlay volume on the main price scale
    });
    
    // Position volume at the bottom 25% of the chart
    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        top: 0.75,
        bottom: 0,
      },
    });
    volumeSeriesRef.current = volumeSeries;

    // Set up ResizeObserver to handle layout container changes perfectly
    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      if (chartRef.current) {
        chartRef.current.applyOptions({ width, height });
        chartRef.current.timeScale().fitContent();
      }
    });

    if (chartContainerRef.current) {
      resizeObserver.observe(chartContainerRef.current);
    }

    // Clean up on unmount
    return () => {
      resizeObserver.disconnect();
      chart.remove();
    };
  }, []);

  // Fetch history data when ticker or timeRange changes
  useEffect(() => {
    let active = true;
    const fetchHistory = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await api.getHistory(ticker, timeRange);
        if (active) {
          setHistoryData(data);
        }
      } catch (err) {
        if (active) {
          setError(`Erro ao carregar histórico: ${err.message}`);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchHistory();
    return () => {
      active = false;
    };
  }, [ticker, timeRange]);

  // Update chart data whenever historyData changes
  useEffect(() => {
    if (!candlestickSeriesRef.current || !volumeSeriesRef.current || !historyData || historyData.length === 0) {
      return;
    }

    // Set prices
    candlestickSeriesRef.current.setData(historyData);

    // Prepare volume data
    const volumeData = historyData.map(item => ({
      time: item.time,
      value: item.volume,
      color: item.close >= item.open ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'
    }));
    volumeSeriesRef.current.setData(volumeData);

    // Auto fit content
    if (chartRef.current) {
      chartRef.current.timeScale().fitContent();
    }
  }, [historyData]);

  // Update or draw horizontal price line for portfolio entry point (average price)
  useEffect(() => {
    if (!candlestickSeriesRef.current) return;

    if (priceLineRef.current) {
      try {
        candlestickSeriesRef.current.removePriceLine(priceLineRef.current);
      } catch (e) {
        console.error(e);
      }
      priceLineRef.current = null;
    }

    const holding = holdings.find(h => h.ticker === ticker);
    if (holding && holding.average_price > 0 && historyData.length > 0) {
      priceLineRef.current = candlestickSeriesRef.current.createPriceLine({
        price: holding.average_price,
        color: '#f59e0b', // Amber/orange
        lineWidth: 1.5,
        lineStyle: 2, // Dashed
        axisLabelVisible: true,
        title: `P. Médio (R$ ${holding.average_price.toFixed(2)})`,
      });
    }
  }, [holdings, ticker, historyData]);

  return (
    <div className="panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div className="panel-header">
        <span>GRÁFICO INTERATIVO - {ticker}</span>
        <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
          {['1mo', '3mo', '6mo', '1y'].map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              style={{
                background: timeRange === range ? 'var(--color-blue)' : 'rgba(255, 255, 255, 0.05)',
                border: 'none',
                color: '#fff',
                padding: '3px 8px',
                borderRadius: '3px',
                fontSize: '0.7rem',
                cursor: 'pointer'
              }}
            >
              {range.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      
      <div style={{ flex: 1, position: 'relative', minHeight: '200px' }}>
        <div ref={chartContainerRef} style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }} />
        {loading && (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(11, 15, 25, 0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 5, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Carregando dados...
          </div>
        )}
        {error && (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(11, 15, 25, 0.9)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 5, fontSize: '0.8rem', color: 'var(--color-red)', padding: '10px', textAlign: 'center' }}>
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
