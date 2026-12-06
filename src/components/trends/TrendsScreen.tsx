// ============================================================================
// Real-time Process Trends Screen - Multi-Pen Industrial Strip Chart
// ============================================================================

import React, { useState } from 'react';
import {
  LineChart as LineChartIcon, Pause, Play, Download, Trash2,
  Sliders, Eye, EyeOff, Activity
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  Tooltip, CartesianGrid, Legend
} from 'recharts';
import { useScadaStore } from '../../store/useScadaStore';
import { scadaAudio } from '../../utils/soundEffects';

interface TrendPen {
  id: string;
  key: string;
  label: string;
  color: string;
  unit: string;
  yAxisId: 'left' | 'right';
  visible: boolean;
}

export const TrendsScreen: React.FC = () => {
  const trendHistory = useScadaStore((s) => s.trendHistory);
  const plant = useScadaStore((s) => s.plant);

  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [pens, setPens] = useState<TrendPen[]>([
    { id: 'TS01', key: 'TS01', label: 'TS01 (MV01 Temp)', color: '#fb923c', unit: '°C', yAxisId: 'left', visible: true },
    { id: 'TS03', key: 'TS03', label: 'TS03 (MV01 Drain Temp)', color: '#f59e0b', unit: '°C', yAxisId: 'left', visible: true },
    { id: 'TS10', key: 'TS10', label: 'TS10 (HV01 Temp)', color: '#10b981', unit: '°C', yAxisId: 'left', visible: false },
    { id: 'PT01', key: 'PT01', label: 'PT01 (MV01 Pressure)', color: '#38bdf8', unit: 'Bar', yAxisId: 'left', visible: true },
    { id: 'PT05', key: 'PT05', label: 'PT05 (HV01 Pressure)', color: '#818cf8', unit: 'Bar', yAxisId: 'left', visible: false },
    { id: 'MV01_Level', key: 'MV01_Level', label: 'MV01 Level', color: '#0284c7', unit: 'L', yAxisId: 'right', visible: true },
    { id: 'LC03', key: 'LC03', label: 'LC03 (MV01 Weight)', color: '#c084fc', unit: 'Kg', yAxisId: 'right', visible: false },
    { id: 'F0', key: 'F0', label: 'F0 Lethality', color: '#f43f5e', unit: 'min', yAxisId: 'left', visible: true },
  ]);

  const togglePen = (id: string) => {
    scadaAudio.playClick();
    setPens((prev) =>
      prev.map((p) => (p.id === id ? { ...p, visible: !p.visible } : p))
    );
  };

  // Export CSV
  const handleExportCsv = () => {
    scadaAudio.playClick();
    if (trendHistory.length === 0) return;

    const headers = ['Time', 'TimeSec', 'TS01', 'TS03', 'TS10', 'PT01', 'PT05', 'MV01_Level', 'LC03', 'F0'];
    const rows = trendHistory.map((r) =>
      [r.timeStr, r.timeSec, r.TS01, r.TS03, r.TS10, r.PT01, r.PT05, r.MV01_Level, r.LC03, r.F0].join(',')
    );

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `scada_trend_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Display data
  const data = isPaused ? trendHistory : trendHistory;

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        overflowY: 'auto',
        padding: '20px',
        backgroundColor: '#07090e',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      {/* Title & Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-hmi)', fontSize: '20px', color: '#fff', letterSpacing: '0.5px' }}>
            REAL-TIME MULTI-PEN TREND HISTORIAN
          </h2>
          <p style={{ color: 'var(--scada-text-muted)', fontSize: '13px' }}>
            Process Variables: Temperature, Pressure, Level, Weight & Lethality
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => {
              scadaAudio.playClick();
              setIsPaused(!isPaused);
            }}
            className={`scada-btn ${isPaused ? 'scada-btn-amber' : ''}`}
          >
            {isPaused ? <Play size={14} /> : <Pause size={14} />}
            <span>{isPaused ? 'RESUME STREAM' : 'FREEZE BUFFER'}</span>
          </button>

          <button
            onClick={handleExportCsv}
            className="scada-btn scada-btn-primary"
          >
            <Download size={14} /> EXPORT CSV
          </button>
        </div>
      </div>

      {/* Pens Toggle Bar */}
      <div
        className="scada-card"
        style={{
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          background: 'var(--scada-surface)',
        }}
      >
        <span style={{ fontSize: '11px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)', marginRight: '6px' }}>
          ACTIVE PENS:
        </span>
        {pens.map((pen) => (
          <button
            key={pen.id}
            onClick={() => togglePen(pen.id)}
            style={{
              padding: '4px 10px',
              borderRadius: '4px',
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              border: `1px solid ${pen.visible ? pen.color : '#1f2c42'}`,
              background: pen.visible ? 'rgba(255, 255, 255, 0.05)' : 'transparent',
              color: pen.visible ? pen.color : '#64748b',
              transition: 'all 0.15s ease',
            }}
          >
            <div
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: pen.visible ? pen.color : '#475569',
              }}
            />
            <span>{pen.label}</span>
          </button>
        ))}
      </div>

      {/* Main Chart Card */}
      <div
        className="scada-card"
        style={{
          flex: 1,
          minHeight: '440px',
          padding: '16px',
          background: 'var(--scada-surface)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ flex: 1, width: '100%', minHeight: '380px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#172233" />
              <XAxis
                dataKey="timeStr"
                stroke="#64748b"
                tick={{ fontSize: 10, fill: '#64748b', fontFamily: 'JetBrains Mono' }}
              />
              {/* Left Y Axis for Temp & Pressure */}
              <YAxis
                yAxisId="left"
                stroke="#94a3b8"
                tick={{ fontSize: 10, fill: '#94a3b8', fontFamily: 'JetBrains Mono' }}
                domain={[0, 150]}
                label={{ value: 'Temp (°C) / Press (Bar)', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 10 }}
              />
              {/* Right Y Axis for Level & Weight */}
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="#0284c7"
                tick={{ fontSize: 10, fill: '#0284c7', fontFamily: 'JetBrains Mono' }}
                domain={[0, 3200]}
                label={{ value: 'Level (L) / Weight (Kg)', angle: 90, position: 'insideRight', fill: '#0284c7', fontSize: 10 }}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: '#090d14',
                  borderColor: '#1e293b',
                  borderRadius: '6px',
                  fontFamily: 'JetBrains Mono',
                  fontSize: '11px',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
                }}
              />

              <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'JetBrains Mono', paddingTop: '10px' }} />

              {pens
                .filter((p) => p.visible)
                .map((p) => (
                  <Line
                    key={p.id}
                    yAxisId={p.yAxisId}
                    type="monotone"
                    dataKey={p.key}
                    name={`${p.label} [${p.unit}]`}
                    stroke={p.color}
                    dot={false}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
