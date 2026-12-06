// ============================================================================
// SCADA Footer - Status Bar & Fieldbus Diagnostic Telemetry
// ============================================================================

import React from 'react';
import { Activity, CheckCircle, Wifi, Shield, Flame, Clock } from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';

export const Footer: React.FC = () => {
  const plant = useScadaStore((s) => s.plant);
  const f0 = useScadaStore((s) => s.accumulatedF0);

  const activeProcess = plant.processes.find((p) => p.status === 'running');
  const simSec = Math.floor(plant.simulationTime);
  const hrs = Math.floor(simSec / 3600);
  const mins = Math.floor((simSec % 3600) / 60);
  const secs = simSec % 60;
  const timeFormatted = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <footer
      style={{
        height: 'var(--footer-height)',
        background: '#07090e',
        borderTop: '1px solid var(--scada-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        fontSize: '11px',
        fontFamily: 'var(--font-mono)',
        color: 'var(--scada-text-dim)',
        userSelect: 'none',
        zIndex: 30,
      }}
    >
      {/* Fieldbus & Controller Health */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#10b981',
              boxShadow: '0 0 6px #10b981',
            }}
          />
          <span style={{ color: '#e2e8f0', fontWeight: 600 }}>CPU S7-1500F: RUN</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Wifi size={12} color="#38bdf8" />
          <span>PROFINET: 100 Mbps (OK)</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <CheckCircle size={12} color="#10b981" />
          <span>VALVE BANK V1/V2: ONLINE</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Shield size={12} color={plant.system.airPressureHealthy ? '#10b981' : '#ef4444'} />
          <span style={{ color: plant.system.airPressureHealthy ? 'var(--scada-text-dim)' : '#f43f5e' }}>
            AIR PRESSURE: {plant.system.airPressureHealthy ? 'HEALTHY (6.2 Bar)' : 'LOW FAULT'}
          </span>
        </div>
      </div>

      {/* Process & F0 Status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {activeProcess ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#38bdf8' }}>
            <Activity size={13} className="animate-pulse" />
            <span style={{ fontWeight: 600 }}>
              {activeProcess.name} - Step {activeProcess.currentStep + 1}/{activeProcess.steps.length}: {activeProcess.steps[activeProcess.currentStep]?.operation}
            </span>
          </div>
        ) : (
          <span style={{ color: 'var(--scada-text-dim)' }}>PROCESS: IDLE / READY</span>
        )}

        {/* F0 Lethality counter */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: '#111827',
            padding: '2px 8px',
            borderRadius: '4px',
            border: '1px solid #1f2937',
            color: f0 >= 15 ? '#10b981' : '#f59e0b',
          }}
        >
          <Flame size={12} />
          <span>F0 LETHALITY: <strong>{f0.toFixed(2)} min</strong></span>
        </div>

        {/* Total Simulation Time */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Clock size={12} color="#94a3b8" />
          <span>SIM TIME: {timeFormatted}</span>
        </div>
      </div>
    </footer>
  );
};
