// ============================================================================
// SCADA Digital Twin Application - Main Container & Simulation Tick Dispatcher
// 3000L Fully Automatic Sterile Manufacturing Plant (Stericon Pharma Pvt. Ltd.)
// ============================================================================

import React, { useEffect } from 'react';
import { useScadaStore } from './store/useScadaStore';
import { Header } from './components/layout/Header';
import { AlarmBanner } from './components/layout/AlarmBanner';
import { Navigation } from './components/layout/Navigation';
import { Footer } from './components/layout/Footer';
import { EquipmentDetailModal } from './components/mimic/EquipmentDetailModal';

// Screens
import { PidMimicScreen } from './components/mimic/PidMimicScreen';
import { Plant3DView } from './components/digitalTwin3D/Plant3DView';
import { ProcessControlScreen } from './components/process/ProcessControlScreen';
import { InstrumentationScreen } from './components/instrumentation/InstrumentationScreen';
import { AlarmsScreen } from './components/alarms/AlarmsScreen';
import { TrendsScreen } from './components/trends/TrendsScreen';
import { BatchReportsScreen } from './components/reports/BatchReportsScreen';
import { InterlocksScreen } from './components/interlocks/InterlocksScreen';
import { EngineeringSettingsScreen } from './components/engineering/EngineeringSettingsScreen';

export const App: React.FC = () => {
  const activePage = useScadaStore((s) => s.activePage);
  const tick = useScadaStore((s) => s.tick);

  // 100ms Fixed Simulation Tick Loop (Mirrors PLC Cyclic Interrupt OB35)
  useEffect(() => {
    let lastTime = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      const delta = now - lastTime;
      lastTime = now;
      tick(delta);
    }, 100);

    return () => clearInterval(interval);
  }, [tick]);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--scada-bg)',
        overflow: 'hidden',
      }}
    >
      {/* Top SCADA Header */}
      <Header />

      {/* Persistent Alarm Banner (Flashes when critical alarms active) */}
      <AlarmBanner />

      {/* Main Tab Navigation */}
      <Navigation />

      {/* Main SCADA Workspace Viewport */}
      <main style={{ flex: 1, position: 'relative', overflow: 'hidden', display: 'flex' }}>
        {activePage === 'overview' && <PidMimicScreen />}
        {activePage === 'plant3d' && <Plant3DView />}
        {activePage === 'process' && <ProcessControlScreen />}
        {activePage === 'instrumentation' && <InstrumentationScreen />}
        {activePage === 'alarms' && <AlarmsScreen />}
        {activePage === 'trends' && <TrendsScreen />}
        {activePage === 'reports' && <BatchReportsScreen />}
        {activePage === 'interlocks' && <InterlocksScreen />}
        {activePage === 'engineering' && <EngineeringSettingsScreen />}
      </main>

      {/* Bottom Diagnostic Footer */}
      <Footer />

      {/* Global Equipment Faceplate Inspection Modal */}
      <EquipmentDetailModal />
    </div>
  );
};

export default App;
