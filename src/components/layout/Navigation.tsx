// ============================================================================
// SCADA Main Navigation Tab Bar
// ============================================================================

import React from 'react';
import {
  LayoutDashboard, Box, PlaySquare, Gauge, ShieldAlert,
  LineChart, FileText, Sliders, ShieldCheck
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import type { PageId } from '../../types';
import { scadaAudio } from '../../utils/soundEffects';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

export const Navigation: React.FC = () => {
  const activePage = useScadaStore((s) => s.activePage);
  const setActivePage = useScadaStore((s) => s.setActivePage);
  const alarms = useScadaStore((s) => s.plant.alarms);

  const activeAlarmCount = alarms.filter((a) => a.state === 'active').length;

  const navItems: NavItem[] = [
    { id: 'overview', label: 'P&ID MIMIC', icon: <LayoutDashboard size={15} /> },
    { id: 'plant3d', label: '3D DIGITAL TWIN', icon: <Box size={15} /> },
    { id: 'process', label: 'SEQUENCES', icon: <PlaySquare size={15} /> },
    { id: 'instrumentation', label: 'INSTRUMENTS & VALVES', icon: <Gauge size={15} /> },
    { id: 'alarms', label: 'ALARMS & EVENTS', icon: <ShieldAlert size={15} />, badge: activeAlarmCount },
    { id: 'trends', label: 'TRENDS', icon: <LineChart size={15} /> },
    { id: 'reports', label: 'BATCH RECORDS', icon: <FileText size={15} /> },
    { id: 'interlocks', label: 'SAFETY INTERLOCKS', icon: <ShieldCheck size={15} /> },
    { id: 'engineering', label: 'CALIBRATION & SETTINGS', icon: <Sliders size={15} /> },
  ];

  return (
    <nav
      style={{
        height: 'var(--nav-height)',
        background: '#0a0e16',
        borderBottom: '1px solid var(--scada-border)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 12px',
        gap: '4px',
        overflowX: 'auto',
        userSelect: 'none',
        zIndex: 30,
      }}
    >
      {navItems.map((item) => {
        const isActive = activePage === item.id;
        return (
          <button
            key={item.id}
            onClick={() => {
              scadaAudio.playClick();
              setActivePage(item.id);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '7px 14px',
              borderRadius: '6px',
              fontSize: '12px',
              fontFamily: 'var(--font-hmi)',
              fontWeight: 600,
              letterSpacing: '0.6px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              border: isActive ? '1px solid #3b82f6' : '1px solid transparent',
              background: isActive
                ? 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)'
                : 'transparent',
              color: isActive ? '#60a5fa' : 'var(--scada-text-muted)',
              transition: 'all 0.15s ease',
              boxShadow: isActive ? '0 0 10px rgba(59, 130, 246, 0.25)' : 'none',
            }}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span
                style={{
                  background: '#f43f5e',
                  color: '#fff',
                  fontSize: '10px',
                  fontFamily: 'var(--font-mono)',
                  padding: '0 5px',
                  borderRadius: '10px',
                  fontWeight: 700,
                }}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
