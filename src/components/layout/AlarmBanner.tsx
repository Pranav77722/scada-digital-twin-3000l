// ============================================================================
// Active Alarm Banner - Flashes at the top of the SCADA workstation
// ============================================================================

import React from 'react';
import { AlertTriangle, Bell, CheckCircle2, Volume2, VolumeX } from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { scadaAudio } from '../../utils/soundEffects';

export const AlarmBanner: React.FC = () => {
  const alarms = useScadaStore((s) => s.plant.alarms);
  const ackAll = useScadaStore((s) => s.ackAllAlarms);
  const ackAlarm = useScadaStore((s) => s.ackAlarm);
  const audioEnabled = useScadaStore((s) => s.audioAlertsEnabled);
  const toggleAudio = useScadaStore((s) => s.toggleAudioAlerts);
  const setActivePage = useScadaStore((s) => s.setActivePage);

  const activeAlarms = alarms.filter((a) => a.state === 'active');
  const latestAlarm = activeAlarms[0];

  if (!latestAlarm) return null;

  const isCritical = latestAlarm.severity === 'critical';

  return (
    <div
      style={{
        background: isCritical
          ? 'linear-gradient(90deg, #4c0519 0%, #1e1b4b 50%, #4c0519 100%)'
          : 'linear-gradient(90deg, #451a03 0%, #1e1b4b 50%, #451a03 100%)',
        borderBottom: `2px solid ${isCritical ? '#f43f5e' : '#f59e0b'}`,
        color: '#fff',
        padding: '6px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontSize: '13px',
        fontWeight: 600,
        zIndex: 50,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div
          className="alarm-flash"
          style={{
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            background: isCritical ? '#f43f5e' : '#f59e0b',
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={16} color={isCritical ? '#f43f5e' : '#f59e0b'} />
          <span style={{ color: isCritical ? '#fda4af' : '#fcd34d', fontFamily: 'var(--font-mono)' }}>
            [{latestAlarm.id}] {latestAlarm.equipmentTag}
          </span>
          <span>: {latestAlarm.text}</span>
          <span style={{ color: 'var(--scada-text-muted)', fontWeight: 400, marginLeft: '8px' }}>
            ({latestAlarm.description})
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span
          onClick={() => setActivePage('alarms')}
          style={{
            background: 'rgba(255, 255, 255, 0.1)',
            padding: '2px 8px',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '11px',
            marginRight: '6px',
          }}
        >
          {activeAlarms.length} Active Alarms
        </span>

        <button
          onClick={() => {
            scadaAudio.playClick();
            ackAlarm(latestAlarm.id);
          }}
          className="scada-btn scada-btn-amber"
          style={{ padding: '3px 10px', fontSize: '11px' }}
        >
          <CheckCircle2 size={13} /> Ack
        </button>

        {activeAlarms.length > 1 && (
          <button
            onClick={() => {
              scadaAudio.playClick();
              ackAll();
            }}
            className="scada-btn scada-btn-primary"
            style={{ padding: '3px 10px', fontSize: '11px' }}
          >
            Ack All ({activeAlarms.length})
          </button>
        )}

        <button
          onClick={() => {
            scadaAudio.playClick();
            toggleAudio();
          }}
          style={{
            background: 'transparent',
            border: 'none',
            color: audioEnabled ? '#38bdf8' : '#64748b',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            padding: '4px',
          }}
          title={audioEnabled ? 'Mute Alarms' : 'Unmute Alarms'}
        >
          {audioEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>
      </div>
    </div>
  );
};
