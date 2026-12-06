// ============================================================================
// Alarm Management & Event Log Screen - ISA-18.2 Standard
// Derived from FDS SES_FDS_Sterile_R03 Section 8.3
// ============================================================================

import React, { useState } from 'react';
import {
  ShieldAlert, AlertTriangle, CheckCircle2, Trash2, Volume2,
  VolumeX, Search, BellRing, Filter, Info, BookOpen
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { FDS_ALARM_DEFINITIONS } from '../../simulation/plantConfig';
import { scadaAudio } from '../../utils/soundEffects';

export const AlarmsScreen: React.FC = () => {
  const alarms = useScadaStore((s) => s.plant.alarms);
  const ackAlarm = useScadaStore((s) => s.ackAlarm);
  const ackAll = useScadaStore((s) => s.ackAllAlarms);
  const clearAlarm = useScadaStore((s) => s.clearAlarm);
  const audioEnabled = useScadaStore((s) => s.audioAlertsEnabled);
  const toggleAudio = useScadaStore((s) => s.toggleAudioAlerts);

  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');
  const [filterState, setFilterState] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'live' | 'reference'>('live');
  const [search, setSearch] = useState<string>('');

  const activeCount = alarms.filter((a) => a.state === 'active').length;
  const criticalCount = alarms.filter((a) => a.severity === 'critical' && a.state !== 'cleared').length;
  const warningCount = alarms.filter((a) => a.severity === 'warning' && a.state !== 'cleared').length;
  const ackCount = alarms.filter((a) => a.state === 'acknowledged').length;

  // Filtered Live Alarms
  const filteredAlarms = alarms.filter((a) => {
    if (filterSeverity !== 'ALL' && a.severity !== filterSeverity) return false;
    if (filterState !== 'ALL' && a.state !== filterState) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        a.id.toLowerCase().includes(q) ||
        a.text.toLowerCase().includes(q) ||
        a.equipmentTag.toLowerCase().includes(q)
      );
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
      {/* Screen Title & Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-hmi)', fontSize: '20px', color: '#fff', letterSpacing: '0.5px' }}>
            ALARM MANAGEMENT & EVENT LOG (ISA-18.2)
          </h2>
          <p style={{ color: 'var(--scada-text-muted)', fontSize: '13px' }}>
            Compliant with FDS Section 8.3 Alarm Matrix & Process Interlocks
          </p>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => {
              scadaAudio.playClick();
              ackAll();
            }}
            disabled={activeCount === 0}
            className="scada-btn scada-btn-primary"
            style={{ opacity: activeCount === 0 ? 0.5 : 1 }}
          >
            <CheckCircle2 size={15} /> ACKNOWLEDGE ALL ({activeCount})
          </button>

          <button
            onClick={() => {
              scadaAudio.playClick();
              toggleAudio();
            }}
            className="scada-btn"
            style={{ color: audioEnabled ? '#38bdf8' : '#64748b' }}
            title={audioEnabled ? 'Mute Alarms' : 'Unmute Alarms'}
          >
            {audioEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            <span>{audioEnabled ? 'AUDIO ON' : 'MUTED'}</span>
          </button>
        </div>
      </div>

      {/* KPI Alarm Metric Tiles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
        <div
          className="scada-card"
          style={{
            padding: '14px',
            borderLeft: '4px solid #f43f5e',
            background: 'var(--scada-surface)',
          }}
        >
          <div style={{ fontSize: '11px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)' }}>ACTIVE ALARMS</div>
          <div style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: activeCount > 0 ? '#f43f5e' : '#fff' }}>
            {activeCount}
          </div>
        </div>

        <div
          className="scada-card"
          style={{
            padding: '14px',
            borderLeft: '4px solid #e11d48',
            background: 'var(--scada-surface)',
          }}
        >
          <div style={{ fontSize: '11px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)' }}>CRITICAL TRIPS</div>
          <div style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: criticalCount > 0 ? '#e11d48' : '#fff' }}>
            {criticalCount}
          </div>
        </div>

        <div
          className="scada-card"
          style={{
            padding: '14px',
            borderLeft: '4px solid #f59e0b',
            background: 'var(--scada-surface)',
          }}
        >
          <div style={{ fontSize: '11px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)' }}>WARNINGS</div>
          <div style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: warningCount > 0 ? '#f59e0b' : '#fff' }}>
            {warningCount}
          </div>
        </div>

        <div
          className="scada-card"
          style={{
            padding: '14px',
            borderLeft: '4px solid #3b82f6',
            background: 'var(--scada-surface)',
          }}
        >
          <div style={{ fontSize: '11px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)' }}>ACKNOWLEDGED</div>
          <div style={{ fontSize: '24px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
            {ackCount}
          </div>
        </div>
      </div>

      {/* View Switcher: Live Log vs FDS Reference Specification */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          onClick={() => {
            scadaAudio.playClick();
            setActiveTab('live');
          }}
          className="scada-btn"
          style={{
            border: activeTab === 'live' ? '1px solid #3b82f6' : '1px solid var(--scada-border)',
            background: activeTab === 'live' ? '#1e293b' : 'transparent',
            color: activeTab === 'live' ? '#60a5fa' : 'var(--scada-text-muted)',
          }}
        >
          <BellRing size={14} /> ACTIVE ALARM BUFFER ({alarms.length})
        </button>

        <button
          onClick={() => {
            scadaAudio.playClick();
            setActiveTab('reference');
          }}
          className="scada-btn"
          style={{
            border: activeTab === 'reference' ? '1px solid #3b82f6' : '1px solid var(--scada-border)',
            background: activeTab === 'reference' ? '#1e293b' : 'transparent',
            color: activeTab === 'reference' ? '#60a5fa' : 'var(--scada-text-muted)',
          }}
        >
          <BookOpen size={14} /> FDS SECTION 8.3 ALARM SPECIFICATION ({FDS_ALARM_DEFINITIONS.length})
        </button>
      </div>

      {/* Filter / Search Bar */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)' }}>
            SEVERITY:
          </span>
          {['ALL', 'critical', 'warning', 'info'].map((sev) => (
            <button
              key={sev}
              onClick={() => {
                scadaAudio.playClick();
                setFilterSeverity(sev);
              }}
              style={{
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '11px',
                fontFamily: 'var(--font-mono)',
                fontWeight: 600,
                border: filterSeverity === sev ? '1px solid #3b82f6' : '1px solid #1f2c42',
                background: filterSeverity === sev ? '#1e293b' : 'transparent',
                color: filterSeverity === sev ? '#38bdf8' : 'var(--scada-text-muted)',
                cursor: 'pointer',
              }}
            >
              {sev.toUpperCase()}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', width: '240px' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: 9, color: '#64748b' }} />
          <input
            type="text"
            placeholder="Search alarm tag or text..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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

      {/* TAB 1: LIVE ALARMS TABLE */}
      {activeTab === 'live' && (
        <div className="scada-card" style={{ padding: '0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#0a0f18', borderBottom: '1px solid var(--scada-border)', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                <th style={{ padding: '10px 14px', width: '40px' }}>STATE</th>
                <th style={{ padding: '10px 14px', width: '90px' }}>ALARM ID</th>
                <th style={{ padding: '10px 14px', width: '100px' }}>TAG</th>
                <th style={{ padding: '10px 14px', width: '150px' }}>TIMESTAMP</th>
                <th style={{ padding: '10px 14px' }}>ALARM TEXT</th>
                <th style={{ padding: '10px 14px' }}>RECOMMENDED ACTION</th>
                <th style={{ padding: '10px 14px', width: '120px', textAlign: 'right' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredAlarms.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '30px', textAlign: 'center', color: 'var(--scada-text-dim)' }}>
                    ✓ No alarms in buffer matching active criteria. System normal.
                  </td>
                </tr>
              ) : (
                filteredAlarms.map((a) => {
                  const isUnacked = a.state === 'active';
                  const isCrit = a.severity === 'critical';
                  return (
                    <tr
                      key={a.id + a.timestamp}
                      style={{
                        borderBottom: '1px solid #131b27',
                        background: isUnacked
                          ? isCrit
                            ? 'rgba(76, 5, 25, 0.25)'
                            : 'rgba(69, 26, 3, 0.2)'
                          : 'transparent',
                      }}
                    >
                      <td style={{ padding: '10px 14px' }}>
                        <div
                          className={isUnacked ? 'alarm-flash' : ''}
                          style={{
                            width: '9px',
                            height: '9px',
                            borderRadius: '50%',
                            background:
                              a.state === 'cleared'
                                ? '#10b981'
                                : isCrit
                                ? '#f43f5e'
                                : '#f59e0b',
                          }}
                        />
                      </td>

                      <td style={{ padding: '10px 14px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#38bdf8' }}>
                        {a.id}
                      </td>

                      <td style={{ padding: '10px 14px', fontFamily: 'var(--font-mono)', color: '#cbd5e1' }}>
                        {a.equipmentTag}
                      </td>

                      <td style={{ padding: '10px 14px', fontFamily: 'var(--font-mono)', color: 'var(--scada-text-muted)' }}>
                        {new Date(a.timestamp).toLocaleTimeString()}
                      </td>

                      <td style={{ padding: '10px 14px', fontWeight: 600, color: isCrit ? '#fda4af' : '#f1f5f9' }}>
                        {a.text}
                      </td>

                      <td style={{ padding: '10px 14px', color: 'var(--scada-text-muted)' }}>
                        {a.description}
                      </td>

                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          {isUnacked && (
                            <button
                              onClick={() => {
                                scadaAudio.playClick();
                                ackAlarm(a.id);
                              }}
                              className="scada-btn scada-btn-primary"
                              style={{ padding: '2px 8px', fontSize: '11px' }}
                            >
                              Ack
                            </button>
                          )}
                          <button
                            onClick={() => {
                              scadaAudio.playClick();
                              clearAlarm(a.id);
                            }}
                            className="scada-btn"
                            style={{ padding: '2px 8px', fontSize: '11px' }}
                            title="Clear Alarm"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: FDS SPECIFICATION TABLE */}
      {activeTab === 'reference' && (
        <div className="scada-card" style={{ padding: '0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#0a0f18', borderBottom: '1px solid var(--scada-border)', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>
                <th style={{ padding: '10px 14px', width: '110px' }}>FDS ALARM ID</th>
                <th style={{ padding: '10px 14px' }}>ALARM MESSAGE TEXT</th>
                <th style={{ padding: '10px 14px' }}>FDS ACTION TO BE TAKEN</th>
              </tr>
            </thead>
            <tbody>
              {FDS_ALARM_DEFINITIONS.map((def) => (
                <tr key={def.id} style={{ borderBottom: '1px solid #131b27' }}>
                  <td style={{ padding: '10px 14px', fontFamily: 'var(--font-mono)', fontWeight: 700, color: '#38bdf8' }}>
                    {def.id}
                  </td>
                  <td style={{ padding: '10px 14px', fontWeight: 600, color: '#e2e8f0' }}>
                    {def.text}
                  </td>
                  <td style={{ padding: '10px 14px', color: '#94a3b8' }}>
                    {def.action}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
