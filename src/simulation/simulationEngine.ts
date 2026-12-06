// ============================================================================
// SCADA Simulation Engine - High-Fidelity Process & Automation Simulator
// Derived from FDS: SES_FDS_Sterile_R03 (Stericon Pharma Pvt. Ltd.)
// ============================================================================

import type {
  PlantState, ProcessSequence, Alarm,
  SensorReading, BatchReport, FilterId
} from '../types';
import {
  VESSEL_CONFIGS, SENSOR_CONFIGS, VALVES_LIST,
  PUMPS_LIST, MIXERS_LIST, INTERLOCKS_LIST,
  DEFAULT_SIMULATION_CONFIG,
  FDS_ALARM_DEFINITIONS,
  createInitialFilters,
  createInitialFlows
} from './plantConfig';
import { DEFAULT_PROCESS_SEQUENCES } from './processSequences';

export class ScadaSimulationEngine {
  private state: PlantState;
  private accumulatedF0: number = 0; // In minutes
  private batchReports: BatchReport[] = [];
  private currentBatchReport: BatchReport | null = null;
  private alarmCounter: number = 100;

  constructor() {
    this.state = this.createInitialState();
  }

  // --- Initial State Factory ---
  public createInitialState(): PlantState {
    const vessels: PlantState['vessels'] = {
      MV01: {
        id: 'MV01',
        config: VESSEL_CONFIGS.MV01,
        level: 0,
        levelPercent: 0,
        temperature: 24.5,
        pressure: 0.02,
        weight: 120, // Vessel tare weight in Kg
        ph: 7.0,
        conductivity: 0.8,
        activeProcess: null,
        processStep: 0,
        isSterilized: false,
      },
      MV02: {
        id: 'MV02',
        config: VESSEL_CONFIGS.MV02,
        level: 500, // Makeup vessel starts with pre-prepared solution
        levelPercent: 100,
        temperature: 24.2,
        pressure: 0.01,
        weight: 50,
        ph: 7.1,
        conductivity: 1.1,
        activeProcess: null,
        processStep: 0,
        isSterilized: false,
      },
      HV01: {
        id: 'HV01',
        config: VESSEL_CONFIGS.HV01,
        level: 0,
        levelPercent: 0,
        temperature: 23.8,
        pressure: 0.02,
        weight: 80,
        ph: 7.0,
        conductivity: 0.8,
        activeProcess: null,
        processStep: 0,
        isSterilized: false,
      },
      HV02: {
        id: 'HV02',
        config: VESSEL_CONFIGS.HV02,
        level: 0,
        levelPercent: 0,
        temperature: 23.8,
        pressure: 0.02,
        weight: 80,
        ph: 7.0,
        conductivity: 0.8,
        activeProcess: null,
        processStep: 0,
        isSterilized: false,
      },
    };

    const sensors: Record<string, SensorReading> = {};
    const now = Date.now();
    for (const sc of SENSOR_CONFIGS) {
      let initialVal = 24.0;
      if (sc.type === 'pressure') initialVal = 0.02;
      if (sc.type === 'level') initialVal = sc.vessel === 'MV02' ? 500 : 0;
      if (sc.type === 'ph') initialVal = 7.0;
      if (sc.type === 'conductivity') initialVal = 0.9;
      sensors[sc.id] = {
        id: sc.id,
        value: initialVal,
        unit: sc.unit,
        status: 'normal',
        timestamp: now,
        quality: 'good',
      };
    }

    const valves: PlantState['valves'] = {};
    for (const v of VALVES_LIST) {
      valves[v.id] = { ...v };
    }

    const pumps: PlantState['pumps'] = {};
    for (const p of PUMPS_LIST) {
      pumps[p.id] = { ...p };
    }

    const mixers: PlantState['mixers'] = {};
    for (const m of MIXERS_LIST) {
      mixers[m.id] = { ...m };
    }

    const interlocks: PlantState['interlocks'] = INTERLOCKS_LIST.map((i: any) => ({ ...i }));

    const processes: ProcessSequence[] = JSON.parse(JSON.stringify(DEFAULT_PROCESS_SEQUENCES));

    return {
      vessels,
      filters: createInitialFilters(),
      valves,
      pumps,
      mixers,
      sensors,
      flows: createInitialFlows(),
      alarms: [],
      processes,
      interlocks,
      emergencyStop: {
        mfgArea: false,
        holdingArea: false,
        mainPanel: false,
      },
      system: {
        airPressureHealthy: true,
        powerFailure: false,
        mfgAreaHooter: false,
        holdingAreaHooter: false,
        mfgAreaLamp: 'green',
        holdingAreaLamp: 'green',
      },
      simulation: { ...DEFAULT_SIMULATION_CONFIG },
      mode: 'auto',
      sterileMode: false,
      simulationTime: 0,
      lastTickTime: now,
    };
  }

  public getState(): PlantState {
    return this.state;
  }

  public getAccumulatedF0(): number {
    return this.accumulatedF0;
  }

  public getBatchReports(): BatchReport[] {
    return this.batchReports;
  }

  // --- Main Tick Step (Physics & Logic) ---
  public tick(realDeltaMs: number): PlantState {
    if (this.state.simulation.isPaused) {
      return this.state;
    }

    // Apply simulation speed multiplier
    const simSpeed = this.state.simulation.speed || 1;
    const simDeltaSec = (realDeltaMs / 1000) * simSpeed;
    this.state.simulationTime += simDeltaSec;
    this.state.lastTickTime = Date.now();

    // 1. Evaluate Emergency Stop & Utility Interlocks
    this.evaluateEmergencyAndUtilities();

    // 2. Update Pump & Mixer VFD dynamics
    this.updateRotatingEquipment(simDeltaSec);

    // 3. Process Sequence Automation Engine
    this.updateActiveProcesses(simDeltaSec);

    // 4. Update Vessel Physics (Level, Temperature, Pressure, Chemistry)
    this.updateVesselPhysics(simDeltaSec);

    // 5. Update Sensor Readings & Noise
    this.updateSensors();

    // 6. Evaluate Alarms & Interlocks
    this.evaluateInterlocks();
    this.evaluateSensorAlarms();

    return this.state;
  }

  // --- 1. Emergency Stop & Utilities ---
  private evaluateEmergencyAndUtilities() {
    const isEStopActive =
      this.state.emergencyStop.mfgArea ||
      this.state.emergencyStop.holdingArea ||
      this.state.emergencyStop.mainPanel ||
      this.state.system.powerFailure;

    if (isEStopActive) {
      // Force shutdown on all pumps and mixers
      for (const p of Object.values(this.state.pumps)) {
        p.state = 'stopped';
        p.speedActual = 0;
      }
      for (const m of Object.values(this.state.mixers)) {
        m.state = 'stopped';
        m.speedActual = 0;
      }
      // Close all heating steam and feed valves for safety
      ['PV14', 'PV15', 'PV16', 'PV19', 'PV10'].forEach(vid => {
        if (this.state.valves[vid]) {
          this.state.valves[vid].commandedState = 'closed';
          this.state.valves[vid].actualState = 'closed';
        }
      });
      this.state.system.mfgAreaHooter = true;
      this.state.system.mfgAreaLamp = 'red';
      this.state.system.holdingAreaLamp = 'red';
    } else {
      this.state.system.mfgAreaHooter = false;
      this.state.system.mfgAreaLamp = 'green';
      this.state.system.holdingAreaLamp = 'green';
    }
  }

