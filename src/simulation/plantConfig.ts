// ============================================================================
// Plant Configuration - Derived from FDS SES_FDS_Sterile_R03
// Stericon Pharma Pvt. Ltd. / Sadhana Verfahren Sistemas Pvt. Ltd.
// ============================================================================

import type {
  VesselConfig, VesselId, SensorConfig, Valve, Pump, Mixer,
  Interlock, SimulationConfig, ProcessParameter,
  FilterId, FilterState, FlowTelemetry
} from '../types';

// --- Vessel Configurations (FDS Section 1) ---
export const VESSEL_CONFIGS: Record<VesselId, VesselConfig> = {
  MV01: {
    id: 'MV01',
    name: 'Manufacturing Vessel',
    capacity: 3000,
    unit: 'L',
    description: 'Manufacturing 3KL Vessel - Primary manufacturing vessel'
  },
  MV02: {
    id: 'MV02',
    name: 'Makeup Vessel',
    capacity: 500,
    unit: 'L',
    description: 'Makeup Vessel 500L - Volume makeup vessel'
  },
  HV01: {
    id: 'HV01',
    name: 'Holding Vessel 01',
    capacity: 1500,
    unit: 'L',
    description: 'Holding Vessel-01 1500L'
  },
  HV02: {
    id: 'HV02',
    name: 'Holding Vessel 02',
    capacity: 1500,
    unit: 'L',
    description: 'Holding Vessel-02 1500L'
  }
};

