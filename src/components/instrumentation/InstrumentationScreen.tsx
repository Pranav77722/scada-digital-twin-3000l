// ============================================================================
// Instrumentation & Valve Bank Screen
// FDS Section 2.8.3 (Valves PV01-PV208) & Section 2.8.4 (Sensors TS01-TS19, PT01-08)
// ============================================================================

import React, { useState } from 'react';
import {
  Gauge, Search, Filter, Sliders, Activity, Thermometer,
  Zap, ToggleLeft, ToggleRight, CheckCircle2, AlertTriangle
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { SENSOR_CONFIGS } from '../../simulation/plantConfig';
import { scadaAudio } from '../../utils/soundEffects';

export const InstrumentationScreen: React.FC = () => {
  const plant = useScadaStore((s) => s.plant);
  const setSelected = useScadaStore((s) => s.setSelectedEquipment);
  const setValve = useScadaStore((s) => s.setValve);

  const [activeTab, setActiveTab] = useState<'sensors' | 'valves' | 'equipment'>('sensors');
  const [vesselFilter, setVesselFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const isManualMode = plant.mode === 'manual';

  // Filter Sensors
  const filteredSensors = SENSOR_CONFIGS.filter((s) => {
    if (vesselFilter !== 'ALL' && s.vessel !== vesselFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return s.id.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
    }
    return true;
  });

  // Filter Valves
  const valvesList = Object.values(plant.valves).filter((v) => {
    if (vesselFilter !== 'ALL' && v.vessel !== vesselFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return v.id.toLowerCase().includes(q) || v.description.toLowerCase().includes(q);
    }
    return true;
  });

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
      {/* Header & Sub-Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-hmi)', fontSize: '20px', color: '#fff', letterSpacing: '0.5px' }}>
            INSTRUMENTATION & VALVE BANK (FDS IO LIST)
          </h2>
          <p style={{ color: 'var(--scada-text-muted)', fontSize: '13px' }}>
            Sensors TS01-TS19, PT01-PT08, LC03 & Pneumatic Valve Banks V1/V2
          </p>
        </div>

        {/* Tab Selector */}
        <div
          style={{
            display: 'flex',
            background: '#0d131d',
            padding: '3px',
            borderRadius: '6px',
            border: '1px solid var(--scada-border)',
          }}
        >
          <button
            onClick={() => {
              scadaAudio.playClick();
              setActiveTab('sensors');
            }}
            className="scada-btn"
            style={{
              border: 'none',
              background: activeTab === 'sensors' ? '#1e3a8a' : 'transparent',
              color: activeTab === 'sensors' ? '#60a5fa' : 'var(--scada-text-muted)',
            }}
          >
            <Thermometer size={14} /> SENSORS ({SENSOR_CONFIGS.length})
          </button>
          <button
            onClick={() => {
              scadaAudio.playClick();
              setActiveTab('valves');
            }}
            className="scada-btn"
            style={{
              border: 'none',
              background: activeTab === 'valves' ? '#1e3a8a' : 'transparent',
              color: activeTab === 'valves' ? '#60a5fa' : 'var(--scada-text-muted)',
            }}
          >
            <Zap size={14} /> VALVE BANK ({Object.keys(plant.valves).length})
          </button>
          <button
            onClick={() => {
              scadaAudio.playClick();
              setActiveTab('equipment');
            }}
            className="scada-btn"
            style={{
              border: 'none',
              background: activeTab === 'equipment' ? '#1e3a8a' : 'transparent',
              color: activeTab === 'equipment' ? '#60a5fa' : 'var(--scada-text-muted)',
            }}
          >
            <Activity size={14} /> PUMPS, MIXERS &amp; FILTERS
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div
        className="scada-card"
        style={{
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        {/* Vessel Filter Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)' }}>
            FILTER BY VESSEL:
          </span>
          {['ALL', 'MV01', 'MV02', 'HV01', 'HV02'].map((v) => (
            <button
              key={v}
              onClick={() => {
                scadaAudio.playClick();
                setVesselFilter(v);
              }}
              style={{
                padding: '3px 10px',
                borderRadius: '4px',
                fontSize: '11px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 600,
                border: vesselFilter === v ? '1px solid #3b82f6' : '1px solid #1f2c42',
                background: vesselFilter === v ? '#1e293b' : 'transparent',
                color: vesselFilter === v ? '#38bdf8' : 'var(--scada-text-muted)',
                cursor: 'pointer',
              }}
            >
              {v}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div style={{ position: 'relative', width: '240px' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 9, color: '#64748b' }} />
          <input
            type="text"
            placeholder="Search Tag or Description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '6px 10px 6px 30px',
              borderRadius: '6px',
              background: '#090d14',
              border: '1px solid var(--scada-border)',
              color: '#fff',
              fontSize: '12px',
              fontFamily: 'var(--font-mono)',
              outline: 'none',
            }}
          />
        </div>
      </div>

      {/* TAB 1: SENSORS GRID */}
      {activeTab === 'sensors' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '12px',
          }}
        >
          {filteredSensors.map((sc) => {
            const reading = plant.sensors[sc.id];
            const val = reading?.value ?? 0;
            const pct = Math.min(100, Math.max(0, ((val - sc.minRange) / (sc.maxRange - sc.minRange)) * 100));

            return (
              <div
                key={sc.id}
                onClick={() => setSelected({ type: 'sensor', id: sc.id })}
                className="scada-card"
                style={{
                  padding: '12px',
                  cursor: 'pointer',
                  border: '1px solid var(--scada-border)',
                  background: 'var(--scada-surface)',
                  transition: 'border-color 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontSize: '14px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                    {sc.id}
                  </span>
                  <span
                    style={{
                      fontSize: '10px',
                      padding: '1px 5px',
                      borderRadius: '3px',
                      background: '#1e293b',
                      color: '#94a3b8',
                      fontFamily: 'var(--font-mono)',
                    }}
                  >
                    {sc.vessel || 'LINE'}
                  </span>
                </div>

                <div
                  style={{
                    fontSize: '11px',
                    color: 'var(--scada-text-muted)',
                    height: '28px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {sc.description}
                </div>

                {/* Big Live Value Readout */}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', margin: '8px 0 6px 0' }}>
                  <span
                    style={{
                      fontSize: '22px',
                      fontWeight: 700,
                      fontFamily: 'var(--font-mono)',
                      color: val > 100 ? '#fb923c' : val > 2.5 ? '#f43f5e' : '#fff',
                    }}
                  >
                    {val.toFixed(2)}
                  </span>
                  <span style={{ fontSize: '13px', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                    {sc.unit}
                  </span>
                </div>

                {/* Range Bar Gauge */}
                <div style={{ width: '100%', height: '5px', background: '#090d14', borderRadius: '3px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: val > 100 ? '#fb923c' : '#38bdf8',
                      transition: 'width 0.2s ease',
                    }}
                  />
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '9px',
                    color: 'var(--scada-text-dim)',
                    fontFamily: 'var(--font-mono)',
                    marginTop: '4px',
                  }}
                >
                  <span>{sc.minRange} {sc.unit}</span>
                  <span>{sc.maxRange} {sc.unit}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: VALVE BANK MATRIX */}
      {activeTab === 'valves' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '10px',
          }}
        >
          {valvesList.map((v) => {
            const isOpen = v.actualState === 'open';
            return (
              <div
                key={v.id}
                onClick={() => setSelected({ type: 'valve', id: v.id })}
                className="scada-card"
                style={{
                  padding: '12px',
                  cursor: 'pointer',
                  border: isOpen ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid var(--scada-border)',
                  background: isOpen ? 'rgba(6, 78, 59, 0.15)' : 'var(--scada-surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: isOpen ? '#10b981' : '#f1f5f9' }}>
                      {v.id}
                    </span>
                    {v.isManualOverride && (
                      <span style={{ fontSize: '9px', background: '#d97706', color: '#000', padding: '0 4px', borderRadius: '2px', fontWeight: 700 }}>
                        OVR
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: '11px',
                      color: 'var(--scada-text-muted)',
                      marginTop: '2px',
                      maxWidth: '160px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {v.description}
                  </div>
                </div>

                {/* Valve Toggle Button */}
                <button
                  disabled={!isManualMode}
                  onClick={(e) => {
                    e.stopPropagation();
                    scadaAudio.playClick();
                    setValve(v.id, !isOpen);
                  }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '4px',
                    border: 'none',
                    cursor: isManualMode ? 'pointer' : 'default',
                    opacity: isManualMode ? 1 : 0.6,
                    fontSize: '11px',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    background: isOpen ? '#10b981' : '#334155',
                    color: isOpen ? '#042f2e' : '#cbd5e1',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {v.actualState.toUpperCase()}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: PUMPS & MIXERS */}
      {activeTab === 'equipment' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Centrifugal Pumps */}
          <div className="scada-card" style={{ padding: '16px' }}>
            <h3 style={{ fontSize: '15px', color: '#fff', fontFamily: 'var(--font-hmi)', marginBottom: '12px' }}>
              CENTRIFUGAL PUMPS (CFP01, CFP02, CFP03)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
              {Object.values(plant.pumps).map((p) => {
                const isRunning = p.state === 'running';
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelected({ type: 'pump', id: p.id })}
                    style={{
                      padding: '14px',
                      borderRadius: '6px',
                      background: '#090d14',
                      border: isRunning ? '1px solid #10b981' : '1px solid var(--scada-border)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '15px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#fff' }}>
                        {p.id}
                      </span>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: isRunning ? '#064e3b' : '#1e293b',
                          color: isRunning ? '#6ee7b7' : '#94a3b8',
                        }}
                      >
                        {p.state.toUpperCase()}
                      </span>
                    </div>

                    <div style={{ fontSize: '11px', color: 'var(--scada-text-muted)', margin: '4px 0 10px 0' }}>
                      {p.description}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <div>
                        <div style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>ACTUAL SPEED</div>
                        <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: isRunning ? '#10b981' : '#64748b' }}>
                          {Math.round(p.speedActual)} RPM
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>SETPOINT</div>
                        <div style={{ fontSize: '15px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                          {p.speedSetpoint} RPM
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Agitators & Mixers */}
          <div className="scada-card" style={{ padding: '16px' }}>
            <h3 style={{ fontSize: '15px', color: '#fff', fontFamily: 'var(--font-hmi)', marginBottom: '12px' }}>
              VESSEL AGITATOR MIXING MOTORS (MM01, MM02)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
              {Object.values(plant.mixers).map((m) => {
                const isRunning = m.state === 'running';
                return (
                  <div
                    key={m.id}
                    onClick={() => setSelected({ type: 'mixer', id: m.id })}
                    style={{
                      padding: '14px',
                      borderRadius: '6px',
                      background: '#090d14',
                      border: isRunning ? '1px solid #10b981' : '1px solid var(--scada-border)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '15px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#fff' }}>
                        {m.id} ({m.vessel})
                      </span>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: isRunning ? '#064e3b' : '#1e293b',
                          color: isRunning ? '#6ee7b7' : '#94a3b8',
                        }}
                      >
                        {m.state.toUpperCase()}
                      </span>
                    </div>

                    <div style={{ fontSize: '11px', color: 'var(--scada-text-muted)', margin: '4px 0 10px 0' }}>
                      {m.description}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <div>
                        <div style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>ACTUAL SPEED</div>
                        <div style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: isRunning ? '#10b981' : '#64748b' }}>
                          {Math.round(m.speedActual)} RPM
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>SETPOINT</div>
                        <div style={{ fontSize: '15px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                          {m.speedSetpoint} RPM
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cartridge Filtration Skid */}
          <div className="scada-card" style={{ padding: '16px' }}>
            <h3 style={{ fontSize: '15px', color: '#fff', fontFamily: 'var(--font-hmi)', marginBottom: '12px' }}>
              STERILE CARTRIDGE FILTRATION SKID (F01 0.45µm, F02 0.22µm)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
              {Object.values(plant.filters).map((f) => (
                <div
                  key={f.id}
                  onClick={() => setSelected({ type: 'filter', id: f.id })}
                  style={{
                    padding: '14px',
                    borderRadius: '6px',
                    background: '#090d14',
                    border: f.isFlowing ? '1px solid #10b981' : '1px solid var(--scada-border)',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '15px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#fff' }}>
                      {f.id} ({f.micronRating})
                    </span>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '4px',
                        background: f.isSterilized ? '#064e3b' : '#1e293b',
                        color: f.isSterilized ? '#6ee7b7' : '#fbbf24',
                      }}
                    >
                      {f.isSterilized ? 'STERILIZED' : 'UNSTERILIZED'}
                    </span>
                  </div>

                  <div style={{ fontSize: '11px', color: 'var(--scada-text-muted)', margin: '4px 0 10px 0' }}>
                    {f.description}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>FLOW / ΔP</div>
                      <div style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: f.isFlowing ? '#10b981' : '#94a3b8' }}>
                        {f.flowRateLPerSec.toFixed(1)} L/s • ΔP {f.differentialPressure.toFixed(2)} Bar
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>TEMP / FOULING</div>
                      <div style={{ fontSize: '14px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                        {f.temperature.toFixed(1)} °C • {f.foulingPercent.toFixed(1)}%
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
