// ============================================================================
// SCADA Digital Twin - Type Definitions
// Based on FDS: SES_FDS_Sterile_R03 (Stericon Pharma Pvt. Ltd.)
// ============================================================================

// --- Equipment Identifiers (FDS Section 1) ---
export type VesselId = 'MV01' | 'MV02' | 'HV01' | 'HV02';
export type FilterId = 'F01' | 'F02';

export interface FilterState {
  id: FilterId;
  name: string;
  micronRating: string;
  description: string;
  flowRateLPerSec: number;
  inletPressure: number;
  outletPressure: number;
  differentialPressure: number;
  temperature: number;
  isSterilized: boolean;
  integrityPassed: boolean;
  foulingPercent: number;
  isFlowing: boolean;
  cumulativeVolumeL: number;
}

export interface FlowTelemetry {
  wfiToMv01: number;
  wfiToMv02: number;
  steamToMv01: boolean;
  jacketSteamMv01: boolean;
  coolingWaterMv01: boolean;
  steamToFilters: boolean;
  nitrogenToMv01: boolean;
  nitrogenToHv: boolean;
  mv02ToMv01: number;
  mv01Drain: number;
  mv02Drain: number;
  mv01ToPump: number;
  throughFilter1: number;
  throughFilter2: number;
  filter1Drain: number;
  filter2Drain: number;
  filterToHv01: number;
  filterToHv02: number;
  cipRecirculation: number;
  hv01ToPump: number;
  hv02ToPump: number;
  toFillingLine: number;
  hv01Drain: number;
  hv02Drain: number;
  fillingTotalL: number;
}

export interface VesselConfig {
  id: VesselId;
  name: string;
  capacity: number; // Litres
  unit: 'L';
  description: string;
}

// --- Sensor Types (FDS Section 2.8.4 Analog Inputs) ---
export type SensorType = 'temperature' | 'pressure' | 'level' | 'flow' | 'ph' | 'conductivity';

export interface SensorConfig {
  id: string;           // e.g., 'TS01', 'PT01', 'LC03'
  type: SensorType;
  description: string;  // From FDS IO list
  unit: string;         // °C, Bar, Kg, L, pH, mS/cm
  minRange: number;     // From Engineering Settings
  maxRange: number;
  vessel?: VesselId;    // Associated vessel
  isSimulationValue?: boolean; // True if not in FDS
}

export interface SensorReading {
  id: string;
  value: number;
  unit: string;
  status: 'normal' | 'high_alarm' | 'low_alarm' | 'fault';
  timestamp: number;
  quality: 'good' | 'bad' | 'uncertain';
}

// --- Valve Types (FDS Section 2.8.3 Valve Bank Outputs) ---
export type ValveState = 'open' | 'closed' | 'transit' | 'fault';

export interface Valve {
  id: string;           // PV01-PV208
  description: string;
  commandedState: 'open' | 'closed';
  actualState: ValveState;
  vessel?: VesselId;
  isManualOverride: boolean;
  transitTimeMs: number; // Simulated transit time
}

// --- Pump Types (FDS Section 2.8.1/2.8.2) ---
export type PumpState = 'stopped' | 'running' | 'fault' | 'starting';

export interface Pump {
  id: string;           // CFP01, CFP02, CFP03
  description: string;
  state: PumpState;
  speedSetpoint: number;  // RPM
  speedActual: number;
  vfdReady: boolean;
  tripFault: boolean;
  vessel?: VesselId;
}

// --- Mixer Types (FDS Section 2.8.2 Digital Outputs) ---
export type MixerState = 'stopped' | 'running' | 'fault';

export interface Mixer {
  id: string;           // MM01, MM02
  description: string;
  state: MixerState;
  speedSetpoint: number;
  speedActual: number;
  vfdReady: boolean;
  tripFault: boolean;
  vessel: VesselId;
}

// --- Vessel State ---
export interface VesselState {
  id: VesselId;
  config: VesselConfig;
  level: number;          // Current level in litres
  levelPercent: number;   // 0-100
  temperature: number;    // °C
  pressure: number;       // Bar
  weight: number;         // Kg (LC03 for MV01)
  ph?: number;            // pH (PH01 for MV01)
  conductivity?: number;  // mS/cm
  activeProcess: ProcessType | null;
  processStep: number;
  isSterilized: boolean;
}

// --- Alarm System (FDS Section 8.3) ---
export type AlarmSeverity = 'critical' | 'alarm' | 'warning' | 'info';
export type AlarmState = 'active' | 'acknowledged' | 'cleared';

export interface Alarm {
  id: string;
  timestamp: number;
  text: string;           // From FDS alarm list
  severity: AlarmSeverity;
  state: AlarmState;
  equipmentTag: string;
  description: string;    // Action to be taken
  acknowledgedAt?: number;
  clearedAt?: number;
  isFdsAlarm: boolean;    // True if from FDS Section 8.3
}