// --- Sensor Configurations (FDS Section 2.8.4 & Engineering Settings Section 4) ---
export const SENSOR_CONFIGS: SensorConfig[] = [
  // Temperature Sensors (0-150°C, FDS Engineering Setting)
  { id: 'TS01', type: 'temperature', description: 'Manufacturing 3KL Vessel Temperature', unit: '°C', minRange: 0, maxRange: 150, vessel: 'MV01' },
  { id: 'TS02', type: 'temperature', description: 'Air Filter Drain Temperature', unit: '°C', minRange: 0, maxRange: 150, vessel: 'MV01' },
  { id: 'TS03', type: 'temperature', description: 'Manufacturing 3KL Vessel Drain Temperature', unit: '°C', minRange: 0, maxRange: 150, vessel: 'MV01' },
  { id: 'TS04', type: 'temperature', description: 'Vent Filter Condensate Drain Line Temperature', unit: '°C', minRange: 0, maxRange: 150, vessel: 'MV01' },
  { id: 'TS05', type: 'temperature', description: 'Makeup Vessel VENT Condensate', unit: '°C', minRange: 0, maxRange: 150, vessel: 'MV02' },
  { id: 'TS06', type: 'temperature', description: 'Makeup Vessel Drain Temperature', unit: '°C', minRange: 0, maxRange: 150, vessel: 'MV02' },
  { id: 'TS07', type: 'temperature', description: 'Product Line Product Filter-1 Drain Temperature', unit: '°C', minRange: 0, maxRange: 150 },
  { id: 'TS08', type: 'temperature', description: 'Product Line Product Filter-2 Drain Temperature', unit: '°C', minRange: 0, maxRange: 150 },
  { id: 'TS09', type: 'temperature', description: 'Product Line 1-2 Drain Temperature', unit: '°C', minRange: 0, maxRange: 150 },
  { id: 'TS10', type: 'temperature', description: 'Holding Vessel-01 Temperature', unit: '°C', minRange: 0, maxRange: 150, vessel: 'HV01' },
  { id: 'TS11', type: 'temperature', description: 'Holding Vessel-02 Temperature', unit: '°C', minRange: 0, maxRange: 150, vessel: 'HV02' },
  { id: 'TS12', type: 'temperature', description: 'HV-01 Air Vent Condensate Temperature', unit: '°C', minRange: 0, maxRange: 150, vessel: 'HV01' },
  { id: 'TS13', type: 'temperature', description: 'HV-01 Bottom Drain Temperature', unit: '°C', minRange: 0, maxRange: 150, vessel: 'HV01' },
  { id: 'TS14', type: 'temperature', description: 'HV-01 Vent Filter Condensate Drain Line Temp', unit: '°C', minRange: 0, maxRange: 150, vessel: 'HV01' },
  { id: 'TS15', type: 'temperature', description: 'HV-02 Vent Filter Drain Line Temperature', unit: '°C', minRange: 0, maxRange: 150, vessel: 'HV02' },
  { id: 'TS16', type: 'temperature', description: 'HV-02 Bottom Drain Temperature', unit: '°C', minRange: 0, maxRange: 150, vessel: 'HV02' },
  { id: 'TS17', type: 'temperature', description: 'HV-02 Vent Filter Condensate Drain Line', unit: '°C', minRange: 0, maxRange: 150, vessel: 'HV02' },
  { id: 'TS18', type: 'temperature', description: 'Filling Line Outlet Drain Temperature', unit: '°C', minRange: 0, maxRange: 150 },
  { id: 'TS19', type: 'temperature', description: 'Buffer Vessel Drain Temperature', unit: '°C', minRange: 0, maxRange: 150 },

  // Pressure Sensors (-1 to 5 Bar, FDS Engineering Setting)
  { id: 'PT01', type: 'pressure', description: 'Manufacturing 3KL Vessel Pressure', unit: 'Bar', minRange: -1, maxRange: 5, vessel: 'MV01' },
  { id: 'PT02', type: 'pressure', description: 'Makeup Vessel Pressure', unit: 'Bar', minRange: -1, maxRange: 5, vessel: 'MV02' },
  { id: 'PT03', type: 'pressure', description: 'Product Filter-1 Pressure', unit: 'Bar', minRange: -1, maxRange: 5 },
  { id: 'PT04', type: 'pressure', description: 'Product Filter-2 Pressure', unit: 'Bar', minRange: -1, maxRange: 5 },
  { id: 'PT05', type: 'pressure', description: 'Holding Vessel-01 Pressure', unit: 'Bar', minRange: -1, maxRange: 5, vessel: 'HV01' },
  { id: 'PT06', type: 'pressure', description: 'Holding Vessel-02 Pressure', unit: 'Bar', minRange: -1, maxRange: 5, vessel: 'HV02' },
  { id: 'PT07', type: 'pressure', description: 'PT Line HV01 to BV Pressure', unit: 'Bar', minRange: -1, maxRange: 5 },
  { id: 'PT08', type: 'pressure', description: 'PT Line HV02 to BV Pressure', unit: 'Bar', minRange: -1, maxRange: 5 },

  // Load Cell (0-3800 Kg, FDS Engineering Setting)
  { id: 'LC03', type: 'level', description: 'Load Cell Manufacturing 3KL Vessel', unit: 'Kg', minRange: 0, maxRange: 3800, vessel: 'MV01' },

  // pH Sensor (0-14 pH, FDS Engineering Setting)
  { id: 'PH01', type: 'ph', description: 'pH Sensor for Manufacturing 3KL Vessel', unit: 'pH', minRange: 0, maxRange: 14, vessel: 'MV01' },

  // Conductivity Sensors (0-20 mS/cm, FDS Engineering Setting)
  { id: 'CS01', type: 'conductivity', description: 'Conductivity Sensor for MFG and HLT Vessel', unit: 'mS/cm', minRange: 0, maxRange: 20, vessel: 'MV01' },
  { id: 'CS02', type: 'conductivity', description: 'Conductivity Sensor for Buffer Vessel', unit: 'mS/cm', minRange: 0, maxRange: 20 },
];

// --- Alarm Settings (FDS Engineering Settings Section 4) ---
export const ALARM_SETTINGS = {
  weight: { low: 0.0, high: 2900.0, unit: 'Kg' },
  temperature: { low: 0.0, high: 170.0, unit: '°C' },
  pressure: { low: 0.0, high: 4.0, unit: 'Bar' },
  pump: { low: 0.0, high: 2800.0, unit: 'RPM' },
  mixer: { low: 50.0, high: 395.0, unit: 'RPM' },
};

