# SCADA Digital Twin — 3000L Fully Automatic Sterile Manufacturing Plant

> **Stericon Pharma Pvt. Ltd. / Sadhana Verfahren Sistemas Pvt. Ltd.**
> Based on FDS: `SES_FDS_Sterile_R03` | PLC Target: Siemens S7-1500F

A browser-based, real-time SCADA simulation of a 3000L sterile pharmaceutical manufacturing plant. The entire process — vessels, valves, pumps, mixers, sensors, alarms, interlocks, and batch records — runs client-side with a 100ms physics tick loop, mirroring a real PLC cyclic interrupt (OB35).

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Installation & Launch](#2-installation--launch)
3. [Application Layout](#3-application-layout)
4. [Header Controls (Top Bar)](#4-header-controls-top-bar)
5. [Navigation Tabs (All 9 Screens)](#5-navigation-tabs-all-9-screens)
   - [5.1 P&ID Mimic](#51-pid-mimic)
   - [5.2 3D Digital Twin](#52-3d-digital-twin)
   - [5.3 Process Sequences](#53-process-sequences)
   - [5.4 Instruments & Valves](#54-instruments--valves)
   - [5.5 Alarms & Events](#55-alarms--events)
   - [5.6 Trends](#56-trends)
   - [5.7 Batch Records](#57-batch-records)
   - [5.8 Safety Interlocks](#58-safety-interlocks)
   - [5.9 Calibration & Settings](#59-calibration--settings)
6. [Plant Equipment Overview](#6-plant-equipment-overview)
7. [Process Sequences — Step-by-Step](#7-process-sequences--step-by-step)
8. [Demo Scenarios (Quick Presets)](#8-demo-scenarios-quick-presets)
9. [Simulation Controls](#9-simulation-controls)
10. [Alarm & Interlock System](#10-alarm--interlock-system)
11. [Walkthrough: Running a Full Batch](#11-walkthrough-running-a-full-batch)
12. [NPM Scripts Reference](#12-npm-scripts-reference)
13. [Tech Stack](#13-tech-stack)
14. [Project Structure](#14-project-structure)

---

## 1. Prerequisites

| Requirement | Version |
|:---|:---|
| **Node.js** | v18 or later (LTS recommended) |
| **npm** | v9 or later (ships with Node.js) |
| **Browser** | Google Chrome, Microsoft Edge, or Firefox (latest) |

> **Note:** No backend server, database, or external API is required. Everything runs in-browser.

---

## 2. Installation & Launch

```bash
# 1. Navigate to the app directory
cd "d:\Final Year Project\Scada Simulation\scada-app"

# 2. Install dependencies (first time only)
npm install

# 3. Start the development server
npm run dev
```

Vite will start and display:

```
  VITE v8.x.x  ready in ... ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

**Open [http://localhost:5173/](http://localhost:5173/) in your browser.**

The simulation begins automatically — all sensors read ambient values, vessels are empty, and the system is in `AUTO` mode at `1x` speed.

---

## 3. Application Layout

The interface follows the ISA-101 High Performance HMI standard and is organized top-to-bottom:

```
┌──────────────────────────────────────────────────────┐
│  HEADER BAR  (Mode | Speed | Presets | E-Stop | Clock) │
├──────────────────────────────────────────────────────┤
│  ALARM BANNER  (flashes red when critical alarms)      │
├──────────────────────────────────────────────────────┤
│  NAVIGATION TABS  (9 screen tabs)                      │
├──────────────────────────────────────────────────────┤
│                                                        │
│           ACTIVE SCREEN CONTENT                        │
│           (P&ID, 3D View, Process, etc.)               │
│                                                        │
├──────────────────────────────────────────────────────┤
│  FOOTER  (PLC status | PROFINET | Air Pressure | F0)   │
└──────────────────────────────────────────────────────┘
```

---

## 4. Header Controls (Top Bar)

The header bar is always visible and provides the primary operator controls:

### 4.1 Operating Mode Switch

| Mode | Color | Description |
|:---|:---|:---|
| **AUTO** | Green | Automatic mode. Process sequences control valves, pumps, and mixers automatically. |
| **MANUAL** | Amber | Manual mode. Operator can directly toggle individual valves, start/stop pumps and mixers from the Instruments & Valves screen. |

Click `AUTO` or `MANUAL` to switch.

### 4.2 Simulation Speed & Play/Pause

| Control | Description |
|:---|:---|
| ▶ / ⏸ (Play/Pause) | Green = Running, Red = Paused. Click to toggle. |
| `1x` `2x` `5x` `10x` | Simulation speed multiplier. Use `10x` to fast-forward through long SIP hold phases. |

### 4.3 Load Demo Scenario

A dropdown selector with four pre-built demonstration states:

| Preset | What It Does |
|:---|:---|
| **Reset / Standby Initial State** | Clears all state. Vessels empty, ambient temperature, no alarms. |
| **SIP Cycle (122°C Sterilization Hold + F0)** | Jumps into an active SIP sequence at Step 3 (sterilization hold) with MV01 at 122.3°C, pressure 1.25 Bar, and F0 at 12.4 min. |
| **Batch Compounding (2400L WFI + Agitator)** | Starts a batch formulation with MV01 already filled to 2400L, temperature 58.5°C, and agitator running at 120 RPM. |
| **Safety Trip (PT01 Overpressure > 3.0 Bar)** | Triggers an overpressure fault at 3.35 Bar with a critical alarm. Demonstrates the alarm and interlock system. |

### 4.4 Alarm Badge

Displays the count of active (unacknowledged) alarms. Click to jump directly to the **Alarms & Events** screen.

### 4.5 Emergency Stop (E-STOP)

A red button simulating the **MFG Area Emergency Stop Push Button (I1.0)**:

- **Click once** → Activates E-Stop. All pumps stop, all mixers stop, steam and feed valves close, hooter sounds, area lamp turns red.
- **Click again** → Releases E-Stop. Equipment can be restarted.

### 4.6 Digital Clock

Displays current real-time clock (wall clock, not simulation time).

---

## 5. Navigation Tabs (All 9 Screens)

### 5.1 P&ID Mimic

**Tab Label:** `P&ID MIMIC`

The primary operator overview screen showing an interactive Piping & Instrumentation Diagram of the entire plant.

**What You See:**
- All four vessels (MV01, MV02, HV01, HV02) with animated liquid fill levels
- Valve status badges (green = open, gray = closed, amber = transit/fault)
- Pump status indicators (CFP01, CFP02, CFP03) with RPM readout
- Mixer/agitator status (MM01, MM02)
- Live sensor readouts overlaid on vessels (temperature, pressure, level, weight)
- Animated flow lines showing active WFI flow, steam, nitrogen, product transfer, and drain paths
- Zoom in/out and pan controls

**How to Interact:**
- Click on any vessel, valve, pump, mixer, or sensor to open the **Equipment Detail Modal** with full properties.
- Flow animations activate automatically when the corresponding valves and pumps are running.

---

### 5.2 3D Digital Twin

**Tab Label:** `3D DIGITAL TWIN`

An interactive 3D rendering of the manufacturing plant using Three.js and React Three Fiber.

**How to Interact:**
- **Left-click + drag** → Rotate the 3D view
- **Scroll** → Zoom in/out
- **Right-click + drag** → Pan the camera
- Equipment colors and animations update in real-time based on simulation state

---

### 5.3 Process Sequences

**Tab Label:** `SEQUENCES`

The automation control center. This is where you start, monitor, pause, and abort automated process sequences.

**Layout:**
- **Left Panel:** List of all 5 available process sequences with their current status
- **Right Panel:** Detailed step-by-step execution view of the selected sequence

**Available Sequences:**

| Sequence | ID | Type | Vessel | Steps | Purpose |
|:---|:---|:---|:---|:---|:---|
| PHT - MV01 (3000L) + Cartridge Filter | `SEQ_PHT_MV01` | PHT | MV01 | 6 | Pressure Hold Test to verify vessel seal integrity |
| SIP - MV01 (3000L) with Makeup Vessel | `SEQ_SIP_MV01` | SIP | MV01 | 6 | Steam-In-Place sterilization with F0 accumulation |
| CIP - Manufacturing Vessel 3000L | `SEQ_CIP_MV01` | CIP | MV01 | 5 | Clean-In-Place wash cycle |
| Batch Formulation - 3000L Sterile Solution | `SEQ_BATCH_3000L` | BATCH | MV01 | 10 | Full production batch compounding |
| Product Transfer to HV01 | `SEQ_TRANSFER_HV01` | PRODUCT_TRANSFER | HV01 | 3 | Transfer finished product from MV01 to holding vessel |

**Operator Controls (per sequence):**

| Button | Action |
|:---|:---|
| ▶ **START SEQUENCE** | Begin or restart the selected sequence from Step 1 |
| ⏸ **PAUSE** | Pause the running sequence (valves hold position) |
| ⏭ **NEXT STEP** | Force-advance to the next step (skip transition condition) |
| ⏹ **ABORT** | Emergency abort — stops all pumps/mixers, marks sequence as failed |

**Step Details:** Each step shows:
- Step number and operation name
- Description of what is happening
- Transition condition required to advance
- Elapsed time vs. target time
- Valve tags that are opened/closed in this step

**F0 Lethality Badge:** Visible at the top-right. During SIP, this tracks the accumulated F0 value (target ≥ 15.0 min for sterility assurance).

---

### 5.4 Instruments & Valves

**Tab Label:** `INSTRUMENTS & VALVES`

A comprehensive view of all field instrumentation and valve bank state, derived from FDS Sections 2.8.3 and 2.8.4.

**Three Sub-Tabs:**

#### Sensors Tab
Displays all sensors in a card grid:
- **19 Temperature Sensors** (TS01–TS19): 0–150°C
- **8 Pressure Transmitters** (PT01–PT08): -1 to 5 Bar
- **1 Load Cell** (LC03): 0–3800 Kg
- **Level Transmitters** (LT01–LT04): vessel liquid levels
- **1 pH Sensor** (PH01): 0–14 pH
- **1 Conductivity Sensor** (CD01): mS/cm

Each sensor card shows: Tag ID, live value, unit, status indicator (normal/alarm/fault), and signal quality.

#### Valves Tab
Lists all pneumatic valves (PV01–PV208) with:
- Commanded vs. Actual state
- Open/Close toggle buttons (functional only in **MANUAL** mode)
- Manual override indicator
- Associated vessel

#### Equipment Tab
Shows pumps (CFP01, CFP02, CFP03) and mixers (MM01, MM02) with:
- Run/Stop state, VFD Ready status
- Speed setpoint vs. actual RPM
- Trip/fault indicators

**Filtering:** Use the vessel filter dropdown (ALL / MV01 / MV02 / HV01 / HV02) and search bar to narrow results.

---

### 5.5 Alarms & Events

**Tab Label:** `ALARMS & EVENTS`

ISA-18.2 compliant alarm management screen, derived from FDS Section 8.3.

**Two Sub-Tabs:**

#### Live Alarms
- Real-time alarm list sorted newest-first
- Each alarm shows: ID, timestamp, severity, text, equipment tag, state, and corrective action
- Color-coded severity: 🔴 Critical | 🟠 Alarm | 🟡 Warning | 🔵 Info

**Alarm Actions:**

| Button | Action |
|:---|:---|
| **ACK ALL** | Acknowledge all active alarms (changes state from `active` → `acknowledged`) |
| **ACK** (per alarm) | Acknowledge a single alarm |
| **CLEAR** (per alarm) | Remove a cleared alarm from the display |
| **🔊 / 🔇** | Toggle audio alert sounds on/off |

**Filtering:** Filter by severity (Critical / Alarm / Warning / Info) and state (Active / Acknowledged / Cleared).

#### Reference Tab
Displays the complete FDS alarm matrix — the full catalog of all possible alarms defined in FDS Section 8.3, even if they haven't been triggered yet.

---

### 5.6 Trends

**Tab Label:** `TRENDS`

Real-time scrolling trend charts (using Recharts) showing historical data for key process variables:

| Trend | Tags Shown |
|:---|:---|
| Temperature | TS01 (MV01), TS03 (MV01 Drain), TS10 (HV01) |
| Pressure | PT01 (MV01), PT05 (HV01) |
| Level | MV01 Level, MV02 Level, HV01 Level, HV02 Level |
| Weight / F0 | LC03 (Load Cell), Accumulated F0 Lethality |

- Data is sampled every ~500ms and displayed as a rolling window of up to 150 data points
- Use simulation speed `10x` to quickly build up trend history
- Trends continue to update as long as the simulation is running (not paused)

---

### 5.7 Batch Records

**Tab Label:** `BATCH RECORDS`

Displays 21 CFR Part 11 style electronic batch records generated automatically when process sequences complete.

**Each batch record contains:**
- Batch number (auto-generated, e.g., `ST-2026-4837`)
- Cycle number
- Process type (PHT / SIP / CIP / BATCH / PRODUCT_TRANSFER)
- Target vessel
- Start and end timestamps
- Operator name
- Overall result: ✅ PASS or ❌ FAIL
- Step-by-step execution log with timestamps
- Recipe parameter setpoints
- Associated alarms triggered during the batch

> **Note:** Batch records appear only after a sequence runs to completion. Use the demo presets and `10x` speed to generate records quickly.

---

### 5.8 Safety Interlocks

**Tab Label:** `SAFETY INTERLOCKS`

Displays the interlock safety matrix derived from FDS Section 5.

**Key Interlocks:**

| Interlock | Trigger | Action |
|:---|:---|:---|
| **Agitator Level Interlock** | MV01 liquid level < 150L while mixer MM01 is running | Trips MM01 mixer motor, raises critical alarm `ALM004` |
| **Heater Cutoff Interlock** | MV01 level < 200L with heating valve PV19 open, OR MV01 pressure > 3.0 Bar | Closes jacket steam valve PV19, raises overpressure alarm `ALM047` |

Each interlock shows:
- Active/Inactive status (highlighted when tripped)
- Trigger condition description
- Affected equipment list
- Corrective action to take
- Whether it can be reset

---

### 5.9 Calibration & Settings

**Tab Label:** `CALIBRATION & SETTINGS`

Engineering-level configuration screen derived from FDS Section 4.

**Sections:**

1. **5-Step Heating Parameter Profile** (FDS Section 4.1)
   - Configure the temperature ramp profile used during batch heating
   - Each step has: Start Temp, End Temp, Ramp Rate, Hold Time

2. **Sensor Calibration Ranges**
   - View calibration ranges for all analog inputs
   - Temperature sensors: 0–150°C
   - Pressure transmitters: -1 to 5 Bar
   - Load cell: 0–3800 Kg

3. **Simulation Physics Tuning**
   - Adjust fill rates, drain rates, heating/cooling rates

4. **Save Configuration** button (flashes virtual PLC memory update confirmation)

---

## 6. Plant Equipment Overview

### Vessels

| Tag | Name | Capacity | Description |
|:---|:---|:---|:---|
| **MV01** | Manufacturing Vessel | 3000 L | Primary manufacturing vessel — all PHT/SIP/CIP/Batch processes target this vessel |
| **MV02** | Makeup Vessel | 500 L | Volume makeup vessel — starts with 500L pre-prepared solution |
| **HV01** | Holding Vessel 01 | 1500 L | Product holding vessel (receives finished product from MV01) |
| **HV02** | Holding Vessel 02 | 1500 L | Redundant holding vessel |

### Pumps

| Tag | Description |
|:---|:---|
| **CFP01** | Product transfer pump (MV01 → Filters → HV01/HV02) |
| **CFP02** | Filling line pump (HV01 → filling machine) |
| **CFP03** | CIP return pump |

### Mixers / Agitators

| Tag | Description | Vessel |
|:---|:---|:---|
| **MM01** | Manufacturing vessel magnetic mixer | MV01 |
| **MM02** | Makeup vessel mixer | MV02 |

### Key Valve Groups

| Valves | Function |
|:---|:---|
| PV01, PV08 | Nitrogen / Sterile air inlet (pressurization) |
| PV02, PV32 | Sterile vent (depressurization) |
| PV05, PV06, PV07 | Bottom drain / condensate |
| PV10 | WFI (Water for Injection) inlet to MV01 |
| PV14, PV15, PV16 | Pure steam inlet (direct steam for SIP) |
| PV19 | Jacket steam (heating for batch) |
| PV20, PV21 | Jacket chilled water (cooling) |
| PV25, PV26 | Makeup solution transfer from MV02 |
| PV03, PV40, PV41 | Product transfer line (to HV01 or HV02) |
| PV50 | Filling line outlet from HV01 |

---

## 7. Process Sequences — Step-by-Step

### 7.1 PHT (Pressure Hold Test) — 6 Steps

Tests the sealed integrity of MV01 before sterilization.

| Step | Operation | Transition |
|:---|:---|:---|
| 1 | Initial System Pre-Check | All bottom valves confirmed closed |
| 2 | Pressurization via Sterile Air / N₂ to 2.5 Bar | PT01 ≥ 2.5 Bar |
| 3 | Pressure Stabilization Phase | Timer elapsed (30s sim) |
| 4 | Pressure Hold & Leak Rate Measurement | Timer elapsed & pressure drop ≤ 0.05 Bar |
| 5 | Depressurization / Controlled Venting | PT01 ≤ 0.1 Bar |
| 6 | PHT Completion & Verification | Auto complete |

### 7.2 SIP (Steam-In-Place) — 6 Steps

Sterilizes MV01 using saturated pure steam. Accumulates F0 lethality.

| Step | Operation | Transition |
|:---|:---|:---|
| 1 | Pre-Check & Drain Line Purge | Timer (10s) |
| 2 | Pure Steam Injection & Heating Up | TS01 ≥ 121.5°C |
| 3 | Sterilization Hold & F0 Accumulation | Timer elapsed AND F0 ≥ 15.0 min |
| 4 | Steam Bleed & Condensate Evacuation | Timer (15s) |
| 5 | Sterile Air / N₂ Blanket & Cooling | TS01 ≤ 30°C |
| 6 | Sterile State Hold & Ready for Batch | Timer (10s), vessel marked STERILE |

### 7.3 CIP (Clean-In-Place) — 5 Steps

Automated wash cycle for MV01 and associated piping.

### 7.4 Batch Formulation (3000L) — 10 Steps

Full production batch compounding:

| Step | Operation | Transition |
|:---|:---|:---|
| 1 | Batch Parameter Pre-Check | Timer |
| 2 | WFI Charging to 2400L | MV01 level ≥ 2400L |
| 3 | Jacket Heating to 60°C | Temperature ≥ 59.5°C |
| 4 | Ingredient Dosing | Timer |
| 5 | Agitator Mixing | Timer |
| 6 | Makeup Volume to 3000L | MV01 level ≥ 2950L |
| 7 | Cooling Phase | Temperature ≤ 25.5°C |
| 8 | QC Sampling | Timer |
| 9 | Product Transfer to HV01 | MV01 level ≤ 30L |
| 10 | Batch Completion | Timer |

### 7.5 Product Transfer to HV01 — 3 Steps

Transfers finished product from MV01 through filter skid to Holding Vessel 01.

---

## 8. Demo Scenarios (Quick Presets)

Use the **"Load Demo Scenario..."** dropdown in the header for instant demonstrations:

### Scenario 1: Reset / Standby
- All vessels empty, temperature 24°C, pressure 0.02 Bar
- All valves closed, pumps and mixers stopped
- No active alarms
- Useful for starting fresh

### Scenario 2: SIP Active (Sterilization Hold)
- SIP sequence running, currently on **Step 3** (Sterilization Hold)
- MV01: 122.3°C, 1.25 Bar
- F0 accumulated: 12.4 / 15.0 min (watch it climb to 15.0 in real-time)
- At `10x` speed, F0 reaches 15.0 in seconds and the sequence advances through cooling

### Scenario 3: Batch Ready (Compounding)
- Batch sequence active
- MV01: 2400L filled, 58.5°C, agitator MM01 running at 120 RPM
- Watch the mixing, heating, and volume makeup in action

### Scenario 4: Safety Trip (Overpressure)
- MV01 pressure: 3.35 Bar (exceeds 3.0 Bar safety limit)
- Critical alarm `ALM047` fires immediately
- Heater cutoff interlock activates
- Navigate to Alarms screen to see and acknowledge the alarm
- Navigate to Safety Interlocks screen to see the active trip

---

## 9. Simulation Controls

### Speed Control
The simulation runs at a fixed 100ms real-time tick (matching a PLC OB35 cyclic interrupt). The speed multiplier scales the simulated time per tick:

| Speed | Effective Rate | Best For |
|:---|:---|:---|
| `1x` | Real-time | Observing valve transit, pump ramp-up |
| `2x` | 2× faster | General operation |
| `5x` | 5× faster | Watching batch fill and heating |
| `10x` | 10× faster | Fast-forwarding SIP hold, CIP cycles, cooling phases |

### Pause/Resume
- Click the ▶/⏸ button in the header
- When paused: all physics, process sequences, and alarms freeze
- Sensor values and trend charts hold their last value

### Physics Simulated

| Parameter | Behavior |
|:---|:---|
| **Vessel Level** | Increases with WFI inflow (PV10 open), decreases with drain (PV05) or transfer (CFP01 + PV03) |
| **Temperature** | Rises with direct steam (PV14/PV15, up to 123.5°C) or jacket steam (PV19, up to 60°C); drops with chilled water (PV20/PV21) or ambient dissipation |
| **Pressure** | Rises with N₂/air injection (PV01/PV08) or steam; drops with venting (PV02/PV32) or natural decay |
| **Weight** | Tracks MV01 level × 1.0 kg/L + 120 kg tare |
| **pH** | Approaches 7.20 during mixing |
| **Conductivity** | Oscillates around 1.05 mS/cm during mixing |
| **VFD Ramp** | Pumps and mixers ramp speed gradually (not instant start/stop) |
| **Sensor Noise** | All analog readings have realistic measurement jitter |

---

## 10. Alarm & Interlock System

### Key Alarms (FDS Section 8.3)

| Alarm ID | Trigger | Severity | Equipment |
|:---|:---|:---|:---|
| `ALM001` | MFG Area Emergency Stop pressed | Critical | E-Stop |
| `ALM002` | Holding Area Emergency Stop pressed | Critical | E-Stop |
| `ALM004` | Mixer motor trip (level < 150L) | Critical | MM01 |
| `ALM018` | Main Panel Emergency Stop | Critical | E-Stop |
| `ALM047` | PT01 overpressure > 3.0 Bar | Critical | PT01 |
| `ALM055` | TS01 over-temperature > 135°C | Critical | TS01 |

### Alarm Lifecycle (ISA-18.2)

```
  ACTIVE  ──[Operator ACK]──▶  ACKNOWLEDGED  ──[Condition Clears]──▶  CLEARED
    │                                                                      │
    └──────── Flashing alarm banner, audio alert ──────────────────────────┘
```

### Safety Interlocks

| ID | Condition | Action |
|:---|:---|:---|
| `INT_AGITATOR_LEVEL` | MV01 level < 150L + MM01 running | Trips MM01, raises ALM004 |
| `INT_HEATER_CUTOFF` | MV01 level < 200L + PV19 open, OR pressure > 3.0 Bar | Closes PV19, raises ALM047 |

---

## 11. Walkthrough: Running a Full Batch

Here is a recommended sequence for a complete demonstration from startup to finished product:

### Step 1 — Reset Plant
1. Select **"Reset / Standby Initial State"** from the demo dropdown
2. Verify on P&ID Mimic: all vessels empty, all valves closed

### Step 2 — Run PHT (Pressure Hold Test)
1. Go to **SEQUENCES** tab
2. Select **"PHT - MV01 (3000L) + Cartridge Filter"**
3. Click **▶ START SEQUENCE**
4. Watch the 6 steps: pressurize → stabilize → hold → depressurize → pass
5. Set speed to `5x` to fast-forward

### Step 3 — Run SIP (Sterilization)
1. Select **"SIP - MV01 (3000L) with Makeup Vessel"**
2. Click **▶ START SEQUENCE**
3. Watch temperature climb to 121.5°C on Step 2
4. On Step 3, observe F0 lethality accumulating in the badge
5. Set speed to `10x` to fast-forward the hold phase
6. After F0 ≥ 15.0 min and hold timer elapses, sequence advances to cooling
7. Vessel is marked **STERILE** after completion

### Step 4 — Run Batch Formulation
1. Select **"Batch Formulation - 3000L Sterile Solution"**
2. Click **▶ START SEQUENCE**
3. Watch WFI charging fill MV01 to 2400L
4. Observe jacket heating to 60°C
5. See ingredient dosing and agitator mixing
6. Volume makeup brings MV01 to ~3000L
7. Cooling phase brings temperature back to 25°C
8. Product transfer to HV01 via CFP01

### Step 5 — Check Batch Record
1. Go to **BATCH RECORDS** tab
2. View the completed batch report with all parameters and results

### Step 6 — View Trends
1. Go to **TRENDS** tab
2. Observe the historical temperature, pressure, and level curves from the entire run

---

## 12. NPM Scripts Reference

| Command | Purpose |
|:---|:---|
| `npm run dev` | Start Vite dev server with Hot Module Replacement |
| `npm run build` | Compile TypeScript and build optimized production bundle to `dist/` |
| `npm run preview` | Serve and preview the production build locally |
| `npm run lint` | Run oxlint for static code analysis |

---

## 13. Tech Stack

| Technology | Purpose |
|:---|:---|
| **React 19** | UI component framework |
| **TypeScript** | Type-safe development |
| **Vite 8** | Build tool and dev server |
| **Zustand** | Global state management (bridges simulation engine ↔ React UI) |
| **Three.js + React Three Fiber + Drei** | 3D digital twin rendering |
| **Recharts** | Real-time trend charts |
| **Lucide React** | Icon library |
| **React Router DOM** | Navigation (available for future routing) |

---

## 14. Project Structure

```
scada-app/
├── index.html                          # Entry point
├── package.json                        # Dependencies & scripts
├── vite.config.ts                      # Vite configuration
├── tsconfig.json                       # TypeScript config
│
├── src/
│   ├── main.tsx                        # React DOM entry
│   ├── App.tsx                         # Main container & 100ms tick dispatcher
│   ├── App.css                         # App-level styles
│   ├── index.css                       # Global SCADA design system (CSS variables)
│   │
│   ├── types/
│   │   └── index.ts                    # All TypeScript interfaces & types
│   │
│   ├── store/
│   │   └── useScadaStore.ts            # Zustand store (state bridge)
│   │
│   ├── simulation/
│   │   ├── simulationEngine.ts         # Core physics & automation engine (892 lines)
│   │   ├── plantConfig.ts              # Vessel, sensor, valve, pump, interlock configs
│   │   └── processSequences.ts         # PHT, SIP, CIP, Batch, Transfer step definitions
│   │
│   ├── utils/
│   │   └── soundEffects.ts             # Audio feedback (click, warning, critical alarm)
│   │
│   └── components/
│       ├── layout/
│       │   ├── Header.tsx              # Top control bar
│       │   ├── Navigation.tsx          # Tab bar (9 screens)
│       │   ├── AlarmBanner.tsx          # Flashing alarm strip
│       │   └── Footer.tsx              # Status bar & PLC telemetry
│       │
│       ├── mimic/
│       │   ├── PidMimicScreen.tsx       # Interactive P&ID diagram
│       │   └── EquipmentDetailModal.tsx # Equipment detail popup
│       │
│       ├── digitalTwin3D/
│       │   └── Plant3DView.tsx          # Three.js 3D plant view
│       │
│       ├── process/
│       │   └── ProcessControlScreen.tsx # Sequence automation control
│       │
│       ├── instrumentation/
│       │   └── InstrumentationScreen.tsx # Sensors & valve bank
│       │
│       ├── alarms/
│       │   └── AlarmsScreen.tsx         # Alarm management (ISA-18.2)
│       │
│       ├── trends/
│       │   └── TrendsScreen.tsx         # Real-time trend charts
│       │
│       ├── reports/
│       │   └── BatchReportsScreen.tsx   # Electronic batch records
│       │
│       ├── interlocks/
│       │   └── InterlocksScreen.tsx     # Safety interlock matrix
│       │
│       └── engineering/
│           └── EngineeringSettingsScreen.tsx # Calibration & settings
│
└── dist/                               # Production build output
```

---

## Footer Information

- **FDS Reference:** SES_FDS_Sterile_R03
- **PLC Target:** Siemens S7-1500F (simulated)
- **Fieldbus:** PROFINET (simulated 100 Mbps)
- **Valve Banks:** V1/V2 Pneumatic (simulated)
- **Simulation Tick:** 100ms fixed interval (mirrors PLC OB35 cyclic interrupt)

> ⚠️ **Disclaimer:** This is an educational simulation / digital twin for academic purposes. It is not connected to real industrial equipment. All process data is simulated.
