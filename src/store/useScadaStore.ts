// ============================================================================
// Zustand SCADA Application Store
// Bridges the Simulation Engine with React UI and provides real-time state
// ============================================================================

import { create } from 'zustand';
import type {
  PlantState, PageId, BatchReport, FilterId
} from '../types';
import { simulationEngine } from '../simulation/simulationEngine';

export interface TrendHistoryRecord {
  timeStr: string;
  timeSec: number;
  TS01: number; // MV01 Temp
  TS03: number; // MV01 Drain Temp
  TS10: number; // HV01 Temp
  PT01: number; // MV01 Pressure
  PT05: number; // HV01 Pressure
  MV01_Level: number;
  MV02_Level: number;
  HV01_Level: number;
  HV02_Level: number;
  LC03: number; // Weight
  F0: number;
}

interface ScadaStoreState {
  plant: PlantState;
  activePage: PageId;
  selectedEquipment: { type: 'vessel' | 'valve' | 'pump' | 'mixer' | 'sensor' | 'filter'; id: string } | null;
  trendHistory: TrendHistoryRecord[];
  accumulatedF0: number;
  batchReports: BatchReport[];
  audioAlertsEnabled: boolean;

  // Navigation & UI
  setActivePage: (page: PageId) => void;
  setSelectedEquipment: (item: { type: 'vessel' | 'valve' | 'pump' | 'mixer' | 'sensor' | 'filter'; id: string } | null) => void;
  toggleAudioAlerts: () => void;

  // Process Sequences
  startProcess: (seqId: string) => void;
  pauseProcess: (seqId: string) => void;
  abortProcess: (seqId: string) => void;
  forceNextStep: (seqId: string) => void;

  // Manual Overrides
  setValve: (id: string, open: boolean) => void;
  setPump: (id: string, running: boolean, speed?: number) => void;
  setMixer: (id: string, running: boolean, speed?: number) => void;

  // Safety & Alarms
  setEStop: (zone: 'mfgArea' | 'holdingArea' | 'mainPanel', active: boolean) => void;
  ackAlarm: (id: string) => void;
  ackAllAlarms: () => void;
  clearAlarm: (id: string) => void;

  // Engine Config & Sterile Controls
  setSpeed: (speed: number) => void;
  togglePause: () => void;
  setMode: (mode: 'auto' | 'manual') => void;
  setSterileMode: (enabled: boolean) => void;
  activateSterileReady: () => void;
  flushFilter: (id: FilterId) => void;
  runFilterIntegrityTest: (id: FilterId) => void;
  loadPreset: (preset: 'clean' | 'sip_active' | 'batch_ready' | 'sterile_filtration' | 'fault_overpressure') => void;

  // Internal Tick
  tick: (deltaMs: number) => void;
}