// --- Key Valve Definitions (FDS Section 2.8.3 - representative subset) ---
// Unified valve bank matching P&ID mimic, 3D Digital Twin, and Process Sequences.
export function createInitialValves(): Record<string, Valve> {
  const valves: Record<string, Valve> = {};

  const keyValves: Array<{ id: string; description: string; vessel?: VesselId }> = [
    // MV01 (3000L Manufacturing Vessel) valves
    { id: 'PV01', description: 'MV01 Sterile N2 / Air Pressurization Inlet', vessel: 'MV01' },
    { id: 'PV02', description: 'MV01 Sterile Vent Valve', vessel: 'MV01' },
    { id: 'PV03', description: 'MV01 Bottom Product Outlet (to CFP01)', vessel: 'MV01' },
    { id: 'PV04', description: 'MV01 Process Air Inlet', vessel: 'MV01' },
    { id: 'PV05', description: 'MV01 Bottom Drain / Condensate Trap', vessel: 'MV01' },
    { id: 'PV06', description: 'MV01 Condensate Trap Bleed 2', vessel: 'MV01' },
    { id: 'PV07', description: 'MV01 Steam Trap Outlet', vessel: 'MV01' },
    { id: 'PV08', description: 'MV01 Sterile N2 Blanket Supply', vessel: 'MV01' },
    { id: 'PV10', description: 'MV01 WFI Water Supply Inlet', vessel: 'MV01' },
    { id: 'PV12', description: 'MV01 Drain Line Purge Valve', vessel: 'MV01' },
    { id: 'PV13', description: 'MV01 Pressure Control Valve', vessel: 'MV01' },
    { id: 'PV14', description: 'MV01 Direct Pure Steam Top Spray (SIP)', vessel: 'MV01' },
    { id: 'PV15', description: 'MV01 Direct Pure Steam Bottom Injection (SIP)', vessel: 'MV01' },
    { id: 'PV16', description: 'MV01 CIP Spray Ball / Steam Return', vessel: 'MV01' },
    { id: 'PV18', description: 'MV01 CIP Recirculation Return Valve', vessel: 'MV01' },
    { id: 'PV19', description: 'MV01 Jacket Heating Steam Valve', vessel: 'MV01' },
    { id: 'PV20', description: 'MV01 Jacket Chilled Water Inlet', vessel: 'MV01' },
    { id: 'PV21', description: 'MV01 Jacket Chilled Water Return', vessel: 'MV01' },
    // MV02 (500L Makeup Vessel) valves
    { id: 'PV24', description: 'MV02 WFI Supply Inlet', vessel: 'MV02' },
    { id: 'PV25', description: 'MV02 to MV01 Makeup Transfer Valve', vessel: 'MV02' },
    { id: 'PV26', description: 'MV02 Transfer Block Valve', vessel: 'MV02' },
    { id: 'PV27', description: 'MV02 Makeup Addition Valve', vessel: 'MV02' },
    { id: 'PV28', description: 'MV02 Bottom Drain Valve', vessel: 'MV02' },
    { id: 'PV32', description: 'MV02 Sterile Vent / Depressurization Valve', vessel: 'MV02' },
    // Cartridge filter skid (F01 & F02) valves
    { id: 'PV30', description: 'Filter-1 (F01 0.45um) Inlet Valve' },
    { id: 'PV31', description: 'Filter-2 (F02 0.22um) Inlet Valve' },
    { id: 'PV35', description: 'Filter Skid Pure Steam SIP Inlet' },
    { id: 'PV36', description: 'Cartridge Filter Outlet Isolation' },
    { id: 'PV38', description: 'Filter-1 (F01) Condensate / Sample Drain' },
    { id: 'PV39', description: 'Filter-2 (F02) Condensate / Sample Drain' },
    // Holding Vessels HV01 & HV02 and Filling Line transfer valves
    { id: 'PV40', description: 'Holding Vessel HV01 Feed Inlet Valve', vessel: 'HV01' },
    { id: 'PV41', description: 'Holding Vessel HV02 Feed Inlet Valve', vessel: 'HV02' },
    { id: 'PV42', description: 'Transfer Header N2 Blowdown Valve' },
    { id: 'PV50', description: 'HV01 Product Outlet (to CFP02)', vessel: 'HV01' },
    { id: 'PV51', description: 'HV02 Product Outlet (to CFP02)', vessel: 'HV02' },
    { id: 'PV52', description: 'Filling Line Supply Isolation Valve' },
    // Steam / Air utility & Holding Vessel ancillary valves
    { id: 'PV84', description: 'Main Pure Steam Header Control' },
    { id: 'PV85', description: 'Compressed Utility Air Supply' },
    { id: 'PV94', description: 'HV01 Sterile Vent Valve', vessel: 'HV01' },
    { id: 'PV95', description: 'HV01 Sterile N2 Blanket Valve', vessel: 'HV01' },
    { id: 'PV100', description: 'HV01 Bottom Drain Valve', vessel: 'HV01' },
    { id: 'PV135', description: 'HV02 Sterile N2 Blanket Valve', vessel: 'HV02' },
    { id: 'PV136', description: 'HV02 Sterile Vent Valve', vessel: 'HV02' },
    { id: 'PV139', description: 'HV02 Bottom Drain Valve', vessel: 'HV02' },
  ];

  for (const v of keyValves) {
    valves[v.id] = {
      id: v.id,
      description: v.description,
      commandedState: 'closed',
      actualState: 'closed',
      vessel: v.vessel,
      isManualOverride: false,
      transitTimeMs: 1500,
    };
  }

  return valves;
}

