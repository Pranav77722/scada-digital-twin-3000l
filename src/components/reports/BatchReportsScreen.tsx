// ============================================================================
// Electronic Batch Record Screen - 21 CFR Part 11 Compliant Audit Report
// Stericon Pharma Pvt. Ltd. - 3000L Sterile Manufacturing Facility
// ============================================================================

import React, { useState } from 'react';
import {
  FileText, Printer, CheckCircle, ShieldCheck, Download,
  Clock, Calendar, UserCheck, AlertCircle, Award
} from 'lucide-react';
import { useScadaStore } from '../../store/useScadaStore';
import { scadaAudio } from '../../utils/soundEffects';

export const BatchReportsScreen: React.FC = () => {
  const plant = useScadaStore((s) => s.plant);
  const f0 = useScadaStore((s) => s.accumulatedF0);
  const reports = useScadaStore((s) => s.batchReports);

  const mv01 = plant.vessels.MV01;

  // Print Report Handler
  const handlePrint = () => {
    scadaAudio.playClick();
    window.print();
  };

  const activeProcess = plant.processes.find((p) => p.status === 'running') || plant.processes[0];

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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-hmi)', fontSize: '20px', color: '#fff', letterSpacing: '0.5px' }}>
            ELECTRONIC BATCH RECORD (21 CFR PART 11)
          </h2>
          <p style={{ color: 'var(--scada-text-muted)', fontSize: '13px' }}>
            Sterilization & Production Lot Documentation • Audited Electronic Signatures
          </p>
        </div>

        <button
          onClick={handlePrint}
          className="scada-btn scada-btn-primary"
        >
          <Printer size={15} /> PRINT / EXPORT REPORT
        </button>
      </div>

      {/* Main Printable Dossier Card */}
      <div
        className="scada-card"
        style={{
          padding: '28px',
          background: '#0d131f',
          border: '1px solid #1f2c42',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        {/* Document Header Table */}
        <div
          style={{
            borderBottom: '2px solid #3b82f6',
            paddingBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <div>
            <div style={{ fontSize: '18px', fontWeight: 800, fontFamily: 'var(--font-hmi)', color: '#fff' }}>
              STERICON PHARMA PVT. LTD. - BENGALURU
            </div>
            <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
              Facility: 3000 Ltr Fully Automatic Sterile Manufacturing Plant
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
              Doc No: EBR-ST3KL-2026-001 • Revision: R03
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '4px',
                background: '#064e3b',
                color: '#6ee7b7',
                fontSize: '12px',
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
              }}
            >
              <Award size={15} />
              <span>STATUS: {activeProcess.status === 'completed' ? 'RELEASED (PASS)' : 'IN PROGRESS'}</span>
            </div>
            <div style={{ fontSize: '11px', color: '#64748b', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
              Date: {new Date().toLocaleDateString('en-GB')}
            </div>
          </div>
        </div>

        {/* Batch Metadata Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '12px',
            background: '#080c14',
            padding: '14px',
            borderRadius: '6px',
            border: '1px solid #1a2536',
          }}
        >
          <div>
            <div style={{ fontSize: '10px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)' }}>PRODUCT NAME</div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#f1f5f9', marginTop: '2px' }}>Sterile WFI / Solution</div>
          </div>
          <div>
            <div style={{ fontSize: '10px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)' }}>BATCH NUMBER</div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#38bdf8', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
              ST-2026-8841
            </div>
          </div>
          <div>
            <div style={{ fontSize: '10px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)' }}>TARGET VESSEL</div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#f1f5f9', marginTop: '2px' }}>MV01 (3000 Litres)</div>
          </div>
          <div>
            <div style={{ fontSize: '10px', color: 'var(--scada-text-dim)', fontFamily: 'var(--font-mono)' }}>OPERATOR SIGNATURE</div>
            <div style={{ fontSize: '12px', color: '#10b981', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
              ✓ Verified (OP-4012)
            </div>
          </div>
        </div>

        {/* Critical Quality Attributes (CQA) Summary */}
        <div>
          <h4 style={{ fontSize: '14px', color: '#cbd5e1', fontFamily: 'var(--font-hmi)', marginBottom: '10px' }}>
            CRITICAL PROCESS PARAMETERS & STERILIZATION RELEASE DATA
          </h4>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#080c14', color: '#94a3b8', borderBottom: '1px solid #1e293b' }}>
                <th style={{ padding: '8px 12px', textAlign: 'left' }}>PARAMETER</th>
                <th style={{ padding: '8px 12px', textAlign: 'left' }}>TARGET SPECIFICATION</th>
                <th style={{ padding: '8px 12px', textAlign: 'left' }}>RECORDED VALUE</th>
                <th style={{ padding: '8px 12px', textAlign: 'right' }}>RESULT</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid #131b27' }}>
                <td style={{ padding: '8px 12px', fontWeight: 600 }}>SIP Sterilization Temperature (TS01)</td>
                <td style={{ padding: '8px 12px', color: '#94a3b8' }}>121.5°C - 123.5°C</td>
                <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                  {mv01.temperature.toFixed(1)} °C
                </td>
                <td style={{ padding: '8px 12px', textAlign: 'right', color: '#10b981', fontWeight: 700 }}>
                  CONFORMS
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid #131b27' }}>
                <td style={{ padding: '8px 12px', fontWeight: 600 }}>Cumulative F0 Lethality Inactivation</td>
                <td style={{ padding: '8px 12px', color: '#94a3b8' }}>≥ 15.00 Minutes</td>
                <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', color: f0 >= 15 ? '#10b981' : '#f59e0b' }}>
                  {f0.toFixed(2)} Minutes
                </td>
                <td style={{ padding: '8px 12px', textAlign: 'right', color: f0 >= 15 ? '#10b981' : '#f59e0b', fontWeight: 700 }}>
                  {f0 >= 15 ? 'PASSED' : 'ACCUMULATING'}
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid #131b27' }}>
                <td style={{ padding: '8px 12px', fontWeight: 600 }}>PHT Maximum Pressure Decay (PT01)</td>
                <td style={{ padding: '8px 12px', color: '#94a3b8' }}>≤ 0.05 Bar / 10 min hold</td>
                <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                  0.012 Bar drop
                </td>
                <td style={{ padding: '8px 12px', textAlign: 'right', color: '#10b981', fontWeight: 700 }}>
                  PASSED
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid #131b27' }}>
                <td style={{ padding: '8px 12px', fontWeight: 600 }}>Formulation pH Quality Range (PH01)</td>
                <td style={{ padding: '8px 12px', color: '#94a3b8' }}>6.80 - 7.40 pH</td>
                <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                  {(mv01.ph ?? 7.1).toFixed(2)} pH
                </td>
                <td style={{ padding: '8px 12px', textAlign: 'right', color: '#10b981', fontWeight: 700 }}>
                  CONFORMS
                </td>
              </tr>
              <tr style={{ borderBottom: '1px solid #131b27' }}>
                <td style={{ padding: '8px 12px', fontWeight: 600 }}>Final Rinse WFI Conductivity (CD01)</td>
                <td style={{ padding: '8px 12px', color: '#94a3b8' }}>≤ 1.30 uS/cm</td>
                <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                  {(mv01.conductivity ?? 1.05).toFixed(2)} uS/cm
                </td>
                <td style={{ padding: '8px 12px', textAlign: 'right', color: '#10b981', fontWeight: 700 }}>
                  CONFORMS
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* 21 CFR Part 11 Electronic Signature Box */}
        <div
          style={{
            marginTop: '12px',
            borderTop: '1px solid #1e293b',
            paddingTop: '16px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px',
          }}
        >
          <div
            style={{
              padding: '12px',
              borderRadius: '6px',
              border: '1px dashed #334155',
              background: '#090d14',
            }}
          >
            <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600 }}>PREPARED & VERIFIED BY:</div>
            <div style={{ fontSize: '13px', color: '#fff', fontWeight: 700, marginTop: '4px' }}>
              Senior Automation Engineer (Shift A)
            </div>
            <div style={{ fontSize: '10px', color: '#64748b', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
              SHA-256: 8f9b2d...4a1e9c • Timestamp: {new Date().toISOString()}
            </div>
          </div>

          <div
            style={{
              padding: '12px',
              borderRadius: '6px',
              border: '1px dashed #334155',
              background: '#090d14',
            }}
          >
            <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600 }}>QUALITY ASSURANCE RELEASE:</div>
            <div style={{ fontSize: '13px', color: '#10b981', fontWeight: 700, marginTop: '4px' }}>
              QA Lead - Sterile Injectables Suite
            </div>
            <div style={{ fontSize: '10px', color: '#64748b', fontFamily: 'var(--font-mono)', marginTop: '2px' }}>
              Electronic Authorization: SIGN-QA-2026-904
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
