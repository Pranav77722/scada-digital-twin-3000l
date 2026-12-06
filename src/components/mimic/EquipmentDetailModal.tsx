// ============================================================================
// Equipment Detail Modal - Deep Diagnostic & Manual Control Faceplate
// ============================================================================

import React from 'react';
import { X, Play, Square, ShieldCheck } from 'lucide-react';
import type { VesselId, FilterId } from '../../types';
import { useScadaStore } from '../../store/useScadaStore';
import { scadaAudio } from '../../utils/soundEffects';

export const EquipmentDetailModal: React.FC = () => {
  const selected = useScadaStore((s) => s.selectedEquipment);
  const setSelected = useScadaStore((s) => s.setSelectedEquipment);
  const plant = useScadaStore((s) => s.plant);
  const setValve = useScadaStore((s) => s.setValve);
  const setPump = useScadaStore((s) => s.setPump);
  const setMixer = useScadaStore((s) => s.setMixer);
  const setMode = useScadaStore((s) => s.setMode);
  const flushFilter = useScadaStore((s) => s.flushFilter);
  const runFilterIntegrityTest = useScadaStore((s) => s.runFilterIntegrityTest);

  if (!selected) return null;

  const { type, id } = selected;
  const isManualMode = plant.mode === 'manual';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
      }}
      onClick={() => setSelected(null)}
    >
      <div
        className="scada-card-glow"
        style={{
          width: '460px',
          maxWidth: '92vw',
          background: 'var(--scada-surface-elevated)',
          borderRadius: '10px',
          border: '1px solid #3b82f6',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Faceplate Header */}
        <div
          style={{
            background: 'linear-gradient(90deg, #1e3a8a 0%, #0f172a 100%)',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #1e3a8a',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontFamily: 'var(--font-hmi)',
                fontWeight: 700,
                fontSize: '16px',
                color: '#fff',
              }}
            >
              FACEPLATE: {id}
            </span>
            <span
              style={{
                fontSize: '11px',
                padding: '2px 6px',
                borderRadius: '3px',
                background: '#1e40af',
                color: '#93c5fd',
                fontFamily: 'var(--font-mono)',
              }}
            >
              {type.toUpperCase()}
            </span>
          </div>

          <button
            onClick={() => {
              scadaAudio.playClick();
              setSelected(null);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              padding: '2px',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Faceplate Content */}
        <div style={{ padding: '16px' }}>
          {/* Mode Warning */}
          {!isManualMode && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                padding: '8px 12px',
                background: '#172554',
                border: '1px solid #1e40af',
                borderRadius: '6px',
                color: '#93c5fd',
                fontSize: '12px',
                marginBottom: '14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={16} />
                <span>Plant is in <strong>AUTO</strong> mode. Switch to <strong>MANUAL</strong> to operate directly.</span>
              </div>
              <button
                onClick={() => {
                  scadaAudio.playClick();
                  setMode('manual');
                }}
                className="scada-btn scada-btn-amber"
                style={{ padding: '3px 8px', fontSize: '11px', whiteSpace: 'nowrap' }}
              >
                MANUAL MODE
              </button>
            </div>
          )}

          {/* Type: VESSEL */}
          {type === 'vessel' && plant.vessels[id as VesselId] && (() => {
            const v = plant.vessels[id as VesselId];
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <h4 style={{ color: '#fff', fontSize: '15px', marginBottom: '2px' }}>{v.config.name}</h4>
                  <p style={{ color: 'var(--scada-text-muted)', fontSize: '12px' }}>{v.config.description}</p>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '10px',
                  }}
                >
                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>LEVEL</span>
                    <span style={{ fontSize: '16px', color: '#38bdf8' }}>{v.level.toFixed(1)} L ({v.levelPercent.toFixed(1)}%)</span>
                  </div>

                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>TEMPERATURE</span>
                    <span style={{ fontSize: '16px', color: v.temperature > 100 ? '#fb923c' : '#10b981' }}>{v.temperature.toFixed(1)} °C</span>
                  </div>

                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>PRESSURE</span>
                    <span style={{ fontSize: '16px', color: v.pressure > 2.5 ? '#f43f5e' : '#38bdf8' }}>{v.pressure.toFixed(2)} Bar</span>
                  </div>

                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>WEIGHT (LC03)</span>
                    <span style={{ fontSize: '16px', color: '#a855f7' }}>{v.weight.toFixed(1)} Kg</span>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: '#07090e',
                    borderRadius: '6px',
                    border: '1px solid var(--scada-border)',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ color: 'var(--scada-text-muted)' }}>Sterility Status:</span>
                  <span
                    style={{
                      fontWeight: 700,
                      color: v.isSterilized ? '#10b981' : '#f59e0b',
                    }}
                  >
                    {v.isSterilized ? 'STERILIZED (SIP VALIDATED)' : 'UNSTERILIZED / PENDING'}
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Type: VALVE */}
          {type === 'valve' && plant.valves[id] && (() => {
            const v = plant.valves[id];
            const isOpen = v.actualState === 'open';
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <h4 style={{ color: '#fff', fontSize: '15px' }}>Valve {v.id}</h4>
                  <p style={{ color: 'var(--scada-text-muted)', fontSize: '12px' }}>{v.description}</p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px',
                    background: '#07090e',
                    borderRadius: '6px',
                    border: '1px solid var(--scada-border)',
                  }}
                >
                  <span style={{ fontSize: '13px', color: 'var(--scada-text-muted)' }}>Status:</span>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      fontSize: '14px',
                      color: isOpen ? '#10b981' : '#64748b',
                    }}
                  >
                    {v.actualState.toUpperCase()}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    disabled={!isManualMode}
                    onClick={() => {
                      scadaAudio.playClick();
                      setValve(id, true);
                    }}
                    className={`scada-btn ${isOpen ? 'scada-btn-success' : ''}`}
                    style={{
                      flex: 1,
                      justifyContent: 'center',
                      opacity: !isManualMode ? 0.5 : 1,
                    }}
                  >
                    OPEN VALVE
                  </button>

                  <button
                    disabled={!isManualMode}
                    onClick={() => {
                      scadaAudio.playClick();
                      setValve(id, false);
                    }}
                    className={`scada-btn ${!isOpen ? 'scada-btn-danger' : ''}`}
                    style={{
                      flex: 1,
                      justifyContent: 'center',
                      opacity: !isManualMode ? 0.5 : 1,
                    }}
                  >
                    CLOSE VALVE
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Type: PUMP */}
          {type === 'pump' && plant.pumps[id] && (() => {
            const p = plant.pumps[id];
            const isRunning = p.state === 'running';
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <h4 style={{ color: '#fff', fontSize: '15px' }}>{p.id}: {p.description}</h4>
                  <span style={{ color: 'var(--scada-text-dim)', fontSize: '11px' }}>VFD Centrifugal Transfer Pump</span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '10px',
                  }}
                >
                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>ACTUAL SPEED</span>
                    <span style={{ fontSize: '16px', color: isRunning ? '#10b981' : '#64748b' }}>{Math.round(p.speedActual)} RPM</span>
                  </div>

                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>SETPOINT</span>
                    <span style={{ fontSize: '16px', color: '#38bdf8' }}>{p.speedSetpoint} RPM</span>
                  </div>
                </div>

                {isManualMode && (
                  <div>
                    <label style={{ fontSize: '12px', color: 'var(--scada-text-muted)', marginBottom: '4px', display: 'block' }}>
                      Speed Setpoint: {p.speedSetpoint} RPM
                    </label>
                    <input
                      type="range"
                      min={600}
                      max={2800}
                      step={50}
                      value={p.speedSetpoint}
                      onChange={(e) => setPump(id, isRunning, Number(e.target.value))}
                      style={{ width: '100%', cursor: 'pointer' }}
                    />
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    disabled={!isManualMode}
                    onClick={() => {
                      scadaAudio.playClick();
                      setPump(id, true);
                    }}
                    className={`scada-btn ${isRunning ? 'scada-btn-success' : 'scada-btn-primary'}`}
                    style={{ flex: 1, justifyContent: 'center', opacity: !isManualMode ? 0.5 : 1 }}
                  >
                    <Play size={14} /> START PUMP
                  </button>

                  <button
                    disabled={!isManualMode}
                    onClick={() => {
                      scadaAudio.playClick();
                      setPump(id, false);
                    }}
                    className={`scada-btn ${!isRunning ? 'scada-btn-danger' : ''}`}
                    style={{ flex: 1, justifyContent: 'center', opacity: !isManualMode ? 0.5 : 1 }}
                  >
                    <Square size={14} /> STOP PUMP
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Type: MIXER */}
          {type === 'mixer' && plant.mixers[id] && (() => {
            const m = plant.mixers[id];
            const isRunning = m.state === 'running';
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <h4 style={{ color: '#fff', fontSize: '15px' }}>{m.id}: {m.description}</h4>
                  <span style={{ color: 'var(--scada-text-dim)', fontSize: '11px' }}>VFD Magnetic Agitator Motor</span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '10px',
                  }}
                >
                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>ACTUAL SPEED</span>
                    <span style={{ fontSize: '16px', color: isRunning ? '#10b981' : '#64748b' }}>{Math.round(m.speedActual)} RPM</span>
                  </div>

                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>SPEED SETPOINT</span>
                    <span style={{ fontSize: '16px', color: '#38bdf8' }}>{m.speedSetpoint} RPM</span>
                  </div>
                </div>

                {isManualMode && (
                  <div>
                    <label style={{ fontSize: '12px', color: 'var(--scada-text-muted)', marginBottom: '4px', display: 'block' }}>
                      Agitator Speed Setpoint: {m.speedSetpoint} RPM
                    </label>
                    <input
                      type="range"
                      min={30}
                      max={350}
                      step={5}
                      value={m.speedSetpoint}
                      onChange={(e) => setMixer(id, isRunning, Number(e.target.value))}
                      style={{ width: '100%', cursor: 'pointer' }}
                    />
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    disabled={!isManualMode}
                    onClick={() => {
                      scadaAudio.playClick();
                      setMixer(id, true);
                    }}
                    className={`scada-btn ${isRunning ? 'scada-btn-success' : 'scada-btn-primary'}`}
                    style={{ flex: 1, justifyContent: 'center', opacity: !isManualMode ? 0.5 : 1 }}
                  >
                    <Play size={14} /> START AGITATOR
                  </button>

                  <button
                    disabled={!isManualMode}
                    onClick={() => {
                      scadaAudio.playClick();
                      setMixer(id, false);
                    }}
                    className={`scada-btn ${!isRunning ? 'scada-btn-danger' : ''}`}
                    style={{ flex: 1, justifyContent: 'center', opacity: !isManualMode ? 0.5 : 1 }}
                  >
                    <Square size={14} /> STOP AGITATOR
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Type: FILTER */}
          {type === 'filter' && plant.filters[id as FilterId] && (() => {
            const f = plant.filters[id as FilterId];
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <h4 style={{ color: '#fff', fontSize: '15px', marginBottom: '2px' }}>
                    {f.name} ({f.micronRating})
                  </h4>
                  <p style={{ color: 'var(--scada-text-muted)', fontSize: '12px' }}>{f.description}</p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>LIVE FLOW RATE</span>
                    <span style={{ fontSize: '16px', color: f.isFlowing ? '#10b981' : '#64748b' }}>
                      {f.flowRateLPerSec.toFixed(1)} L/s
                    </span>
                  </div>

                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>DIFFERENTIAL PRESSURE (ΔP)</span>
                    <span style={{ fontSize: '16px', color: f.differentialPressure > 0.6 ? '#f43f5e' : '#38bdf8' }}>
                      {f.differentialPressure.toFixed(2)} Bar
                    </span>
                  </div>

                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>INLET / OUTLET PRESSURE</span>
                    <span style={{ fontSize: '15px', color: '#38bdf8' }}>
                      {f.inletPressure.toFixed(2)} / {f.outletPressure.toFixed(2)} Bar
                    </span>
                  </div>

                  <div className="scada-digital-box" style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '8px' }}>
                    <span style={{ fontSize: '10px', color: 'var(--scada-text-dim)' }}>TEMP / FOULING</span>
                    <span style={{ fontSize: '15px', color: f.temperature >= 100 ? '#fb923c' : '#10b981' }}>
                      {f.temperature.toFixed(1)} °C • {f.foulingPercent.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    background: '#07090e',
                    borderRadius: '6px',
                    border: '1px solid var(--scada-border)',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ color: 'var(--scada-text-muted)' }}>Sterility &amp; Integrity:</span>
                  <span style={{ fontWeight: 700, color: f.isSterilized && f.integrityPassed ? '#10b981' : '#f59e0b' }}>
                    {f.isSterilized ? 'STERILIZED (SIP)' : 'UNSTERILIZED'} • {f.integrityPassed ? 'INTEGRITY PASS' : 'CHECK'}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    disabled={!isManualMode}
                    onClick={() => {
                      scadaAudio.playClick();
                      flushFilter(f.id);
                    }}
                    className="scada-btn scada-btn-primary"
                    style={{ flex: 1, justifyContent: 'center', opacity: !isManualMode ? 0.5 : 1 }}
                  >
                    FLUSH / CLEAN FILTER
                  </button>
                  <button
                    disabled={!isManualMode}
                    onClick={() => {
                      scadaAudio.playClick();
                      runFilterIntegrityTest(f.id);
                    }}
                    className="scada-btn scada-btn-success"
                    style={{ flex: 1, justifyContent: 'center', opacity: !isManualMode ? 0.5 : 1 }}
                  >
                    STERILIZE &amp; TEST
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Type: SENSOR */}
          {type === 'sensor' && plant.sensors[id] && (() => {
            const s = plant.sensors[id];
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <h4 style={{ color: '#fff', fontSize: '15px' }}>{s.id} Transmitter</h4>
                  <p style={{ color: 'var(--scada-text-muted)', fontSize: '12px' }}>Analog 4-20mA Instrument</p>
                </div>

                <div
                  className="scada-digital-box"
                  style={{
                    padding: '16px',
                    justifyContent: 'center',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <span style={{ fontSize: '11px', color: 'var(--scada-text-dim)' }}>LIVE MEASUREMENT</span>
                  <span style={{ fontSize: '28px', color: '#38bdf8', fontWeight: 700 }}>
                    {s.value} <span style={{ fontSize: '18px', color: '#94a3b8' }}>{s.unit}</span>
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    background: '#07090e',
                    borderRadius: '6px',
                    border: '1px solid var(--scada-border)',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ color: 'var(--scada-text-muted)' }}>Signal Quality:</span>
                  <span style={{ color: '#10b981', fontWeight: 700 }}>GOOD (4-20mA loop active)</span>
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