// --- Cartridge Filter Skid Configurations (F01 & F02) ---
export function createInitialFilters(): Record<FilterId, FilterState> {
  return {
    F01: {
      id: 'F01',
      name: 'Prefilter Cartridge F01',
      micronRating: '0.45 µm',
      description: 'Sanitary Clarifying Prefilter Housing (0.45 µm PES Membrane)',
      flowRateLPerSec: 0,
      inletPressure: 0.05,
      outletPressure: 0.05,
      differentialPressure: 0,
      temperature: 24.0,
      isSterilized: false,
      integrityPassed: true,
      foulingPercent: 4,
      isFlowing: false,
      cumulativeVolumeL: 0,
    },
    F02: {
      id: 'F02',
      name: 'Sterilizing Filter F02',
      micronRating: '0.22 µm',
      description: 'Final Sterilizing-Grade Membrane Filter Housing (0.22 µm PVDF)',
      flowRateLPerSec: 0,
      inletPressure: 0.05,
      outletPressure: 0.05,
      differentialPressure: 0,
      temperature: 24.0,
      isSterilized: false,
      integrityPassed: true,
      foulingPercent: 2,
      isFlowing: false,
      cumulativeVolumeL: 0,
    },
  };
}

// --- Initial Flow Telemetry ---
export function createInitialFlows(): FlowTelemetry {
  return {
    wfiToMv01: 0,
    wfiToMv02: 0,
    steamToMv01: false,
    jacketSteamMv01: false,
    coolingWaterMv01: false,
    steamToFilters: false,
    nitrogenToMv01: false,
    nitrogenToHv: false,
    mv02ToMv01: 0,
    mv01Drain: 0,
    mv02Drain: 0,
    mv01ToPump: 0,
    throughFilter1: 0,
    throughFilter2: 0,
    filter1Drain: 0,
    filter2Drain: 0,
    filterToHv01: 0,
    filterToHv02: 0,
    cipRecirculation: 0,
    hv01ToPump: 0,
    hv02ToPump: 0,
    toFillingLine: 0,
    hv01Drain: 0,
    hv02Drain: 0,
    fillingTotalL: 0,
  };
}

