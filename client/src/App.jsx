import { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Server,
  CheckCircle2,
  AlertOctagon,
  Download,
  Play,
  Loader2,
  AlertCircle,
  X,
  History,
  Globe,
  Clock
} from 'lucide-react';
import { useDashboard } from './hooks/useDashboard';
import { Header } from './components/Header';
import { StatCard } from './components/StatCard';
import { TargetManager } from './components/TargetManager';
import { ScoreGauge } from './components/ScoreGauge';
import { ComplianceTable } from './components/ComplianceTable';
import { RemediationDrawer } from './components/RemediationDrawer';
import { AuditHistory } from './components/AuditHistory';
import { LoadingSpinner } from './components/LoadingSpinner';
import { EmptyState } from './components/EmptyState';
import { formatTimestamp } from './utils/formatDate';
import { exportAuditReportPDF } from './utils/exportPDF';

export default function App() {
  const {
    controls,
    targets,
    selectedTarget,
    selectedTargetId,
    scanHistory,
    activeScan,
    isViewingHistorical,
    kpis,
    apiStatus,
    initialLoading,
    historyLoading,
    submittingTarget,
    scanningTargetIds,
    deletingTargetId,
    error,
    clearError,
    refreshDashboard,
    selectTarget,
    addTarget,
    removeTarget,
    runScan,
    inspectHistoricalScan,
    returnToLatestScan
  } = useDashboard();

  const [selectedControlForFix, setSelectedControlForFix] = useState(null);
  const [pdfError, setPdfError] = useState(null);

  const isSelectedScanning = Boolean(
    selectedTargetId && scanningTargetIds.includes(selectedTargetId)
  );

  const selectedControlMeta = useMemo(() => {
    if (!selectedControlForFix) return null;
    return controls.find((c) => c.controlId === selectedControlForFix.controlId) || null;
  }, [controls, selectedControlForFix]);

  const handleExportPDF = () => {
    if (!activeScan) return;
    setPdfError(null);
    try {
      exportAuditReportPDF(activeScan, selectedTarget);
    } catch (err) {
      setPdfError(err.message || 'Failed to generate PDF audit report');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-[#F8FAFC]">
      <Header
        apiStatus={apiStatus}
        onRefresh={refreshDashboard}
        isRefreshing={initialLoading}
      />

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {(error || pdfError) && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-4 py-3 text-xs text-[#FDA4AF]">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#F43F5E]" />
              <span>{error || pdfError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                clearError();
                setPdfError(null);
              }}
              aria-label="Dismiss error"
              className="rounded p-1 hover:bg-[#F43F5E]/20"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Executive KPI Cards */}
        <section
          aria-label="Executive Compliance KPIs"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard
            title="Average Compliance Score"
            value={kpis.averageScore !== null ? `${kpis.averageScore}%` : '--'}
            subtitle={
              kpis.scannedTargetsCount > 0
                ? `Across ${kpis.scannedTargetsCount} scanned target${kpis.scannedTargetsCount > 1 ? 's' : ''}`
                : 'No completed scans yet'
            }
            icon={ShieldCheck}
            tone={
              kpis.averageScore === null
                ? 'accent'
                : kpis.averageScore >= 80
                  ? 'success'
                  : kpis.averageScore >= 50
                    ? 'warning'
                    : 'danger'
            }
          />

          <StatCard
            title="Monitored Targets"
            value={kpis.monitoredTargetsCount}
            subtitle={`${controls.length} automated controls active`}
            icon={Server}
            tone="accent"
          />

          <StatCard
            title="Controls Passed"
            value={
              activeScan
                ? `${kpis.passedControls} / ${kpis.totalControls}`
                : `0 / ${controls.length}`
            }
            subtitle={
              selectedTarget ? selectedTarget.name : 'Select a target to inspect'
            }
            icon={CheckCircle2}
            tone="success"
          />

          <StatCard
            title="Critical Failed Controls"
            value={kpis.criticalFailed}
            subtitle={
              activeScan
                ? 'High-severity failures in active view'
                : 'Awaiting scan execution'
            }
            icon={AlertOctagon}
            tone={kpis.criticalFailed > 0 ? 'danger' : 'success'}
          />
        </section>

        {initialLoading ? (
          <div className="rounded-xl border border-[#1E293B] bg-[#111827] py-16">
            <LoadingSpinner label="Connecting to SentinelGRC Engine..." size="lg" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Left Sidebar: Target Manager & Audit History */}
            <div className="space-y-6 xl:col-span-4">
              <TargetManager
                targets={targets}
                selectedTargetId={selectedTargetId}
                scanningTargetIds={scanningTargetIds}
                deletingTargetId={deletingTargetId}
                submittingTarget={submittingTarget}
                onSelectTarget={selectTarget}
                onAddTarget={addTarget}
                onRunScan={runScan}
                onDeleteTarget={removeTarget}
              />

              <AuditHistory
                history={scanHistory}
                activeScanId={activeScan?._id}
                loading={historyLoading}
                onSelectScan={inspectHistoricalScan}
              />
            </div>

            {/* Main Content: Active Scan Posture & Controls Table */}
            <div className="space-y-6 xl:col-span-8">
              <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-5 sm:p-6">
                {!selectedTarget ? (
                  <EmptyState
                    icon={Server}
                    title="No target selected"
                    description="Register or choose a target application to view compliance posture and audit controls."
                  />
                ) : (
                  <div className="space-y-5">
                    {isViewingHistorical && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-2.5 text-xs text-[#FCD34D]">
                        <div className="flex items-center gap-2">
                          <History className="h-4 w-4 shrink-0" />
                          <span>
                            Inspecting historical snapshot from{' '}
                            <strong>{formatTimestamp(activeScan.scannedAt)}</strong>.
                            Latest scan remains preserved.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={returnToLatestScan}
                          className="rounded-md border border-[#F59E0B]/50 bg-[#0B1120] px-2.5 py-1 text-xs font-semibold text-[#F8FAFC] hover:bg-[#1E293B]"
                        >
                          Return to Latest
                        </button>
                      </div>
                    )}

                    <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="text-lg font-semibold text-[#F8FAFC]">
                            {selectedTarget.name}
                          </h2>
                          <span className="rounded border border-[#1E293B] bg-[#0B1120] px-2.5 py-0.5 text-xs font-medium text-[#94A3B8]">
                            {selectedTarget.environment}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#94A3B8]">
                          <span className="inline-flex items-center gap-1.5 font-mono">
                            <Globe className="h-3.5 w-3.5 text-[#6366F1]" />
                            {selectedTarget.url}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-[#64748B]" />
                            Last Scan:{' '}
                            {activeScan
                              ? formatTimestamp(activeScan.scannedAt)
                              : 'Never scanned'}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-3 pt-1">
                          <div className="rounded-lg border border-[#1E293B] bg-[#0B1120] px-3 py-2.5">
                            <p className="text-[11px] text-[#94A3B8]">Passed</p>
                            <p className="mt-0.5 font-mono text-lg font-bold text-[#10B981]">
                              {activeScan ? activeScan.passedCount : 0}
                            </p>
                          </div>
                          <div className="rounded-lg border border-[#1E293B] bg-[#0B1120] px-3 py-2.5">
                            <p className="text-[11px] text-[#94A3B8]">Failed</p>
                            <p className="mt-0.5 font-mono text-lg font-bold text-[#F43F5E]">
                              {activeScan ? activeScan.failedCount : 0}
                            </p>
                          </div>
                          <div className="rounded-lg border border-[#1E293B] bg-[#0B1120] px-3 py-2.5">
                            <p className="text-[11px] text-[#94A3B8]">Total Controls</p>
                            <p className="mt-0.5 font-mono text-lg font-bold text-[#F8FAFC]">
                              {activeScan
                                ? activeScan.totalControls
                                : controls.length}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => runScan(selectedTarget._id)}
                            disabled={isSelectedScanning}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5558E6] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isSelectedScanning ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>Running Security Checks...</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3.5 w-3.5" />
                                <span>Run Audit</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={handleExportPDF}
                            disabled={!activeScan}
                            className="inline-flex items-center gap-2 rounded-lg border border-[#1E293B] bg-[#0B1120] px-4 py-2 text-xs font-semibold text-[#F8FAFC] transition-colors hover:border-[#6366F1]/50 hover:bg-[#1E293B]/70 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5 text-[#818CF8]" />
                            <span>Export Audit Report (PDF)</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center justify-center rounded-xl border border-[#1E293B] bg-[#0B1120] px-6 py-4">
                        <ScoreGauge
                          score={activeScan ? activeScan.complianceScore : null}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </section>

              <ComplianceTable
                activeScan={activeScan}
                selectedTarget={selectedTarget}
                isScanning={isSelectedScanning}
                onRunScan={runScan}
                onViewFix={setSelectedControlForFix}
              />
            </div>
          </div>
        )}
      </main>

      <RemediationDrawer
        controlResult={selectedControlForFix}
        controlMeta={selectedControlMeta}
        onClose={() => setSelectedControlForFix(null)}
      />
    </div>
  );
}
