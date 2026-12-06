# SCADA Digital Twin — 3000 L Fully Automatic Sterile Manufacturing Plant

> **Stericon Pharma Pvt. Ltd. / Sadhana Verfahren Sistemas Pvt. Ltd.**
> Based on FDS: `SES_FDS_Sterile_R03` | PLC Target: Siemens S7-1500F (Simulated 100 ms Cyclic Tick)
>
> **Live App:** https://scada-digital-twin-3000l.vercel.app
> **GitHub Repository:** https://github.com/Pranav77722/scada-digital-twin-3000l

A real-time, browser-based **SCADA Digital Twin** of a **3000 L Sterile Injectable Pharmaceutical Manufacturing Plant**. Every vessel, sanitary diaphragm valve, centrifugal pump, agitator motor, `0.45 µm` / `0.22 µm` cartridge filter, pressure loop, steam sterilization ($F_0$ lethality), alarm, safety interlock, and batch record runs client-side with a fixed **100 ms** physics loop mirroring a PLC cyclic interrupt (`OB35`).

Whether you are a **first-time user** learning how a sterile pharma skid works or demonstrating automated sequences for engineering review, this guide explains **every equipment tag, pressure behavior, valve ON/OFF rule, and step-by-step operation**.

---

## Table of Contents

1. [How to Launch (Live or Local)](#1-how-to-launch-live-or-local)
2. [Plant Overview — How the Entire Plant Works (For Beginners)](#2-plant-overview--how-the-entire-plant-works-for-beginners)
3. [How Pressure, Temperature, Flow & Sterility Work](#3-how-pressure-temperature-flow--sterility-work)
4. [Complete Equipment & Valve Reference (What Every Control Turns ON/OFF)](#4-complete-equipment--valve-reference-what-every-control-turns-onoff)
5. [Step-by-Step Guide for New Users (Manual Operation)](#5-step-by-step-guide-for-new-users-manual-operation)
6. [Automated Process Sequences (AUTO Mode — Step-by-Step)](#6-automated-process-sequences-auto-mode--step-by-step)
7. [Demo Scenarios (Instant 1-Click Presets)](#7-demo-scenarios-instant-1-click-presets)
8. [Using the P&ID Mimic & 3D Digital Twin Controls](#8-using-the-pid-mimic--3d-digital-twin-controls)
9. [All 9 HMI Screens Explained](#9-all-9-hmi-screens-explained)
10. [Safety Interlocks, Deadhead Protection & Alarms](#10-safety-interlocks-deadhead-protection--alarms)
11. [Tech Stack, NPM Scripts & Project Structure](#11-tech-stack-npm-scripts--project-structure)

---

## 1. How to Launch (Live or Local)

### Option 1 — Open Online (No Setup Needed)
Open **https://scada-digital-twin-3000l.vercel.app** in any modern browser. The simulation starts running automatically at `1x` speed in `AUTO` mode.

### Option 2 — Run Locally
```bash
git clone https://github.com/Pranav77722/scada-digital-twin-3000l.git
cd scada-digital-twin-3000l
npm install
npm run dev
```
Open the printed `http://localhost:5173/` URL.

---

## 2. Plant Overview — How the Entire Plant Works (For Beginners)

Think of the plant as **4 stainless-steel tanks**, **2 pumps**, **2 agitator mixers**, and **2 membrane filters** connected in sequence from left to right:

```
  [WFI Water] ──(PV10)──▶ [ MV01: 3000L Main Vessel ] ◀──(PV25)── [ MV02: 500L Makeup Vessel ]
  [Pure Steam]──(PV14)──▶       (Heats / Cools / Mixes)
  [N2 / Air]  ──(PV01/08)▶              │
                                      (PV03)
                                        ▼
                                 [ Pump CFP01 ] ──(PV18 CIP Spray Return back to MV01)
                                        │
                                      (PV30)
                                        ▼
                            [ Filter F01 (0.45 µm) ] ──(PV38 Drain)
                                        │
                                      (PV31)
                                        ▼
                            [ Filter F02 (0.22 µm) ] ──(PV39 Drain)
                                        │
                          ┌───────────(PV40 / PV41)───────────┐
                          ▼                                   ▼
                 [ HV01: 1500L Tank ]                [ HV02: 1500L Tank ]
                          │                                   │
                        (PV50)                              (PV51)
                          └───────────────┬───────────────────┘
                                          ▼
                                   [ Pump CFP02 ] ──(PV52)──▶ [ Sterile Filling Line ]
```

### What happens in a real sterile batch from start to finish?
1. **Clean (`CIP`)**: Wash `MV01` and flush residue using WFI water, hot cleaning recirculation (`CFP01` + `PV18`), and drain (`PV05`).
2. **Leak Test (`PHT`)**: Close all bottom valves and pressurize `MV01` + filters with sterile air/N₂ (`PV01` + `PV08`) to `2.5 Bar` to confirm there are zero leaks.
3. **Sterilize (`SIP`)**: Inject `> 121.5 °C` pure steam (`PV14`, `PV15`, `PV35`) to kill all microbes until cumulative lethality **$F_0 \ge 15.0\text{ min}$**, then cool under a positive **Sterile Nitrogen ($N_2$) blanket (`0.5 Bar`)**.
4. **Manufacture Batch (`BATCH`)**: Charge `2400 L` WFI (`PV10`), heat to `60 °C` via jacket steam (`PV19`), mix active ingredients with agitator `MM01`, add `500 L` makeup solution from `MV02` (`PV25`), cool to `25 °C` (`PV20`), and verify pH (`6.8–7.4`) & conductivity.
5. **Sterile Filtration & Holding**: Pump solution with `CFP01` through the `0.45 µm` prefilter (`F01`) and `0.22 µm` sterilizing filter (`F02`) into sterile holding tanks `HV01` and `HV02`.
6. **Aseptic Filling Transfer**: Pump finished sterile product from `HV01`/`HV02` using `CFP02` (`PV50`/`PV51` + `PV52`) to the sterile filling line.

---

## 3. How Pressure, Temperature, Flow & Sterility Work

### 3.1 How Pressure Works in This Simulation
Every vessel and filter pressure responds realistically to valves, steam, and pumps:

| Pressure Source / Sink | Valve / Control | Target Pressure & Rate | Why It Happens |
| :--- | :--- | :--- | :--- |
| **High-Pressure Air / N₂ Test (`PV01`)** | Open `PV01` | Builds `MV01` (`PT01`) toward **`2.60 Bar`** (`+0.18 Bar/s`) | Used during **PHT (Pressure Hold Test)** to test tanks and seals at `2.5 Bar` for leaks |
| **Sterile N₂ Blanket (`PV08`, `PV95`, `PV135`)** | Open `PV08` (`MV01`), `PV95` (`HV01`), `PV135` (`HV02`), or turn **STERILE MODE: ON** | Maintains **`0.50–0.65 Bar`** positive pressure on sterilized vessels | Keeps pressure slightly above atmospheric so unsterile room air can **never** leak into a sterile tank |
| **Direct Steam SIP (`PV14`, `PV15`)** | Open `PV14` or `PV15` while `TS01 >= 100 °C` | Saturated steam builds pressure toward **`1.25 Bar`** (`+0.09 Bar/s`) | Saturated steam at `121.5–123.5 °C` naturally creates `~1.25 Bar` gauge pressure |
| **Venting & Draining (`PV02`, `PV32`, `PV05`, `PV94`, `PV100`, `PV136`, `PV139`)** | Open any vent or bottom drain on a vessel | Drops vessel pressure down to **`0.01–0.02 Bar`** (`-0.20 to -0.25 Bar/s`) | Relieves pressure safely through sterile vent filters or drains |
| **Natural Leak Decay** | All vents/drains closed while pressurized | Tiny decay (`-0.0003 Bar/s`) | Simulates realistic static seal retention during PHT hold |
| **Filter Operating Differential Pressure ($\Delta P$)** | `CFP01` pumping through `F01` / `F02` | `PT03` / `PT04` inlet `~1.89–2.4 Bar`, outlet `1.75 Bar`, $\Delta P \approx 0.14\text{–}0.80\text{ Bar}$ | Pressure drop across membrane; rises as filter flow or cartridge fouling increases |
| **Pump Deadhead Pressure Spike** | `CFP01` running + `PV03` open, while `PV30` (or `PV31`/`PV40`/`PV41`) is closed | `PT03` spikes to **`2.65 Bar`** (or `F01`/`F02` pressurizes to **`2.45 Bar`**) with `0 L/s` flow | Warns you (`ALM020`) that pump discharge is blocked against a closed valve! |
| **Overpressure Safety Trip** | `PT01 > 3.0 Bar` | Automatically closes `PV19` and `PV14` and triggers **`ALM047`** (`IL008`) | Protects the 3000 L vessel from over-pressurization |

---

### 3.2 How Liquid Flow Works (Strict Valve-Gating Rule)
**Liquid NEVER teleports across closed valves.** Every pipe segment flows **only** when every required valve along that path is **`OPEN` (green)** and the pump (if required) is **`RUNNING`**:

| Flow Route | Required Valve(s) OPEN | Required Pump | Flow Rate & Behavior |
| :--- | :--- | :--- | :--- |
| **WFI → `MV01`** | `PV10` | *(Header pressure)* | Fills `MV01` at **`~37.5 L/s`** (stops at `3000 L`) |
| **WFI → `MV02`** | `PV24` | *(Header pressure)* | Fills `MV02` at **`15 L/s`** (stops at `500 L`) |
| **`MV02` → `MV01` Makeup** | `PV25` | *(Gravity / transfer)* | Transfers **`25 L/s`** from `MV02` into `MV01` (mass conserved) |
| **`MV01` Drain** | `PV05` | *(Gravity)* | Drains `MV01` at **`20 L/s`** |
| **`MV02` Drain** | `PV28` | *(Gravity)* | Drains `MV02` at **`15 L/s`** |
| **CIP Spray Loop (`MV01 → MV01`)** | `PV03` + `PV18` (or `PV16`) | `CFP01` (`> 200 RPM`) | Recirculates **`~28 L/s`** through spray ball; lowers conductivity `CS01` |
| **Filtration to `HV01` only** | `PV03` + `PV30` + `PV31` + **`PV40`** | `CFP01` (`> 200 RPM`) | Flows through `F01` & `F02` at **`~35 L/s`** into `HV01` only (`HV02` stays untouched) |
| **Filtration to `HV02` only** | `PV03` + `PV30` + `PV31` + **`PV41`** | `CFP01` (`> 200 RPM`) | Flows through `F01` & `F02` at **`~35 L/s`** into `HV02` only (`HV01` stays untouched) |
| **Split Filtration (`HV01` & `HV02`)** | `PV03` + `PV30` + `PV31` + **`PV40` + `PV41`** | `CFP01` (`> 200 RPM`) | Splits flow **50/50** into `HV01` and `HV02` (redirects if one fills to `1500 L`) |
| **Filter-1 Sample / Flush Drain** | `PV03` + `PV30` + `PV38` | `CFP01` (`> 200 RPM`) | Flushes `F01` and reduces fouling `%` |
| **Filter-2 Sample / Flush Drain** | `PV03` + `PV30` + `PV31` + `PV39` | `CFP01` (`> 200 RPM`) | Flushes `F01` & `F02` and reduces fouling `%` |
| **`HV01` / `HV02` → Filling Line** | (`PV50` and/or `PV51`) + **`PV52`** | `CFP02` (`> 200 RPM`) | Pumped delivery at **`~20 L/s`** to aseptic filling line (accumulates `fillingTotalL`) |
| **`HV01` / `HV02` Drains** | `PV100` (`HV01`), `PV139` (`HV02`) | *(Gravity)* | Drains holding vessel at **`15 L/s`** |

---

### 3.3 How Temperature & Sterilization ($F_0$) Work
- **Direct Pure Steam (`PV14` or `PV15` OPEN)**: Heats `MV01` rapidly (`+2.2 °C/s`) up to **`123.5 °C`** for SIP sterilization.
- **Filter Skid Steam (`PV35` OPEN, or `PV14` + `PV30` + `PV31` OPEN)**: Heats `F01` & `F02` (`+2.6 °C/s`) up to **`123.0 °C`**; once filters reach **`>= 121.0 °C`**, `F01` and `F02` are marked **`STERILE`**.
- **Jacket Heating Steam (`PV19` OPEN)**: Gently heats `MV01` (`+0.9 °C/s`) up to **`60.0 °C`** during batch formulation (or **`66.0 °C`** during CIP). *Interlock: `PV19` automatically shuts off if `MV01` level `< 200 L` (dry heating protection) or pressure `> 3.0 Bar`.*
- **Chilled Water Cooling (`PV20` or `PV21` OPEN)**: Cools `MV01` (`-1.0 °C/s`) down toward **`24.0 °C`**.
- **Cumulative $F_0$ Lethality**: Whenever `MV01` is `>= 100 °C`, $F_0$ accumulates automatically (`10^((T - 121.1)/10)` scaled to sim speed). Once **`F0 >= 15.0 min`**, `MV01` is marked **`✓ STERILE`**.

---

### 3.4 How Sterile Mode (`STERILE: ON/OFF`) Works
Located in the **Top Header**, **P&ID Mimic**, and **3D Digital Twin**:
- **`STERILE: ON`**:
  1. Automatically keeps a **`0.50 Bar`** sterile positive-pressure $N_2$ blanket on any sterilized vessel (`MV01`, `HV01`, `HV02`) whose vent/drain valves are closed.
  2. Monitors the sterile barrier during liquid transfer: if you attempt to filter/transfer through an **unsterilized** filter (`F01`/`F02`) or into an **unsterilized** holding vessel (`HV01`/`HV02`), it raises warning **`ALM019`** (`STERILE BARRIER WARNING`).
- **`STERILIZE ALL` Button**:
  - Instantly validates SIP sterility (`isSterilized = true`, `F0 >= 18.5 min`, integrity passed) across `MV01`, `MV02`, `F01`, `F02`, `HV01`, `HV02`, activates `STERILE: ON`, and establishes `0.52 Bar` positive $N_2$ blankets so you can immediately run sterile manual transfers without waiting for a full thermal SIP cycle.

---

## 4. Complete Equipment & Valve Reference (What Every Control Turns ON/OFF)

### 4.1 Header Controls (Top Bar)
| Control | Options / States | What It Does |
| :--- | :--- | :--- |
| **`AUTO` / `MANUAL`** | `AUTO` (Green) / `MANUAL` (Amber) | **`AUTO`**: Sequences control all valves/pumps/mixers automatically (switching back to `AUTO` clears manual valve overrides). **`MANUAL`**: You directly open/close valves and start/stop pumps, mixers, and filter operations. |
| **`STERILE: ON / OFF`** | `ON` (Green) / `OFF` (Gray) | Turns Sterile Mode positive N₂ blanket maintenance and sterile barrier checking ON or OFF. |
| **`STERILIZE ALL`** | Button (P&ID / 3D bar) | Marks all 4 vessels & both filters as SIP-sterilized, turns Sterile Mode ON, and applies `0.5 Bar` $N_2$ blankets. |
| **▶ / ⏸ Play/Pause** | Green (Running) / Red (Paused) | Starts or freezes the 100 ms physics simulation tick. (Starts running automatically on load.) |
| **`1x` `2x` `5x` `10x`** | Speed Multipliers | Accelerates simulation time up to `10×` (great for speeding up SIP holds, filling, and cooling). |
| **`Load Demo Scenario...`** | Dropdown (5 presets) | Instantly loads Standby, Sterile Filtration Flow, SIP Hold, Batch Compounding, or Overpressure Trip. |
| **`ALARMS`** | Badge with active count | Jumps straight to the ISA-18.2 Alarms & Events log. |
| **`E-STOP`** | Red Pushbutton (`I1.0`) | **Click ON**: Immediately trips all pumps & mixers OFF, closes steam/feed valves (`PV14`, `PV15`, `PV16`, `PV19`, `PV10`), turns lamps red, sounds hooter. **Click OFF**: Releases E-Stop. |

### 4.2 Complete Sanitary Valve Map (`ON = OPEN`, `OFF = CLOSED`)
| Valve Tag | Location / Line | When **OPEN (Green)** | When **CLOSED (Gray)** |
| :--- | :--- | :--- | :--- |
| **`PV01`** | `MV01` Sterile Air/N₂ Pressurization | Pressurizes `MV01` up to `2.6 Bar` (used for PHT leak test) | Seals `2.6 Bar` high-pressure air inlet |
| **`PV08`** | `MV01` Sterile N₂ Blanket | Applies `0.5–0.65 Bar` sterile N₂ blanket to `MV01` | Isolates `MV01` blanket feed |
| **`PV02` / `PV32`** | `MV01` / `MV02` Sterile Vents | Vents vessel pressure back down to `0.02 Bar` | Holds pressure inside vessel |
| **`PV10`** | `MV01` WFI Supply | Fills `MV01` with WFI water (`~37.5 L/s`) | Stops WFI water into `MV01` |
| **`PV24`** | `MV02` WFI Supply | Fills `MV02` with WFI water (`15 L/s`) | Stops WFI water into `MV02` |
| **`PV25` (`PV26`, `PV27`)** | `MV02` → `MV01` Transfer | Transfers `MV02` makeup solution into `MV01` (`25 L/s`) | Keeps `MV02` isolated from `MV01` |
| **`PV14` / `PV15` / `PV16`** | `MV01` Direct Pure Steam | Injects saturated steam directly into `MV01` up to `123.5 °C` (`SIP`) | Stops direct steam injection |
| **`PV19`** | `MV01` Heating Jacket Steam | Heats `MV01` jacket to `60 °C` (Batch) or `66 °C` (CIP) | Stops jacket heating |
| **`PV20` / `PV21`** | `MV01` Jacket Chilled Water | Cools `MV01` down to `24 °C` | Stops chilled water cooling |
| **`PV05` (`PV06`, `PV07`, `PV12`)** | `MV01` Bottom Drain / Condensate | Drains `MV01` liquid (`20 L/s`) & vents steam condensate | Seals bottom of `MV01` |
| **`PV28`** | `MV02` Bottom Drain | Drains `MV02` liquid (`15 L/s`) | Seals bottom of `MV02` |
| **`PV03`** | `MV01` Product Outlet → `CFP01` | Lets `CFP01` draw liquid out of `MV01` | Blocks `MV01` suction to `CFP01` |
| **`PV18`** | `CFP01` → `MV01` CIP Return | Loops `CFP01` output back to `MV01` spray ball (`CIP` cleaning) | Disables CIP recirculation |
| **`PV35`** | Filter Skid Pure Steam SIP | Feeds `123 °C` pure steam to `F01` & `F02` for sterilization | Isolates steam from filters |
| **`PV30`** | Filter-1 (`F01`, `0.45 µm`) Inlet | Allows liquid from `CFP01` into `F01` | Blocks flow at `F01` (causes `PT03` deadhead if `CFP01` runs) |
| **`PV31`** | Filter-2 (`F02`, `0.22 µm`) Inlet | Allows filtered liquid from `F01` into `F02` | Stops liquid between `F01` and `F02` |
| **`PV38` / `PV39`** | `F01` / `F02` Sample & Flush Drains | Drains/flushes filters and lowers cartridge fouling `%` | Seals filter drains |
| **`PV40`** | Holding Vessel `HV01` Feed Inlet | Feeds `F02` sterile filtrate into `HV01` | Blocks flow into `HV01` |
| **`PV41`** | Holding Vessel `HV02` Feed Inlet | Feeds `F02` sterile filtrate into `HV02` | Blocks flow into `HV02` |
| **`PV95` / `PV135`** | `HV01` / `HV02` Sterile N₂ Blankets | Maintains `0.52 Bar` positive sterile N₂ blanket on `HV01`/`HV02` | Isolates holding tank N₂ |
| **`PV94` / `PV136`** | `HV01` / `HV02` Sterile Vents | Depressurizes `HV01` / `HV02` to atmospheric | Holds blanket pressure |
| **`PV100` / `PV139`** | `HV01` / `HV02` Bottom Drains | Drains `HV01` / `HV02` (`15 L/s`) | Seals holding tank drains |
| **`PV50`** | `HV01` Product Outlet → `CFP02` | Lets `CFP02` draw sterile product from `HV01` | Isolates `HV01` outlet |
| **`PV51`** | `HV02` Product Outlet → `CFP02` | Lets `CFP02` draw sterile product from `HV02` | Isolates `HV02` outlet |
| **`PV52`** | Filling Line Supply Isolation | Allows `CFP02` to deliver sterile solution to Filling Line | Blocks Filling Line discharge |

### 4.3 Pumps, Mixers & Filters (How to Control Them)
- **Mixers (`MM01` on `MV01`, `MM02` on `MV02`)**:
  - Click the motor icon at the top of `MV01` or `MV02` (in 2D P&ID or 3D view) or open from `INSTRUMENTS & VALVES` → `PUMPS, MIXERS & FILTERS`.
  - In **`MANUAL`** mode: adjust RPM slider (`30–350 RPM`) and click **`START AGITATOR`** / **`STOP AGITATOR`**.
  - **Safety Rule**: Vessel must have **`>= 150 L`** of liquid; otherwise `ALM004` warns/trips the motor to prevent dry-running damage!
- **Pumps (`CFP01`, `CFP02`, `CFP03`)**:
  - Click the pump circle (2D P&ID) or 3D pump body.
  - In **`MANUAL`** mode: adjust VFD speed (`600–2800 RPM`) and click **`START PUMP`** / **`STOP PUMP`**.
- **Filters (`F01 0.45 µm`, `F02 0.22 µm`)**:
  - Click `F01` or `F02` in either 2D P&ID or 3D Digital Twin to open the **Filter Faceplate**:
    - View live flow (`L/s`), differential pressure (`ΔP`), inlet/outlet pressure, temperature, fouling `%`, sterility, and integrity status.
    - In **`MANUAL`** mode: click **`FLUSH / CLEAN FILTER`** (clears fouling back to `1%`) or **`STERILIZE & TEST`** (runs integrity check & marks sterile).

---

## 5. Step-by-Step Guide for New Users (Manual Operation)

Follow these exact clicks on the **P&ID MIMIC** (or **3D DIGITAL TWIN**) to run the whole plant manually:

### Exercise 1 — Fill `MV01`, Mix & Transfer Makeup from `MV02`
1. Click **`MANUAL`** in the top header (or P&ID toolbar).
2. Click valve **`PV10`** (cyan WFI header at top-left of `MV01`) → it turns **green (`OPEN`)**, water streams into `MV01`, and `MV01` level rises. Wait until `MV01` reaches `~1000 L` (or `2400 L`), then click **`PV10`** again to close it.
3. Click **`MM01`** (top motor box of `MV01`) → click **`START AGITATOR`** → close the popup and watch the impeller spin inside `MV01`.
4. Click valve **`PV25`** (pipe at the bottom between `MV02` and `MV01`) → watch the `500 L` green makeup solution transfer from `MV02` into `MV01`. Click **`PV25`** again to close.

### Exercise 2 — Heat, Sterilize (SIP) & Establish Sterile Mode
1. Click **`PV14`** (orange Pure Steam line) → `MV01` temperature (`TS01`) climbs to `123 °C`, pressure (`PT01`) rises to `~1.25 Bar`, and **$F_0$ Lethality** in the footer rises.
2. Click **`PV35`** (steam branch to filters) → `F01` & `F02` heat up to `> 121 °C` and become **`✓ STERILE`**.
3. Close **`PV14`** and **`PV35`**, then open **`PV20`** (chilled water jacket) to cool `MV01` down to `25 °C`, then close **`PV20`**.
4. Click **`STERILE MODE: OFF`** → **`ON`** (or click **`STERILIZE ALL`** anytime to immediately sterilize all vessels & filters with `0.5 Bar` N₂ blankets).

### Exercise 3 — Sterile Filtration (`MV01 → F01 → F02 → HV01 / HV02`)
1. Make sure `MV01` has liquid (from Exercise 1).
2. Open the route by clicking **`PV03`**, **`PV30`**, **`PV31`**, and **`PV40`** (also click **`PV41`** if you want to fill both `HV01` and `HV02` together).
3. Click **`CFP01`** → click **`START PUMP`** → close popup.
4. Watch liquid stream out of `MV01` through `CFP01` → `F01` → `F02` → `HV01` (and `HV02`).
5. **Try closing `PV30`** while `CFP01` is running to observe safety behavior: downstream flow stops immediately, `PT03` spikes to `2.65 Bar`, `BLOCKED @ PV30` displays on the P&ID, and warning `ALM020` triggers! Re-open `PV30` to resume flow.

### Exercise 4 — Transfer to Sterile Filling Line (`HV01 → CFP02 → Filling Line`)
1. With liquid inside `HV01`, click **`PV50`** and **`PV52`** to open them.
2. Click **`CFP02`** → click **`START PUMP`**.
3. Watch filtered sterile product flow from `HV01` through `CFP02` into **`TO FILLING LINE`** with total delivered litres counting up.

---

## 6. Automated Process Sequences (`AUTO` Mode — Step-by-Step)

Go to the **`SEQUENCES`** tab and click **`▶ START SEQUENCE`** (switching to `AUTO` automatically clears manual valve overrides and runs the sequence). Tip: set speed to **`5x`** or **`10x`** in the header to watch long cycles finish quickly.

### 6.1 PHT — Pressure Hold Test (`SEQ_PHT_MV01`, 6 Steps)
Verifies `MV01` and cartridge filter housing integrity before sterilization:
| Step | Operation | Valves Opened / Closed | Transition Condition |
| :--- | :--- | :--- | :--- |
| 1 | Initial System Pre-Check | Closes `PV01, PV02, PV03, PV05, PV10, PV12` | `6s` elapsed |
| 2 | Pressurization via Sterile Air / N₂ | Opens `PV01, PV08, PV30, PV31` | `PT01 >= 2.45 Bar` |
| 3 | Pressure Stabilization Phase | Closes `PV01, PV08` | `30s` elapsed |
| 4 | Pressure Hold & Leak Rate Check | Holds sealed; validates `F01`/`F02` integrity | `60s` elapsed |
| 5 | Depressurization / Venting | Opens `PV02, PV32` | `PT01 <= 0.1 Bar` |
| 6 | Completion & Verification | Closes `PV02, PV32` | `5s` elapsed |

### 6.2 SIP — Steam-in-Place (`SEQ_SIP_MV01`, 6 Steps)
Sterilizes `MV01`, lines, and filter skid to `SAL 10⁻⁶` and enables Sterile Mode:
| Step | Operation | Valves Opened / Closed | Transition Condition |
| :--- | :--- | :--- | :--- |
| 1 | Pre-Check & Drain Line Purge | Opens `PV05, PV06, PV07, PV12`; closes feeds | `10s` elapsed |
| 2 | Pure Steam Injection & Heat Up | Opens `PV14, PV15, PV16, PV35, PV05, PV06` | `TS01 >= 121.5 °C` |
| 3 | Sterilization Hold & $F_0$ Accumulation | Holds `PV14, PV15, PV35, PV05` | `90s` hold AND `F0 >= 15.0 min` |
| 4 | Steam Bleed & Condensate Purge | Closes steam (`PV14, PV15, PV16, PV35`); opens traps | `15s` elapsed |
| 5 | Sterile N₂ Blanket & Cooling | Opens `PV08, PV20, PV21, PV95, PV135`; closes drains | `TS01 <= 30.5 °C` |
| 6 | Sterile State Hold | Keeps `PV08, PV95, PV135` open; marks all **`STERILE`** | `10s` elapsed → `sterileMode = true` |

### 6.3 CIP — Clean-in-Place (`SEQ_CIP_MV01`, 5 Steps)
Washes `MV01`, spray ball piping, and cleans filter fouling:
| Step | Operation | Active Valves / Drives | Transition Condition |
| :--- | :--- | :--- | :--- |
| 1 | Pre-Rinse with WFI | Opens `PV10, PV03` | `MV01 >= 400 L` (or `20s`) |
| 2 | Alkaline Wash Recirculation | Closes `PV10`; opens `PV03, PV18, PV19`; runs `CFP01` + `MM01` | `Temp >= 64 °C` & `35s` |
| 3 | Intermediate Drain | Stops `CFP01`/`MM01`; opens `PV05`; closes `PV18, PV19, PV03` | `MV01 <= 20 L` (or `25s`) |
| 4 | Final WFI Rinse & Conductivity Check | Opens `PV10, PV05` | `CS01 <= 1.3 uS/cm` & `10s` |
| 5 | Air Blow & Drying | Closes `PV10`; opens `PV08, PV05` | `20s` elapsed |

### 6.4 Batch Formulation — 3000 L (`SEQ_BATCH_3000L`, 10 Steps)
Full sterile manufacturing cycle from WFI charging to `HV01`/`HV02` filtration:
| Step | Operation | Active Valves / Drives | Transition Condition |
| :--- | :--- | :--- | :--- |
| 1 | Pre-Sterile Verification & N₂ Inerting | Opens `PV08, PV02`; closes drains | `10s` elapsed |
| 2 | WFI Water Charging (`2400 L`) | Opens `PV10`; closes `PV02` | `MV01 >= 2400 L` |
| 3 | 5-Step Temperature Ramp to `60 °C` | Opens jacket steam `PV19` | `TS01 >= 59.5 °C` |
| 4 | Agitator Start & Material Addition | Starts `MM01` at `120 RPM` | `30s` elapsed |
| 5 | Dissolution & Homogenization | Continues `MM01` at `60 °C` | `50s` elapsed |
| 6 | Makeup Addition from `MV02` (`500 L`) | Opens `PV25, PV26, PV27` + `CFP01` / `MM01` | `MV01 >= 2880 L` or `MV02 <= 15 L` |
| 7 | Batch Cooling to `25 °C` | Closes `PV19`; opens `PV20, PV21` | `TS01 <= 25.5 °C` |
| 8 | In-Process QC Check (`PH01`, `CS01`) | Closes cooling; stops `MM01` | `15s` elapsed |
| 9 | `0.22 µm` Sterile Filtration to `HV01/02` | Opens `PV03, PV30, PV31, PV40, PV41`; runs `CFP01` | `MV01 <= 25 L` or `HV01/HV02 >= 1450 L` |
| 10 | Filter Blowdown & Batch Seal | Stops `CFP01`; closes filtration valves; holds `PV08, PV95, PV135` | `10s` elapsed |

### 6.5 Product Transfer (`SEQ_TRANSFER_HV01`, 3 Steps)
Transfers sterile product from `HV01` to the Filling Line:
1. **Step 1**: Filling line handshake (`10s`).
2. **Step 2**: Opens `PV95` (N₂ assist), `PV50`, `PV52` and runs `CFP02` until `HV01 <= 30 L` (or `45s`).
3. **Step 3**: Stops `CFP02`, closes `PV50`/`PV52`, preserves sterile positive N₂ hold (`PV95`).

---

## 7. Demo Scenarios (Instant 1-Click Presets)

Use **`Load Demo Scenario...`** in the top header anytime:

| Preset | Starting Plant State | What to Observe |
| :--- | :--- | :--- |
| **Reset / Standby Initial State** | All tanks empty (`MV02` at `500 L`), `24 °C`, `0.02 Bar`, valves closed | Clean baseline for manual tests or starting from scratch |
| **Sterile Filtration & Flow (Active Transfer)** | `MV01` at `2200 L`, `HV01`/`HV02` at `320 L`, `CFP01` & `MM01` running, `PV03/PV30/PV31/PV40/PV41` & N₂ blanket (`PV08/PV95/PV135`) open, Sterile Mode `ON` | Live liquid flowing through `F01` & `F02` into both `HV01` & `HV02` in 2D & 3D |
| **SIP Cycle (122°C Sterilization Hold + F0)** | SIP Step 3 active, `MV01` at `122.3 °C` (`1.25 Bar`), `F0 = 12.4 min` | Watch $F_0$ reach `15.0 min`, then auto-cool with sterile N₂ blanket |
| **Batch Compounding (2400L WFI + Agitator)** | Batch Step 4 active, `MV01` at `2400 L`, `58.5 °C`, `MM01` at `120 RPM`, `MM02` at `150 RPM`, Sterile Mode `ON` | Watch dissolution, `MV02` makeup transfer, cooling, and sterile filtration |
| **Safety Trip (PT01 Overpressure > 3.0 Bar)** | `PT01` at `3.35 Bar`, critical alarm `ALM047` active, `IL008` tripped | Inspect alarm banner, acknowledge alarms, and view tripped interlock |

---

## 8. Using the P&ID Mimic & 3D Digital Twin Controls

### P&ID Mimic (`P&ID MIMIC` Tab)
- **Zoom at Cursor (`50% – 400%`)**: Scroll mouse wheel up/down over any area to zoom into that exact spot.
- **Pan**: Click and drag anywhere on the diagram to move around.
- **Double-Click Zoom**: Double-click any spot to zoom `220%` onto that section (double-click again to return to `100%`).
- **Quick Section Focus Buttons**: Click **`MV01/02`**, **`Filters`**, **`HV01/02`**, or **Reset (`100%`)** in the top-left bar.
- **Operate Equipment**:
  - In **`MANUAL`** mode: **click any valve** directly to toggle `OPEN` / `CLOSED` (Right-click or `Shift + Click` opens its Faceplate).
  - Click any **Vessel**, **Filter (`F01`/`F02`)**, **Pump (`CFP01`/`CFP02`)**, or **Mixer (`MM01`/`MM02`)** to open its interactive Faceplate.

### 3D Digital Twin (`3D DIGITAL TWIN` Tab)
- **Left-Drag**: Orbit 360° around the cleanroom skid.
- **Right-Drag**: Pan camera. **Scroll**: Zoom. **Double-Click equipment**: Focus camera smoothly.
- **Translucent Sight Tanks & Flow Streams**: See actual liquid levels inside `MV01`, `MV02`, `HV01`, `HV02`, spinning agitator blades, animated flow beads inside active pipes, glowing filter bowls (`F01`/`F02`), and raised green actuator collars on open valves.
- **Camera Presets**: `Overview`, `MV01 (3KL)`, `MV02 (Makeup)`, `Cartridge Filters`, `Holding Suite (HV)`, `Pumps CFP01/02`.

---

## 9. All 9 HMI Screens Explained

1. **`P&ID MIMIC`**: Interactive schematic, animated flows, cursor zoom/pan, Sterile Mode controls.
2. **`3D DIGITAL TWIN`**: Real-time Three.js cleanroom simulation with raycast hover tooltips & floating telemetry badges.
3. **`SEQUENCES`**: Start, pause, force-next-step, or abort `PHT`, `SIP`, `CIP`, `BATCH`, and `PRODUCT_TRANSFER`.
4. **`INSTRUMENTS & VALVES`**: Searchable grid of all 31 configured sensors (`TS01–19`, `PT01–08`, `LC03`, `PH01`, `CS01–02`), all 45 sanitary valves, pumps (`CFP01–03`), mixers (`MM01–02`), and filters (`F01–02`).
5. **`ALARMS & EVENTS`**: ISA-18.2 live alarm table (Acknowledge / Acknowledge All / Clear / Audio toggle) + full FDS Section 8.3 reference table.
6. **`TRENDS`**: Multi-pen Recharts historian (`TS01`, `TS03`, `TS10`, `PT01`, `PT05`, tank levels, `LC03`, `F0`) with freeze buffer and **CSV export**.
7. **`BATCH RECORDS`**: Printable 21 CFR Part 11 style Electronic Batch Record dossier with CQA parameters and operator/QA sign-off.
8. **`SAFETY INTERLOCKS`**: Hardware Emergency Stop test/reset buttons (`I1.0`, `I1.2`, `I0.6`) and live `IL001–IL009` interlock matrix.
9. **`CALIBRATION & SETTINGS`**: Editable 5-step heating band parameters, simulation speed controls, and plant dynamics summary.

---

## 10. Safety Interlocks, Deadhead Protection & Alarms

| Interlock / Alarm | Trigger Condition | Automatic PLC Protective Action |
| :--- | :--- | :--- |
| **`IL001` / `IL002`** | Multiple sequences or CIP active | Process mutex prevents conflicting cycles |
| **`IL003` / `IL004`** (`ALM001`/`002`/`018`) | MFG (`I1.0`), Holding (`I1.2`), or Main Panel (`I0.6`) E-Stop | Stops all pumps & mixers, closes steam/WFI valves, sounds hooter |
| **`IL005` (`ALM003`)** | Compressed utility air pressure low | Disables pneumatic valve actuation |
| **`IL007` (`ALM004`)** | `MM01` running while `MV01 < 150 L` (or start attempt `< 150 L`) | Trips/blocks agitator motor to prevent dry-run mechanical seal failure |
| **`IL008` (`ALM047`)** | `MV01` pressure `> 3.0 Bar` or jacket steam `PV19` open below `200 L` | Closes heating/steam valves (`PV19`, `PV14`) and raises critical alarm |
| **`IL009` (`ALM055`)** | `TS01 > 135 °C` | Triggers over-temperature alarm |
| **`ALM019`** | Transferring product through unsterilized filter/vessel while **Sterile Mode** is `ON` | Warns operator to run SIP or click `STERILIZE ALL` |
| **`ALM020`** | `CFP01` running with `PV03` open while `PV30` is closed (no CIP) | Alerts deadhead pressure spike (`PT03 ~2.65 Bar`); stops flow at `PV30` |

---

## 11. Tech Stack, NPM Scripts & Project Structure

- **Stack**: React 19, TypeScript, Vite 8, Zustand 5, Three.js (`OrbitControls`), Recharts 3, Lucide React.
- **Scripts**:
  - `npm run dev` — Start development server
  - `npm run build` — Run TypeScript check (`tsc -b`) and production bundle (`vite build`)
  - `npm run preview` — Preview production `dist/` locally
  - `npm run lint` — Run `oxlint` static checks

```text
scada-app/
├── index.html
├── package.json
├── README.md
├── vite.config.ts
└── src/
    ├── App.tsx                                 # Main layout + 100 ms OB35 simulation tick
    ├── index.css                               # ISA-101 dark HMI palette & pipe flow animations
    ├── types/index.ts                          # Plant, vessel, filter, valve, flow & sequence types
    ├── store/useScadaStore.ts                  # Zustand bridge between engine & React UI
    ├── simulation/
    │   ├── plantConfig.ts                      # Vessels, 31 sensors, 45 valves, F01/F02, pumps, interlocks
    │   ├── processSequences.ts                 # PHT, SIP, CIP, Batch 3000L, Product Transfer sequences
    │   └── simulationEngine.ts                 # Physics, valve-gated flow, ΔP, thermal, F0 & safety engine
    └── components/
        ├── layout/                             # Header (Mode/Sterile/Speed/Presets/E-Stop), Nav, Banner, Footer
        ├── mimic/                              # PidMimicScreen (cursor zoom/pan) & EquipmentDetailModal
        ├── digitalTwin3D/Plant3DView.tsx       # Three.js 3D plant, transparent tanks, flow beads & tooltips
        ├── process/ProcessControlScreen.tsx    # Sequence step runner
        ├── instrumentation/InstrumentationScreen.tsx
        ├── alarms/AlarmsScreen.tsx
        ├── trends/TrendsScreen.tsx
        ├── reports/BatchReportsScreen.tsx
        ├── interlocks/InterlocksScreen.tsx
        └── engineering/EngineeringSettingsScreen.tsx
```

> ⚠️ **Disclaimer:** This is an educational SCADA Digital Twin simulation built for academic demonstration (`SES_FDS_Sterile_R03`). It is not connected to physical PLC hardware or plant equipment.