// --- Pump Configurations (FDS Section 2.8.1/2.8.2) ---
export function createInitialPumps(): Record<string, Pump> {
  return {
    CFP01: {
      id: 'CFP01',
      description: 'Centrifugal Pump 01 - MFG to Filter Skid',
      state: 'stopped',
      speedSetpoint: 1800,
      speedActual: 0,
      vfdReady: true,
      tripFault: false,
      vessel: 'MV01',
    },
    CFP02: {
      id: 'CFP02',
      description: 'Centrifugal Pump 02 - Holding Vessels to Filling Line',
      state: 'stopped',
      speedSetpoint: 1800,
      speedActual: 0,
      vfdReady: true,
      tripFault: false,
      vessel: 'HV01',
    },
    CFP03: {
      id: 'CFP03',
      description: 'Centrifugal Pump 03 - Buffer / Recirculation Assist',
      state: 'stopped',
      speedSetpoint: 1500,
      speedActual: 0,
      vfdReady: true,
      tripFault: false,
      vessel: 'HV02',
    },
  };
}

// --- Mixer Configurations (FDS Section 2.8.2) ---
export function createInitialMixers(): Record<string, Mixer> {
  return {
    MM01: {
      id: 'MM01',
      description: 'Manufacturing Vessel Agitator Motor',
      state: 'stopped',
      speedSetpoint: 120,
      speedActual: 0,
      vfdReady: true,
      tripFault: false,
      vessel: 'MV01',
    },
    MM02: {
      id: 'MM02',
      description: 'Makeup Vessel Agitator Motor',
      state: 'stopped',
      speedSetpoint: 150,
      speedActual: 0,
      vfdReady: true,
      tripFault: false,
      vessel: 'MV02',
    },
  };
}

// --- Default Simulation Configuration ---
export const DEFAULT_SIMULATION_CONFIG: SimulationConfig = {
  speed: 1,
  isPaused: false,
  isRunning: true,
  tickIntervalMs: 100,    // 10 Hz fixed timestep
  fillRateLPerSec: 25,    // SIMULATION VALUE: ~25 L/s fill rate
  drainRateLPerSec: 20,   // SIMULATION VALUE: ~20 L/s drain rate
  heatingRateCPerSec: 0.5, // SIMULATION VALUE: 0.5°C/s heating rate
  coolingRateCPerSec: 0.3, // SIMULATION VALUE: 0.3°C/s cooling rate
  ambientTemp: 25,         // SIMULATION VALUE: ambient temperature
  valveTransitMs: 1500,    // SIMULATION VALUE: valve transit time
};

