// ============================================================================
// Interactive P&ID Mimic Screen - ISA-101 High Performance SCADA Mimic
// 3000L Sterile Manufacturing Plant (MV01, MV02, HV01, HV02, CFP01-02, F01-02)
// ============================================================================

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  RotateCcw, ZoomIn, ZoomOut, Flame, ShieldCheck, Zap, Activity
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { scadaAudio } from '../../utils/soundEffects';

export const PidMimicScreen: React.FC = () => {
  const plant = useScadaStore((s) => s.plant);
  const setSelected = useScadaStore((s) => s.setSelectedEquipment);
  const setValve = useScadaStore((s) => s.setValve);
  const setMode = useScadaStore((s) => s.setMode);
  const setSterileMode = useScadaStore((s) => s.setSterileMode);
  const activateSterileReady = useScadaStore((s) => s.activateSterileReady);

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const zoomRef = useRef<number>(1);
  const panRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0, moved: false });
  const suppressNextClickRef = useRef<boolean>(false);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    panRef.current = pan;
  }, [pan]);

  const zoomAtPoint = useCallback((nextZoomRaw: number, clientX: number, clientY: number) => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;

    const curZoom = zoomRef.current;
    const curPan = panRef.current;
    const nextZoom = Math.min(4.0, Math.max(0.5, Number(nextZoomRaw.toFixed(3))));
    if (nextZoom === curZoom) return;

    const localX = (cx - curPan.x) / curZoom;
    const localY = (cy - curPan.y) / curZoom;

    const nextPan = {
      x: cx - localX * nextZoom,
      y: cy - localY * nextZoom,
    };

    zoomRef.current = nextZoom;
    panRef.current = nextPan;
    setZoom(nextZoom);
    setPan(nextPan);
  }, []);

  const zoomCenter = useCallback((factorOrDelta: number, isMultiplier = false) => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nextZoom = isMultiplier
      ? zoomRef.current * factorOrDelta
      : zoomRef.current + factorOrDelta;
    zoomAtPoint(nextZoom, rect.left + rect.width / 2, rect.top + rect.height / 2);
  }, [zoomAtPoint]);

  const resetView = useCallback(() => {
    zoomRef.current = 1;
    panRef.current = { x: 0, y: 0 };
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const focusSection = useCallback((svgX: number, svgY: number, targetZoom: number) => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const svgScale = Math.min(w / 1280, h / 720);
    const offsetX = (w - 1280 * svgScale) / 2;
    const offsetY = (h - 720 * svgScale) / 2;
    const px = offsetX + svgX * svgScale;
    const py = offsetY + svgY * svgScale;

    const nextPan = {
      x: w / 2 - px * targetZoom,
      y: h / 2 - py * targetZoom,
    };
    zoomRef.current = targetZoom;
    panRef.current = nextPan;
    setZoom(targetZoom);
    setPan(nextPan);
  }, []);

  // Mouse wheel cursor-anchored zoom (non-passive so preventDefault stops page scroll)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      zoomAtPoint(zoomRef.current * factor, e.clientX, e.clientY);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAtPoint]);

  // Global mouse drag pan listeners
  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (!dragRef.current.moved && Math.hypot(dx, dy) > 4) {
        dragRef.current.moved = true;
        setIsDragging(true);
      }
      if (dragRef.current.moved) {
        const nextPan = {
          x: dragRef.current.origPanX + dx,
          y: dragRef.current.origPanY + dy,
        };
        panRef.current = nextPan;
        setPan(nextPan);
      }
    };

    const onMouseUp = () => {
      if (!dragRef.current.active) return;
      if (dragRef.current.moved) {
        suppressNextClickRef.current = true;
        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 50);
      }
      dragRef.current.active = false;
      dragRef.current.moved = false;
      setIsDragging(false);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  const handleViewportMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // Allow left-drag or middle-drag to pan
    if (e.button !== 0 && e.button !== 1) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: panRef.current.x,
      origPanY: panRef.current.y,
      moved: false,
    };
  };

  const handleViewportDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoomRef.current < 1.8) {
      zoomAtPoint(2.2, e.clientX, e.clientY);
    } else {
      resetView();
    }
  };

  const mv01 = plant.vessels.MV01;
  const mv02 = plant.vessels.MV02;
  const hv01 = plant.vessels.HV01;
  const hv02 = plant.vessels.HV02;
  const f01 = plant.filters.F01;
  const f02 = plant.filters.F02;

  const valves = plant.valves;
  const pumps = plant.pumps;
  const mixers = plant.mixers;
  const flows = plant.flows;
  const isManual = plant.mode === 'manual';

  // Exact physics-driven flow states
  const isPv01Open = valves.PV01?.actualState === 'open';
  const isN2BlanketMv01 = valves.PV08?.actualState === 'open' || (plant.sterileMode && mv01.isSterilized && valves.PV02?.actualState !== 'open' && valves.PV05?.actualState !== 'open');
  const isN2Hv01 = valves.PV95?.actualState === 'open' || (plant.sterileMode && hv01.isSterilized && valves.PV94?.actualState !== 'open' && valves.PV100?.actualState !== 'open');
  const isN2Hv02 = valves.PV135?.actualState === 'open' || (plant.sterileMode && hv02.isSterilized && valves.PV136?.actualState !== 'open' && valves.PV139?.actualState !== 'open');
  const isWfiMv01 = flows.wfiToMv01 > 0;
  const isWfiMv02 = flows.wfiToMv02 > 0;
  const isSteamMv01 = flows.steamToMv01;
  const isJacketSteam = flows.jacketSteamMv01;
  const isCoolingMv01 = flows.coolingWaterMv01;
  const isSteamFilters = flows.steamToFilters;
  const isMv02ToMv01 = flows.mv02ToMv01 > 0;
  const isMv01Drain = flows.mv01Drain > 0;
  const isMv02Drain = flows.mv02Drain > 0;
  const isCipFlow = flows.cipRecirculation > 0;
  const isMv01ToPump = flows.mv01ToPump > 0;
  const isFilter1Flow = flows.throughFilter1 > 0;
  const isFilter2Flow = flows.throughFilter2 > 0;
  const isF1Drain = flows.filter1Drain > 0;
  const isF2Drain = flows.filter2Drain > 0;
  const isToHv01 = flows.filterToHv01 > 0;
  const isToHv02 = flows.filterToHv02 > 0;
  const isHv01ToPump = flows.hv01ToPump > 0;
  const isHv02ToPump = flows.hv02ToPump > 0;
  const isToFilling = flows.toFillingLine > 0;
  const isHv01Drain = flows.hv01Drain > 0;
  const isHv02Drain = flows.hv02Drain > 0;

  const isDeadheadAtFilter1 =
    pumps.CFP01?.speedActual > 200 &&
    valves.PV03?.actualState === 'open' &&
    mv01.level > 0 &&
    valves.PV30?.actualState !== 'open' &&
    !isCipFlow;

  const getValveColor = (vid: string) => {
    const v = valves[vid];
    if (!v) return '#475569';
    if (v.actualState === 'open') return '#10b981';
    if (v.actualState === 'closed') return '#64748b';
    return '#f59e0b';
  };

  const handleValveClick = (e: React.MouseEvent, vid: string) => {
    e.stopPropagation();
    if (suppressNextClickRef.current) return;
    scadaAudio.playClick();
    if (isManual && !e.shiftKey) {
      const currentOpen = valves[vid]?.actualState === 'open';
      setValve(vid, !currentOpen);
    } else {
      setSelected({ type: 'valve', id: vid });
    }
  };

  const renderValve = (
    vid: string,
    x: number,
    y: number,
    labelColor = '#e2e8f0',
    labelPos: 'top' | 'bottom' | 'right' = 'top',
    vertical = false
  ) => {
    const isOpen = valves[vid]?.actualState === 'open';
    const fill = getValveColor(vid);
    const labelX = labelPos === 'right' ? 24 : 10;
    const labelY = labelPos === 'top' ? -5 : labelPos === 'bottom' ? 31 : 13;
    const anchor = labelPos === 'right' ? 'start' : 'middle';

    return (
      <g
        key={vid}
        transform={`translate(${x}, ${y})`}
        style={{ cursor: 'pointer' }}
        onClick={(e) => handleValveClick(e, vid)}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          scadaAudio.playClick();
          setSelected({ type: 'valve', id: vid });
        }}
      >
        <title>
          {vid}: {valves[vid]?.description || ''} ({isOpen ? 'OPEN' : 'CLOSED'}) —{' '}
          {isManual ? 'Click to Toggle • Right-Click for Faceplate' : 'Click for Faceplate'}
        </title>
        <rect
          x="-5"
          y="-5"
          width="30"
          height="30"
          rx="4"
          fill="transparent"
        />
        <g transform={vertical ? 'rotate(90 10 10)' : undefined}>
          <polygon
            points="0,2 20,18 20,2 0,18"
            fill={fill}
            stroke={isOpen ? '#6ee7b7' : '#cbd5e1'}
            strokeWidth="1.2"
          />
          <circle
            cx="10"
            cy="10"
            r="3"
            fill={isOpen ? '#ecfdf5' : '#0f172a'}
            stroke={isOpen ? '#10b981' : '#64748b'}
            strokeWidth="1"
          />
        </g>
        <text
          x={labelX}
          y={labelY}
          textAnchor={anchor}
          fill={isOpen ? '#6ee7b7' : labelColor}
          fontSize="9"
          fontWeight="700"
          fontFamily="var(--font-mono)"
        >
          {vid}
        </text>
      </g>
    );
  };

  const activeFlowCount = [
    isWfiMv01, isWfiMv02, isMv02ToMv01, isFilter1Flow, isFilter2Flow,
    isToHv01, isToHv02, isToFilling, isCipFlow, isSteamMv01, isSteamFilters
  ].filter(Boolean).length;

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
      {/* Mimic Top-Left Toolbar */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: 16,
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          flexWrap: 'wrap',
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
            background: 'rgba(14, 19, 29, 0.88)',
            backdropFilter: 'blur(6px)',
          }}
        >
          <span style={{ color: '#38bdf8', fontWeight: 700 }}>P&amp;ID MIMIC</span>
          <span style={{ color: 'var(--scada-text-dim)' }}>|</span>
          <span style={{ color: isManual ? '#fbbf24' : '#6ee7b7', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
            {isManual ? 'MANUAL: Click valve to OPEN/CLOSE' : 'AUTO: Click equipment to inspect'}
          </span>
        </div>

        {/* Zoom, Pan & Section Focus Controls */}
        <div
          className="scada-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '2px',
            background: 'rgba(14, 19, 29, 0.88)',
            gap: '2px',
          }}
        >
          <button
            onClick={() => zoomCenter(1.25, true)}
            className="scada-btn"
            style={{ padding: '4px 8px', border: 'none', background: 'transparent' }}
            title="Zoom In (or Scroll Up at cursor)"
          >
            <ZoomIn size={14} />
          </button>
          <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', padding: '0 6px', color: '#94a3b8' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => zoomCenter(1 / 1.25, true)}
            className="scada-btn"
            style={{ padding: '4px 8px', border: 'none', background: 'transparent' }}
            title="Zoom Out (or Scroll Down at cursor)"
          >
            <ZoomOut size={14} />
          </button>
          <button
            onClick={resetView}
            className="scada-btn"
            style={{ padding: '4px 8px', border: 'none', background: 'transparent' }}
            title="Reset Zoom & Pan (100%)"
          >
            <RotateCcw size={14} />
          </button>

          <span style={{ color: '#334155', padding: '0 2px' }}>|</span>

          <button
            onClick={() => focusSection(260, 320, 1.85)}
            className="scada-btn"
            style={{ padding: '3px 7px', fontSize: '10px', border: 'none', background: 'transparent', color: '#93c5fd' }}
            title="Zoom to MV01 & MV02 Vessels"
          >
            MV01/02
          </button>
          <button
            onClick={() => focusSection(680, 340, 2.1)}
            className="scada-btn"
            style={{ padding: '3px 7px', fontSize: '10px', border: 'none', background: 'transparent', color: '#93c5fd' }}
            title="Zoom to Cartridge Filter Skid F01 & F02"
          >
            Filters
          </button>
          <button
            onClick={() => focusSection(1030, 350, 1.85)}
            className="scada-btn"
            style={{ padding: '3px 7px', fontSize: '10px', border: 'none', background: 'transparent', color: '#93c5fd' }}
            title="Zoom to Holding Vessels HV01/02 & Filling Line"
          >
            HV01/02
          </button>
        </div>
      </div>

      {/* Top-Right Sterile Mode & Live Flow Monitor */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 16,
          zIndex: 20,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '8px',
        }}
      >
        <div
          className="scada-card"
          style={{
            padding: '6px 10px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(14, 19, 29, 0.9)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <button
            onClick={() => {
              scadaAudio.playClick();
              setMode(isManual ? 'auto' : 'manual');
            }}
            className={`scada-btn ${isManual ? 'scada-btn-amber' : 'scada-btn-primary'}`}
            style={{ padding: '4px 10px', fontSize: '11px' }}
          >
            <Zap size={12} /> {plant.mode.toUpperCase()} MODE
          </button>

          <button
            onClick={() => {
              scadaAudio.playClick();
              setSterileMode(!plant.sterileMode);
            }}
            className={`scada-btn ${plant.sterileMode ? 'scada-btn-success' : ''}`}
            style={{ padding: '4px 10px', fontSize: '11px' }}
          >
            <Flame size={12} /> STERILE MODE: {plant.sterileMode ? 'ON' : 'OFF'}
          </button>

          <button
            onClick={() => {
              scadaAudio.playClick();
              activateSterileReady();
            }}
            className="scada-btn scada-btn-success"
            style={{ padding: '4px 10px', fontSize: '11px' }}
            title="Validate SIP Sterility across MV01, MV02, F01, F02, HV01, HV02 with sterile N2 blanket"
          >
            <ShieldCheck size={12} /> STERILIZE ALL
          </button>
        </div>

        {/* Live Flow Telemetry Pill */}
        <div
          className="scada-card"
          style={{
            padding: '6px 12px',
            background: 'rgba(10, 15, 24, 0.9)',
            backdropFilter: 'blur(8px)',
            fontSize: '10px',
            fontFamily: 'var(--font-mono)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            color: '#94a3b8',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: activeFlowCount > 0 ? '#10b981' : '#64748b' }}>
            <Activity size={12} /> FLOWS ({activeFlowCount})
          </span>
          <span style={{ color: isWfiMv01 || isWfiMv02 ? '#06b6d4' : '#64748b' }}>
            WFI: {(flows.wfiToMv01 + flows.wfiToMv02).toFixed(0)} L/s
          </span>
          <span style={{ color: isFilter2Flow ? '#10b981' : '#64748b' }}>
            FILTERS: {flows.throughFilter2.toFixed(1)} L/s
          </span>
          <span style={{ color: isToFilling ? '#34d399' : '#64748b' }}>
            FILLING: {flows.toFillingLine.toFixed(1)} L/s
          </span>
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
          padding: '7px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          fontSize: '10px',
          fontFamily: 'var(--font-mono)',
          background: 'rgba(14, 19, 29, 0.9)',
          backdropFilter: 'blur(8px)',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: '12px', height: '3px', background: 'var(--flow-wfi)' }} />
          <span>WFI Supply</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: '12px', height: '3px', background: 'var(--flow-steam)' }} />
          <span>Pure Steam (SIP)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: '12px', height: '3px', background: 'var(--flow-product)' }} />
          <span>Sterile Product</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: '12px', height: '3px', background: 'var(--flow-nitrogen)' }} />
          <span>Sterile N2 Blanket</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: '12px', height: '3px', background: 'var(--flow-cip)' }} />
          <span>CIP Loop</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <div style={{ width: '12px', height: '3px', background: '#94a3b8' }} />
          <span>Drain / Condensate</span>
        </div>
        <span style={{ color: '#475569' }}>|</span>
        <span style={{ color: '#93c5fd' }}>Scroll: Zoom at Cursor • Drag: Pan • Dbl-Click: Focus Section</span>
      </div>

      {/* Interactive Cursor-Zoom & Drag-Pan Viewport */}
      <div
        ref={viewportRef}
        onMouseDown={handleViewportMouseDown}
        onDoubleClick={handleViewportDoubleClick}
        onClickCapture={(e) => {
          if (suppressNextClickRef.current) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
        style={{
          flex: 1,
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          position: 'relative',
          cursor: isDragging ? 'grabbing' : 'grab',
          userSelect: 'none',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
            transition: isDragging ? 'none' : 'transform 0.12s ease-out',
          }}
        >
          <svg
            viewBox="0 0 1280 720"
            style={{
              width: '100%',
              height: '100%',
            }}
          >
          <defs>
            <linearGradient id="liquidGradMv01" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.45" />
            </linearGradient>

            <linearGradient id="liquidGradMv02" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#0d9488" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.45" />
            </linearGradient>

            <linearGradient id="liquidGradHv" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0.45" />
            </linearGradient>

            <linearGradient id="vesselShellGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1e293b" />
              <stop offset="40%" stopColor="#334155" />
              <stop offset="60%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
          </defs>

          {/* ==================================================================== */}
          {/* PIPING NETWORK (STRICTLY SEGMENTED BY VALVE + PUMP STATE) */}
          {/* ==================================================================== */}

          {/* 1. STERILE N2 / AIR HEADER (PV01 Pressurization & PV08/PV95/PV135 Blanket) */}
          <path d="M 55,75 L 220,75" fill="none" stroke="#0c4a6e" strokeWidth="3" />
          {/* PV01 -> MV01 High-Pressure Air/N2 Line */}
          <path
            d="M 240,75 L 350,75 L 350,180"
            fill="none"
            stroke={isPv01Open ? 'var(--flow-nitrogen)' : '#1e293b'}
            strokeWidth="3"
            className={isPv01Open ? 'pipe-active-nitrogen' : ''}
          />
          {/* PV08 -> MV01 Sterile N2 Blanket Line */}
          <path d="M 185,75 L 185,46 L 220,46" fill="none" stroke="#0c4a6e" strokeWidth="2.5" />
          <path
            d="M 240,46 L 368,46 L 368,180"
            fill="none"
            stroke={isN2BlanketMv01 ? 'var(--flow-nitrogen)' : '#1e293b'}
            strokeWidth="2.5"
            className={isN2BlanketMv01 ? 'pipe-active-nitrogen' : ''}
          />
          {/* Pressurized N2 Header to HV01 (PV95) & HV02 (PV135) */}
          <path d="M 368,46 L 980,46 L 980,92" fill="none" stroke="#0c4a6e" strokeWidth="2.5" />
          <path d="M 980,46 L 1065,46 L 1065,345" fill="none" stroke="#0c4a6e" strokeWidth="2.5" />
          {/* Downstream of PV95 -> HV01 */}
          <path
            d="M 980,112 L 980,140"
            fill="none"
            stroke={isN2Hv01 ? 'var(--flow-nitrogen)' : '#1e293b'}
            strokeWidth="2.5"
            className={isN2Hv01 ? 'pipe-active-nitrogen' : ''}
          />
          {/* Downstream of PV135 -> HV02 */}
          <path
            d="M 1065,365 L 1065,400 L 1030,400"
            fill="none"
            stroke={isN2Hv02 ? 'var(--flow-nitrogen)' : '#1e293b'}
            strokeWidth="2.5"
            className={isN2Hv02 ? 'pipe-active-nitrogen' : ''}
          />
          <text x="60" y="67" fill="var(--flow-nitrogen)" fontSize="9.5" fontFamily="var(--font-mono)">
            STERILE N2 / AIR HEADER
          </text>

          {/* 2. WFI SUPPLY HEADER */}
          <path d="M 55,108 L 220,108" fill="none" stroke="#164e63" strokeWidth="3.5" />
          {/* WFI -> PV10 -> MV01 */}
          <path
            d="M 240,108 L 320,108 L 320,175"
            fill="none"
            stroke={isWfiMv01 ? 'var(--flow-wfi)' : '#1e293b'}
            strokeWidth="3.5"
            className={isWfiMv01 ? 'pipe-active-wfi' : ''}
          />
          {/* WFI -> PV24 -> MV02 */}
          <path d="M 170,108 L 170,190" fill="none" stroke="#164e63" strokeWidth="3" />
          <path
            d="M 170,210 L 170,260"
            fill="none"
            stroke={isWfiMv02 ? 'var(--flow-wfi)' : '#1e293b'}
            strokeWidth="3"
            className={isWfiMv02 ? 'pipe-active-wfi' : ''}
          />
          <text x="60" y="100" fill="var(--flow-wfi)" fontSize="9.5" fontFamily="var(--font-mono)">
            WFI SUPPLY HEADER
          </text>

          {/* 3. PURE STEAM HEADER (MV01 Direct, MV01 Jacket, Filter Skid) */}
          <path d="M 55,142 L 220,142" fill="none" stroke="#7c2d12" strokeWidth="3.5" />
          {/* Pure Steam -> PV14 -> MV01 Direct SIP */}
          <path
            d="M 240,142 L 290,142 L 290,205"
            fill="none"
            stroke={isSteamMv01 ? 'var(--flow-steam)' : '#1e293b'}
            strokeWidth="3.5"
            className={isSteamMv01 ? 'pipe-active-steam' : ''}
          />
          {/* Pure Steam -> PV19 -> MV01 Jacket */}
          <path d="M 198,142 L 198,235 L 218,235" fill="none" stroke="#7c2d12" strokeWidth="3" />
          <path
            d="M 238,235 L 252,235"
            fill="none"
            stroke={isJacketSteam ? 'var(--flow-steam)' : '#1e293b'}
            strokeWidth="3"
            className={isJacketSteam ? 'pipe-active-steam' : ''}
          />
          {/* Chilled Water Cooling Jacket Indicator Pipe (PV20) */}
          <path
            d="M 218,275 L 252,275"
            fill="none"
            stroke={isCoolingMv01 ? '#38bdf8' : '#1e293b'}
            strokeWidth="3"
            className={isCoolingMv01 ? 'pipe-active-wfi' : ''}
          />
          {/* Pure Steam -> PV35 -> Filter Skid SIP */}
          <path d="M 290,142 L 570,142" fill="none" stroke="#431407" strokeWidth="2.5" />
          <path
            d="M 590,142 L 688,142 L 688,295 L 638,295"
            fill="none"
            stroke={isSteamFilters ? 'var(--flow-steam)' : '#1e293b'}
            strokeWidth="3"
            className={isSteamFilters ? 'pipe-active-steam' : ''}
          />
          <path
            d="M 688,295 L 742,295"
            fill="none"
            stroke={isSteamFilters ? 'var(--flow-steam)' : '#1e293b'}
            strokeWidth="3"
            className={isSteamFilters ? 'pipe-active-steam' : ''}
          />
          <text x="60" y="134" fill="var(--flow-steam)" fontSize="9.5" fontFamily="var(--font-mono)">
            PURE STEAM HEADER (SIP)
          </text>

          {/* 4. MAKEUP VESSEL MV02 -> MV01 TRANSFER & DRAIN */}
          <path
            d="M 170,390 L 170,470 L 255,470"
            fill="none"
            stroke={isMv02ToMv01 ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isMv02ToMv01 ? 'pipe-active-product' : ''}
          />
          <path
            d="M 148,390 L 148,540 L 85,540"
            fill="none"
            stroke={isMv02Drain ? 'var(--flow-drain)' : '#1e293b'}
            strokeWidth="3"
            className={isMv02Drain ? 'pipe-active-drain' : ''}
          />
          <text x="65" y="556" fill="#64748b" fontSize="9" fontFamily="var(--font-mono)">
            MV02 DRAIN
          </text>

          {/* 5. MV01 BOTTOM DRAIN LINE (PV05) */}
          <path
            d="M 300,505 L 300,605 L 200,605"
            fill="none"
            stroke={isMv01Drain ? 'var(--flow-drain)' : '#1e293b'}
            strokeWidth="3"
            className={isMv01Drain ? 'pipe-active-drain' : ''}
          />
          <text x="145" y="610" fill="#64748b" fontSize="9.5" fontFamily="var(--font-mono)">
            MV01 DRAIN
          </text>

          {/* 6. MV01 -> PV03 -> CFP01 PUMP */}
          <path
            d="M 335,505 L 335,550 L 452,550 L 452,510"
            fill="none"
            stroke={isMv01ToPump ? 'var(--flow-product)' : isDeadheadAtFilter1 ? '#f59e0b' : '#1e293b'}
            strokeWidth="3.5"
            className={isMv01ToPump ? 'pipe-active-product' : ''}
          />

          {/* CIP RECIRCULATION LOOP: CFP01 -> PV18 -> MV01 */}
          <path
            d="M 470,492 L 470,195 L 385,195 L 385,220"
            fill="none"
            stroke={isCipFlow ? 'var(--flow-cip)' : '#1e293b'}
            strokeWidth="3"
            className={isCipFlow ? 'pipe-active-cip' : ''}
          />

          {/* CFP01 -> PV30 -> FILTER-1 */}
          <path
            d="M 488,510 L 545,510 L 545,340 L 570,340"
            fill="none"
            stroke={isFilter1Flow ? 'var(--flow-product)' : isDeadheadAtFilter1 ? '#f59e0b' : '#1e293b'}
            strokeWidth="3.5"
            className={isFilter1Flow ? 'pipe-active-product' : ''}
          />
          <path
            d="M 590,340 L 620,340"
            fill="none"
            stroke={isFilter1Flow ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isFilter1Flow ? 'pipe-active-product' : ''}
          />
          {isDeadheadAtFilter1 && (
            <text x="530" y="425" textAnchor="middle" fill="#f59e0b" fontSize="9.5" fontWeight="700" fontFamily="var(--font-mono)">
              BLOCKED @ PV30
            </text>
          )}

          {/* 7. FILTER-1 -> PV31 -> FILTER-2 */}
          <path
            d="M 656,340 L 724,340"
            fill="none"
            stroke={isFilter2Flow ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isFilter2Flow ? 'pipe-active-product' : ''}
          />

          {/* Filter Drains PV38 & PV39 */}
          <path
            d="M 638,385 L 638,460"
            fill="none"
            stroke={isF1Drain ? 'var(--flow-drain)' : '#1e293b'}
            strokeWidth="2.5"
            className={isF1Drain ? 'pipe-active-drain' : ''}
          />
          <path
            d="M 742,385 L 742,460"
            fill="none"
            stroke={isF2Drain ? 'var(--flow-drain)' : '#1e293b'}
            strokeWidth="2.5"
            className={isF2Drain ? 'pipe-active-drain' : ''}
          />

          {/* 8. FILTER-2 -> MANIFOLD -> PV40 (HV01) & PV41 (HV02) */}
          <path
            d="M 760,340 L 830,340"
            fill="none"
            stroke={isToHv01 || isToHv02 ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isToHv01 || isToHv02 ? 'pipe-active-product' : ''}
          />
          <path
            d="M 830,340 L 830,210 L 930,210"
            fill="none"
            stroke={isToHv01 ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isToHv01 ? 'pipe-active-product' : ''}
          />
          <path
            d="M 830,340 L 830,480 L 930,480"
            fill="none"
            stroke={isToHv02 ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isToHv02 ? 'pipe-active-product' : ''}
          />

          {/* 9. HV01 & HV02 -> PV50/PV51 -> CFP02 -> PV52 -> FILLING LINE + DRAINS */}
          <path
            d="M 1030,290 L 1090,290 L 1090,340 L 1114,340"
            fill="none"
            stroke={isHv01ToPump ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isHv01ToPump ? 'pipe-active-product' : ''}
          />
          <path
            d="M 1030,490 L 1090,490 L 1090,340 L 1114,340"
            fill="none"
            stroke={isHv02ToPump ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isHv02ToPump ? 'pipe-active-product' : ''}
          />
          <path
            d="M 1146,340 L 1245,340"
            fill="none"
            stroke={isToFilling ? 'var(--flow-product)' : '#1e293b'}
            strokeWidth="3.5"
            className={isToFilling ? 'pipe-active-product' : ''}
          />
          <text x="1205" y="322" textAnchor="middle" fill="#10b981" fontSize="9.5" fontWeight="700" fontFamily="var(--font-mono)">
            TO FILLING LINE
          </text>
          <text x="1205" y="366" textAnchor="middle" fill="#6ee7b7" fontSize="9" fontFamily="var(--font-mono)">
            {flows.fillingTotalL.toFixed(0)} L total
          </text>

          {/* HV01 & HV02 Drains */}
          <path
            d="M 980,320 L 980,372"
            fill="none"
            stroke={isHv01Drain ? 'var(--flow-drain)' : '#1e293b'}
            strokeWidth="2.5"
            className={isHv01Drain ? 'pipe-active-drain' : ''}
          />
          <path
            d="M 980,580 L 980,640"
            fill="none"
            stroke={isHv02Drain ? 'var(--flow-drain)' : '#1e293b'}
            strokeWidth="2.5"
            className={isHv02Drain ? 'pipe-active-drain' : ''}
          />

          {/* ==================================================================== */}
          {/* EQUIPMENT: MV02 - MAKEUP VESSEL (500 L) */}
          {/* ==================================================================== */}
          <g
            style={{ cursor: 'pointer' }}
            onClick={() => {
              scadaAudio.playClick();
              setSelected({ type: 'vessel', id: 'MV02' });
            }}
          >
            <rect
              x="130"
              y="260"
              width="80"
              height="130"
              rx="18"
              fill="url(#vesselShellGrad)"
              stroke={mv02.isSterilized ? '#10b981' : '#475569'}
              strokeWidth="2"
            />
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

            {/* Agitator Shaft & In-Place Spinning Impeller MM02 */}
            <line x1="170" y1="254" x2="170" y2="360" stroke="#93c5fd" strokeWidth="2" />
            <g transform="translate(170, 360)">
              <g className={mixers.MM02.state === 'running' ? 'animate-spin-fast' : ''}>
                <ellipse cx="0" cy="0" rx="18" ry="4" fill="#38bdf8" opacity="0.85" />
                <line x1="-16" y1="0" x2="16" y2="0" stroke="#e0f2fe" strokeWidth="2.5" />
              </g>
            </g>

            {/* Clickable MM02 Motor */}
            <g
              style={{ cursor: 'pointer' }}
              onClick={(e) => {
                e.stopPropagation();
                scadaAudio.playClick();
                setSelected({ type: 'mixer', id: 'MM02' });
              }}
            >
              <circle
                cx="170"
                cy="245"
                r="11"
                fill="#0f172a"
                stroke={mixers.MM02.state === 'running' ? '#10b981' : '#3b82f6'}
                strokeWidth="2"
              />
              <text x="170" y="248" textAnchor="middle" fill="#fff" fontSize="8" fontWeight="700" fontFamily="var(--font-mono)">
                M2
              </text>
              <text x="190" y="248" fill={mixers.MM02.state === 'running' ? '#10b981' : '#94a3b8'} fontSize="8.5" fontFamily="var(--font-mono)">
                {mixers.MM02.state === 'running' ? `${Math.round(mixers.MM02.speedActual)} RPM` : 'OFF'}
              </text>
            </g>

            <text x="170" y="295" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="700" fontFamily="var(--font-hmi)">
              MV02
            </text>
            <text x="170" y="310" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="var(--font-mono)">
              500 L
            </text>
            <text x="170" y="326" textAnchor="middle" fill="#38bdf8" fontSize="10.5" fontWeight="700" fontFamily="var(--font-mono)">
              {mv02.level.toFixed(0)} L
            </text>
            {mv02.isSterilized && (
              <rect x="142" y="368" width="56" height="14" rx="3" fill="#064e3b" stroke="#059669" strokeWidth="0.8" />
            )}
            {mv02.isSterilized && (
              <text x="170" y="378" textAnchor="middle" fill="#6ee7b7" fontSize="7.5" fontWeight="700" fontFamily="var(--font-hmi)">
                STERILE
              </text>
            )}
          </g>

          {/* ==================================================================== */}
          {/* EQUIPMENT: MV01 - MANUFACTURING VESSEL (3000 L) */}
          {/* ==================================================================== */}
          <g
            style={{ cursor: 'pointer' }}
            onClick={() => {
              scadaAudio.playClick();
              setSelected({ type: 'vessel', id: 'MV01' });
            }}
          >
            {/* Outer Heating / Cooling Jacket */}
            <rect
              x="250"
              y="200"
              width="140"
              height="310"
              rx="30"
              fill="none"
              stroke={isJacketSteam ? '#fb923c' : isCoolingMv01 ? '#38bdf8' : '#334155'}
              strokeWidth="4"
              strokeDasharray={isJacketSteam || isCoolingMv01 ? '6 4' : 'none'}
            />

            {/* Vessel Shell */}
            <rect
              x="255"
              y="205"
              width="130"
              height="300"
              rx="26"
              fill="url(#vesselShellGrad)"
              stroke={mv01.isSterilized ? '#10b981' : '#64748b'}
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

            {/* Agitator Shaft & Centered Spinning Impeller MM01 */}
            <line x1="320" y1="195" x2="320" y2="455" stroke="#e2e8f0" strokeWidth="3" />
            <g transform="translate(320, 442)">
              <g className={mixers.MM01.state === 'running' ? 'animate-spin-fast' : ''}>
                <ellipse cx="0" cy="0" rx="34" ry="7" fill="#38bdf8" opacity="0.85" />
                <line x1="-32" y1="0" x2="32" y2="0" stroke="#fff" strokeWidth="3" />
              </g>
            </g>

            {/* Clickable Top Agitator Motor MM01 */}
            <g
              style={{ cursor: 'pointer' }}
              onClick={(e) => {
                e.stopPropagation();
                scadaAudio.playClick();
                setSelected({ type: 'mixer', id: 'MM01' });
              }}
            >
              <rect
                x="303"
                y="165"
                width="34"
                height="28"
                rx="4"
                fill="#0f172a"
                stroke={mixers.MM01.state === 'running' ? '#10b981' : mixers.MM01.tripFault ? '#ef4444' : '#3b82f6'}
                strokeWidth="2"
              />
              <text x="320" y="182" textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="700" fontFamily="var(--font-mono)">
                MM01
              </text>
              <text x="344" y="182" fill={mixers.MM01.state === 'running' ? '#10b981' : '#94a3b8'} fontSize="9" fontWeight="700" fontFamily="var(--font-mono)">
                {mixers.MM01.state === 'running' ? `${Math.round(mixers.MM01.speedActual)} RPM` : 'OFF'}
              </text>
            </g>

            <text x="320" y="232" textAnchor="middle" fill="#fff" fontSize="14.5" fontWeight="700" fontFamily="var(--font-hmi)">
              MV01 (3000 L)
            </text>
            <text x="320" y="249" textAnchor="middle" fill="#94a3b8" fontSize="10.5" fontFamily="var(--font-sans)">
              Manufacturing Vessel
            </text>

            {/* Telemetry Boxes */}
            <g transform="translate(270, 265)">
              <rect width="100" height="58" rx="5" fill="#07090e" stroke="#1f2c42" strokeWidth="1" />
              <text x="8" y="16" fill="var(--scada-text-dim)" fontSize="8.5" fontFamily="var(--font-mono)">LEVEL / WEIGHT</text>
              <text x="8" y="33" fill="#38bdf8" fontSize="12.5" fontWeight="700" fontFamily="var(--font-mono)">
                {mv01.level.toFixed(0)} L ({mv01.levelPercent.toFixed(0)}%)
              </text>
              <text x="8" y="49" fill="#a855f7" fontSize="10.5" fontFamily="var(--font-mono)">
                LC03: {mv01.weight.toFixed(0)} Kg
              </text>
            </g>

            <g transform="translate(270, 333)">
              <rect width="100" height="40" rx="5" fill="#07090e" stroke="#1f2c42" strokeWidth="1" />
              <text x="8" y="14" fill="var(--scada-text-dim)" fontSize="8.5" fontFamily="var(--font-mono)">TEMPERATURE</text>
              <text
                x="8"
                y="31"
                fill={mv01.temperature >= 100 ? '#fb923c' : '#10b981'}
                fontSize="13.5"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                TS01: {mv01.temperature.toFixed(1)} °C
              </text>
            </g>

            <g transform="translate(270, 383)">
              <rect width="100" height="40" rx="5" fill="#07090e" stroke="#1f2c42" strokeWidth="1" />
              <text x="8" y="14" fill="var(--scada-text-dim)" fontSize="8.5" fontFamily="var(--font-mono)">PRESSURE</text>
              <text
                x="8"
                y="31"
                fill={mv01.pressure >= 2.5 ? '#f43f5e' : '#38bdf8'}
                fontSize="13.5"
                fontWeight="700"
                fontFamily="var(--font-mono)"
              >
                PT01: {mv01.pressure.toFixed(2)} Bar
              </text>
            </g>

            {mv01.isSterilized && (
              <g transform="translate(275, 466)">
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
            onClick={() => {
              scadaAudio.playClick();
              setSelected({ type: 'pump', id: 'CFP01' });
            }}
          >
            <circle
              cx="470"
              cy="510"
              r="18"
              fill="#0f172a"
              stroke={pumps.CFP01.speedActual > 100 ? '#10b981' : '#64748b'}
              strokeWidth="2.5"
            />
            <g transform="translate(470, 510)">
              <g className={pumps.CFP01.speedActual > 100 ? 'animate-spin-fast' : ''}>
                <line x1="-12" y1="0" x2="12" y2="0" stroke="#fff" strokeWidth="2.5" />
                <line x1="0" y1="-12" x2="0" y2="12" stroke="#fff" strokeWidth="2.5" />
              </g>
            </g>
            <text x="470" y="542" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700" fontFamily="var(--font-hmi)">
              CFP01
            </text>
            <text x="470" y="555" textAnchor="middle" fill="#38bdf8" fontSize="9" fontFamily="var(--font-mono)">
              {Math.round(pumps.CFP01.speedActual)} RPM
            </text>
          </g>

          {/* ==================================================================== */}
          {/* CARTRIDGE FILTRATION SKID (F01 0.45um & F02 0.22um) */}
          {/* ==================================================================== */}
          <g>
            {/* Filter 1 Housing (F01) */}
            <g
              style={{ cursor: 'pointer' }}
              onClick={() => {
                scadaAudio.playClick();
                setSelected({ type: 'filter', id: 'F01' });
              }}
            >
              <rect
                x="620"
                y="292"
                width="36"
                height="94"
                rx="8"
                fill="#0f172a"
                stroke={isFilter1Flow ? '#10b981' : isSteamFilters ? '#fb923c' : f01.isSterilized ? '#34d399' : '#38bdf8'}
                strokeWidth="2.2"
              />
              {(isFilter1Flow || isSteamFilters) && (
                <rect
                  x="623"
                  y="298"
                  width="30"
                  height="82"
                  rx="6"
                  fill={isSteamFilters ? 'rgba(251, 146, 60, 0.35)' : 'rgba(16, 185, 129, 0.35)'}
                />
              )}
              <line x1="628" y1="305" x2="628" y2="375" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="3 2" />
              <line x1="638" y1="305" x2="638" y2="375" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="3 2" />
              <line x1="648" y1="305" x2="648" y2="375" stroke="#60a5fa" strokeWidth="1.5" strokeDasharray="3 2" />

              <text x="638" y="274" textAnchor="middle" fill="#e2e8f0" fontSize="9.5" fontWeight="700" fontFamily="var(--font-hmi)">
                F01 (0.45µm)
              </text>
              {f01.isSterilized && (
                <text x="638" y="286" textAnchor="middle" fill="#10b981" fontSize="8" fontWeight="700" fontFamily="var(--font-mono)">
                  ✓ STERILE
                </text>
              )}
              <text x="638" y="402" textAnchor="middle" fill="#38bdf8" fontSize="8.5" fontFamily="var(--font-mono)">
                PT03: {plant.sensors.PT03?.value ?? 0} Bar
              </text>
              <text x="638" y="414" textAnchor="middle" fill={isFilter1Flow ? '#10b981' : '#94a3b8'} fontSize="8.5" fontFamily="var(--font-mono)">
                ΔP:{f01.differentialPressure.toFixed(2)} | {f01.flowRateLPerSec.toFixed(1)} L/s
              </text>
            </g>

            {/* Filter 2 Housing (F02) */}
            <g
              style={{ cursor: 'pointer' }}
              onClick={() => {
                scadaAudio.playClick();
                setSelected({ type: 'filter', id: 'F02' });
              }}
            >
              <rect
                x="724"
                y="292"
                width="36"
                height="94"
                rx="8"
                fill="#0f172a"
                stroke={isFilter2Flow ? '#10b981' : isSteamFilters ? '#fb923c' : f02.isSterilized ? '#34d399' : '#38bdf8'}
                strokeWidth="2.2"
              />
              {(isFilter2Flow || isSteamFilters) && (
                <rect
                  x="727"
                  y="298"
                  width="30"
                  height="82"
                  rx="6"
                  fill={isSteamFilters ? 'rgba(251, 146, 60, 0.35)' : 'rgba(16, 185, 129, 0.35)'}
                />
              )}
              <line x1="732" y1="305" x2="732" y2="375" stroke="#34d399" strokeWidth="1.5" strokeDasharray="3 2" />
              <line x1="742" y1="305" x2="742" y2="375" stroke="#34d399" strokeWidth="1.5" strokeDasharray="3 2" />
              <line x1="752" y1="305" x2="752" y2="375" stroke="#34d399" strokeWidth="1.5" strokeDasharray="3 2" />

              <text x="742" y="274" textAnchor="middle" fill="#e2e8f0" fontSize="9.5" fontWeight="700" fontFamily="var(--font-hmi)">
                F02 (0.22µm)
              </text>
              {f02.isSterilized && (
                <text x="742" y="286" textAnchor="middle" fill="#10b981" fontSize="8" fontWeight="700" fontFamily="var(--font-mono)">
                  ✓ STERILE
                </text>
              )}
              <text x="742" y="402" textAnchor="middle" fill="#38bdf8" fontSize="8.5" fontFamily="var(--font-mono)">
                PT04: {plant.sensors.PT04?.value ?? 0} Bar
              </text>
              <text x="742" y="414" textAnchor="middle" fill={isFilter2Flow ? '#10b981' : '#94a3b8'} fontSize="8.5" fontFamily="var(--font-mono)">
                ΔP:{f02.differentialPressure.toFixed(2)} | {f02.flowRateLPerSec.toFixed(1)} L/s
              </text>
            </g>
          </g>

          {/* ==================================================================== */}
          {/* HOLDING VESSELS: HV01 (1500 L) & HV02 (1500 L) */}
          {/* ==================================================================== */}
          {/* HV01 */}
          <g
            style={{ cursor: 'pointer' }}
            onClick={() => {
              scadaAudio.playClick();
              setSelected({ type: 'vessel', id: 'HV01' });
            }}
          >
            <rect
              x="930"
              y="140"
              width="100"
              height="180"
              rx="20"
              fill="url(#vesselShellGrad)"
              stroke={hv01.isSterilized ? '#10b981' : '#64748b'}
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
            <text x="980" y="172" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700" fontFamily="var(--font-hmi)">
              HV01 (1500 L)
            </text>
            <text x="980" y="202" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)">
              {hv01.level.toFixed(0)} L ({hv01.levelPercent.toFixed(0)}%)
            </text>
            <text x="980" y="222" textAnchor="middle" fill="#10b981" fontSize="10.5" fontFamily="var(--font-mono)">
              TS10: {hv01.temperature.toFixed(1)} °C
            </text>
            <text x="980" y="240" textAnchor="middle" fill="#38bdf8" fontSize="10.5" fontFamily="var(--font-mono)">
              PT05: {hv01.pressure.toFixed(2)} Bar
            </text>
            {hv01.isSterilized && (
              <>
                <rect x="945" y="275" width="70" height="16" rx="3" fill="#064e3b" stroke="#059669" strokeWidth="0.8" />
                <text x="980" y="286" textAnchor="middle" fill="#6ee7b7" fontSize="8" fontWeight="700" fontFamily="var(--font-hmi)">
                  ✓ STERILE
                </text>
              </>
            )}
          </g>

          {/* CFP02 - Holding Vessel Transfer Pump */}
          <g
            style={{ cursor: 'pointer' }}
            onClick={() => {
              scadaAudio.playClick();
              setSelected({ type: 'pump', id: 'CFP02' });
            }}
          >
            <circle
              cx="1130"
              cy="340"
              r="16"
              fill="#0f172a"
              stroke={pumps.CFP02.speedActual > 100 ? '#10b981' : '#64748b'}
              strokeWidth="2.5"
            />
            <g transform="translate(1130, 340)">
              <g className={pumps.CFP02.speedActual > 100 ? 'animate-spin-fast' : ''}>
                <line x1="-10" y1="0" x2="10" y2="0" stroke="#fff" strokeWidth="2.5" />
                <line x1="0" y1="-10" x2="0" y2="10" stroke="#fff" strokeWidth="2.5" />
              </g>
            </g>
            <text x="1130" y="370" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="700" fontFamily="var(--font-hmi)">
              CFP02
            </text>
            <text x="1130" y="382" textAnchor="middle" fill="#38bdf8" fontSize="8.5" fontFamily="var(--font-mono)">
              {Math.round(pumps.CFP02.speedActual)} RPM
            </text>
          </g>

          {/* HV02 */}
          <g
            style={{ cursor: 'pointer' }}
            onClick={() => {
              scadaAudio.playClick();
              setSelected({ type: 'vessel', id: 'HV02' });
            }}
          >
            <rect
              x="930"
              y="400"
              width="100"
              height="180"
              rx="20"
              fill="url(#vesselShellGrad)"
              stroke={hv02.isSterilized ? '#10b981' : '#64748b'}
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
            <text x="980" y="432" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700" fontFamily="var(--font-hmi)">
              HV02 (1500 L)
            </text>
            <text x="980" y="462" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="700" fontFamily="var(--font-mono)">
              {hv02.level.toFixed(0)} L ({hv02.levelPercent.toFixed(0)}%)
            </text>
            <text x="980" y="482" textAnchor="middle" fill="#10b981" fontSize="10.5" fontFamily="var(--font-mono)">
              TS11: {hv02.temperature.toFixed(1)} °C
            </text>
            <text x="980" y="500" textAnchor="middle" fill="#38bdf8" fontSize="10.5" fontFamily="var(--font-mono)">
              PT06: {hv02.pressure.toFixed(2)} Bar
            </text>
            {hv02.isSterilized && (
              <>
                <rect x="945" y="536" width="70" height="16" rx="3" fill="#064e3b" stroke="#059669" strokeWidth="0.8" />
                <text x="980" y="547" textAnchor="middle" fill="#6ee7b7" fontSize="8" fontWeight="700" fontFamily="var(--font-hmi)">
                  ✓ STERILE
                </text>
              </>
            )}
          </g>

          {/* ==================================================================== */}
          {/* INTERACTIVE SANITARY DIAPHRAGM VALVES */}
          {/* ==================================================================== */}
          {renderValve('PV08', 220, 36, '#38bdf8', 'top')}
          {renderValve('PV01', 220, 65, '#38bdf8', 'top')}
          {renderValve('PV10', 220, 98, '#06b6d4', 'top')}
          {renderValve('PV14', 220, 132, '#fb923c', 'top')}
          {renderValve('PV19', 218, 225, '#fb923c', 'top')}
          {renderValve('PV20', 218, 265, '#38bdf8', 'bottom')}
          {renderValve('PV24', 160, 190, '#06b6d4', 'right', true)}
          {renderValve('PV25', 202, 460, '#10b981', 'bottom')}
          {renderValve('PV28', 105, 530, '#94a3b8', 'top')}
          {renderValve('PV05', 240, 595, '#94a3b8', 'bottom')}
          {renderValve('PV03', 382, 540, '#10b981', 'bottom')}
          {renderValve('PV18', 460, 260, '#c084fc', 'right', true)}
          {renderValve('PV35', 570, 132, '#fb923c', 'top')}
          {renderValve('PV30', 570, 330, '#38bdf8', 'top')}
          {renderValve('PV31', 680, 330, '#38bdf8', 'top')}
          {renderValve('PV38', 628, 425, '#94a3b8', 'right', true)}
          {renderValve('PV39', 732, 425, '#94a3b8', 'right', true)}
          {renderValve('PV40', 865, 200, '#10b981', 'top')}
          {renderValve('PV41', 865, 470, '#10b981', 'top')}
          {renderValve('PV50', 1050, 280, '#10b981', 'top')}
          {renderValve('PV51', 1050, 480, '#10b981', 'bottom')}
          {renderValve('PV52', 1170, 330, '#10b981', 'top')}
          {renderValve('PV95', 970, 92, '#38bdf8', 'right', true)}
          {renderValve('PV135', 1055, 345, '#38bdf8', 'right', true)}
          {renderValve('PV100', 970, 336, '#94a3b8', 'right', true)}
          {renderValve('PV139', 970, 600, '#94a3b8', 'right', true)}
          </svg>
        </div>
      </div>
    </div>
  );
};