  // --- 2. Rotating Equipment Dynamics (VFD Ramping) ---
  private updateRotatingEquipment(dt: number) {
    // Pumps
    for (const p of Object.values(this.state.pumps)) {
      if (p.state === 'running') {
        const target = p.speedSetpoint || 1800;
        const rampRate = 500 * dt; // RPM/sec
        if (p.speedActual < target) {
          p.speedActual = Math.min(target, p.speedActual + rampRate);
        } else if (p.speedActual > target) {
          p.speedActual = Math.max(target, p.speedActual - rampRate);
        }
      } else {
        p.speedActual = Math.max(0, p.speedActual - 800 * dt);
      }
    }

    // Mixers
    for (const m of Object.values(this.state.mixers)) {
      if (m.state === 'running') {
        const target = m.speedSetpoint || 120;
        const rampRate = 40 * dt;
        if (m.speedActual < target) {
          m.speedActual = Math.min(target, m.speedActual + rampRate);
        } else if (m.speedActual > target) {
          m.speedActual = Math.max(target, m.speedActual - rampRate);
        }
      } else {
        m.speedActual = Math.max(0, m.speedActual - 60 * dt);
      }
    }
  }

  // --- 3. Process Sequence Engine ---
  private updateActiveProcesses(dt: number) {
    for (const seq of this.state.processes) {
      if (seq.status !== 'running') continue;

      const currentStep = seq.steps[seq.currentStep];
      if (!currentStep) {
        // Sequence completed!
        seq.status = 'completed';
        seq.result = 'pass';
        seq.endTime = Date.now();
        Object.values(this.state.pumps).forEach((p) => { p.state = 'stopped'; });
        Object.values(this.state.mixers).forEach((m) => { m.state = 'stopped'; });
        this.completeBatchReport(seq);
        continue;
      }

      currentStep.elapsedTime += dt;

      // Apply automatic valve and equipment commands for this step (when in AUTO or not overridden)
      if (currentStep.valvesToOpen) {
        currentStep.valvesToOpen.forEach(vid => {
          if (this.state.valves[vid] && !this.state.valves[vid].isManualOverride) {
            this.state.valves[vid].commandedState = 'open';
            this.state.valves[vid].actualState = 'open';
          }
        });
      }
      if (currentStep.valvesToClose) {
        currentStep.valvesToClose.forEach(vid => {
          if (this.state.valves[vid] && !this.state.valves[vid].isManualOverride) {
            this.state.valves[vid].commandedState = 'closed';
            this.state.valves[vid].actualState = 'closed';
          }
        });
      }

      // Sync pumps required by this step (and stop pumps not required by this step)
      const desiredPumps = new Set(currentStep.pumpsToStart || []);
      for (const p of Object.values(this.state.pumps)) {
        if (desiredPumps.has(p.id)) {
          if (!p.tripFault) {
            p.state = 'running';
            if (p.speedSetpoint < 600) p.speedSetpoint = 1800;
          }
        } else if (this.state.mode === 'auto') {
          p.state = 'stopped';
        }
      }

      // Sync mixers required by this step
      const desiredMixers = new Set(currentStep.mixersToStart || []);
      for (const m of Object.values(this.state.mixers)) {
        if (desiredMixers.has(m.id)) {
          const vesselId = m.vessel;
          if (!m.tripFault && this.state.vessels[vesselId].level > 150) {
            m.state = 'running';
            if (m.speedSetpoint < 30) m.speedSetpoint = m.id === 'MM01' ? 120 : 150;
          }
        } else if (this.state.mode === 'auto') {
          m.state = 'stopped';
        }
      }

      // Check transition conditions based on process type and step
      let transitionMet = false;

      if (seq.type === 'PHT') {
        if (currentStep.stepNumber === 1 && currentStep.elapsedTime >= 6) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 2 && this.state.vessels.MV01.pressure >= 2.45) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 3 && currentStep.elapsedTime >= (currentStep.targetTime || 30)) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 4 && currentStep.elapsedTime >= (currentStep.targetTime || 60)) {
          this.state.filters.F01.integrityPassed = true;
          this.state.filters.F02.integrityPassed = true;
          transitionMet = true;
        } else if (currentStep.stepNumber === 5 && this.state.vessels.MV01.pressure <= 0.1) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 6 && currentStep.elapsedTime >= 5) {
          transitionMet = true;
        }
      } else if (seq.type === 'SIP') {
        if (currentStep.stepNumber === 1 && currentStep.elapsedTime >= 10) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 2 && this.state.vessels.MV01.temperature >= 121.5) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 3) {
          if (currentStep.elapsedTime >= (currentStep.targetTime || 90) && this.accumulatedF0 >= 15.0) {
            transitionMet = true;
          }
        } else if (currentStep.stepNumber === 4 && currentStep.elapsedTime >= 15) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 5 && this.state.vessels.MV01.temperature <= 30.5) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 6 && currentStep.elapsedTime >= 10) {
          this.state.vessels.MV01.isSterilized = true;
          this.state.vessels.MV02.isSterilized = true;
          this.state.vessels.HV01.isSterilized = true;
          this.state.vessels.HV02.isSterilized = true;
          this.state.filters.F01.isSterilized = true;
          this.state.filters.F02.isSterilized = true;
          this.state.sterileMode = true;
          transitionMet = true;
        }
      } else if (seq.type === 'CIP') {
        if (currentStep.stepNumber === 1 && (this.state.vessels.MV01.level >= 400 || currentStep.elapsedTime >= (currentStep.targetTime || 20))) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 2 && this.state.vessels.MV01.temperature >= 64.0 && currentStep.elapsedTime >= (currentStep.targetTime || 35)) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 3 && (this.state.vessels.MV01.level <= 20 || currentStep.elapsedTime >= (currentStep.targetTime || 25))) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 4 && (this.state.vessels.MV01.conductivity ?? 1.0) <= 1.3 && currentStep.elapsedTime >= 10) {
          this.state.filters.F01.foulingPercent = 1;
          this.state.filters.F02.foulingPercent = 1;
          transitionMet = true;
        } else if (currentStep.stepNumber === 5 && currentStep.elapsedTime >= (currentStep.targetTime || 20)) {
          transitionMet = true;
        }
      } else if (seq.type === 'BATCH') {
        if (currentStep.stepNumber === 1 && currentStep.elapsedTime >= 10) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 2 && this.state.vessels.MV01.level >= 2400) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 3 && this.state.vessels.MV01.temperature >= 59.5) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 4 && currentStep.elapsedTime >= (currentStep.targetTime || 30)) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 5 && currentStep.elapsedTime >= (currentStep.targetTime || 50)) {
          transitionMet = true;
        } else if (
          currentStep.stepNumber === 6 &&
          (this.state.vessels.MV01.level >= 2880 || this.state.vessels.MV02.level <= 15 || currentStep.elapsedTime >= (currentStep.targetTime || 35))
        ) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 7 && this.state.vessels.MV01.temperature <= 25.5) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 8 && currentStep.elapsedTime >= 15) {
          transitionMet = true;
        } else if (
          currentStep.stepNumber === 9 &&
          (this.state.vessels.MV01.level <= 25 || (this.state.vessels.HV01.level >= 1450 && this.state.vessels.HV02.level >= 1450) || currentStep.elapsedTime >= (currentStep.targetTime || 60))
        ) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 10 && currentStep.elapsedTime >= 10) {
          transitionMet = true;
        }
      } else if (seq.type === 'PRODUCT_TRANSFER') {
        if (currentStep.stepNumber === 1 && currentStep.elapsedTime >= 10) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 2 && (this.state.vessels.HV01.level <= 30 || currentStep.elapsedTime >= 45)) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 3 && currentStep.elapsedTime >= 10) {
          transitionMet = true;
        }
      }

      if (transitionMet) {
        currentStep.isCompleted = true;
        seq.currentStep++;
        if (seq.currentStep >= seq.steps.length) {
          seq.status = 'completed';
          seq.result = 'pass';
          seq.endTime = Date.now();
          Object.values(this.state.pumps).forEach((p) => { p.state = 'stopped'; });
          Object.values(this.state.mixers).forEach((m) => { m.state = 'stopped'; });
          this.completeBatchReport(seq);
        } else {
          seq.steps[seq.currentStep].elapsedTime = 0;
        }
      }
    }
  }

  // --- 4. Vessel, Valve, Filter & Flow Physics Simulator ---
  private updateVesselPhysics(dt: number) {
    const vM1 = this.state.vessels.MV01;
    const vM2 = this.state.vessels.MV02;
    const vH1 = this.state.vessels.HV01;
    const vH2 = this.state.vessels.HV02;
    const f01 = this.state.filters.F01;
    const f02 = this.state.filters.F02;

    const valves = this.state.valves;
    const pumps = this.state.pumps;
    const flows = this.state.flows;

    // Reset per-tick flow telemetry (preserve cumulative fillingTotalL)
    flows.wfiToMv01 = 0;
    flows.wfiToMv02 = 0;
    flows.steamToMv01 = false;
    flows.jacketSteamMv01 = false;
    flows.coolingWaterMv01 = false;
    flows.steamToFilters = false;
    flows.nitrogenToMv01 = false;
    flows.nitrogenToHv = false;
    flows.mv02ToMv01 = 0;
    flows.mv01Drain = 0;
    flows.mv02Drain = 0;
    flows.mv01ToPump = 0;
    flows.throughFilter1 = 0;
    flows.throughFilter2 = 0;
    flows.filter1Drain = 0;
    flows.filter2Drain = 0;
    flows.filterToHv01 = 0;
    flows.filterToHv02 = 0;
    flows.cipRecirculation = 0;
    flows.hv01ToPump = 0;
    flows.hv02ToPump = 0;
    flows.toFillingLine = 0;
    flows.hv01Drain = 0;
    flows.hv02Drain = 0;

    f01.isFlowing = false;
    f02.isFlowing = false;
    f01.flowRateLPerSec = 0;
    f02.flowRateLPerSec = 0;

    // --- MV01 & MV02 Inflow / Drain Dynamics ---
    let mv01Inflow = 0;
    let mv01Outflow = 0;

    // 1. WFI Inflow to MV01 via PV10
    if (valves.PV10?.actualState === 'open' && vM1.level < vM1.config.capacity) {
      const targetRate = this.state.simulation.fillRateLPerSec * 1.5; // ~37.5 L/s
      const actualAdded = Math.min(targetRate * dt, vM1.config.capacity - vM1.level);
      const rate = dt > 0 ? actualAdded / dt : 0;
      mv01Inflow += rate;
      flows.wfiToMv01 = Number(rate.toFixed(1));
    }

    // 2. WFI Inflow to MV02 via PV24
    if (valves.PV24?.actualState === 'open' && vM2.level < vM2.config.capacity) {
      const targetVol = 15 * dt;
      const actualAdded = Math.min(targetVol, vM2.config.capacity - vM2.level);
      vM2.level += actualAdded;
      flows.wfiToMv02 = Number((dt > 0 ? actualAdded / dt : 0).toFixed(1));
    }

    // 3. Makeup solution transfer from MV02 to MV01 via PV25
    if (valves.PV25?.actualState === 'open' && vM2.level > 0 && vM1.level < vM1.config.capacity) {
      const transferVol = 25 * dt;
      const actualTransfer = Math.min(transferVol, vM2.level, vM1.config.capacity - vM1.level);
      vM2.level -= actualTransfer;
      const rate = dt > 0 ? actualTransfer / dt : 0;
      mv01Inflow += rate;
      flows.mv02ToMv01 = Number(rate.toFixed(1));
    }

    // 4. Drain outflow from MV01 via PV05
    if (valves.PV05?.actualState === 'open' && vM1.level > 0) {
      const drainVol = Math.min(this.state.simulation.drainRateLPerSec * dt, vM1.level);
      const rate = dt > 0 ? drainVol / dt : 0;
      mv01Outflow += rate;
      flows.mv01Drain = Number(rate.toFixed(1));
    }

    // 5. Drain outflow from MV02 via PV28
    if (valves.PV28?.actualState === 'open' && vM2.level > 0) {
      const drainVol = Math.min(15 * dt, vM2.level);
      vM2.level -= drainVol;
      flows.mv02Drain = Number((dt > 0 ? drainVol / dt : 0).toFixed(1));
    }

    // 6. CIP Recirculation Loop: MV01 -> PV03 -> CFP01 -> PV18 -> MV01
    const cfp01Running = pumps.CFP01?.speedActual > 200;
    const pv03Open = valves.PV03?.actualState === 'open';
    if (cfp01Running && pv03Open && (valves.PV18?.actualState === 'open' || valves.PV16?.actualState === 'open') && vM1.level > 0) {
      const cipRate = (pumps.CFP01.speedActual / 1800) * 28;
      flows.cipRecirculation = Number(cipRate.toFixed(1));
      flows.mv01ToPump = Number(cipRate.toFixed(1));
      vM1.conductivity = Math.max(0.85, (vM1.conductivity ?? 1.05) - 0.04 * dt);
    }

    // 7. Sterile Filtration Path: MV01 -> PV03 -> CFP01 -> PV30 -> F01 -> PV31 -> F02 -> PV40/PV41 -> HV01/HV02
    const pv30Open = valves.PV30?.actualState === 'open';
    const pv31Open = valves.PV31?.actualState === 'open';
    const pv38Open = valves.PV38?.actualState === 'open';
    const pv39Open = valves.PV39?.actualState === 'open';
    const hv1Accept = valves.PV40?.actualState === 'open' && vH1.level < vH1.config.capacity;
    const hv2Accept = valves.PV41?.actualState === 'open' && vH2.level < vH2.config.capacity;

    const availableMv01ForXfer = Math.max(0, vM1.level - mv01Outflow * dt);

    if (cfp01Running && pv03Open && availableMv01ForXfer > 0.01) {
      const baseRate = (pumps.CFP01.speedActual / 1800) * 35; // L/s nominal
      const filterFactor = Math.max(0.45, 1 - (f01.foulingPercent + f02.foulingPercent) * 0.004);
      const effectiveRate = baseRate * filterFactor;

      if (pv30Open) {
        if (pv31Open && (hv1Accept || hv2Accept)) {
          const cap1 = hv1Accept ? (vH1.config.capacity - vH1.level) : 0;
          const cap2 = hv2Accept ? (vH2.config.capacity - vH2.level) : 0;
          const totalRoom = cap1 + cap2;
          const xferVol = Math.min(effectiveRate * dt, availableMv01ForXfer, totalRoom);

          if (xferVol > 0 && dt > 0) {
            let toHv1 = 0;
            let toHv2 = 0;

            if (hv1Accept && hv2Accept) {
              const half = xferVol * 0.5;
              toHv1 = Math.min(cap1, half);
              toHv2 = Math.min(cap2, xferVol - toHv1);
              if (toHv1 + toHv2 < xferVol && cap1 > toHv1) {
                toHv1 += Math.min(cap1 - toHv1, xferVol - toHv1 - toHv2);
              }
            } else if (hv1Accept) {
              toHv1 = Math.min(cap1, xferVol);
            } else {
              toHv2 = Math.min(cap2, xferVol);
            }

            const actualRate = xferVol / dt;
            vH1.level = Math.min(vH1.config.capacity, vH1.level + toHv1);
            vH2.level = Math.min(vH2.config.capacity, vH2.level + toHv2);
            if (toHv1 > 0) vH1.temperature += (vM1.temperature - vH1.temperature) * Math.min(1, toHv1 / Math.max(10, vH1.level)) * 0.3;
            if (toHv2 > 0) vH2.temperature += (vM1.temperature - vH2.temperature) * Math.min(1, toHv2 / Math.max(10, vH2.level)) * 0.3;

            mv01Outflow += actualRate;
            flows.mv01ToPump = Number((flows.mv01ToPump + actualRate).toFixed(1));
            flows.throughFilter1 = Number(actualRate.toFixed(1));
            flows.throughFilter2 = Number(actualRate.toFixed(1));
            flows.filterToHv01 = Number((toHv1 / dt).toFixed(1));
            flows.filterToHv02 = Number((toHv2 / dt).toFixed(1));

            f01.isFlowing = true;
            f02.isFlowing = true;
            f01.flowRateLPerSec = flows.throughFilter1;
            f02.flowRateLPerSec = flows.throughFilter2;
            f01.cumulativeVolumeL += xferVol;
            f02.cumulativeVolumeL += xferVol;
            f01.foulingPercent = Math.min(85, f01.foulingPercent + xferVol * 0.0012);
            f02.foulingPercent = Math.min(85, f02.foulingPercent + xferVol * 0.0008);

            // Sterile Mode barrier check
            if (
              this.state.sterileMode &&
              (!f01.isSterilized || !f02.isSterilized || (toHv1 > 0 && !vH1.isSterilized) || (toHv2 > 0 && !vH2.isSterilized))
            ) {
              this.triggerAlarm(
                'ALM019',
                'STERILE BARRIER WARNING: Transferring through unsterilized filter/vessel in Sterile Mode',
                'warning',
                'F01/F02'
              );
            }
          }
        } else if (pv31Open && pv39Open) {
          // Draining / flushing through Filter-1 & Filter-2 out PV39
          const flushVol = Math.min(effectiveRate * 0.45 * dt, availableMv01ForXfer);
          const actualRate = dt > 0 ? flushVol / dt : 0;
          mv01Outflow += actualRate;
          flows.mv01ToPump = Number((flows.mv01ToPump + actualRate).toFixed(1));
          flows.throughFilter1 = Number(actualRate.toFixed(1));
          flows.throughFilter2 = Number(actualRate.toFixed(1));
          flows.filter2Drain = Number(actualRate.toFixed(1));
          f01.isFlowing = actualRate > 0.05;
          f02.isFlowing = actualRate > 0.05;
          f01.flowRateLPerSec = flows.throughFilter1;
          f02.flowRateLPerSec = flows.throughFilter2;
          f01.foulingPercent = Math.max(1, f01.foulingPercent - 0.4 * dt);
          f02.foulingPercent = Math.max(1, f02.foulingPercent - 0.4 * dt);
        } else if (pv38Open) {
          // Draining / flushing through Filter-1 only out PV38
          const flushVol = Math.min(effectiveRate * 0.45 * dt, availableMv01ForXfer);
          const actualRate = dt > 0 ? flushVol / dt : 0;
          mv01Outflow += actualRate;
          flows.mv01ToPump = Number((flows.mv01ToPump + actualRate).toFixed(1));
          flows.throughFilter1 = Number(actualRate.toFixed(1));
          flows.filter1Drain = Number(actualRate.toFixed(1));
          f01.isFlowing = actualRate > 0.05;
          f01.flowRateLPerSec = flows.throughFilter1;
          f01.foulingPercent = Math.max(1, f01.foulingPercent - 0.4 * dt);
        }
      }
    }

    vM1.level = Math.max(0, Math.min(vM1.config.capacity, vM1.level + (mv01Inflow - mv01Outflow) * dt));
    vM1.levelPercent = (vM1.level / vM1.config.capacity) * 100;
    vM1.weight = 120 + vM1.level * 1.0;

    // 8. HV01 & HV02 Outflows (CFP02 to Filling Line via PV50/PV51 + PV52, or Drains PV100/PV139)
    const cfp02Running = pumps.CFP02?.speedActual > 200;
    const pv52Open = valves.PV52?.actualState === 'open';
    const pv50Open = valves.PV50?.actualState === 'open';
    const pv51Open = valves.PV51?.actualState === 'open';

    if (cfp02Running && pv52Open) {
      const fillCap = (pumps.CFP02.speedActual / 1800) * 20 * dt;
      const canHv1 = pv50Open && vH1.level > 0;
      const canHv2 = pv51Open && vH2.level > 0;
      let out1 = 0;
      let out2 = 0;

      if (canHv1 && canHv2) {
        out1 = Math.min(fillCap * 0.5, vH1.level);
        out2 = Math.min(fillCap - out1, vH2.level);
        if (out1 + out2 < fillCap && vH1.level > out1) {
          out1 += Math.min(fillCap - out1 - out2, vH1.level - out1);
        }
      } else if (canHv1) {
        out1 = Math.min(fillCap, vH1.level);
      } else if (canHv2) {
        out2 = Math.min(fillCap, vH2.level);
      }

      vH1.level = Math.max(0, vH1.level - out1);
      vH2.level = Math.max(0, vH2.level - out2);

      if (dt > 0) {
        flows.hv01ToPump = Number((out1 / dt).toFixed(1));
        flows.hv02ToPump = Number((out2 / dt).toFixed(1));
        flows.toFillingLine = Number(((out1 + out2) / dt).toFixed(1));
      }
      flows.fillingTotalL += out1 + out2;
    }

    if (valves.PV100?.actualState === 'open' && vH1.level > 0) {
      const d1 = Math.min(15 * dt, vH1.level);
      vH1.level -= d1;
      flows.hv01Drain = Number((dt > 0 ? d1 / dt : 0).toFixed(1));
    }
    if (valves.PV139?.actualState === 'open' && vH2.level > 0) {
      const d2 = Math.min(15 * dt, vH2.level);
      vH2.level -= d2;
      flows.hv02Drain = Number((dt > 0 ? d2 / dt : 0).toFixed(1));
    }

    vH1.levelPercent = (vH1.level / vH1.config.capacity) * 100;
    vH2.levelPercent = (vH2.level / vH2.config.capacity) * 100;
    vM2.levelPercent = (vM2.level / vM2.config.capacity) * 100;

    // --- MV01 & Filter Thermal Dynamics ---
    let mv01Heating = 0;
    let mv01Cooling = 0;

    const isDirectSteam = (valves.PV14?.actualState === 'open') || (valves.PV15?.actualState === 'open');
    const isJacketSteam = valves.PV19?.actualState === 'open';
    const isFilterSteam = valves.PV35?.actualState === 'open' || (isDirectSteam && pv30Open && pv31Open);
    flows.steamToMv01 = isDirectSteam;
    flows.jacketSteamMv01 = isJacketSteam;
    flows.steamToFilters = isFilterSteam;

    if (isDirectSteam) {
      const maxSteamTemp = 123.5;
      if (vM1.temperature < maxSteamTemp) {
        mv01Heating += 2.2; // °C/s
      }
    } else if (isJacketSteam) {
      const isCipRunning = this.state.processes.some((p) => p.type === 'CIP' && p.status === 'running');
      const sp = isCipRunning ? 66.0 : 60.0;
      if (vM1.temperature < sp) {
        mv01Heating += 0.9;
      }
    }

    if ((valves.PV20?.actualState === 'open') || (valves.PV21?.actualState === 'open')) {
      flows.coolingWaterMv01 = true;
      const coolingTarget = 24.0;
      if (vM1.temperature > coolingTarget) {
        mv01Cooling += 1.0; // °C/s
      }
    }

    const ambientLoss = (vM1.temperature - this.state.simulation.ambientTemp) * 0.005;
    vM1.temperature = Math.max(
      15,
      Math.min(135, vM1.temperature + (mv01Heating - mv01Cooling - ambientLoss) * dt)
    );

    // Accumulate F0 lethality whenever MV01 >= 100°C (works in both Auto SIP and Manual steam!)
    if (vM1.temperature >= 100) {
      const lethalityRate = Math.pow(10, (vM1.temperature - 121.1) / 10);
      const sipSeq = this.state.processes.find((p) => p.type === 'SIP');
      const targetHold = sipSeq?.steps[2]?.targetTime || 90;
      const accelerationFactor = 1200 / targetHold;
      this.accumulatedF0 += lethalityRate * (dt / 60) * accelerationFactor;
      if (this.accumulatedF0 >= 15.0) {
        vM1.isSterilized = true;
      }
    }

    // Filter thermal & sterilization dynamics
    [f01, f02].forEach((f, idx) => {
      if (isFilterSteam) {
        f.temperature = Math.min(123.5, f.temperature + 2.6 * dt);
        if (f.temperature >= 121.0) {
          f.isSterilized = true;
        }
      } else if (f.isFlowing) {
        f.temperature += (vM1.temperature - f.temperature) * Math.min(1, 0.5 * dt);
      } else {
        f.temperature += (this.state.simulation.ambientTemp - f.temperature) * 0.03 * dt;
      }

      const activeFlow = idx === 0 ? flows.throughFilter1 : flows.throughFilter2;
      if (activeFlow > 0) {
        const dp = 0.14 + (f.foulingPercent / 100) * 0.65 + (activeFlow / 35) * 0.14;
        f.inletPressure = Number((1.75 + dp).toFixed(2));
        f.outletPressure = 1.75;
        f.differentialPressure = Number(dp.toFixed(2));
      } else if (cfp01Running && pv03Open && (idx === 0 ? pv30Open : pv30Open && pv31Open)) {
        // Pressurized against closed downstream valve
        f.inletPressure = 2.45;
        f.outletPressure = 2.45;
        f.differentialPressure = 0;
      } else if (isFilterSteam) {
        f.inletPressure = 1.25;
        f.outletPressure = 1.22;
        f.differentialPressure = 0.03;
      } else {
        f.inletPressure = 0.05;
        f.outletPressure = 0.05;
        f.differentialPressure = 0;
      }
    });

    // --- Vessel Pressure & Sterile N2 Blanket Dynamics ---
    let pGen = 0;
    let pVent = 0;
    const isMv01N2 = valves.PV01?.actualState === 'open' || valves.PV08?.actualState === 'open';
    flows.nitrogenToMv01 = isMv01N2;

    if (isMv01N2) {
      const targetP = valves.PV01?.actualState === 'open' ? 2.6 : 0.65;
      if (vM1.pressure < targetP) {
        pGen += 0.18;
      }
    }

    if (isDirectSteam && vM1.temperature >= 100) {
      const targetSteamP = 1.25;
      if (vM1.pressure < targetSteamP) {
        pGen += 0.09;
      }
    }

    if (valves.PV02?.actualState === 'open' || valves.PV32?.actualState === 'open' || valves.PV05?.actualState === 'open') {
      if (vM1.pressure > 0.02) {
        pVent += 0.25;
      }
    } else if (this.state.sterileMode && vM1.isSterilized && vM1.pressure < 0.5) {
      // Sterile Mode automatically maintains sterile positive-pressure blanket
      pGen += 0.12;
      flows.nitrogenToMv01 = true;
    }

    const naturalDecay = (vM1.pressure > 0.05) ? 0.0003 : 0;
    vM1.pressure = Math.max(0.01, Math.min(3.8, vM1.pressure + (pGen - pVent - naturalDecay) * dt));

    // HV01 & HV02 Sterile N2 Blanket Pressure
    const hv1N2 = valves.PV95?.actualState === 'open' || (this.state.sterileMode && vH1.isSterilized);
    const hv2N2 = valves.PV135?.actualState === 'open' || (this.state.sterileMode && vH2.isSterilized);
    flows.nitrogenToHv = hv1N2 || hv2N2;

    if (valves.PV94?.actualState === 'open' || valves.PV100?.actualState === 'open') {
      vH1.pressure = Math.max(0.02, vH1.pressure - 0.2 * dt);
    } else if (hv1N2 && vH1.pressure < 0.52) {
      vH1.pressure = Math.min(0.55, vH1.pressure + 0.15 * dt);
    }

    if (valves.PV136?.actualState === 'open' || valves.PV139?.actualState === 'open') {
      vH2.pressure = Math.max(0.02, vH2.pressure - 0.2 * dt);
    } else if (hv2N2 && vH2.pressure < 0.52) {
      vH2.pressure = Math.min(0.55, vH2.pressure + 0.15 * dt);
    }

    // Chemical dynamics (pH & Conductivity)
    if (vM1.level > 500 && this.state.mixers.MM01.speedActual > 50) {
      vM1.ph = 7.0 + 0.2 * (1 - Math.exp(-this.state.simulationTime / 300));
      vM1.conductivity = 1.05 + 0.08 * Math.sin(this.state.simulationTime / 20);
    }
  }

  // --- 5. Sensor Readings Update & Noise ---
  private updateSensors() {
    const vM1 = this.state.vessels.MV01;
    const vM2 = this.state.vessels.MV02;
    const vH1 = this.state.vessels.HV01;
    const vH2 = this.state.vessels.HV02;
    const f01 = this.state.filters.F01;
    const f02 = this.state.filters.F02;
    const flows = this.state.flows;
    const now = Date.now();

    // Small realistic analog measurement jitter
    const noise = (amplitude: number) => (Math.random() - 0.5) * amplitude;

    // TS sensors
    this.updateSensor('TS01', vM1.temperature + noise(0.08), now);
    this.updateSensor('TS02', Math.max(22, vM1.temperature * 0.85) + noise(0.1), now);
    this.updateSensor('TS03', (this.state.valves.PV05?.actualState === 'open' ? vM1.temperature * 0.95 : 24.5) + noise(0.1), now);
    this.updateSensor('TS04', (this.state.valves.PV06?.actualState === 'open' ? vM1.temperature * 0.92 : 24.0) + noise(0.1), now);
    this.updateSensor('TS05', vM2.temperature + noise(0.05), now);
    this.updateSensor('TS06', vM2.temperature * 0.9 + noise(0.05), now);
    this.updateSensor('TS07', f01.temperature + noise(0.06), now);
    this.updateSensor('TS08', f02.temperature + noise(0.06), now);
    this.updateSensor('TS09', (flows.throughFilter2 > 0 ? f02.temperature * 0.96 : 24.0) + noise(0.05), now);
    this.updateSensor('TS10', vH1.temperature + noise(0.05), now);
    this.updateSensor('TS11', vH2.temperature + noise(0.05), now);
    this.updateSensor('TS12', vH1.temperature * 0.9 + noise(0.05), now);
    this.updateSensor('TS13', vH1.temperature * 0.85 + noise(0.05), now);
    this.updateSensor('TS14', 23.5 + noise(0.05), now);
    this.updateSensor('TS15', 23.5 + noise(0.05), now);
    this.updateSensor('TS16', 23.0 + noise(0.05), now);
    this.updateSensor('TS17', 23.0 + noise(0.05), now);
    this.updateSensor('TS18', (flows.toFillingLine > 0 ? vH1.temperature : 23.0) + noise(0.05), now);
    this.updateSensor('TS19', 23.0 + noise(0.05), now);

    // PT Pressure sensors
    const cfp01Deadhead =
      this.state.pumps.CFP01.speedActual > 200 &&
      this.state.valves.PV03?.actualState === 'open' &&
      this.state.valves.PV30?.actualState !== 'open' &&
      flows.cipRecirculation === 0;
    this.updateSensor('PT01', vM1.pressure + noise(0.01), now);
    this.updateSensor('PT02', vM2.pressure + noise(0.005), now);
    this.updateSensor('PT03', (cfp01Deadhead ? 2.65 : f01.inletPressure) + noise(0.015), now);
    this.updateSensor('PT04', f02.inletPressure + noise(0.015), now);
    this.updateSensor('PT05', vH1.pressure + noise(0.008), now);
    this.updateSensor('PT06', vH2.pressure + noise(0.008), now);
    this.updateSensor('PT07', (flows.hv01ToPump > 0 ? 1.45 : 0.05) + noise(0.005), now);
    this.updateSensor('PT08', (flows.hv02ToPump > 0 ? 1.45 : 0.05) + noise(0.005), now);

    // Level & Load Cell
    this.updateSensor('LC03', vM1.weight + noise(0.2), now);
    this.updateSensor('LT01', vM1.level + noise(0.5), now);
    this.updateSensor('LT02', vM2.level + noise(0.2), now);
    this.updateSensor('LT03', vH1.level + noise(0.3), now);
    this.updateSensor('LT04', vH2.level + noise(0.3), now);

    // Analytical
    this.updateSensor('PH01', (vM1.ph ?? 7.0) + noise(0.02), now);
    this.updateSensor('CS01', (vM1.conductivity ?? 1.0) + noise(0.01), now);
    this.updateSensor('CS02', (vH1.conductivity ?? 0.9) + noise(0.01), now);
  }

  private updateSensor(id: string, value: number, now: number) {
    if (this.state.sensors[id]) {
      this.state.sensors[id].value = Number(value.toFixed(2));
      this.state.sensors[id].timestamp = now;
    }
  }

  // --- 6. Interlocks & Safety Matrix Evaluation ---
  private evaluateInterlocks() {
    const runningProcesses = this.state.processes.filter((p) => p.status === 'running');
    const isCipRunning = runningProcesses.some((p) => p.type === 'CIP');

    // MM01 Agitator Trip on Low Level (< 150L)
    if (this.state.vessels.MV01.level < 150 && this.state.mixers.MM01.state === 'running') {
      this.state.mixers.MM01.state = 'fault';
      this.state.mixers.MM01.tripFault = true;
      this.state.mixers.MM01.speedActual = 0;
      this.triggerAlarm('ALM004', 'MFG VESSEL MIXING MOTOR TRIP FB (Level < 150L)', 'critical', 'MM01');
    } else if (this.state.vessels.MV01.level >= 150 && this.state.mixers.MM01.tripFault) {
      this.state.mixers.MM01.tripFault = false;
      if (this.state.mixers.MM01.state === 'fault') {
        this.state.mixers.MM01.state = 'stopped';
      }
    }

    // Heating cut-off if overpressure > 3.0 Bar or dry jacket (< 200L)
    if (
      (this.state.vessels.MV01.level < 200 && this.state.valves.PV19?.actualState === 'open') ||
      this.state.vessels.MV01.pressure > 3.0
    ) {
      if (this.state.valves.PV19) {
        this.state.valves.PV19.commandedState = 'closed';
        this.state.valves.PV19.actualState = 'closed';
      }
      if (this.state.vessels.MV01.pressure > 3.0) {
        if (this.state.valves.PV14) {
          this.state.valves.PV14.commandedState = 'closed';
          this.state.valves.PV14.actualState = 'closed';
        }
        this.triggerAlarm('ALM047', 'PT01 HIGH ALARM (Overpressure Safety Trip)', 'critical', 'PT01');
      }
    }

    // Deadhead alarm if CFP01 pushes against closed filter valve PV30
    if (
      this.state.pumps.CFP01.speedActual > 400 &&
      this.state.valves.PV03?.actualState === 'open' &&
      this.state.valves.PV30?.actualState !== 'open' &&
      this.state.flows.cipRecirculation === 0
    ) {
      this.triggerAlarm(
        'ALM020',
        'CFP01 DEADHEAD: PV30 Filter-1 Inlet closed while pump running',
        'warning',
        'CFP01/PV30'
      );
    }

    for (const il of this.state.interlocks) {
      if (il.id === 'IL001') {
        il.isActive = runningProcesses.length > 1;
      } else if (il.id === 'IL002') {
        il.isActive = isCipRunning;
      } else if (il.id === 'IL003') {
        il.isActive = this.state.emergencyStop.mfgArea || this.state.emergencyStop.mainPanel;
      } else if (il.id === 'IL004') {
        il.isActive = this.state.emergencyStop.holdingArea || this.state.emergencyStop.mainPanel;
      } else if (il.id === 'IL005') {
        il.isActive = !this.state.system.airPressureHealthy;
      } else if (il.id === 'IL006') {
        il.isActive = Object.values(this.state.pumps).some((p) => p.tripFault);
      } else if (il.id === 'IL007') {
        il.isActive = Object.values(this.state.mixers).some((m) => m.tripFault);
      } else if (il.id === 'IL008') {
        il.isActive = this.state.vessels.MV01.pressure > 3.0;
      } else if (il.id === 'IL009') {
        il.isActive = this.state.vessels.MV01.temperature > 135.0;
      }
    }
  }

  // --- 7. Sensor Limit Alarms (FDS Section 8.3) ---
  private evaluateSensorAlarms() {
    const pt01 = this.state.sensors.PT01?.value ?? 0;
    if (pt01 > 3.2) {
      this.triggerAlarm('ALM047', 'PT01 HIGH ALARM - Pressure exceeding 3.2 Bar', 'critical', 'PT01');
    }

    const ts01 = this.state.sensors.TS01?.value ?? 0;
    if (ts01 > 135.0) {
      this.triggerAlarm('ALM055', 'TS01 HIGH ALARM - Temp exceeding 135°C', 'critical', 'TS01');
    }
  }

  // --- Alarm Management Helpers ---
  public triggerAlarm(id: string, text: string, severity: Alarm['severity'], equipmentTag: string) {
    const existing = this.state.alarms.find(a => a.id === id && a.state !== 'cleared');
    if (existing) return;

    const fdsDef = FDS_ALARM_DEFINITIONS.find(d => d.id === id);
    const newAlarm: Alarm = {
      id: id || `ALM_${this.alarmCounter++}`,
      timestamp: Date.now(),
      text: text || fdsDef?.text || 'Process Parameter Warning',
      severity,
      state: 'active',
      equipmentTag,
      description: fdsDef?.action || 'Inspect equipment and follow SOP',
      isFdsAlarm: true,
    };

    this.state.alarms.unshift(newAlarm);
    // Keep max 100 alarms in buffer
    if (this.state.alarms.length > 100) {
      this.state.alarms.pop();
    }
  }

  public acknowledgeAlarm(alarmId: string) {
    const target = this.state.alarms.find(a => a.id === alarmId);
    if (target && target.state === 'active') {
      target.state = 'acknowledged';
      target.acknowledgedAt = Date.now();
    }
  }

  public acknowledgeAllAlarms() {
    const now = Date.now();
    this.state.alarms.forEach(a => {
      if (a.state === 'active') {
        a.state = 'acknowledged';
        a.acknowledgedAt = now;
      }
    });
  }

  public clearAlarm(alarmId: string) {
    const target = this.state.alarms.find(a => a.id === alarmId);
    if (target) {
      target.state = 'cleared';
      target.clearedAt = Date.now();
    }
  }

  // --- Manual Commands & Operator Overrides ---
  public setValveState(valveId: string, open: boolean) {
    const v = this.state.valves[valveId];
    if (!v) return;
    if (!this.state.system.airPressureHealthy) {
      this.triggerAlarm('ALM003', 'AIR PRESSURE LOW - Pneumatic valve cannot actuate', 'critical', valveId);
      return;
    }
    v.isManualOverride = true;
    v.commandedState = open ? 'open' : 'closed';
    v.actualState = open ? 'open' : 'closed';
  }

  public setPumpState(pumpId: string, running: boolean, speed?: number) {
    const p = this.state.pumps[pumpId];
    if (!p) return;
    if (running && (this.state.emergencyStop.mfgArea || this.state.emergencyStop.holdingArea || this.state.emergencyStop.mainPanel)) {
      this.triggerAlarm('ALM001', 'Cannot start pump while E-Stop is active', 'critical', pumpId);
      return;
    }
    p.state = running ? 'running' : 'stopped';
    if (speed !== undefined) {
      p.speedSetpoint = speed;
    } else if (running && p.speedSetpoint < 600) {
      p.speedSetpoint = 1800;
    }
    p.tripFault = false;
  }

  public setMixerState(mixerId: string, running: boolean, speed?: number) {
    const m = this.state.mixers[mixerId];
    if (!m) return;
    // Check level interlock
    if (running && this.state.vessels[m.vessel].level < 150) {
      this.triggerAlarm('ALM004', `Cannot start mixer ${m.id}: ${m.vessel} level below minimum safety cutoff (150L)`, 'warning', m.id);
      return;
    }
    m.state = running ? 'running' : 'stopped';
    if (speed !== undefined) {
      m.speedSetpoint = speed;
    } else if (running && m.speedSetpoint < 30) {
      m.speedSetpoint = m.id === 'MM01' ? 120 : 150;
    }
    m.tripFault = false;
  }

  public setEmergencyStop(zone: 'mfgArea' | 'holdingArea' | 'mainPanel', active: boolean) {
    this.state.emergencyStop[zone] = active;
    if (active) {
      const almId = zone === 'mfgArea' ? 'ALM001' : zone === 'holdingArea' ? 'ALM002' : 'ALM018';
      this.triggerAlarm(almId, `${zone.toUpperCase()} EMERGENCY STOP PRESSED`, 'critical', zone);
    }
  }

  public setSimulationSpeed(speed: number) {
    this.state.simulation.speed = speed;
  }

  public togglePauseSimulation() {
    this.state.simulation.isPaused = !this.state.simulation.isPaused;
  }

  public setOperatingMode(mode: 'auto' | 'manual') {
    this.state.mode = mode;
    if (mode === 'auto') {
      Object.values(this.state.valves).forEach((v) => {
        v.isManualOverride = false;
      });
    }
  }

  public setSterileMode(enabled: boolean) {
    this.state.sterileMode = enabled;
    if (enabled) {
      // Ensure positive N2 sterile blanket valves are noted when vessels are sterilized
      if (this.state.vessels.MV01.isSterilized && this.state.vessels.MV01.pressure < 0.5) {
        this.state.vessels.MV01.pressure = 0.52;
      }
      if (this.state.vessels.HV01.isSterilized && this.state.vessels.HV01.pressure < 0.5) {
        this.state.vessels.HV01.pressure = 0.5;
      }
      if (this.state.vessels.HV02.isSterilized && this.state.vessels.HV02.pressure < 0.5) {
        this.state.vessels.HV02.pressure = 0.5;
      }
    }
  }

  public activateSterileReady() {
    this.state.sterileMode = true;
    this.accumulatedF0 = Math.max(this.accumulatedF0, 18.5);
    (['MV01', 'MV02', 'HV01', 'HV02'] as const).forEach((vid) => {
      this.state.vessels[vid].isSterilized = true;
      if (this.state.vessels[vid].pressure < 0.5) {
        this.state.vessels[vid].pressure = 0.52;
      }
    });
    (['F01', 'F02'] as FilterId[]).forEach((fid) => {
      this.state.filters[fid].isSterilized = true;
      this.state.filters[fid].integrityPassed = true;
    });
  }

  public flushFilter(filterId: FilterId) {
    const f = this.state.filters[filterId];
    if (!f) return;
    f.foulingPercent = 1;
    f.differentialPressure = 0.05;
  }

  public runFilterIntegrityTest(filterId: FilterId) {
    const f = this.state.filters[filterId];
    if (!f) return;
    f.integrityPassed = true;
    f.isSterilized = true;
  }

  // --- Process Sequence Execution Controls ---
  public startProcessSequence(sequenceId: string) {
    const seq = this.state.processes.find(p => p.id === sequenceId);
    if (!seq) return;

    // Auto mode takes control and unpauses simulation
    this.state.mode = 'auto';
    this.state.simulation.isPaused = false;
    Object.values(this.state.valves).forEach((v) => {
      v.isManualOverride = false;
    });

    // Reset others
    this.state.processes.forEach(p => {
      if (p.id !== sequenceId && p.status === 'running') {
        p.status = 'paused';
      }
    });

    seq.status = 'running';
    seq.startTime = Date.now();
    seq.currentStep = 0;
    seq.steps.forEach(s => {
      s.elapsedTime = 0;
      s.isCompleted = false;
    });

    if (seq.type === 'SIP') {
      this.accumulatedF0 = 0;
    }

    // Start Batch Report
    this.currentBatchReport = {
      id: `BATCH-${Date.now().toString().slice(-6)}`,
      processType: seq.type,
      vessel: seq.vessel,
      productName: 'Sterile WFI / Formulation 3000L',
      batchNumber: `ST-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      cycleNumber: `CYC-${Math.floor(100 + Math.random() * 900)}`,
      operatorName: 'Senior SCADA Operator (Shift A)',
      startTime: Date.now(),
      endTime: null,
      status: 'running',
      result: 'pending',
      steps: seq.steps.map(s => ({
        stepNumber: s.stepNumber,
        operation: s.operation,
        startTime: Date.now(),
        endTime: null,
        status: s.stepNumber === 1 ? 'running' : 'pending',
      })),
      parameters: [...seq.parameters],
      alarms: [],
      measurements: [],
      isSimulationData: true,
    };
  }

  public pauseProcessSequence(sequenceId: string) {
    const seq = this.state.processes.find(p => p.id === sequenceId);
    if (seq && seq.status === 'running') {
      seq.status = 'paused';
    }
  }

  public abortProcessSequence(sequenceId: string) {
    const seq = this.state.processes.find(p => p.id === sequenceId);
    if (seq) {
      seq.status = 'aborted';
      seq.result = 'fail';
      seq.endTime = Date.now();
      // Safe shutdown: stop all pumps, close steam
      Object.values(this.state.pumps).forEach(p => (p.state = 'stopped'));
      Object.values(this.state.mixers).forEach(m => (m.state = 'stopped'));
    }
  }

  public forceNextStep(sequenceId: string) {
    const seq = this.state.processes.find(p => p.id === sequenceId);
    if (seq && seq.status === 'running' && seq.currentStep < seq.steps.length - 1) {
      seq.steps[seq.currentStep].isCompleted = true;
      seq.currentStep++;
      seq.steps[seq.currentStep].elapsedTime = 0;
    }
  }

  private completeBatchReport(_seq: ProcessSequence) {
    if (this.currentBatchReport) {
      this.currentBatchReport.status = 'completed';
      this.currentBatchReport.result = 'pass';
      this.currentBatchReport.endTime = Date.now();
      this.currentBatchReport.steps.forEach(s => {
        s.status = 'completed';
        s.endTime = Date.now();
      });
      this.batchReports.unshift({ ...this.currentBatchReport });
    }
  }

  // --- Quick Reset / Preset States for Demonstration ---
  public loadPresetState(preset: 'clean' | 'sip_active' | 'batch_ready' | 'sterile_filtration' | 'fault_overpressure') {
    this.state = this.createInitialState();
    if (preset === 'clean') {
      this.state.vessels.MV01.level = 0;
      this.state.vessels.MV01.temperature = 24.0;
      this.state.vessels.MV01.pressure = 0.02;
    } else if (preset === 'sip_active') {
      this.startProcessSequence('SEQ_SIP_MV01');
      const seq = this.state.processes.find(p => p.id === 'SEQ_SIP_MV01');
      if (seq) {
        seq.currentStep = 2; // In Hold phase!
        this.state.vessels.MV01.temperature = 122.3;
        this.state.vessels.MV01.pressure = 1.25;
        this.state.filters.F01.temperature = 121.8;
        this.state.filters.F02.temperature = 121.5;
        this.accumulatedF0 = 12.4;
      }
    } else if (preset === 'batch_ready') {
      this.activateSterileReady();
      this.startProcessSequence('SEQ_BATCH_3000L');
      const seq = this.state.processes.find(p => p.id === 'SEQ_BATCH_3000L');
      if (seq) {
        seq.currentStep = 3; // Step 4: Agitator & Dissolution
        seq.steps[0].isCompleted = true;
        seq.steps[1].isCompleted = true;
        seq.steps[2].isCompleted = true;
      }
      this.state.vessels.MV01.level = 2400;
      this.state.vessels.MV01.levelPercent = 80;
      this.state.vessels.MV01.weight = 2520;
      this.state.vessels.MV01.temperature = 58.5;
      this.state.mixers.MM01.state = 'running';
      this.state.mixers.MM01.speedActual = 120;
      this.state.mixers.MM01.speedSetpoint = 120;
      this.state.mixers.MM02.state = 'running';
      this.state.mixers.MM02.speedActual = 150;
      this.state.mixers.MM02.speedSetpoint = 150;
    } else if (preset === 'sterile_filtration') {
      this.activateSterileReady();
      this.startProcessSequence('SEQ_BATCH_3000L');
      const seq = this.state.processes.find(p => p.id === 'SEQ_BATCH_3000L');
      if (seq) {
        seq.currentStep = 8; // Step 9: Sterile Filtration & Transfer to HV01/HV02!
        for (let i = 0; i < 8; i++) seq.steps[i].isCompleted = true;
      }
      this.state.vessels.MV01.level = 2200;
      this.state.vessels.MV01.levelPercent = (2200 / 3000) * 100;
      this.state.vessels.MV01.weight = 2320;
      this.state.vessels.MV01.temperature = 25.0;
      this.state.vessels.MV02.level = 0;
      this.state.vessels.MV02.levelPercent = 0;
      this.state.vessels.HV01.level = 320;
      this.state.vessels.HV01.levelPercent = (320 / 1500) * 100;
      this.state.vessels.HV02.level = 320;
      this.state.vessels.HV02.levelPercent = (320 / 1500) * 100;
      ['PV03', 'PV30', 'PV31', 'PV40', 'PV41', 'PV08', 'PV95', 'PV135'].forEach((vid) => {
        if (this.state.valves[vid]) {
          this.state.valves[vid].commandedState = 'open';
          this.state.valves[vid].actualState = 'open';
        }
      });
      this.state.pumps.CFP01.state = 'running';
      this.state.pumps.CFP01.speedSetpoint = 1800;
      this.state.pumps.CFP01.speedActual = 1800;
      this.state.mixers.MM01.state = 'running';
      this.state.mixers.MM01.speedSetpoint = 120;
      this.state.mixers.MM01.speedActual = 120;
    } else if (preset === 'fault_overpressure') {
      this.state.vessels.MV01.pressure = 3.35;
      this.triggerAlarm('ALM047', 'PT01 HIGH ALARM - Vessel Pressure 3.35 Bar (Exceeding limit 3.0 Bar)', 'critical', 'PT01');
    }
  }
}

// Global simulation singleton instance
export const simulationEngine = new ScadaSimulationEngine();
