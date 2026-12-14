import { useEffect, useState } from 'react';
import {
  X,
  Copy,
  Check,
  AlertTriangle,
  ShieldCheck,
  Terminal,
  FileText
} from 'lucide-react';

const SEVERITY_STYLE = {
  High: 'border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#FDA4AF]',
  Medium: 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#FCD34D]',
  Low: 'border-[#6366F1]/30 bg-[#6366F1]/10 text-[#A5B4FC]'
};

export function RemediationDrawer({ controlResult, controlMeta, onClose }) {
  const [copyStatus, setCopyStatus] = useState('idle'); // 'idle' | 'copied' | 'error'

  useEffect(() => {
    setCopyStatus('idle');
  }, [controlResult?.controlId]);

  useEffect(() => {
    if (!controlResult) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [controlResult, onClose]);

  if (!controlResult) return null;

  const description =
    controlResult.description ||
    controlMeta?.description ||
    'Automated technical control verification.';
  const remediationText =
    controlResult.remediation || controlMeta?.remediation || '';
  const codeExample =
    controlResult.codeExample || controlMeta?.codeExample || '';
  const isPass = controlResult.status === 'PASS';

  const complianceImpact = isPass
    ? `Control ${controlResult.controlId} is currently satisfied under ${controlResult.framework}, supporting audit readiness and minimizing ${controlResult.severity.toLowerCase()}-severity exposure.`
    : `Failing ${controlResult.controlId} creates a ${controlResult.severity.toLowerCase()}-severity compliance gap against ${controlResult.framework} safeguards and lowers overall target posture.`;

  const handleCopyCode = async () => {
    if (!codeExample) return;
    try {
      await navigator.clipboard.writeText(codeExample);
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      setCopyStatus('error');
      setTimeout(() => setCopyStatus('idle'), 2500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="remediation-drawer-title"
    >
      <div
        className="flex h-full w-full max-w-xl flex-col border-l border-[#1E293B] bg-[#111827] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#1E293B] px-6 py-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-[#1E293B] bg-[#0B1120] px-2 py-0.5 font-mono text-xs font-semibold text-[#F8FAFC]">
                {controlResult.controlId}
              </span>
              <span className="rounded border border-[#1E293B] bg-[#0B1120] px-2 py-0.5 text-xs font-medium text-[#94A3B8]">
                {controlResult.framework}
              </span>
              <span
                className={`rounded border px-2 py-0.5 text-xs font-medium ${
                  SEVERITY_STYLE[controlResult.severity] || SEVERITY_STYLE.Medium
                }`}
              >
                {controlResult.severity} Severity
              </span>
            </div>
            <h2
              id="remediation-drawer-title"
              className="mt-2 text-lg font-semibold text-[#F8FAFC]"
            >
              {controlResult.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close remediation drawer"
            className="rounded-lg border border-[#1E293B] bg-[#0B1120] p-2 text-[#94A3B8] transition-colors hover:border-[#334155] hover:text-[#F8FAFC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <div
            className={`flex items-start gap-3 rounded-xl border p-4 ${
              isPass
                ? 'border-[#10B981]/30 bg-[#10B981]/10'
                : 'border-[#F43F5E]/30 bg-[#F43F5E]/10'
            }`}
          >
            {isPass ? (
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#F43F5E]" />
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]">
                Current Status: {controlResult.status}
              </p>
              <p className="mt-1 font-mono text-xs leading-relaxed text-[#E2E8F0]">
                {controlResult.evidence}
              </p>
            </div>
          </div>

          <div>
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              <FileText className="h-3.5 w-3.5 text-[#6366F1]" />
              Control Description
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
              {description}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Compliance Impact
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
              {complianceImpact}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Remediation Instructions
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#F8FAFC]">
              {remediationText}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                <Terminal className="h-3.5 w-3.5 text-[#6366F1]" />
                Remediation Configuration Example
              </h3>

              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] transition-colors hover:border-[#6366F1]/60"
              >
                {copyStatus === 'copied' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#10B981]" />
                    <span className="text-[#10B981]">Copied!</span>
                  </>
                ) : copyStatus === 'error' ? (
                  <span className="text-[#F43F5E]">Copy failed</span>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#94A3B8]" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>

            <pre className="mt-2 overflow-x-auto rounded-xl border border-[#1E293B] bg-[#0B1120] p-4 font-mono text-xs leading-relaxed text-[#E2E8F0]">
              <code>{codeExample}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
