// ============================================================================
// Interactive P&ID Mimic Screen - ISA-101 High Performance SCADA Mimic
// 3000L Sterile Manufacturing Plant (MV01, MV02, HV01, HV02, CFP01-03, Filters)
// ============================================================================

import React, { useState } from 'react';
import {
  RotateCcw, ZoomIn, ZoomOut, Maximize2, Info, Droplets,
  Flame, Wind, ArrowRight, Gauge, Activity
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { scadaAudio } from '../../utils/soundEffects';

export const PidMimicScreen: React.FC = () => {
  const plant = useScadaStore((s) => s.plant);
  const setSelected = useScadaStore((s) => s.setSelectedEquipment);

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const mv01 = plant.vessels.MV01;
  const mv02 = plant.vessels.MV02;
  const hv01 = plant.vessels.HV01;
  const hv02 = plant.vessels.HV02;

  const valves = plant.valves;
  const pumps = plant.pumps;
  const mixers = plant.mixers;
  const sensors = plant.sensors;

  // Active Flow Calculations
  const isWfiFlowing = valves.PV10?.actualState === 'open';
  const isSteamFlowing = (valves.PV14?.actualState === 'open') || (valves.PV15?.actualState === 'open') || (valves.PV19?.actualState === 'open');
  const isNitrogenFlowing = (valves.PV01?.actualState === 'open') || (valves.PV08?.actualState === 'open');
  const isTransferFlowing = pumps.CFP01?.speedActual > 100 && valves.PV03?.actualState === 'open';
  const isHvTransferFlowing = pumps.CFP02?.speedActual > 100 && valves.PV50?.actualState === 'open';
  const isDrainFlowing = valves.PV05?.actualState === 'open';

  // Helper for valve badge color
  const getValveColor = (vid: string) => {
    const v = valves[vid];
    if (!v) return '#475569';
    if (v.actualState === 'open') return '#10b981';
    if (v.actualState === 'closed') return '#64748b';
    return '#f59e0b';
  };

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        position: 'relative',
        backgroundColor: '#05070b',
        backgroundImage: 'radial-gradient(#151e2e 1px, transparent 1px)',
        backgroundSize: '24px 24px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Mimic Top Toolbar */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: 16,
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div
          className="scada-card"
          style={{
            padding: '6px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12px',
            fontFamily: 'var(--font-hmi)',
            background: 'rgba(14, 19, 29, 0.85)',
            backdropFilter: 'blur(6px)',
          }}
        >
          <span style={{ color: '#38bdf8', fontWeight: 700 }}>P&ID OVERVIEW</span>
          <span style={{ color: 'var(--scada-text-dim)' }}>|</span>
          <span style={{ color: 'var(--scada-text-muted)' }}>Doc: SV-PRO-2526-021-P&ID-00</span>
        </div>

        {/* Zoom & Pan Controls */}
        <div
          className="scada-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '2px',
            background: 'rgba(14, 19, 29, 0.85)',
          }}
        >
          <button
            onClick={() => setZoom((z) => Math.min(1.8, z + 0.15))}
            className="scada-btn"
            style={{ padding: '4px 8px', border: 'none', background: 'transparent' }}
            title="Zoom In"
          >
            <ZoomIn size={14} />
          </button>
          <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', padding: '0 6px', color: '#94a3b8' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))}
            className="scada-btn"
            style={{ padding: '4px 8px', border: 'none', background: 'transparent' }}
            title="Zoom Out"
          >
            <ZoomOut size={14} />
          </button>
          <button
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="scada-btn"
            style={{ padding: '4px 8px', border: 'none', background: 'transparent' }}
            title="Reset View"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Utility Color Legend */}
      <div
        className="scada-card"
        style={{
          position: 'absolute',
          bottom: 12,
          left: 16,
          zIndex: 20,
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          fontSize: '11px',
          fontFamily: 'var(--font-mono)',
          background: 'rgba(14, 19, 29, 0.9)',
          backdropFilter: 'blur(8px)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '12px', height: '3px', background: 'var(--flow-wfi)' }} />
          <span>WFI (Water For Injection)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '12px', height: '3px', background: 'var(--flow-steam)' }} />
          <span>Pure Steam (SIP)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '12px', height: '3px', background: 'var(--flow-product)' }} />
          <span>Product / Transfer</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ width: '12px', height: '3px', background: 'var(--flow-nitrogen)' }} />
          <span>Sterile N2 / Air</span>
        </div>
      </div>

      {/* Main SVG Vector P&ID Diagram */}
      <div
        style={{
          flex: 1,
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`,
          transformOrigin: 'center center',
          transition: 'transform 0.1s ease-out',
        }}
      >
        <svg
          viewBox="0 0 1280 720"
          style={{
            width: '100%',
            height: '100%',
            maxHeight: 'calc(100vh - 120px)',
          }}
        >
          <defs>
            {/* Linear Gradients for Vessel Liquids */}
            <linearGradient id="liquidGradMv01" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.4" />
            </linearGradient>

            <linearGradient id="liquidGradMv02" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#0d9488" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.4" />
            </linearGradient>

            <linearGradient id="liquidGradHv" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0.4" />
            </linearGradient>

            {/* Vessel Stainless Steel Shell Gradient */}
            <linearGradient id="vesselShellGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="40%" stopColor="#334155" />
              <stop offset="60%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>

            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {/* ==================================================================== */}
          {/* PIPING NETWORK (SVG PATHS) */}
          {/* ==================================================================== */}

          {/* 1. WFI Supply Line to MV01 & MV02 */}
          <path
            d="M 60,110 L 320,110 L 320,170"
            fill="none"
            stroke={isWfiFlowing ? 'var(--flow-wfi)' : '#1e293b'}
            strokeWidth="3.5"
            className={isWfiFlowing ? 'pipe-active-wfi' : ''}
          />
          <text x="65" y="102" fill="var(--flow-wfi)" fontSize="10" fontFamily="var(--font-mono)">
            WFI SUPPLY HEADER
          </text>

          {/* 2. Pure Steam Line to MV01 Top Spray & Jacket */}
          <path
            d="M 60,140 L 290,140 L 290,210"
            fill="none"
            stroke={isSteamFlowing ? 'var(--flow-steam)' : '#1e293b'}
            strokeWidth="3.5"
            className={isSteamFlowing ? 'pipe-active-steam' : ''}
          />
          <text x="65" y="134" fill="var(--flow-steam)" fontSize="10" fontFamily="var(--font-mono)">
            PURE STEAM HEADER (SIP)
          </text>

          {/* 3. Sterile Nitrogen Header */}
          <path
            d="M 60,80 L 350,80 L 350,170"
            fill="none"
            stroke={isNitrogenFlowing ? 'var(--flow-nitrogen)' : '#1e293b'}
            strokeWidth="3"
            className={isNitrogenFlowing ? 'pipe-active-nitrogen' : ''}
          />
          <text x="65" y="74" fill="var(--flow-nitrogen)" fontSize="10" fontFamily="var(--font-mono)">
            STERILE N2 / AIR BLANKET
          </text>

          {/* 4. Makeup Vessel (MV02) to MV01 Transfer Line */}
          <path
            d="M 170,410 L 170,470 L 290,470 L 290,390"
            fill="none"
            stroke={valves.PV25?.actualState === 'open' ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3"
            className={valves.PV25?.actualState === 'open' ? 'pipe-active-product' : ''}
          />

          {/* 5. MV01 Bottom Drain Line */}
          <path
            d="M 320,530 L 320,590 L 230,590"
            fill="none"
            stroke={isDrainFlowing ? 'var(--flow-drain)' : '#1e293b'}
            strokeWidth="3"
            className={isDrainFlowing ? 'pipe-active-drain' : ''}
          />
          <text x="145" y="594" fill="#64748b" fontSize="10" fontFamily="var(--font-mono)">
            DRAIN / TRAP
          </text>

          {/* 6. MV01 to CFP01 Pump to Cartridge Filters Skid */}
          <path
            d="M 320,530 L 320,550 L 460,550 L 460,520"
            fill="none"
            stroke={isTransferFlowing ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isTransferFlowing ? 'pipe-active-product' : ''}
          />
          <path
            d="M 485,505 L 560,505 L 560,340 L 610,340"
            fill="none"
            stroke={isTransferFlowing ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isTransferFlowing ? 'pipe-active-product' : ''}
          />

          {/* 7. Filter 1 to Filter 2 Skid */}
          <path
            d="M 645,340 L 710,340"
            fill="none"
            stroke={isTransferFlowing ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isTransferFlowing ? 'pipe-active-product' : ''}
          />

          {/* 8. Filter Skid to Holding Vessels HV01 and HV02 */}
          <path
            d="M 745,340 L 840,340 L 840,210 L 920,210"
            fill="none"
            stroke={isTransferFlowing ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isTransferFlowing ? 'pipe-active-product' : ''}
          />
          <path
            d="M 840,340 L 840,480 L 920,480"
            fill="none"
            stroke={isTransferFlowing ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isTransferFlowing ? 'pipe-active-product' : ''}
          />

          {/* 9. HV01 to CFP02 to Filling Line */}
          <path
            d="M 1030,300 L 1090,300 L 1090,340 L 1120,340"
            fill="none"
            stroke={isHvTransferFlowing ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isHvTransferFlowing ? 'pipe-active-product' : ''}
          />
          <path
            d="M 1145,340 L 1220,340"
            fill="none"
            stroke={isHvTransferFlowing ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isHvTransferFlowing ? 'pipe-active-product' : ''}
          />
          <text x="1150" y="325" fill="#10b981" fontSize="10" fontFamily="var(--font-mono)">
            TO FILLING LINE
          </text>

          {/* ==================================================================== */}
          {/* EQUIPMENT: MV02 - MAKEUP VESSEL (500 L) */}
          {/* ==================================================================== */}
          <g
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'vessel', id: 'MV02' })}
          >
            {/* Vessel Body */}
            <rect
              x="130"
              y="260"
              width="80"
              height="130"
              rx="18"
              fill="url(#vesselShellGrad)"
              stroke="#475569"
              strokeWidth="2"
            />
            {/* Liquid Fill Level */}
            {mv02.levelPercent > 0 && (
              <rect
                x="134"
                y={385 - (mv02.levelPercent / 100) * 115}
                width="72"
                height={(mv02.levelPercent / 100) * 115}
                rx="6"
                fill="url(#liquidGradMv02)"
              />
            )}
            {/* Mixer MM02 */}
            <circle cx="170" cy="245" r="9" fill="#0f172a" stroke="#60a5fa" strokeWidth="2" />
            <line
              x1="170"
              y1="254"
              x2="170"
              y2="360"
              stroke="#60a5fa"
              strokeWidth="2"
              className={mixers.MM02.state === 'running' ? 'animate-spin-industrial' : ''}
            />
            <path d="M 155,360 L 185,360" stroke="#60a5fa" strokeWidth="3" />

            <text x="170" y="310" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700" fontFamily="var(--font-hmi)">
              MV02
            </text>
            <text x="170" y="325" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="var(--font-mono)">
              500 L
            </text>
            <text x="170" y="340" textAnchor="middle" fill="#38bdf8" fontSize="10" fontFamily="var(--font-mono)">
              {mv02.level.toFixed(0)} L
            </text>
          </g>

          {/* ==================================================================== */}
          {/* EQUIPMENT: MV01 - MANUFACTURING VESSEL (3000 L) */}
          {/* ==================================================================== */}
          <g
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'vessel', id: 'MV01' })}
          >
            {/* Vessel Outer Jacket */}
            <rect
              x="250"
              y="200"
              width="140"
              height="310"
              rx="30"
              fill="none"
              stroke={isSteamFlowing ? '#fb923c' : '#334155'}
              strokeWidth="4"
              strokeDasharray={isSteamFlowing ? '6 4' : 'none'}
            />

            {/* Vessel Shell */}
            <rect
              x="255"
              y="205"
              width="130"
              height="300"
              rx="26"
              fill="url(#vesselShellGrad)"
              stroke="#64748b"
              strokeWidth="2.5"
            />

            {/* Liquid Fill Level */}
            {mv01.levelPercent > 0 && (
              <rect
                x="260"
                y={495 - (mv01.levelPercent / 100) * 280}
                width="120"
                height={(mv01.levelPercent / 100) * 280}
                rx="14"
                fill="url(#liquidGradMv01)"
              />
            )}

            {/* Top Agitator Motor MM01 */}
            <rect x="305" y="170" width="30" height="25" rx="3" fill="#1e293b" stroke="#3b82f6" strokeWidth="2" />
            <line
              x1="320"
              y1="195"
              x2="320"
              y2="460"
              stroke="#e2e8f0"
              strokeWidth="3"
            />
            {/* Agitator Impeller Blades */}
            <g
              transform="translate(320, 440)"
              className={mixers.MM01.state === 'running' ? 'animate-spin-fast' : ''}
              style={{ transformOrigin: '0 0' }}
            >
              <ellipse cx="0" cy="0" rx="32" ry="7" fill="#38bdf8" opacity="0.8" />
              <line x1="-30" y1="0" x2="30" y2="0" stroke="#fff" strokeWidth="3" />
            </g>

            {/* Vessel Text Badges */}
            <text x="320" y="240" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700" fontFamily="var(--font-hmi)">
              MV01 (3000 L)
            </text>
            <text x="320" y="258" textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily="var(--font-sans)">
              Manufacturing Vessel
            </text>

            {/* Live Readouts inside/beside Vessel */}
            <g transform="translate(270, 275)">
              <rect width="100" height="60" rx="5" fill="#07090e" stroke="#1f2c42" strokeWidth="1" />
              <text x="8" y="18" fill="var(--scada-text-dim)" fontSize="9" fontFamily="var(--font-mono)">LEVEL / WEIGHT</text>
              <text x="8" y="34" fill="#38bdf8" fontSize="13" fontWeight="700" fontFamily="var(--font-mono)">
                {mv01.level.toFixed(0)} L ({mv01.levelPercent.toFixed(0)}%)
              </text>
              <text x="8" y="50" fill="#a855f7" fontSize="11" fontFamily="var(--font-mono)">
                LC03: {mv01.weight.toFixed(0)} Kg
              </text>
            </g>

            <g transform="translate(270, 350)">
              <rect width="100" height="42" rx="5" fill="#07090e" stroke="#1f2c42" strokeWidth="1" />
              <text x="8" y="16" fill="var(--scada-text-dim)" fontSize="9" fontFamily="var(--font-mono)">TEMPERATURE</text>
              <text
                x="8"
                y="33"
                fill={mv01.temperature >= 100 ? '#fb923c' : '#10b981'}
                fontSize="14"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                TS01: {mv01.temperature.toFixed(1)} °C
              </text>
            </g>

            <g transform="translate(270, 405)">
              <rect width="100" height="42" rx="5" fill="#07090e" stroke="#1f2c42" strokeWidth="1" />
              <text x="8" y="16" fill="var(--scada-text-dim)" fontSize="9" fontFamily="var(--font-mono)">PRESSURE</text>
              <text
                x="8"
                y="33"
                fill={mv01.pressure >= 2.5 ? '#f43f5e' : '#38bdf8'}
                fontSize="14"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                PT01: {mv01.pressure.toFixed(2)} Bar
              </text>
            </g>

            {/* Sterility Stamp */}
            {mv01.isSterilized && (
              <g transform="translate(275, 460)">
                <rect width="90" height="20" rx="3" fill="#064e3b" stroke="#059669" strokeWidth="1" />
                <text x="45" y="14" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontWeight="700" fontFamily="var(--font-hmi)">
                  ✓ STERILE
                </text>
              </g>
            )}
          </g>

          {/* ==================================================================== */}
          {/* CENTRIFUGAL PUMP CFP01 */}
          {/* ==================================================================== */}
          <g
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'pump', id: 'CFP01' })}
          >
            <circle
              cx="470"
              cy="510"
              r="18"
              fill="#0f172a"
              stroke={pumps.CFP01.speedActual > 100 ? '#10b981' : '#64748b'}
              strokeWidth="2.5"
            />
            {/* Impeller */}
            <g
              transform="translate(470, 510)"
              className={pumps.CFP01.speedActual > 100 ? 'animate-spin-fast' : ''}
              style={{ transformOrigin: '0 0' }}
            >
              <line x1="-12" y1="0" x2="12" y2="0" stroke="#fff" strokeWidth="2" />
              <line x1="0" y1="-12" x2="0" y2="12" stroke="#fff" strokeWidth="2" />
            </g>
            <text x="470" y="542" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700" fontFamily="var(--font-hmi)">
              CFP01
            </text>
            <text x="470" y="555" textAnchor="middle" fill="#38bdf8" fontSize="9" fontFamily="var(--font-mono)">
              {Math.round(pumps.CFP01.speedActual)} RPM
            </text>
          </g>

          {/* ==================================================================== */}
          {/* CARTRIDGE FILTRATION SKID (Filter 1 & Filter 2) */}
          {/* ==================================================================== */}
          <g>
            {/* Filter 1 Housing */}
            <g
              style={{ cursor: 'pointer' }}
              onClick={() => setSelected({ type: 'sensor', id: 'PT03' })}
            >
              <rect x="620" y="300" width="30" height="80" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
              <line x1="620" y1="340" x2="650" y2="340" stroke="#60a5fa" strokeWidth="2" strokeDasharray="3 2" />
              <text x="635" y="290" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="700" fontFamily="var(--font-hmi)">
                FILTER-1
              </text>
              <text x="635" y="398" textAnchor="middle" fill="#38bdf8" fontSize="9" fontFamily="var(--font-mono)">
                PT03: {sensors.PT03?.value ?? 0}
              </text>
            </g>

            {/* Filter 2 Housing */}
            <g
              style={{ cursor: 'pointer' }}
              onClick={() => setSelected({ type: 'sensor', id: 'PT04' })}
            >
              <rect x="720" y="300" width="30" height="80" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
              <line x1="720" y1="340" x2="750" y2="340" stroke="#60a5fa" strokeWidth="2" strokeDasharray="3 2" />
              <text x="735" y="290" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="700" fontFamily="var(--font-hmi)">
                FILTER-2
              </text>
              <text x="735" y="398" textAnchor="middle" fill="#38bdf8" fontSize="9" fontFamily="var(--font-mono)">
                PT04: {sensors.PT04?.value ?? 0}
              </text>
            </g>
          </g>

          {/* ==================================================================== */}
          {/* HOLDING VESSELS: HV01 (1500 L) & HV02 (1500 L) */}
          {/* ==================================================================== */}

          {/* HV01 */}
          <g
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'vessel', id: 'HV01' })}
          >
            <rect
              x="930"
              y="140"
              width="100"
              height="180"
              rx="20"
              fill="url(#vesselShellGrad)"
              stroke="#64748b"
              strokeWidth="2"
            />
            {hv01.levelPercent > 0 && (
              <rect
                x="934"
                y={310 - (hv01.levelPercent / 100) * 160}
                width="92"
                height={(hv01.levelPercent / 100) * 160}
                rx="12"
                fill="url(#liquidGradHv)"
              />
            )}
            <text x="980" y="175" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700" fontFamily="var(--font-hmi)">
              HV01 (1500 L)
            </text>
            <text x="980" y="210" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)">
              {hv01.level.toFixed(0)} L ({hv01.levelPercent.toFixed(0)}%)
            </text>
            <text x="980" y="230" textAnchor="middle" fill="#10b981" fontSize="11" fontFamily="var(--font-mono)">
              TS10: {hv01.temperature.toFixed(1)} °C
            </text>
            <text x="980" y="248" textAnchor="middle" fill="#38bdf8" fontSize="11" fontFamily="var(--font-mono)">
              PT05: {hv01.pressure.toFixed(2)} Bar
            </text>
          </g>

          {/* CFP02 - Holding Vessel Transfer Pump */}
          <g
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'pump', id: 'CFP02' })}
          >
            <circle
              cx="1130"
              cy="340"
              r="16"
              fill="#0f172a"
              stroke={pumps.CFP02.speedActual > 100 ? '#10b981' : '#64748b'}
              strokeWidth="2.5"
            />
            <g
              transform="translate(1130, 340)"
              className={pumps.CFP02.speedActual > 100 ? 'animate-spin-fast' : ''}
              style={{ transformOrigin: '0 0' }}
            >
              <line x1="-10" y1="0" x2="10" y2="0" stroke="#fff" strokeWidth="2" />
              <line x1="0" y1="-10" x2="0" y2="10" stroke="#fff" strokeWidth="2" />
            </g>
            <text x="1130" y="370" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700" fontFamily="var(--font-hmi)">
              CFP02
            </text>
          </g>

          {/* HV02 */}
          <g
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'vessel', id: 'HV02' })}
          >
            <rect
              x="930"
              y="400"
              width="100"
              height="180"
              rx="20"
              fill="url(#vesselShellGrad)"
              stroke="#64748b"
              strokeWidth="2"
            />
            {hv02.levelPercent > 0 && (
              <rect
                x="934"
                y={570 - (hv02.levelPercent / 100) * 160}
                width="92"
                height={(hv02.levelPercent / 100) * 160}
                rx="12"
                fill="url(#liquidGradHv)"
              />
            )}
            <text x="980" y="435" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700" fontFamily="var(--font-hmi)">
              HV02 (1500 L)
            </text>
            <text x="980" y="470" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)">
              {hv02.level.toFixed(0)} L ({hv02.levelPercent.toFixed(0)}%)
            </text>
            <text x="980" y="490" textAnchor="middle" fill="#10b981" fontSize="11" fontFamily="var(--font-mono)">
              TS11: {hv02.temperature.toFixed(1)} °C
            </text>
            <text x="980" y="508" textAnchor="middle" fill="#38bdf8" fontSize="11" fontFamily="var(--font-mono)">
              PT06: {hv02.pressure.toFixed(2)} Bar
            </text>
          </g>

          {/* ==================================================================== */}
          {/* INTERACTIVE SANITARY DIAPHRAGM VALVES */}
          {/* ==================================================================== */}

          {/* PV10 - WFI Supply Valve */}
          <g
            transform="translate(230, 100)"
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'valve', id: 'PV10' })}
          >
            <polygon points="0,0 20,10 0,20 20,0 0,10 20,20" fill={getValveColor('PV10')} stroke="#fff" strokeWidth="1" />
            <text x="10" y="-4" textAnchor="middle" fill="#e2e8f0" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">PV10</text>
          </g>

          {/* PV14 - Pure Steam Top Valve */}
          <g
            transform="translate(230, 130)"
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'valve', id: 'PV14' })}
          >
            <polygon points="0,0 20,10 0,20 20,0 0,10 20,20" fill={getValveColor('PV14')} stroke="#fff" strokeWidth="1" />
            <text x="10" y="-4" textAnchor="middle" fill="#fb923c" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">PV14</text>
          </g>

          {/* PV01 - Nitrogen Pressurization */}
          <g
            transform="translate(230, 70)"
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'valve', id: 'PV01' })}
          >
            <polygon points="0,0 20,10 0,20 20,0 0,10 20,20" fill={getValveColor('PV01')} stroke="#fff" strokeWidth="1" />
            <text x="10" y="-4" textAnchor="middle" fill="#38bdf8" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">PV01</text>
          </g>

          {/* PV03 - Bottom Product Outlet Valve */}
          <g
            transform="translate(370, 540)"
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'valve', id: 'PV03' })}
          >
            <polygon points="0,0 20,10 0,20 20,0 0,10 20,20" fill={getValveColor('PV03')} stroke="#fff" strokeWidth="1" />
            <text x="10" y="32" textAnchor="middle" fill="#10b981" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">PV03</text>
          </g>

          {/* PV05 - Bottom Drain Valve */}
          <g
            transform="translate(260, 580)"
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'valve', id: 'PV05' })}
          >
            <polygon points="0,0 20,10 0,20 20,0 0,10 20,20" fill={getValveColor('PV05')} stroke="#fff" strokeWidth="1" />
            <text x="10" y="32" textAnchor="middle" fill="#64748b" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">PV05</text>
          </g>

          {/* PV30 - Filter 1 Inlet Valve */}
          <g
            transform="translate(570, 330)"
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'valve', id: 'PV30' })}
          >
            <polygon points="0,0 20,10 0,20 20,0 0,10 20,20" fill={getValveColor('PV30')} stroke="#fff" strokeWidth="1" />
            <text x="10" y="-4" textAnchor="middle" fill="#38bdf8" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">PV30</text>
          </g>

          {/* PV31 - Filter 2 Inlet Valve */}
          <g
            transform="translate(670, 330)"
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'valve', id: 'PV31' })}
          >
            <polygon points="0,0 20,10 0,20 20,0 0,10 20,20" fill={getValveColor('PV31')} stroke="#fff" strokeWidth="1" />
            <text x="10" y="-4" textAnchor="middle" fill="#38bdf8" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">PV31</text>
          </g>

          {/* PV40 - Holding Vessel 01 Feed Valve */}
          <g
            transform="translate(865, 200)"
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'valve', id: 'PV40' })}
          >
            <polygon points="0,0 20,10 0,20 20,0 0,10 20,20" fill={getValveColor('PV40')} stroke="#fff" strokeWidth="1" />
            <text x="10" y="-4" textAnchor="middle" fill="#10b981" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">PV40</text>
          </g>

          {/* PV41 - Holding Vessel 02 Feed Valve */}
          <g
            transform="translate(865, 470)"
            style={{ cursor: 'pointer' }}
            onClick={() => setSelected({ type: 'valve', id: 'PV41' })}
          >
            <polygon points="0,0 20,10 0,20 20,0 0,10 20,20" fill={getValveColor('PV41')} stroke="#fff" strokeWidth="1" />
            <text x="10" y="-4" textAnchor="middle" fill="#10b981" fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">PV41</text>
          </g>
        </svg>
      </div>
    </div>
  );
};
