// ============================================================================
// Process Sequence Control Screen - FDS Automatic Batch & Sterilization Engine
// ============================================================================

import React, { useState } from 'react';
import {
  Play, Pause, Square, FastForward, CheckCircle2, Clock,
  Flame, ShieldCheck, ChevronRight, ListFilter, AlertCircle
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { scadaAudio } from '../../utils/soundEffects';

export const ProcessControlScreen: React.FC = () => {
  const plant = useScadaStore((s) => s.plant);
  const startProcess = useScadaStore((s) => s.startProcess);
  const pauseProcess = useScadaStore((s) => s.pauseProcess);
  const abortProcess = useScadaStore((s) => s.abortProcess);
  const forceNextStep = useScadaStore((s) => s.forceNextStep);
  const f0 = useScadaStore((s) => s.accumulatedF0);

  const [selectedSeqId, setSelectedSeqId] = useState<string>(plant.processes[0]?.id || 'SEQ_PHT_MV01');

  const selectedSeq = plant.processes.find((p) => p.id === selectedSeqId) || plant.processes[0];
  const isRunning = selectedSeq?.status === 'running';
  const isPaused = selectedSeq?.status === 'paused';

  const currentStep = selectedSeq?.steps[selectedSeq.currentStep];

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        overflowY: 'auto',
        padding: '20px',
        backgroundColor: '#07090e',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      {/* Screen Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-hmi)', fontSize: '20px', color: '#fff', letterSpacing: '0.5px' }}>
            PROCESS SEQUENCE AUTOMATION
          </h2>
          <p style={{ color: 'var(--scada-text-muted)', fontSize: '13px' }}>
            Derived from FDS Section 3 (PHT, SIP, CIP, Batch Formulation & Transfer)
          </p>
        </div>

        {/* Sterilization F0 Badge */}
        <div
          className="scada-card"
          style={{
            padding: '8px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: '#111827',
            borderColor: f0 >= 15 ? '#10b981' : '#f59e0b',
          }}
        >
          <Flame size={18} color={f0 >= 15 ? '#10b981' : '#f59e0b'} />
          <div>
            <div style={{ fontSize: '10px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)' }}>
              SIP ACCUMULATED F0 LETHALITY
            </div>
            <div style={{ fontSize: '16px', fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#fff' }}>
              {f0.toFixed(2)} / 15.00 min
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Sequence Selector / Right Step Execution */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '320px 1fr',
          gap: '16px',
          flex: 1,
        }}
      >
        {/* Left Column: Sequence Selector List */}
        <div className="scada-card" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-hmi)', color: '#94a3b8', marginBottom: '4px' }}>
            AVAILABLE PROCESS SEQUENCES
          </div>

          {plant.processes.map((seq) => {
            const isSelected = seq.id === selectedSeq?.id;
            const seqRunning = seq.status === 'running';
            return (
              <div
                key={seq.id}
                onClick={() => {
                  scadaAudio.playClick();
                  setSelectedSeqId(seq.id);
                }}
                style={{
                  padding: '12px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  border: isSelected ? '1px solid #3b82f6' : '1px solid var(--scada-border)',
                  background: isSelected
                    ? 'linear-gradient(90deg, #1e293b 0%, #0f172a 100%)'
                    : 'var(--scada-surface)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                    {seq.type}
                  </span>
                  <span
                    style={{
                      fontSize: '10px',
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: '3px',
                      background:
                        seq.status === 'running'
                          ? '#064e3b'
                          : seq.status === 'completed'
                          ? '#1e3a8a'
                          : '#1f2937',
                      color:
                        seq.status === 'running'
                          ? '#6ee7b7'
                          : seq.status === 'completed'
                          ? '#93c5fd'
                          : '#94a3b8',
                    }}
                  >
                    {seq.status.toUpperCase()}
                  </span>
                </div>

                <div style={{ fontSize: '13px', fontWeight: 600, color: '#f1f5f9' }}>
                  {seq.name}
                </div>

                <div style={{ fontSize: '11px', color: 'var(--scada-text-dim)', marginTop: '4px' }}>
                  Target: {seq.vessel} • {seq.steps.length} Steps
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Execution View & Step Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {selectedSeq && (
            <>
              {/* Sequence Control Header Card */}
              <div
                className="scada-card"
                style={{
                  padding: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <h3 style={{ fontSize: '17px', color: '#fff', fontFamily: 'var(--font-hmi)' }}>
                      {selectedSeq.name}
                    </h3>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '4px',
                        background: isRunning ? '#064e3b' : '#1e293b',
                        color: isRunning ? '#10b981' : '#94a3b8',
                        fontSize: '11px',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                      }}
                    >
                      {selectedSeq.status.toUpperCase()}
                    </span>
                  </div>
                  <p style={{ color: 'var(--scada-text-muted)', fontSize: '12px', marginTop: '2px' }}>
                    Current Phase: Step {selectedSeq.currentStep + 1} of {selectedSeq.steps.length} —{' '}
                    <strong style={{ color: '#38bdf8' }}>{currentStep?.operation || 'Finished'}</strong>
                  </p>
                </div>

                {/* Operator Control Action Buttons */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  {!isRunning ? (
                    <button
                      onClick={() => {
                        scadaAudio.playClick();
                        startProcess(selectedSeq.id);
                      }}
                      className="scada-btn scada-btn-success"
                    >
                      <Play size={15} /> START SEQUENCE
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        scadaAudio.playClick();
                        pauseProcess(selectedSeq.id);
                      }}
                      className="scada-btn scada-btn-amber"
                    >
                      <Pause size={15} /> PAUSE
                    </button>
                  )}

                  <button
                    disabled={!isRunning}
                    onClick={() => {
                      scadaAudio.playClick();
                      forceNextStep(selectedSeq.id);
                    }}
                    className="scada-btn"
                    style={{ opacity: !isRunning ? 0.4 : 1 }}
                    title="Force advance to next step"
                  >
                    <FastForward size={15} /> NEXT STEP
                  </button>

                  <button
                    disabled={selectedSeq.status === 'idle'}
                    onClick={() => {
                      scadaAudio.playWarning();
                      abortProcess(selectedSeq.id);
                    }}
                    className="scada-btn scada-btn-danger"
                    style={{ opacity: selectedSeq.status === 'idle' ? 0.4 : 1 }}
                  >
                    <Square size={15} /> ABORT
                  </button>
                </div>
              </div>

              {/* Step Progress & Timeline */}
              <div className="scada-card" style={{ padding: '16px' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, fontFamily: 'var(--font-hmi)', marginBottom: '12px', color: '#cbd5e1' }}>
                  STEP-BY-STEP PROGRESSION
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {selectedSeq.steps.map((step, idx) => {
                    const isStepActive = isRunning && selectedSeq.currentStep === idx;
                    const isStepCompleted = selectedSeq.currentStep > idx || step.isCompleted;
                    return (
                      <div
                        key={step.stepNumber}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '14px',
                          padding: '12px 14px',
                          borderRadius: '6px',
                          border: isStepActive ? '1px solid #3b82f6' : '1px solid var(--scada-border)',
                          background: isStepActive
                            ? 'rgba(30, 58, 138, 0.25)'
                            : isStepCompleted
                            ? 'rgba(16, 185, 129, 0.08)'
                            : '#090d14',
                        }}
                      >
                        {/* Step Number Badge */}
                        <div
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                            background: isStepActive
                              ? '#3b82f6'
                              : isStepCompleted
                              ? '#10b981'
                              : '#1e293b',
                            color: '#fff',
                          }}
                        >
                          {isStepCompleted ? '✓' : step.stepNumber}
                        </div>

                        {/* Step Info */}
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>
                              {step.operation}
                            </span>
                            {isStepActive && step.targetTime && (
                              <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                                {Math.floor(step.elapsedTime)}s / {step.targetTime}s
                              </span>
                            )}
                          </div>

                          <div style={{ fontSize: '11px', color: 'var(--scada-text-muted)', marginTop: '2px' }}>
                            {step.description}
                          </div>

                          <div style={{ fontSize: '11px', color: '#93c5fd', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <ChevronRight size={12} />
                            <span>Transition: <strong>{step.transitionCondition}</strong></span>
                          </div>
                        </div>

                        {/* Active Valves Tags for this step */}
                        {step.valvesToOpen && step.valvesToOpen.length > 0 && (
                          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', maxWidth: '140px' }}>
                            {step.valvesToOpen.map((v) => (
                              <span
                                key={v}
                                style={{
                                  fontSize: '10px',
                                  padding: '1px 5px',
                                  borderRadius: '3px',
                                  background: '#064e3b',
                                  color: '#6ee7b7',
                                  fontFamily: 'var(--font-mono)',
                                }}
                              >
                                {v}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recipe Parameters Table */}
              <div className="scada-card" style={{ padding: '16px' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, fontFamily: 'var(--font-hmi)', marginBottom: '10px', color: '#cbd5e1' }}>
                  PROCESS PARAMETER SETPOINTS (FDS SECTION 3/4)
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' }}>
                  {selectedSeq.parameters.map((param) => (
                    <div
                      key={param.name}
                      className="scada-digital-box"
                      style={{
                        padding: '10px',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        background: '#0a0f18',
                      }}
                    >
                      <span style={{ fontSize: '11px', color: 'var(--scada-text-dim)' }}>{param.name}</span>
                      <span style={{ fontSize: '15px', color: '#38bdf8', marginTop: '2px' }}>
                        {param.value} {param.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