export const useScadaStore = create<ScadaStoreState>((set, get) => ({
  plant: simulationEngine.getState(),
  activePage: 'overview',
  selectedEquipment: null,
  trendHistory: [],
  accumulatedF0: 0,
  batchReports: [],
  audioAlertsEnabled: true,

  setActivePage: (page) => set({ activePage: page }),
  setSelectedEquipment: (item) => set({ selectedEquipment: item }),
  toggleAudioAlerts: () => set((s) => ({ audioAlertsEnabled: !s.audioAlertsEnabled })),

  startProcess: (seqId) => {
    simulationEngine.startProcessSequence(seqId);
    set({ plant: { ...simulationEngine.getState() } });
  },

  pauseProcess: (seqId) => {
    simulationEngine.pauseProcessSequence(seqId);
    set({ plant: { ...simulationEngine.getState() } });
  },

  abortProcess: (seqId) => {
    simulationEngine.abortProcessSequence(seqId);
    set({ plant: { ...simulationEngine.getState() } });
  },

  forceNextStep: (seqId) => {
    simulationEngine.forceNextStep(seqId);
    set({ plant: { ...simulationEngine.getState() } });
  },

  setValve: (id, open) => {
    simulationEngine.setValveState(id, open);
    set({ plant: { ...simulationEngine.getState() } });
  },

  setPump: (id, running, speed) => {
    simulationEngine.setPumpState(id, running, speed);
    set({ plant: { ...simulationEngine.getState() } });
  },

  setMixer: (id, running, speed) => {
    simulationEngine.setMixerState(id, running, speed);
    set({ plant: { ...simulationEngine.getState() } });
  },

  setEStop: (zone, active) => {
    simulationEngine.setEmergencyStop(zone, active);
    set({ plant: { ...simulationEngine.getState() } });
  },

  ackAlarm: (id) => {
    simulationEngine.acknowledgeAlarm(id);
    set({ plant: { ...simulationEngine.getState() } });
  },

  ackAllAlarms: () => {
    simulationEngine.acknowledgeAllAlarms();
    set({ plant: { ...simulationEngine.getState() } });
  },

  clearAlarm: (id) => {
    simulationEngine.clearAlarm(id);
    set({ plant: { ...simulationEngine.getState() } });
  },

  setSpeed: (speed) => {
    simulationEngine.setSimulationSpeed(speed);
    set({ plant: { ...simulationEngine.getState() } });
  },

  togglePause: () => {
    simulationEngine.togglePauseSimulation();
    set({ plant: { ...simulationEngine.getState() } });
  },

  setMode: (mode) => {
    simulationEngine.setOperatingMode(mode);
    set({ plant: { ...simulationEngine.getState() } });
  },

  setSterileMode: (enabled) => {
    simulationEngine.setSterileMode(enabled);
    set({ plant: { ...simulationEngine.getState() } });
  },

  activateSterileReady: () => {
    simulationEngine.activateSterileReady();
    set({
      plant: { ...simulationEngine.getState() },
      accumulatedF0: simulationEngine.getAccumulatedF0(),
    });
  },

  flushFilter: (id) => {
    simulationEngine.flushFilter(id);
    set({ plant: { ...simulationEngine.getState() } });
  },

  runFilterIntegrityTest: (id) => {
    simulationEngine.runFilterIntegrityTest(id);
    set({ plant: { ...simulationEngine.getState() } });
  },

  loadPreset: (preset) => {
    simulationEngine.loadPresetState(preset);
    set({
      plant: { ...simulationEngine.getState() },
      accumulatedF0: simulationEngine.getAccumulatedF0(),
    });
  },

  tick: (deltaMs) => {
    const nextState = simulationEngine.tick(deltaMs);
    const f0 = simulationEngine.getAccumulatedF0();
    const reports = simulationEngine.getBatchReports();

    // Sample trend every ~500ms
    const prevHistory = get().trendHistory;
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0];

    let newHistory = prevHistory;
    if (prevHistory.length === 0 || Date.now() - (prevHistory[prevHistory.length - 1] as any)._ts > 800) {
      const record: TrendHistoryRecord & { _ts: number } = {
        _ts: Date.now(),
        timeStr,
        timeSec: Math.floor(nextState.simulationTime),
        TS01: nextState.sensors.TS01?.value ?? 0,
        TS03: nextState.sensors.TS03?.value ?? 0,
        TS10: nextState.sensors.TS10?.value ?? 0,
        PT01: nextState.sensors.PT01?.value ?? 0,
        PT05: nextState.sensors.PT05?.value ?? 0,
        MV01_Level: nextState.vessels.MV01.level,
        MV02_Level: nextState.vessels.MV02.level,
        HV01_Level: nextState.vessels.HV01.level,
        HV02_Level: nextState.vessels.HV02.level,
        LC03: nextState.sensors.LC03?.value ?? 0,
        F0: Number(f0.toFixed(2)),
      };

      // Keep up to 150 points for responsive rendering
      newHistory = [...prevHistory.slice(-149), record];
    }

    set({
      plant: { ...nextState },
      accumulatedF0: f0,
      batchReports: reports,
      trendHistory: newHistory,
    });
  },
}));
