// ============================================================================
// SCADA Header - Industrial Top Control Bar
// ============================================================================

import React, { useState, useEffect } from 'react';
import {
  Play, Pause, FastForward, ShieldAlert, AlertOctagon,
  Flame, CheckCircle, RefreshCw, Cpu
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { scadaAudio } from '../../utils/soundEffects';

export const Header: React.FC = () => {
  const plant = useScadaStore((s) => s.plant);
  const activePage = useScadaStore((s) => s.activePage);
  const setActivePage = useScadaStore((s) => s.setActivePage);
  const setSpeed = useScadaStore((s) => s.setSpeed);
  const togglePause = useScadaStore((s) => s.togglePause);
  const setMode = useScadaStore((s) => s.setMode);
  const setSterileMode = useScadaStore((s) => s.setSterileMode);
  const setEStop = useScadaStore((s) => s.setEStop);
  const loadPreset = useScadaStore((s) => s.loadPreset);

  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString('en-GB'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const activeAlarmCount = plant.alarms.filter((a) => a.state === 'active').length;
  const isEmergencyActive =
    plant.emergencyStop.mfgArea ||
    plant.emergencyStop.holdingArea ||
    plant.emergencyStop.mainPanel;

  return (
    <header
      style={{
        height: 'var(--header-height)',
        background: 'var(--scada-surface)',
        borderBottom: '1px solid var(--scada-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px',
        userSelect: 'none',
        zIndex: 40,
      }}
    >
      {/* Brand & Project Metadata */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '38px',
            height: '38px',
            borderRadius: '6px',
            background: 'linear-gradient(135deg, #1e3a8a 0%, #065f46 100%)',
            border: '1px solid #3b82f6',
            boxShadow: '0 0 10px rgba(59, 130, 246, 0.3)',
          }}
        >
          <Cpu size={22} color="#60a5fa" />
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontFamily: 'var(--font-hmi)',
                fontWeight: 700,
                fontSize: '15px',
                letterSpacing: '0.8px',
                color: '#f8fafc',
              }}
            >
              STERICON PHARMA PVT. LTD.
            </span>
            <span
              style={{
                fontSize: '10px',
                padding: '1px 6px',
                borderRadius: '3px',
                background: '#1e293b',
                color: '#38bdf8',
                border: '1px solid #334155',
                fontFamily: 'var(--font-mono)',
              }}
            >
              3000 L STERILE MFG PLANT
            </span>
          </div>
          <div
            style={{
              fontSize: '11px',
              color: 'var(--scada-text-dim)',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <span>FDS: SES_FDS_Sterile_R03</span>
            <span>•</span>
            <span>PLC: Siemens S7-1500F</span>
            <span>•</span>
            <span style={{ color: '#10b981' }}>DIGITAL TWIN ONLINE</span>
          </div>
        </div>
      </div>

      {/* Center Controls: Mode, Presets, Simulation Speed */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Operating Mode Selector */}
        <div
          style={{
            display: 'flex',
            background: '#07090e',
            borderRadius: '6px',
            padding: '2px',
            border: '1px solid var(--scada-border)',
          }}
        >
          <button
            onClick={() => {
              scadaAudio.playClick();
              setMode('auto');
            }}
            style={{
              padding: '4px 10px',
              fontSize: '11px',
              fontFamily: 'var(--font-hmi)',
              fontWeight: 700,
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              background: plant.mode === 'auto' ? '#10b981' : 'transparent',
              color: plant.mode === 'auto' ? '#042f2e' : 'var(--scada-text-muted)',
              transition: 'all 0.15s ease',
            }}
          >
            AUTO
          </button>
          <button
            onClick={() => {
              scadaAudio.playClick();
              setMode('manual');
            }}
            style={{
              padding: '4px 10px',
              fontSize: '11px',
              fontFamily: 'var(--font-hmi)',
              fontWeight: 700,
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              background: plant.mode === 'manual' ? '#f59e0b' : 'transparent',
              color: plant.mode === 'manual' ? '#451a03' : 'var(--scada-text-muted)',
              transition: 'all 0.15s ease',
            }}
          >
            MANUAL
          </button>
        </div>

        {/* Sterile Mode Selector */}
        <button
          onClick={() => {
            scadaAudio.playClick();
            setSterileMode(!plant.sterileMode);
          }}
          style={{
            padding: '5px 10px',
            fontSize: '11px',
            fontFamily: 'var(--font-hmi)',
            fontWeight: 700,
            borderRadius: '6px',
            border: `1px solid ${plant.sterileMode ? '#10b981' : '#334155'}`,
            background: plant.sterileMode ? 'rgba(6, 78, 59, 0.8)' : '#07090e',
            color: plant.sterileMode ? '#6ee7b7' : '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            cursor: 'pointer',
            boxShadow: plant.sterileMode ? '0 0 10px rgba(16, 185, 129, 0.3)' : 'none',
            transition: 'all 0.15s ease',
          }}
          title="Toggle Aseptic Sterile Mode (positive N2 blanket & sterile barrier monitoring)"
        >
          <Flame size={13} color={plant.sterileMode ? '#34d399' : '#64748b'} />
          <span>STERILE: {plant.sterileMode ? 'ON' : 'OFF'}</span>
        </button>

        {/* Speed Multiplier & Play/Pause */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: '#07090e',
            borderRadius: '6px',
            padding: '2px 6px',
            border: '1px solid var(--scada-border)',
          }}
        >
          <button
            onClick={() => {
              scadaAudio.playClick();
              togglePause();
            }}
            style={{
              background: plant.simulation.isPaused ? '#ef4444' : '#10b981',
              border: 'none',
              borderRadius: '4px',
              color: '#fff',
              width: '26px',
              height: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
            title={plant.simulation.isPaused ? 'Resume Simulation' : 'Pause Simulation'}
          >
            {plant.simulation.isPaused ? <Play size={13} /> : <Pause size={13} />}
          </button>

          {[1, 2, 5, 10].map((s) => (
            <button
              key={s}
              onClick={() => {
                scadaAudio.playClick();
                setSpeed(s);
              }}
              style={{
                background: plant.simulation.speed === s ? '#1e3a8a' : 'transparent',
                color: plant.simulation.speed === s ? '#60a5fa' : 'var(--scada-text-muted)',
                border: 'none',
                borderRadius: '3px',
                fontSize: '11px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 600,
                padding: '3px 6px',
                cursor: 'pointer',
              }}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Quick Demo Scenarios Dropdown */}
        <div style={{ position: 'relative' }}>
          <select
            onChange={(e) => {
              scadaAudio.playClick();
              loadPreset(e.target.value as any);
            }}
            defaultValue=""
            style={{
              background: 'var(--scada-surface-elevated)',
              border: '1px solid var(--scada-border)',
              color: 'var(--scada-text-main)',
              borderRadius: '6px',
              padding: '5px 10px',
              fontSize: '12px',
              fontFamily: 'var(--font-hmi)',
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="" disabled>Load Demo Scenario...</option>
            <option value="clean">Reset / Standby Initial State</option>
            <option value="sterile_filtration">Sterile Filtration &amp; Flow (Active Transfer)</option>
            <option value="sip_active">SIP Cycle (122°C Sterilization Hold + F0)</option>
            <option value="batch_ready">Batch Compounding (2400L WFI + Agitator)</option>
            <option value="fault_overpressure">Safety Trip (PT01 Overpressure &gt; 3.0 Bar)</option>
          </select>
        </div>
      </div>

      {/* Right Controls: Alarms, Emergency Stops, Clock */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Alarms Shortcut */}
        <button
          onClick={() => {
            scadaAudio.playClick();
            setActivePage('alarms');
          }}
          style={{
            background: activeAlarmCount > 0 ? '#4c0519' : 'var(--scada-surface-elevated)',
            border: `1px solid ${activeAlarmCount > 0 ? '#f43f5e' : 'var(--scada-border)'}`,
            borderRadius: '6px',
            padding: '5px 10px',
            color: activeAlarmCount > 0 ? '#f43f5e' : 'var(--scada-text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            fontSize: '12px',
            fontFamily: 'var(--font-hmi)',
            fontWeight: 700,
          }}
        >
          <ShieldAlert size={16} />
          <span>ALARMS</span>
          <span
            style={{
              background: activeAlarmCount > 0 ? '#f43f5e' : '#334155',
              color: '#fff',
              fontSize: '10px',
              padding: '1px 6px',
              borderRadius: '10px',
            }}
          >
            {activeAlarmCount}
          </span>
        </button>

        {/* Emergency Stop Switch (MFG Area PB) */}
        <button
          onClick={() => {
            const next = !plant.emergencyStop.mfgArea;
            if (next) scadaAudio.playCriticalAlarm();
            setEStop('mfgArea', next);
          }}
          style={{
            background: plant.emergencyStop.mfgArea
              ? '#dc2626'
              : 'linear-gradient(180deg, #991b1b 0%, #450a0a 100%)',
            border: '2px solid #ef4444',
            borderRadius: '6px',
            padding: '4px 12px',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            fontSize: '11px',
            fontFamily: 'var(--font-hmi)',
            fontWeight: 800,
            letterSpacing: '0.8px',
            boxShadow: plant.emergencyStop.mfgArea
              ? '0 0 16px rgba(239, 68, 68, 0.8)'
              : 'none',
          }}
          title="MFG Area Emergency Stop Push Button (I1.0)"
        >
          <AlertOctagon size={16} />
          <span>{plant.emergencyStop.mfgArea ? 'E-STOP TRIPPED' : 'E-STOP'}</span>
        </button>

        {/* Industrial Digital Clock */}
        <div className="scada-digital-box" style={{ minWidth: '85px', justifyContent: 'center' }}>
          {timeStr || '12:00:00'}
        </div>
      </div>
    </header>
  );
};
