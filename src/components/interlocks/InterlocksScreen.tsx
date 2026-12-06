// ============================================================================
// Safety Interlocks & Trip Matrix Screen
// Derived from FDS SES_FDS_Sterile_R03 Section 5
// ============================================================================

import React from 'react';
import {
  ShieldCheck, ShieldAlert, AlertOctagon, RotateCcw,
  Zap, Power, CheckCircle, Info, AlertTriangle
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { scadaAudio } from '../../utils/soundEffects';

export const InterlocksScreen: React.FC = () => {
  const plant = useScadaStore((s) => s.plant);
  const setEStop = useScadaStore((s) => s.setEStop);

  const interlocks = plant.interlocks;
  const isEStopActive =
    plant.emergencyStop.mfgArea ||
    plant.emergencyStop.holdingArea ||
    plant.emergencyStop.mainPanel;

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
            SAFETY INTERLOCK MATRIX & HARDWARE TRIPS
          </h2>
          <p style={{ color: 'var(--scada-text-muted)', fontSize: '13px' }}>
            Derived from FDS Section 5 Interlock Logic & Emergency Stop Circuits
          </p>
        </div>

        {/* Global Safety Health Badge */}
        <div
          className="scada-card"
          style={{
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: isEStopActive ? '#4c0519' : '#064e3b',
            borderColor: isEStopActive ? '#f43f5e' : '#10b981',
          }}
        >
          {isEStopActive ? <ShieldAlert size={18} color="#f43f5e" /> : <ShieldCheck size={18} color="#10b981" />}
          <span style={{ fontSize: '13px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: isEStopActive ? '#fda4af' : '#6ee7b7' }}>
            {isEStopActive ? 'SAFETY CIRCUIT TRIPPED' : 'SAFETY PERMISSIVES OK'}
          </span>
        </div>
      </div>

      {/* Emergency Stop Hardware Channels */}
      <div className="scada-card" style={{ padding: '16px' }}>
        <h3 style={{ fontSize: '14px', color: '#cbd5e1', fontFamily: 'var(--font-hmi)', marginBottom: '12px' }}>
          HARDWARE EMERGENCY STOP CHANNELS (FAIL-SAFE 24V DC LOOP)
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
          {/* MFG Area E-Stop */}
          <div
            style={{
              padding: '14px',
              borderRadius: '6px',
              border: plant.emergencyStop.mfgArea ? '1px solid #ef4444' : '1px solid var(--scada-border)',
              background: plant.emergencyStop.mfgArea ? 'rgba(239, 68, 68, 0.15)' : '#090d14',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>MFG AREA E-STOP (I1.0)</span>
              <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: plant.emergencyStop.mfgArea ? '#f43f5e' : '#10b981' }}>
                {plant.emergencyStop.mfgArea ? 'TRIPPED' : 'HEALTHY'}
              </span>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--scada-text-muted)' }}>
              Emergency pushbutton situated next to 3KL Manufacturing Vessel MV01.
            </p>
            <button
              onClick={() => {
                const next = !plant.emergencyStop.mfgArea;
                if (next) scadaAudio.playCriticalAlarm();
                else scadaAudio.playClick();
                setEStop('mfgArea', next);
              }}
              className={`scada-btn ${plant.emergencyStop.mfgArea ? 'scada-btn-danger' : 'scada-btn'}`}
              style={{ justifyContent: 'center' }}
            >
              {plant.emergencyStop.mfgArea ? 'RESET E-STOP I1.0' : 'TEST TRIP I1.0'}
            </button>
          </div>

          {/* Holding Area E-Stop */}
          <div
            style={{
              padding: '14px',
              borderRadius: '6px',
              border: plant.emergencyStop.holdingArea ? '1px solid #ef4444' : '1px solid var(--scada-border)',
              background: plant.emergencyStop.holdingArea ? 'rgba(239, 68, 68, 0.15)' : '#090d14',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>HOLDING AREA E-STOP (I1.2)</span>
              <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: plant.emergencyStop.holdingArea ? '#f43f5e' : '#10b981' }}>
                {plant.emergencyStop.holdingArea ? 'TRIPPED' : 'HEALTHY'}
              </span>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--scada-text-muted)' }}>
              Emergency pushbutton located in Holding Suite HV01/HV02 buffer area.
            </p>
            <button
              onClick={() => {
                const next = !plant.emergencyStop.holdingArea;
                if (next) scadaAudio.playCriticalAlarm();
                else scadaAudio.playClick();
                setEStop('holdingArea', next);
              }}
              className={`scada-btn ${plant.emergencyStop.holdingArea ? 'scada-btn-danger' : 'scada-btn'}`}
              style={{ justifyContent: 'center' }}
            >
              {plant.emergencyStop.holdingArea ? 'RESET E-STOP I1.2' : 'TEST TRIP I1.2'}
            </button>
          </div>

          {/* Main SCADA Control Panel E-Stop */}
          <div
            style={{
              padding: '14px',
              borderRadius: '6px',
              border: plant.emergencyStop.mainPanel ? '1px solid #ef4444' : '1px solid var(--scada-border)',
              background: plant.emergencyStop.mainPanel ? 'rgba(239, 68, 68, 0.15)' : '#090d14',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>MAIN PANEL E-STOP (I0.6)</span>
              <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: plant.emergencyStop.mainPanel ? '#f43f5e' : '#10b981' }}>
                {plant.emergencyStop.mainPanel ? 'TRIPPED' : 'HEALTHY'}
              </span>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--scada-text-muted)' }}>
              Central console emergency mushroom head on Siemens PLC panel.
            </p>
            <button
              onClick={() => {
                const next = !plant.emergencyStop.mainPanel;
                if (next) scadaAudio.playCriticalAlarm();
                else scadaAudio.playClick();
                setEStop('mainPanel', next);
              }}
              className={`scada-btn ${plant.emergencyStop.mainPanel ? 'scada-btn-danger' : 'scada-btn'}`}
              style={{ justifyContent: 'center' }}
            >
              {plant.emergencyStop.mainPanel ? 'RESET E-STOP I0.6' : 'TEST TRIP I0.6'}
            </button>
          </div>
        </div>
      </div>

      {/* Software & Process Interlocks Table */}
      <div className="scada-card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '14px 16px', background: '#0a0f18', borderBottom: '1px solid var(--scada-border)' }}>
          <h3 style={{ fontSize: '14px', color: '#fff', fontFamily: 'var(--font-hmi)' }}>
            AUTOMATED PROCESS INTERLOCK MATRIX (FDS SECTION 5)
          </h3>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
          <thead>
            <tr style={{ background: '#080c14', color: '#94a3b8', borderBottom: '1px solid var(--scada-border)', fontFamily: 'var(--font-mono)' }}>
              <th style={{ padding: '10px 14px', width: '120px' }}>INTERLOCK ID</th>
              <th style={{ padding: '10px 14px' }}>TRIGGER CONDITION</th>
              <th style={{ padding: '10px 14px' }}>AFFECTED EQUIPMENT</th>
              <th style={{ padding: '10px 14px' }}>AUTOMATIC CORRECTIVE ACTION</th>
              <th style={{ padding: '10px 14px', width: '100px', textAlign: 'right' }}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {interlocks.map((il) => (
              <tr key={il.id} style={{ borderBottom: '1px solid #131b27' }}>
                <td style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#38bdf8' }}>
                  {il.id}
                </td>
                <td style={{ padding: '12px 14px', color: '#e2e8f0', fontWeight: 600 }}>
                  {il.triggerCondition}
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {il.affectedEquipment.map((eq) => (
                      <span
                        key={eq}
                        style={{
                          fontSize: '10px',
                          padding: '1px 5px',
                          borderRadius: '3px',
                          background: '#1e293b',
                          color: '#93c5fd',
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {eq}
                      </span>
                    ))}
                  </div>
                </td>
                <td style={{ padding: '12px 14px', color: 'var(--scada-text-muted)' }}>
                  {il.correctiveAction}
                </td>
                <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                  <span
                    style={{
                      fontSize: '10px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: il.isActive ? '#4c0519' : '#064e3b',
                      color: il.isActive ? '#fda4af' : '#6ee7b7',
                    }}
                  >
                    {il.isActive ? 'ACTIVE / TRIPPED' : 'CLEAR (OK)'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
