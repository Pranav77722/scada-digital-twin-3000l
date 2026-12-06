// ============================================================================
// Process Sequences - Derived from FDS SES_FDS_Sterile_R03 (Section 3)
// ============================================================================

import type { ProcessSequence } from '../types';

export const DEFAULT_PROCESS_SEQUENCES: ProcessSequence[] = [
  // 1. PHT Cycle: Manufacturing Vessel 3000L + Cartridge (FDS Section 3.1.1)
  {
    id: 'SEQ_PHT_MV01',
    name: 'PHT - MV01 (3000L) + Cartridge Filter',
    type: 'PHT',
    vessel: 'MV01',
    status: 'idle',
    currentStep: 0,
    startTime: null,
    endTime: null,
    result: 'pending',
    parameters: [
      { name: 'Test Pressure Setpoint', value: 2.5, unit: 'Bar', inputType: 'number', isEditable: true, isSimulationValue: false, min: 1.5, max: 3.5 },
      { name: 'Stabilization Time', value: 180, unit: 'Sec', inputType: 'number', isEditable: true, isSimulationValue: false, min: 60, max: 600 },
      { name: 'Hold Time', value: 600, unit: 'Sec', inputType: 'number', isEditable: true, isSimulationValue: false, min: 300, max: 1800 },
      { name: 'Max Allowed Pressure Drop', value: 0.05, unit: 'Bar', inputType: 'number', isEditable: true, isSimulationValue: false, min: 0.01, max: 0.2 },
    ],
    steps: [
      {
        stepNumber: 1,
        operation: 'Initial System Pre-Check',
        description: 'Verify all bottom valves closed, vent filter intact, and utility air pressure healthy (I1.3).',
        valvesToOpen: [],
        valvesToClose: ['PV01', 'PV02', 'PV03', 'PV05', 'PV10', 'PV12'],
        transitionCondition: 'All bottom valves confirmed closed & System healthy',
        purpose: 'Establish baseline sealed state for sterile barrier testing',
        elapsedTime: 0,
        targetTime: 10,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 2,
        operation: 'Pressurization via Sterile Air / N2',
        description: 'Open air inlet valves to pressurize MV01 and Cartridge filter skid to 2.5 Bar.',
        valvesToOpen: ['PV01', 'PV08', 'PV30', 'PV31'],
        valvesToClose: ['PV02', 'PV03', 'PV05', 'PV12'],
        transitionCondition: 'PT01 >= 2.5 Bar and PT03 >= 2.5 Bar',
        purpose: 'Pressurize vessel and filter housing to test pressure',
        elapsedTime: 0,
        targetTime: 45,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 3,
        operation: 'Pressure Stabilization Phase',
        description: 'Close inlet valves. Allow pressure and temperature transients to equilibrate.',
        valvesToOpen: [],
        valvesToClose: ['PV01', 'PV08'],
        transitionCondition: 'Stabilization timer elapsed (180s)',
        purpose: 'Thermal equilibrium to prevent false leak detection',
        elapsedTime: 0,
        targetTime: 30, // Accelerated for simulation convenience
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 4,
        operation: 'Pressure Hold & Leak Rate Measurement',
        description: 'Monitor PT01, PT03, and PT04 for pressure decay over hold period.',
        valvesToOpen: [],
        valvesToClose: [],
        transitionCondition: 'Hold timer elapsed & Pressure drop <= 0.05 Bar',
        purpose: 'Validate vessel integrity and sanitary seals',
        elapsedTime: 0,
        targetTime: 60,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 5,
        operation: 'Depressurization / Controlled Venting',
        description: 'Open sterile vent valve to relieve pressure down to atmospheric level (0.1 Bar).',
        valvesToOpen: ['PV02', 'PV32'],
        valvesToClose: [],
        transitionCondition: 'PT01 <= 0.1 Bar',
        purpose: 'Safely vent pressure through sterile vent filter',
        elapsedTime: 0,
        targetTime: 20,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 6,
        operation: 'PHT Completion & Verification',
        description: 'Record test result, evaluate seal integrity, update electronic batch record.',
        valvesToOpen: [],
        valvesToClose: ['PV02', 'PV32'],
        transitionCondition: 'Auto complete',
        purpose: 'Certification of vessel sterility barrier prior to SIP',
        elapsedTime: 0,
        targetTime: 5,
        isCompleted: false,
        isFdsStep: true
      }
    ]
  },

  // 2. SIP Cycle: Manufacturing Vessel 3000L + Makeup 500L (FDS Section 3.2.1)
  {
    id: 'SEQ_SIP_MV01',
    name: 'SIP - MV01 (3000L) with Makeup Vessel',
    type: 'SIP',
    vessel: 'MV01',
    status: 'idle',
    currentStep: 0,
    startTime: null,
    endTime: null,
    result: 'pending',
    parameters: [
      { name: 'Sterilization Temp SP', value: 121.5, unit: '°C', inputType: 'number', isEditable: true, isSimulationValue: false, min: 121.0, max: 125.0 },
      { name: 'Sterilization Temp Band High', value: 123.5, unit: '°C', inputType: 'number', isEditable: true, isSimulationValue: false, min: 122.0, max: 126.0 },
      { name: 'Sterilization Hold Time', value: 1200, unit: 'Sec', inputType: 'number', isEditable: true, isSimulationValue: false, min: 600, max: 3600 },
      { name: 'Minimum F0 Target', value: 15.0, unit: 'Mins', inputType: 'number', isEditable: true, isSimulationValue: false, min: 12.0, max: 30.0 },
      { name: 'Cooling Target Temp', value: 30.0, unit: '°C', inputType: 'number', isEditable: true, isSimulationValue: false, min: 20.0, max: 40.0 },
      { name: 'Sterile Hold Pressure', value: 0.5, unit: 'Bar', inputType: 'number', isEditable: true, isSimulationValue: false, min: 0.2, max: 1.0 },
    ],
    steps: [
      {
        stepNumber: 1,
        operation: 'Pre-Check & Drain Line Purge',
        description: 'Verify utility pure steam pressure healthy (> 2.5 Bar), drain valves open for condensate purge.',
        valvesToOpen: ['PV05', 'PV06', 'PV07', 'PV12'],
        valvesToClose: ['PV01', 'PV02', 'PV08', 'PV10'],
        transitionCondition: 'All condensate drains active & Steam header ready',
        purpose: 'Evacuate residual water and cold air pockets from system',
        elapsedTime: 0,
        targetTime: 15,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 2,
        operation: 'Pure Steam Injection & Heating Up',
        description: 'Inject clean saturated pure steam via top spray ball, bottom lines, and filter skid (PV35). Temperature ramp in progress.',
        valvesToOpen: ['PV14', 'PV15', 'PV16', 'PV35', 'PV05', 'PV06'],
        valvesToClose: [],
        transitionCondition: 'TS01 >= 121.5°C AND TS03 >= 121.5°C AND TS04 >= 121.5°C',
        purpose: 'Heat all contact surfaces, filters, and cold spots above sterilization threshold',
        elapsedTime: 0,
        targetTime: 60,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 3,
        operation: 'Sterilization Hold & F0 Accumulation',
        description: 'Maintain temperature between 121.5°C and 123.5°C with steam modulation. Accumulate F0 lethality.',
        valvesToOpen: ['PV14', 'PV15', 'PV35', 'PV05'],
        valvesToClose: [],
        transitionCondition: 'Hold timer elapsed (1200s) AND Accumulated F0 >= 15.0 mins',
        purpose: 'Achieve complete microbial inactivation (Sterility Assurance Level 10^-6)',
        elapsedTime: 0,
        targetTime: 90, // Simulation accelerated hold
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 4,
        operation: 'Steam Bleed & Condensate Evacuation',
        description: 'Isolate main steam inlet. Open bottom drain steam traps to clear remaining condensate.',
        valvesToOpen: ['PV05', 'PV06', 'PV07'],
        valvesToClose: ['PV14', 'PV15', 'PV16', 'PV35'],
        transitionCondition: 'Steam traps closed & Condensate evacuated',
        purpose: 'Remove all liquid condensate before vacuum collapse occurs',
        elapsedTime: 0,
        targetTime: 20,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 5,
        operation: 'Sterile Air / N2 Blanket & Cooling',
        description: 'Inject sterile nitrogen/air to maintain positive pressure (>0.5 Bar) while cooling jacket with chilled water.',
        valvesToOpen: ['PV08', 'PV20', 'PV21', 'PV95', 'PV135'], // PV20/PV21 jacket cooling
        valvesToClose: ['PV05', 'PV06'],
        transitionCondition: 'TS01 <= 30.0°C AND PT01 between 0.3 and 0.8 Bar',
        purpose: 'Prevent vacuum formation during cooling and cool vessel safely',
        elapsedTime: 0,
        targetTime: 60,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 6,
        operation: 'Sterile State Hold & Ready for Batch',
        description: 'Maintain sterile blanket pressure (0.5 Bar). Mark vessels & 0.22um filter skid as STERILE.',
        valvesToOpen: ['PV08', 'PV95', 'PV135'],
        valvesToClose: ['PV20', 'PV21'],
        transitionCondition: 'System stable in sterile positive pressure',
        purpose: 'Preserve sterile state until production batch charging begins',
        elapsedTime: 0,
        targetTime: 10,
        isCompleted: false,
        isFdsStep: true
      }
    ]
  },

  // 3. CIP Cycle: Clean-in-Place for MV01 & Piping (FDS Section 3)
  {
    id: 'SEQ_CIP_MV01',
    name: 'CIP - Manufacturing Vessel 3000L',
    type: 'CIP',
    vessel: 'MV01',
    status: 'idle',
    currentStep: 0,
    startTime: null,
    endTime: null,
    result: 'pending',
    parameters: [
      { name: 'Pre-Rinse Volume', value: 400, unit: 'L', inputType: 'number', isEditable: true, isSimulationValue: false, min: 200, max: 800 },
      { name: 'Wash Temperature', value: 65.0, unit: '°C', inputType: 'number', isEditable: true, isSimulationValue: false, min: 50.0, max: 80.0 },
      { name: 'Recirculation Time', value: 600, unit: 'Sec', inputType: 'number', isEditable: true, isSimulationValue: false, min: 300, max: 1200 },
      { name: 'Final Rinse Conductivity Limit', value: 1.3, unit: 'uS/cm', inputType: 'number', isEditable: true, isSimulationValue: false, min: 0.8, max: 2.0 },
    ],
    steps: [
      {
        stepNumber: 1,
        operation: 'Pre-Rinse with WFI',
        description: 'Fill 400L WFI through PV10 to wet walls and prime CIP recirculation.',
        valvesToOpen: ['PV10', 'PV03'],
        valvesToClose: ['PV01', 'PV05', 'PV08', 'PV14'],
        pumpsToStart: [],
        transitionCondition: 'Pre-rinse volume delivered (~400L)',
        purpose: 'Remove gross product residue before chemical cleaning',
        elapsedTime: 0,
        targetTime: 20,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 2,
        operation: 'Alkaline Cleaning Solution Recirculation',
        description: 'Heat to 65°C via jacket steam PV19, start MM01 at 120 RPM, recirculate via CFP01 & PV18 spray ball.',
        valvesToOpen: ['PV03', 'PV18', 'PV19'],
        valvesToClose: ['PV05', 'PV10'],
        pumpsToStart: ['CFP01'],
        mixersToStart: ['MM01'],
        transitionCondition: 'Wash time elapsed & Temp >= 65°C',
        purpose: 'Chemical dissolution of fats, proteins, and active pharmaceutical residues',
        elapsedTime: 0,
        targetTime: 35,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 3,
        operation: 'Intermediate Rinse & Drain',
        description: 'Stop recirculation, open bottom drain PV05 and flush residual wash solution.',
        valvesToOpen: ['PV05'],
        valvesToClose: ['PV18', 'PV19', 'PV03'],
        pumpsToStart: [],
        transitionCondition: 'Drain completed & Vessel empty',
        purpose: 'Evacuate cleaning chemicals before final rinse',
        elapsedTime: 0,
        targetTime: 25,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 4,
        operation: 'Final WFI Rinse & Conductivity Verification',
        description: 'Flush with pure WFI (PV10 + PV05), monitor CS01 conductivity until reading is <= 1.3 uS/cm.',
        valvesToOpen: ['PV10', 'PV05'],
        valvesToClose: ['PV03', 'PV18'],
        pumpsToStart: [],
        transitionCondition: 'Conductivity CS01 <= 1.3 uS/cm',
        purpose: 'Validate absolute cleanliness to Pharmacopeia WFI standard',
        elapsedTime: 0,
        targetTime: 25,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 5,
        operation: 'Air Blow & Vessel Drying',
        description: 'Blow sterile dry air through lines and spray ball to remove residual droplets.',
        valvesToOpen: ['PV08', 'PV05'],
        valvesToClose: ['PV10'],
        transitionCondition: 'Drying timer elapsed & Vessel dry',
        purpose: 'Prevent microbial growth in residual water',
        elapsedTime: 0,
        targetTime: 20,
        isCompleted: false,
        isFdsStep: true
      }
    ]
  },

  // 4. Batch Manufacturing: 3000L Sterile Formulation (FDS Process Flow)
  {
    id: 'SEQ_BATCH_3000L',
    name: 'Batch Formulation - 3000L Sterile Solution',
    type: 'BATCH',
    vessel: 'MV01',
    status: 'idle',
    currentStep: 0,
    startTime: null,
    endTime: null,
    result: 'pending',
    parameters: [
      { name: 'Batch Target Volume', value: 3000, unit: 'L', inputType: 'number', isEditable: false, isSimulationValue: false, min: 2500, max: 3000 },
      { name: 'Initial WFI Charge', value: 2400, unit: 'L', inputType: 'number', isEditable: true, isSimulationValue: false, min: 1500, max: 2600 },
      { name: 'Process Heating Setpoint', value: 60.0, unit: '°C', inputType: 'number', isEditable: true, isSimulationValue: false, min: 40.0, max: 80.0 },
      { name: 'Agitation Speed SP', value: 120, unit: 'RPM', inputType: 'number', isEditable: true, isSimulationValue: false, min: 50, max: 300 },
      { name: 'Dissolution Time', value: 900, unit: 'Sec', inputType: 'number', isEditable: true, isSimulationValue: false, min: 300, max: 1800 },
      { name: 'Makeup Volume (MV02)', value: 500, unit: 'L', inputType: 'number', isEditable: true, isSimulationValue: false, min: 200, max: 600 },
      { name: 'Cooling Target SP', value: 25.0, unit: '°C', inputType: 'number', isEditable: true, isSimulationValue: false, min: 20.0, max: 30.0 },
      { name: 'Target pH Range Min', value: 6.8, unit: 'pH', inputType: 'number', isEditable: true, isSimulationValue: false, min: 6.0, max: 7.5 },
      { name: 'Target pH Range Max', value: 7.4, unit: 'pH', inputType: 'number', isEditable: true, isSimulationValue: false, min: 7.0, max: 8.0 },
    ],
    steps: [
      {
        stepNumber: 1,
        operation: 'Pre-Sterile Verification & Inerting',
        description: 'Verify MV01 sterile status, purge vessel with sterile nitrogen to establish inert headspace.',
        valvesToOpen: ['PV08', 'PV02'],
        valvesToClose: ['PV03', 'PV05', 'PV10'],
        transitionCondition: 'Nitrogen purge complete & Headspace oxygen < 1%',
        purpose: 'Prepare inert sterile environment for oxidation-sensitive formulation',
        elapsedTime: 0,
        targetTime: 20,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 2,
        operation: 'WFI Water Charging (2400 L)',
        description: 'Open WFI supply valve PV10. Fill 2400 Litres monitored by Load Cell LC03.',
        valvesToOpen: ['PV10'],
        valvesToClose: ['PV02', 'PV03', 'PV05'],
        transitionCondition: 'LC03 >= 2400 Kg (approx 2400 L)',
        purpose: 'Charge bulk pharmaceutical grade solvent',
        elapsedTime: 0,
        targetTime: 40,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 3,
        operation: '5-Step Temperature Ramp to 60°C',
        description: 'Modulate jacket heating steam through PV19 using FDS Section 4.1 5-step heating profile.',
        valvesToOpen: ['PV19'],
        valvesToClose: [],
        transitionCondition: 'TS01 >= 60.0°C',
        purpose: 'Reach optimum temperature for active raw material dissolution',
        elapsedTime: 0,
        targetTime: 45,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 4,
        operation: 'Agitator Start & Raw Material Addition',
        description: 'Start MM01 mixer at 120 RPM. Add active ingredients and excipients through addition port.',
        valvesToOpen: [],
        valvesToClose: [],
        mixersToStart: ['MM01'],
        transitionCondition: 'Ingredients charged & Agitator running at 120 RPM',
        purpose: 'Disperse active ingredients with controlled shear',
        elapsedTime: 0,
        targetTime: 30,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 5,
        operation: 'Dissolution & Homogenization',
        description: 'Maintain agitation at 120 RPM and 60°C for complete dissolution.',
        valvesToOpen: [],
        valvesToClose: [],
        mixersToStart: ['MM01'],
        transitionCondition: 'Dissolution timer elapsed (900s)',
        purpose: 'Complete solubilization of crystalline active components',
        elapsedTime: 0,
        targetTime: 50,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 6,
        operation: 'Makeup Addition from MV02 (500 L)',
        description: 'Transfer 500L pre-dissolved solution from Makeup Vessel MV02 into MV01 to reach final volume.',
        valvesToOpen: ['PV25', 'PV26', 'PV27'],
        valvesToClose: [],
        pumpsToStart: ['CFP01'],
        mixersToStart: ['MM01'],
        transitionCondition: 'MV01 Level reaches 3000 L (LC03 approx 3000 Kg)',
        purpose: 'Q.S. volume makeup to exact batch concentration',
        elapsedTime: 0,
        targetTime: 35,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 7,
        operation: 'Batch Cooling to 25°C',
        description: 'Circulate chilled water in vessel jacket (PV20/PV21). Reduce agitation to 60 RPM.',
        valvesToOpen: ['PV20', 'PV21'],
        valvesToClose: ['PV19'],
        mixersToStart: ['MM01'],
        transitionCondition: 'TS01 <= 25.0°C',
        purpose: 'Cool formulation to room temperature prior to filtration and holding',
        elapsedTime: 0,
        targetTime: 40,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 8,
        operation: 'In-Process Quality Check (pH & Conductivity)',
        description: 'Measure pH (PH01) and conductivity (CD01). Verify readings conform to batch release criteria.',
        valvesToOpen: [],
        valvesToClose: ['PV20', 'PV21'],
        transitionCondition: 'PH01 between 6.8 and 7.4 AND CD01 within specification',
        purpose: 'Critical in-process quality control release testing',
        elapsedTime: 0,
        targetTime: 15,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 9,
        operation: 'Sterile Filtration & Transfer to Holding Vessel',
        description: 'Start CFP01. Pump solution through Cartridge Filter 1 & 2 (0.22 micron) into sterile Holding Vessels HV01/HV02.',
        valvesToOpen: ['PV03', 'PV30', 'PV31', 'PV40', 'PV41'],
        valvesToClose: ['PV05', 'PV10'],
        pumpsToStart: ['CFP01'],
        transitionCondition: 'MV01 Level <= 20 L & HV01/HV02 Level >= 2950 L',
        purpose: 'Sterile 0.22 um membrane filtration into dedicated holding vessels',
        elapsedTime: 0,
        targetTime: 60,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 10,
        operation: 'Filter Integrity Blowdown & Batch Seal',
        description: 'Stop CFP01, close filtration valves, isolate HV01/HV02 under 0.5 Bar sterile N2 blanket. Batch Complete.',
        valvesToOpen: ['PV08', 'PV42', 'PV95', 'PV135'],
        valvesToClose: ['PV03', 'PV30', 'PV31', 'PV40', 'PV41'],
        pumpsToStart: [],
        transitionCondition: 'Nitrogen blow complete & Line pressure sealed',
        purpose: 'Recover final line holdup and protect product sterility in holding tank',
        elapsedTime: 0,
        targetTime: 15,
        isCompleted: false,
        isFdsStep: true
      }
    ]
  },

  // 5. Product Transfer: Holding Vessel HV01 to Filling Line (FDS Section 3.1.8)
  {
    id: 'SEQ_TRANSFER_HV01',
    name: 'Transfer - HV01 to Sterile Filling Line',
    type: 'PRODUCT_TRANSFER',
    vessel: 'HV01',
    status: 'idle',
    currentStep: 0,
    startTime: null,
    endTime: null,
    result: 'pending',
    parameters: [
      { name: 'Transfer Assist Pressure', value: 1.2, unit: 'Bar', inputType: 'number', isEditable: true, isSimulationValue: false, min: 0.5, max: 2.0 },
      { name: 'Pump CFP02 Speed', value: 1800, unit: 'RPM', inputType: 'number', isEditable: true, isSimulationValue: false, min: 600, max: 2800 },
      { name: 'Transfer Volume', value: 1500, unit: 'L', inputType: 'number', isEditable: true, isSimulationValue: false, min: 100, max: 1500 },
    ],
    steps: [
      {
        stepNumber: 1,
        operation: 'Filling Line Connection Handshake',
        description: 'Confirm sterile filling machine ready signal, line PHT passed, and buffer vessel connected.',
        valvesToOpen: [],
        valvesToClose: [],
        transitionCondition: 'Filling machine handshake confirmed',
        purpose: 'Validate sterile boundary between compounding and filling suite',
        elapsedTime: 0,
        targetTime: 10,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 2,
        operation: 'Line Pressurization & Product Transfer',
        description: 'Apply sterile N2 blanket in HV01 (PV95), open PV50 & PV52, start CFP02 to filling line buffer.',
        valvesToOpen: ['PV50', 'PV52', 'PV95'],
        valvesToClose: ['PV51'],
        pumpsToStart: ['CFP02'],
        transitionCondition: 'HV01 Level <= 30 L or filling cycle complete',
        purpose: 'Continuous positive-pressure aseptic delivery to filling needles',
        elapsedTime: 0,
        targetTime: 60,
        isCompleted: false,
        isFdsStep: true
      },
      {
        stepNumber: 3,
        operation: 'Transfer Line Flush & Post-Fill Seal',
        description: 'Stop CFP02, close transfer valves PV50/PV52, maintain 0.5 Bar sterile hold in HV01.',
        valvesToOpen: ['PV95'],
        valvesToClose: ['PV50', 'PV52'],
        transitionCondition: 'Valves closed & Pressure verified',
        purpose: 'Isolate line and complete production lot records',
        elapsedTime: 0,
        targetTime: 10,
        isCompleted: false,
        isFdsStep: true
      }
    ]
  }
];
