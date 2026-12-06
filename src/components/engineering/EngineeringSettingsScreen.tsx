// ============================================================================
// Engineering Settings & Sensor Calibration Screen
// Derived from FDS SES_FDS_Sterile_R03 Section 4 (Engineering Settings)
// ============================================================================

import React, { useState } from 'react';
import {
  Sliders, Save, RefreshCw, Thermometer, Gauge, Wind,
  Settings, CheckCircle2, AlertTriangle, ShieldCheck
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { FIVE_STEP_HEATING_PARAMS } from '../../simulation/plantConfig';
import { scadaAudio } from '../../utils/soundEffects';

export const EngineeringSettingsScreen: React.FC = () => {
  const plant = useScadaStore((s) => s.plant);
  const setSpeed = useScadaStore((s) => s.setSpeed);

  const [savedToast, setSavedToast] = useState<boolean>(false);
  const [heatingSteps, setHeatingSteps] = useState(FIVE_STEP_HEATING_PARAMS);

  const handleSave = () => {
    scadaAudio.playClick();
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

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
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-hmi)', fontSize: '20px', color: '#fff', letterSpacing: '0.5px' }}>
            ENGINEERING SETTINGS & CALIBRATION (FDS SECTION 4)
          </h2>
          <p style={{ color: 'var(--scada-text-muted)', fontSize: '13px' }}>
            5-Step Temperature Profile • Sensor Calibration • Simulation Physics Tuning
          </p>
        </div>

        <button
          onClick={handleSave}
          className="scada-btn scada-btn-success"
        >
          <Save size={15} /> SAVE CONFIGURATION
        </button>
      </div>

      {savedToast && (
        <div
          style={{
            padding: '10px 16px',
            borderRadius: '6px',
            background: '#064e3b',
            border: '1px solid #10b981',
            color: '#6ee7b7',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
          }}
        >
          <CheckCircle2 size={16} />
          <span>Engineering settings successfully flashed to virtual PLC memory.</span>
        </div>
      )}

      {/* 5-Step Heating Parameter Settings (FDS Section 4.1) */}
      <div className="scada-card" style={{ padding: '16px' }}>
        <h3 style={{ fontSize: '14px', color: '#cbd5e1', fontFamily: 'var(--font-hmi)', marginBottom: '4px' }}>
          5-STEP HEATING CONTROL PROFILE (FDS SECTION 4.1)
        </h3>
        <p style={{ fontSize: '11px', color: 'var(--scada-text-dim)', marginBottom: '14px' }}>
          Modulates heating steam valve ON/OFF duration as temperature approaches setpoint to eliminate thermal overshoot in sterile compounding.
        </p>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#090d14', color: '#94a3b8', borderBottom: '1px solid var(--scada-border)', fontFamily: 'var(--font-mono)' }}>
                <th style={{ padding: '8px 12px' }}>STEP</th>
                <th style={{ padding: '8px 12px' }}>TEMPERATURE DEVIATION FROM SETPOINT</th>
                <th style={{ padding: '8px 12px' }}>VALVE ON TIME (SEC)</th>
                <th style={{ padding: '8px 12px' }}>VALVE OFF TIME (SEC)</th>
                <th style={{ padding: '8px 12px' }}>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {heatingSteps.map((step, idx) => (
                <tr key={step.step} style={{ borderBottom: '1px solid #131b27' }}>
                  <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#38bdf8' }}>
                    Step {step.step}
                  </td>
                  <td style={{ padding: '10px 12px', fontFamily: 'var(--font-mono)', color: '#fff' }}>
                    {step.tempSP > 0 ? `+${step.tempSP.toFixed(1)}` : step.tempSP.toFixed(1)} °C
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <input
                      type="number"
                      value={step.onTime}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setHeatingSteps((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, onTime: val } : s))
                        );
                      }}
                      style={{
                        width: '80px',
                        padding: '4px 8px',
                        background: '#090d14',
                        border: '1px solid var(--scada-border)',
                        color: '#38bdf8',
                        borderRadius: '4px',
                        fontFamily: 'var(--font-mono)',
                      }}
                    />
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <input
                      type="number"
                      value={step.offTime}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setHeatingSteps((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, offTime: val } : s))
                        );
                      }}
                      style={{
                        width: '80px',
                        padding: '4px 8px',
                        background: '#090d14',
                        border: '1px solid var(--scada-border)',
                        color: '#f59e0b',
                        borderRadius: '4px',
                        fontFamily: 'var(--font-mono)',
                      }}
                    />
                  </td>
                  <td style={{ padding: '10px 12px', color: '#10b981', fontWeight: 600 }}>
                    ACTIVE
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Physics & Simulation Engine Tuning */}
      <div className="scada-card" style={{ padding: '16px' }}>
        <h3 style={{ fontSize: '14px', color: '#cbd5e1', fontFamily: 'var(--font-hmi)', marginBottom: '14px' }}>
          VIRTUAL PLANT DYNAMICS & SIMULATION SPEED
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
          <div>
            <label style={{ fontSize: '11px', color: 'var(--scada-text-dim)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
              SIMULATION SPEED MULTIPLIER
            </label>
            <div style={{ display: 'flex', gap: '6px' }}>
              {[1, 2, 5, 10].map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    scadaAudio.playClick();
                    setSpeed(s);
                  }}
                  className={`scada-btn ${plant.simulation.speed === s ? 'scada-btn-primary' : ''}`}
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ fontSize: '11px', color: 'var(--scada-text-dim)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
              WFI FILL RATE (LITRES / SEC)
            </label>
            <div className="scada-digital-box" style={{ width: '100%' }}>
              <span>25.0 L / sec</span>
            </div>
          </div>

          <div>
            <label style={{ fontSize: '11px', color: 'var(--scada-text-dim)', display: 'block', marginBottom: '4px', fontFamily: 'var(--font-mono)' }}>
              AMBIENT ROOM TEMPERATURE
            </label>
            <div className="scada-digital-box" style={{ width: '100%' }}>
              <span>24.5 °C (Cleanroom Grade B)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