// --- Process Types (FDS Section 3) ---
export type ProcessType = 'PHT' | 'SIP' | 'CIP' | 'BATCH' | 'HEATING' | 'DRAIN' | 'PRODUCT_TRANSFER';

export type ProcessStatus = 'idle' | 'running' | 'paused' | 'completed' | 'failed' | 'aborted';

export interface ProcessStep {
  stepNumber: number;
  operation: string;
  description: string;
  valvesToOpen: string[];
  valvesToClose: string[];
  pumpsToStart?: string[];
  mixersToStart?: string[];
  transitionCondition: string;
  purpose: string;
  elapsedTime: number;
  targetTime?: number;     // Seconds
  isCompleted: boolean;
  isFdsStep: boolean;      // True if from FDS
}

export interface ProcessSequence {
  id: string;
  name: string;
  type: ProcessType;
  vessel: VesselId;
  status: ProcessStatus;
  currentStep: number;
  steps: ProcessStep[];
  startTime: number | null;
  endTime: number | null;
  parameters: ProcessParameter[];
  result: 'pass' | 'fail' | 'pending';
}

// --- Process Parameters (FDS Section 3 Parameter Settings) ---
export interface ProcessParameter {
  name: string;
  value: number | string;
  unit: string;
  inputType: string;
  isEditable: boolean;
  isSimulationValue: boolean;
  min?: number;
  max?: number;
}

// --- Interlock System (FDS Section 5) ---
export interface Interlock {
  id: string;
  description: string;
  triggerCondition: string;
  affectedEquipment: string[];
  correctiveAction: string;
  isActive: boolean;
  canReset: boolean;
  isFdsInterlock: boolean;
}

// --- Simulation Configuration ---
export interface SimulationConfig {
  speed: number;          // 1x, 2x, 5x, 10x
  isPaused: boolean;
  isRunning: boolean;
  tickIntervalMs: number; // Fixed timestep
  fillRateLPerSec: number;
  drainRateLPerSec: number;
  heatingRateCPerSec: number;
  coolingRateCPerSec: number;
  ambientTemp: number;
  valveTransitMs: number;
}

// --- Emergency Stop ---
export interface EmergencyStop {
  mfgArea: boolean;       // I1.0 MFG_AREA_EMERGENCY_STOP_PB
  holdingArea: boolean;   // I1.2 HLD_AREA_EMG_STOP_PB
  mainPanel: boolean;     // I0.6 MAIN_PANEL_EMG_STOP
}

// --- System State ---
export interface SystemState {
  airPressureHealthy: boolean;  // I1.3 AIR_PRESSURE_HLY_FB
  powerFailure: boolean;        // I0.0 POWER_FAILURE_FB
  mfgAreaHooter: boolean;
  holdingAreaHooter: boolean;
  mfgAreaLamp: 'green' | 'red' | 'off';
  holdingAreaLamp: 'green' | 'red' | 'off';
}

// --- Complete Plant State ---
export interface PlantState {
  vessels: Record<VesselId, VesselState>;
  filters: Record<FilterId, FilterState>;
  valves: Record<string, Valve>;
  pumps: Record<string, Pump>;
  mixers: Record<string, Mixer>;
  sensors: Record<string, SensorReading>;
  flows: FlowTelemetry;
  alarms: Alarm[];
  processes: ProcessSequence[];
  interlocks: Interlock[];
  emergencyStop: EmergencyStop;
  system: SystemState;
  simulation: SimulationConfig;
  mode: 'auto' | 'manual';
  sterileMode: boolean;
  simulationTime: number;   // Total elapsed simulation seconds
  lastTickTime: number;
}

// --- Batch Report ---
export interface BatchReport {
  id: string;
  processType: ProcessType;
  vessel: VesselId;
  productName: string;
  batchNumber: string;
  cycleNumber: string;
  operatorName: string;
  startTime: number;
  endTime: number | null;
  status: ProcessStatus;
  result: 'pass' | 'fail' | 'pending';
  steps: BatchReportStep[];
  parameters: ProcessParameter[];
  alarms: Alarm[];
  measurements: BatchMeasurement[];
  isSimulationData: true; // Always true - this is a simulation
}

export interface BatchReportStep {
  stepNumber: number;
  operation: string;
  startTime: number;
  endTime: number | null;
  status: 'completed' | 'running' | 'pending' | 'failed';
}

export interface BatchMeasurement {
  timestamp: number;
  temperature: number;
  pressure: number;
  level: number;
  weight?: number;
  message: string;
}

// --- Trend Data ---
export interface TrendDataPoint {
  time: number;
  value: number;
}

export interface TrendConfig {
  sensorId: string;
  label: string;
  color: string;
  unit: string;
  data: TrendDataPoint[];
  maxPoints: number;
  isPaused: boolean;
}

// --- Navigation ---
export type PageId = 
  | 'overview'
  | 'plant3d'
  | 'process'
  | 'instrumentation'
  | 'alarms'
  | 'trends'
  | 'reports'
  | 'engineering'
  | 'interlocks';