// --- PHT Process Parameters (FDS Section 3.1) ---
export const PHT_DEFAULT_PARAMETERS: ProcessParameter[] = [
  { name: 'Equipment ID', value: '', unit: '', inputType: 'Alphanumeric up to 20 characters', isEditable: true, isSimulationValue: false },
  { name: 'Product Name', value: '', unit: '', inputType: 'Alphanumeric up to 20 characters', isEditable: true, isSimulationValue: false },
  { name: 'Batch Number', value: '', unit: '', inputType: 'Alphanumeric up to 20 characters', isEditable: true, isSimulationValue: false },
  { name: 'Cycle Number', value: 1, unit: '', inputType: 'numeric', isEditable: true, isSimulationValue: false },
  { name: 'Print Interval', value: 30, unit: 'Sec', inputType: 'numeric', isEditable: true, isSimulationValue: false, min: 10, max: 120 },
  { name: 'Pressure Hold Set Point', value: 1.5, unit: 'Bar', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Pressure Stabilization Time', value: 5, unit: 'Min', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Pressure Hold Time', value: 30, unit: 'Min', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Allowable Pressure Drop', value: 0.1, unit: 'Bar', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'De-pressurized Set Point', value: 0.05, unit: 'Bar', inputType: 'numeric', isEditable: true, isSimulationValue: true },
];

// --- SIP Process Parameters (FDS Section 3.2) ---
export const SIP_DEFAULT_PARAMETERS: ProcessParameter[] = [
  { name: 'Equipment ID', value: '', unit: '', inputType: 'Alphanumeric', isEditable: true, isSimulationValue: false },
  { name: 'Product Name', value: '', unit: '', inputType: 'Alphanumeric', isEditable: true, isSimulationValue: false },
  { name: 'Batch Number', value: '', unit: '', inputType: 'Alphanumeric', isEditable: true, isSimulationValue: false },
  { name: 'Sterilization Temperature SP', value: 121, unit: '°C', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Sterilization Hold Time', value: 30, unit: 'Min', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Sterilization Reset Temperature', value: 118, unit: '°C', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Sterilization Overshoot Temperature', value: 135, unit: '°C', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Cooling Temperature SP', value: 30, unit: '°C', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'End Temperature', value: 25, unit: '°C', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'N2 Flushing Time', value: 10, unit: 'Min', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'N2 Max Pressure SP', value: 1.0, unit: 'Bar', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'N2 Min Pressure SP', value: 0.1, unit: 'Bar', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'No. of Repetition Reset Temp', value: 3, unit: '', inputType: 'numeric', isEditable: true, isSimulationValue: true },
];

// --- CIP Process Parameters (FDS Section 3.3) ---
export const CIP_DEFAULT_PARAMETERS: ProcessParameter[] = [
  { name: 'Equipment ID', value: '', unit: '', inputType: 'Alphanumeric', isEditable: true, isSimulationValue: false },
  { name: 'Product Name', value: '', unit: '', inputType: 'Alphanumeric', isEditable: true, isSimulationValue: false },
  { name: 'Batch Number', value: '', unit: '', inputType: 'Alphanumeric', isEditable: true, isSimulationValue: false },
  { name: 'Rinse No. of Repetition', value: 3, unit: '', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Flushing Level SP', value: 70, unit: 'Kg', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Hot Wash No. of Repetition', value: 3, unit: '', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Hot Wash Level SP', value: 60, unit: 'Kg', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Recirculation Temperature SP', value: 80, unit: '°C', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Recirculation Time SP', value: 60, unit: 'Sec', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'System Drain Time', value: 10, unit: 'Sec', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Air Purge Time', value: 30, unit: 'Sec', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'CIP Centrifugal Pump Speed', value: 2000, unit: 'RPM', inputType: 'numeric', isEditable: true, isSimulationValue: true },
  { name: 'Mixer Speed', value: 200, unit: 'RPM', inputType: 'numeric', isEditable: true, isSimulationValue: true },
];

// --- Interlock Configuration (FDS Section 5) ---
export const INITIAL_INTERLOCKS: Interlock[] = [
  {
    id: 'IL001',
    description: 'Process Mutex: Only one process per vessel at a time',
    triggerCondition: 'Another process is already running on this vessel',
    affectedEquipment: ['All vessels'],
    correctiveAction: 'Complete or abort the current process before starting another',
    isActive: false,
    canReset: false,
    isFdsInterlock: true,
  },
  {
    id: 'IL002',
    description: 'CIP blocks Batch Process, PHT, SIP, and Product Transfer',
    triggerCondition: 'CIP process is running',
    affectedEquipment: ['Batch Process', 'PHT', 'SIP', 'Product Transfer'],
    correctiveAction: 'Wait for CIP to complete',
    isActive: false,
    canReset: false,
    isFdsInterlock: true,
  },
  {
    id: 'IL003',
    description: 'Emergency Stop - MFG Area',
    triggerCondition: 'MFG Area Emergency Stop activated',
    affectedEquipment: ['MV01', 'MV02', 'MM01', 'MM02', 'CFP01'],
    correctiveAction: 'Release MFG emergency switch and reset faults',
    isActive: false,
    canReset: true,
    isFdsInterlock: true,
  },
  {
    id: 'IL004',
    description: 'Emergency Stop - Holding Area',
    triggerCondition: 'Holding Area Emergency Stop activated',
    affectedEquipment: ['HV01', 'HV02', 'CFP02', 'CFP03'],
    correctiveAction: 'Release HLD emergency switch and reset faults',
    isActive: false,
    canReset: true,
    isFdsInterlock: true,
  },
  {
    id: 'IL005',
    description: 'Air Pressure Low - All pneumatic valves disabled',
    triggerCondition: 'Air pressure below minimum threshold',
    affectedEquipment: ['All pneumatic valves'],
    correctiveAction: 'Check compressed air pressure supply',
    isActive: false,
    canReset: true,
    isFdsInterlock: true,
  },
  {
    id: 'IL006',
    description: 'Pump VFD Trip - Pump disabled',
    triggerCondition: 'VFD reports trip fault on pump',
    affectedEquipment: ['Affected pump'],
    correctiveAction: 'Check drive status and reset VFD',
    isActive: false,
    canReset: true,
    isFdsInterlock: true,
  },
  {
    id: 'IL007',
    description: 'Mixer VFD Trip - Mixer disabled',
    triggerCondition: 'VFD reports trip fault on mixer',
    affectedEquipment: ['Affected mixer'],
    correctiveAction: 'Check drive status and reset VFD',
    isActive: false,
    canReset: true,
    isFdsInterlock: true,
  },
  {
    id: 'IL008',
    description: 'DEMO: High pressure interlock',
    triggerCondition: 'Vessel pressure exceeds 4.0 Bar',
    affectedEquipment: ['Pressure control valves'],
    correctiveAction: 'Reduce vessel pressure, check pressure relief',
    isActive: false,
    canReset: true,
    isFdsInterlock: false, // Demonstration interlock
  },
  {
    id: 'IL009',
    description: 'DEMO: Over-temperature interlock',
    triggerCondition: 'Vessel temperature exceeds 170°C',
    affectedEquipment: ['Steam supply valve', 'Heating system'],
    correctiveAction: 'Stop heating, initiate cooling',
    isActive: false,
    canReset: true,
    isFdsInterlock: false, // Demonstration interlock
  },
];

// --- Heat Control Band (FDS Engineering Settings Section 4) ---
export const HEAT_CONTROL_BAND = [
  { step: 1, tempSP: -15.0, onTime: 10, offTime: 5, unit: 'Sec' },
  { step: 2, tempSP: -10.0, onTime: 5, offTime: 5, unit: 'Sec' },
  { step: 3, tempSP: -5.0, onTime: 2, offTime: 3, unit: 'Sec' },
  { step: 4, tempSP: 0.0, onTime: 1, offTime: 1, unit: 'Sec' },
  { step: 5, tempSP: 1.0, onTime: 2, offTime: 2, unit: 'Sec' },
];

// --- Cool Control Band (FDS Engineering Settings Section 4) ---
export const COOL_CONTROL_BAND = [
  { step: 1, tempSP: -15.0, onTime: 10, offTime: 5, unit: 'Sec' },
  { step: 2, tempSP: -10.0, onTime: 5, offTime: 5, unit: 'Sec' },
  { step: 3, tempSP: -5.0, onTime: 2, offTime: 3, unit: 'Sec' },
  { step: 4, tempSP: 0.0, onTime: 1, offTime: 1, unit: 'Sec' },
  { step: 5, tempSP: 1.0, onTime: 2, offTime: 2, unit: 'Sec' },
];

// --- FDS Alarm List (Section 8.3) ---
export const FDS_ALARM_DEFINITIONS = [
  { id: 'ALM001', text: 'MFG AREA EMERGENCY STOP ACTIVATED', action: 'Release MFG emergency switch' },
  { id: 'ALM002', text: 'HOLDING AREA EMERGENCY STOP ACTIVATED', action: 'Release HLD emergency switch' },
  { id: 'ALM003', text: 'AIR PRESSURE LOW', action: 'Check compressed air pressure' },
  { id: 'ALM004', text: 'MFG VESSEL MIXING MOTOR TRIP FB', action: 'Check drive status' },
  { id: 'ALM005', text: 'MAKEUP VESSEL MIXING MOTOR TRIP FB', action: 'Check drive status' },
  { id: 'ALM006', text: 'CENTRIFUGAL PUMP 01 TRIP FB', action: 'Check drive status' },
  { id: 'ALM007', text: 'CENTRIFUGAL PUMP 02 TRIP FB', action: 'Check drive status' },
  { id: 'ALM008', text: 'CENTRIFUGAL PUMP 03 TRIP FB', action: 'Check drive status' },
  { id: 'ALM014', text: 'VALVE BANK V1 COMMUNICATION FAULT', action: 'Check communication cables' },
  { id: 'ALM015', text: 'VALVE BANK V2 COMMUNICATION FAULT', action: 'Check communication cables' },
  { id: 'ALM018', text: 'MAIN POWER FAILURE', action: 'Check PSR/Incomer supply' },
  { id: 'ALM019', text: 'STERILE BARRIER / SIP NOT VERIFIED', action: 'Run SIP cycle or enable Sterile Ready before aseptic transfer' },
  { id: 'ALM020', text: 'DOWNSTREAM LINE DEADHEAD / FILTER DP HIGH', action: 'Open downstream filter/tank valves (PV30, PV31, PV40/41) or flush filter' },
  { id: 'ALM047', text: 'PT01 HIGH ALARM', action: 'Check MFG Vessel Pressure' },
  { id: 'ALM048', text: 'PT02 HIGH ALARM', action: 'Check Makeup Vessel Pressure' },
  { id: 'ALM049', text: 'PT03 HIGH ALARM', action: 'Check line Pressure' },
  { id: 'ALM050', text: 'PT04 HIGH ALARM', action: 'Check line Pressure' },
  { id: 'ALM051', text: 'PT05 HIGH ALARM', action: 'Check Holding Vessel 01 Pressure' },
  { id: 'ALM052', text: 'PT06 HIGH ALARM', action: 'Check Holding Vessel 02 Pressure' },
  { id: 'ALM053', text: 'PT07 HIGH ALARM', action: 'Check line Pressure' },
  { id: 'ALM054', text: 'PT08 HIGH ALARM', action: 'Check line Pressure' },
  { id: 'ALM055', text: 'TS01 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM056', text: 'TS02 HIGH ALARM', action: 'Check tank temperature' },
  { id: 'ALM057', text: 'TS03 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM058', text: 'TS04 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM059', text: 'TS05 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM060', text: 'TS06 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM061', text: 'TS07 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM062', text: 'TS08 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM063', text: 'TS09 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM064', text: 'TS10 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM065', text: 'TS11 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM066', text: 'TS12 HIGH ALARM', action: 'Check tank temperature' },
  { id: 'ALM067', text: 'TS13 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM068', text: 'TS14 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM069', text: 'TS15 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM070', text: 'TS16 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM071', text: 'TS17 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM072', text: 'TS18 HIGH ALARM', action: 'Check line temperature' },
  { id: 'ALM073', text: 'TS19 HIGH ALARM', action: 'Check tank temperature' },
];

export const VALVES_LIST: Valve[] = Object.values(createInitialValves());
export const PUMPS_LIST: Pump[] = Object.values(createInitialPumps());
export const MIXERS_LIST: Mixer[] = Object.values(createInitialMixers());
export const INTERLOCKS_LIST: Interlock[] = INITIAL_INTERLOCKS;
export const FIVE_STEP_HEATING_PARAMS = HEAT_CONTROL_BAND;
