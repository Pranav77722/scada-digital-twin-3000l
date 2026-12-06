// ============================================================================
// SCADA Simulation Engine - High-Fidelity Process & Automation Simulator
// Derived from FDS: SES_FDS_Sterile_R03 (Stericon Pharma Pvt. Ltd.)
// ============================================================================

import type {
  PlantState, ProcessSequence, Alarm,
  SensorReading, BatchReport
} from '../types';
import {
  VESSEL_CONFIGS, SENSOR_CONFIGS, VALVES_LIST,
  PUMPS_LIST, MIXERS_LIST, INTERLOCKS_LIST,
  DEFAULT_SIMULATION_CONFIG,
  FDS_ALARM_DEFINITIONS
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
      valves,
      pumps,
      mixers,
      sensors,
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
        this.completeBatchReport(seq);
        continue;
      }

      currentStep.elapsedTime += dt;

      // Apply automatic valve and equipment commands for this step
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
      if (currentStep.pumpsToStart) {
        currentStep.pumpsToStart.forEach(pid => {
          if (this.state.pumps[pid]) {
            this.state.pumps[pid].state = 'running';
          }
        });
      }
      if (currentStep.mixersToStart) {
        currentStep.mixersToStart.forEach(mid => {
          if (this.state.mixers[mid]) {
            // Check level interlock
            const vesselId = this.state.mixers[mid].vessel;
            if (this.state.vessels[vesselId].level > 150) {
              this.state.mixers[mid].state = 'running';
            }
          }
        });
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
          // Accumulate F0 during hold (scaled to accelerated simulation hold timer)
          const temp = this.state.vessels.MV01.temperature;
          if (temp >= 100) {
            const lethalityRate = Math.pow(10, (temp - 121.1) / 10);
            const targetHold = currentStep.targetTime || 90;
            // 1200s real hold duration scaled to simulation hold
            const accelerationFactor = 1200 / targetHold;
            const f0Delta = lethalityRate * (dt / 60) * accelerationFactor;
            this.accumulatedF0 += f0Delta;
          }
          if (currentStep.elapsedTime >= (currentStep.targetTime || 90) && this.accumulatedF0 >= 15.0) {
            transitionMet = true;
          }
        } else if (currentStep.stepNumber === 4 && currentStep.elapsedTime >= 15) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 5 && this.state.vessels.MV01.temperature <= 30.5) {
          transitionMet = true;
        } else if (currentStep.stepNumber === 6 && currentStep.elapsedTime >= 10) {
          this.state.vessels.MV01.isSterilized = true;
          transitionMet = true;
        }
      } else if (seq.type === 'CIP') {
        if (currentStep.elapsedTime >= (currentStep.targetTime || 30)) {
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
          this.completeBatchReport(seq);
        } else {
          seq.steps[seq.currentStep].elapsedTime = 0;
        }
      }
    }
  }

  // --- 4. Vessel Physics Simulator (Levels, Temp, Pressure) ---
  private updateVesselPhysics(dt: number) {
    const vM1 = this.state.vessels.MV01;
    const vM2 = this.state.vessels.MV02;
    const vH1 = this.state.vessels.HV01;
    const vH2 = this.state.vessels.HV02;

    const valves = this.state.valves;
    const pumps = this.state.pumps;

    // --- MV01 Level Dynamics ---
    let mv01Inflow = 0;
    let mv01Outflow = 0;

    // WFI Inflow via PV10
    if (valves.PV10 && valves.PV10.actualState === 'open') {
      mv01Inflow += this.state.simulation.fillRateLPerSec * 1.5; // ~30 L/s fill
    }
    // Makeup solution inflow from MV02 via PV25 & PV26
    if (valves.PV25 && valves.PV25.actualState === 'open' && vM2.level > 0) {
      const transferRate = 25 * dt;
      const actualTransfer = Math.min(transferRate, vM2.level);
      vM2.level -= actualTransfer;
      mv01Inflow += actualTransfer / dt;
    }
    // Drain outflow via PV05
    if (valves.PV05 && valves.PV05.actualState === 'open' && vM1.level > 0) {
      mv01Outflow += this.state.simulation.drainRateLPerSec;
    }
    // Product transfer to HV01/HV02 via CFP01 + PV03 + PV40/PV41
    if (
      pumps.CFP01.speedActual > 200 &&
      valves.PV03?.actualState === 'open' &&
      (valves.PV40?.actualState === 'open' || valves.PV41?.actualState === 'open') &&
      vM1.level > 0
    ) {
      const xferRate = (pumps.CFP01.speedActual / 1800) * 35; // L/s
      mv01Outflow += xferRate;

      // Transfer split into HV01 and HV02
      const pv40Open = valves.PV40?.actualState === 'open';
      const pv41Open = valves.PV41?.actualState === 'open';

      if (pv40Open && pv41Open) {
        // Split transfer evenly between the two 1500L holding tanks
        const splitChunk = (xferRate * 0.5) * dt;
        vH1.level = Math.min(vH1.config.capacity, vH1.level + splitChunk);
        vH2.level = Math.min(vH2.config.capacity, vH2.level + splitChunk);
      } else if (pv40Open) {
        vH1.level = Math.min(vH1.config.capacity, vH1.level + xferRate * dt);
      } else if (pv41Open) {
        vH2.level = Math.min(vH2.config.capacity, vH2.level + xferRate * dt);
      }
    }

    vM1.level = Math.max(0, Math.min(vM1.config.capacity, vM1.level + (mv01Inflow - mv01Outflow) * dt));
    vM1.levelPercent = (vM1.level / vM1.config.capacity) * 100;
    vM1.weight = 120 + vM1.level * 1.0; // 120kg tare + 1kg per Litre

    // Update HV01 & HV02 levels & percent
    // HV01 Outflow (transfer to filling line via CFP02 & PV50)
    if (pumps.CFP02.speedActual > 200 && valves.PV50?.actualState === 'open' && vH1.level > 0) {
      const fillLineXfer = (pumps.CFP02.speedActual / 1800) * 20 * dt;
      vH1.level = Math.max(0, vH1.level - fillLineXfer);
    }
    vH1.levelPercent = (vH1.level / vH1.config.capacity) * 100;
    vH2.levelPercent = (vH2.level / vH2.config.capacity) * 100;
    vM2.levelPercent = (vM2.level / vM2.config.capacity) * 100;

    // --- MV01 Thermal Dynamics ---
    let mv01Heating = 0;
    let mv01Cooling = 0;

    // Pure steam direct or jacket heating (PV14, PV15, PV19)
    const isDirectSteam = (valves.PV14?.actualState === 'open') || (valves.PV15?.actualState === 'open');
    const isJacketSteam = (valves.PV19?.actualState === 'open');

    if (isDirectSteam) {
      // Direct steam for SIP: heats up quickly to 122°C - 124°C
      const maxSteamTemp = 123.5;
      if (vM1.temperature < maxSteamTemp) {
        mv01Heating += 2.0; // °C/s
      }
    } else if (isJacketSteam) {
      // Batch process heating to 60°C with 5-step parameters
      const sp = 60.0;
      if (vM1.temperature < sp) {
        mv01Heating += 0.8;
      }
    }

    // Chilled water cooling via PV20/PV21
    if ((valves.PV20?.actualState === 'open') || (valves.PV21?.actualState === 'open')) {
      const coolingTarget = 24.0;
      if (vM1.temperature > coolingTarget) {
        mv01Cooling += 0.9; // °C/s
      }
    }

    // Ambient dissipation towards 24.5°C
    const ambientLoss = (vM1.temperature - this.state.simulation.ambientTemp) * 0.005;

    vM1.temperature = Math.max(
      15,
      Math.min(135, vM1.temperature + (mv01Heating - mv01Cooling - ambientLoss) * dt)
    );

    // --- MV01 Pressure Dynamics ---
    // Pressure increases with N2 injection (PV01/PV08) or steam injection
    let pGen = 0;
    let pVent = 0;

    if (valves.PV01?.actualState === 'open' || valves.PV08?.actualState === 'open') {
      // Utility air / N2 supply: drives towards 2.5 - 2.8 Bar
      const targetP = 2.6;
      if (vM1.pressure < targetP) {
        pGen += 0.15; // Bar/sec
      }
    }

    if (isDirectSteam && vM1.temperature >= 100) {
      // Saturated steam pressure: at 121.5°C, gauge pressure ~ 1.15 Bar
      const targetSteamP = 1.25;
      if (vM1.pressure < targetSteamP) {
        pGen += 0.08;
      }
    }

    // Venting through PV02 / PV32
    if (valves.PV02?.actualState === 'open' || valves.PV32?.actualState === 'open') {
      if (vM1.pressure > 0.02) {
        pVent += 0.25; // Bar/sec venting
      }
    }

    // Natural leakage during PHT leak test if sealed
    const naturalDecay = (vM1.pressure > 0.05) ? 0.0003 : 0;

    vM1.pressure = Math.max(0.01, Math.min(3.8, vM1.pressure + (pGen - pVent - naturalDecay) * dt));

    // Chemical dynamics (pH & Conductivity)
    if (vM1.level > 500 && this.state.mixers.MM01.speedActual > 50) {
      // Approach target formulation pH 7.20
      vM1.ph = 7.0 + 0.2 * (1 - Math.exp(-this.state.simulationTime / 300));
      vM1.conductivity = 1.05 + 0.1 * Math.sin(this.state.simulationTime / 20);
    }
  }

  // --- 5. Sensor Readings Update & Noise ---
  private updateSensors() {
    const vM1 = this.state.vessels.MV01;
    const vM2 = this.state.vessels.MV02;
    const vH1 = this.state.vessels.HV01;
    const vH2 = this.state.vessels.HV02;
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
    this.updateSensor('TS07', 24.0 + noise(0.05), now);
    this.updateSensor('TS08', 24.0 + noise(0.05), now);
    this.updateSensor('TS09', 24.0 + noise(0.05), now);
    this.updateSensor('TS10', vH1.temperature + noise(0.05), now);
    this.updateSensor('TS11', vH2.temperature + noise(0.05), now);
    this.updateSensor('TS12', vH1.temperature * 0.9 + noise(0.05), now);
    this.updateSensor('TS13', vH1.temperature * 0.85 + noise(0.05), now);
    this.updateSensor('TS14', 23.5 + noise(0.05), now);
    this.updateSensor('TS15', 23.5 + noise(0.05), now);
    this.updateSensor('TS16', 23.0 + noise(0.05), now);
    this.updateSensor('TS17', 23.0 + noise(0.05), now);
    this.updateSensor('TS18', 23.0 + noise(0.05), now);
    this.updateSensor('TS19', 23.0 + noise(0.05), now);

    // PT Pressure sensors
    this.updateSensor('PT01', vM1.pressure + noise(0.01), now);
    this.updateSensor('PT02', vM2.pressure + noise(0.005), now);
    this.updateSensor('PT03', (this.state.pumps.CFP01.speedActual > 100 ? 1.8 : 0.05) + noise(0.02), now);
    this.updateSensor('PT04', (this.state.pumps.CFP01.speedActual > 100 ? 1.6 : 0.04) + noise(0.02), now);
    this.updateSensor('PT05', vH1.pressure + noise(0.008), now);
    this.updateSensor('PT06', vH2.pressure + noise(0.008), now);
    this.updateSensor('PT07', 0.05 + noise(0.005), now);
    this.updateSensor('PT08', 0.05 + noise(0.005), now);

    // Level & Load Cell
    this.updateSensor('LC03', vM1.weight + noise(0.2), now);
    this.updateSensor('LT01', vM1.level + noise(0.5), now);
    this.updateSensor('LT02', vM2.level + noise(0.2), now);
    this.updateSensor('LT03', vH1.level + noise(0.3), now);
    this.updateSensor('LT04', vH2.level + noise(0.3), now);

    // Analytical
    this.updateSensor('PH01', (vM1.ph ?? 7.0) + noise(0.02), now);
    this.updateSensor('CD01', (vM1.conductivity ?? 1.0) + noise(0.01), now);
  }

  private updateSensor(id: string, value: number, now: number) {
    if (this.state.sensors[id]) {
      this.state.sensors[id].value = Number(value.toFixed(2));
      this.state.sensors[id].timestamp = now;
    }
  }

  // --- 6. Interlocks & Safety Matrix Evaluation ---
  private evaluateInterlocks() {
    for (const il of this.state.interlocks) {
      if (il.id === 'INT_AGITATOR_LEVEL') {
        // MM01 Agitator Trip on Low Level (< 150L)
        if (this.state.vessels.MV01.level < 150 && this.state.mixers.MM01.state === 'running') {
          il.isActive = true;
          this.state.mixers.MM01.state = 'fault';
          this.state.mixers.MM01.tripFault = true;
          this.state.mixers.MM01.speedActual = 0;
          this.triggerAlarm('ALM004', 'MFG VESSEL MIXING MOTOR TRIP FB', 'critical', 'MM01');
        } else if (this.state.vessels.MV01.level >= 150) {
          il.isActive = false;
        }
      } else if (il.id === 'INT_HEATER_CUTOFF') {
        // Heating cut-off if level < 200L or overpressure > 3.0 Bar
        if (
          (this.state.vessels.MV01.level < 200 && this.state.valves.PV19?.actualState === 'open') ||
          this.state.vessels.MV01.pressure > 3.0
        ) {
          il.isActive = true;
          if (this.state.valves.PV19) {
            this.state.valves.PV19.commandedState = 'closed';
            this.state.valves.PV19.actualState = 'closed';
          }
          if (this.state.vessels.MV01.pressure > 3.0) {
            this.triggerAlarm('ALM047', 'PT01 HIGH ALARM (Overpressure Safety Trip)', 'critical', 'PT01');
          }
        } else {
          il.isActive = false;
        }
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
    v.isManualOverride = true;
    v.commandedState = open ? 'open' : 'closed';
    v.actualState = open ? 'open' : 'closed';
  }

  public setPumpState(pumpId: string, running: boolean, speed?: number) {
    const p = this.state.pumps[pumpId];
    if (!p) return;
    p.state = running ? 'running' : 'stopped';
    if (speed !== undefined) {
      p.speedSetpoint = speed;
    }
    p.tripFault = false;
  }

  public setMixerState(mixerId: string, running: boolean, speed?: number) {
    const m = this.state.mixers[mixerId];
    if (!m) return;
    // Check level interlock
    if (running && this.state.vessels[m.vessel].level < 150) {
      this.triggerAlarm('ALM004', 'Cannot start mixer: MV01 liquid level below minimum safety cutoff (150L)', 'warning', m.id);
      return;
    }
    m.state = running ? 'running' : 'stopped';
    if (speed !== undefined) {
      m.speedSetpoint = speed;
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
  }

  // --- Process Sequence Execution Controls ---
  public startProcessSequence(sequenceId: string) {
    const seq = this.state.processes.find(p => p.id === sequenceId);
    if (!seq) return;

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
  public loadPresetState(preset: 'clean' | 'sip_active' | 'batch_ready' | 'fault_overpressure') {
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
        this.accumulatedF0 = 12.4;
      }
    } else if (preset === 'batch_ready') {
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
    } else if (preset === 'fault_overpressure') {
      this.state.vessels.MV01.pressure = 3.35;
      this.triggerAlarm('ALM047', 'PT01 HIGH ALARM - Vessel Pressure 3.35 Bar (Exceeding limit 3.0 Bar)', 'critical', 'PT01');
    }
  }
}

// Global simulation singleton instance
export const simulationEngine = new ScadaSimulationEngine();
