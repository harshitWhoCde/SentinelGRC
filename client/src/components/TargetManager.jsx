import { useState } from 'react';
import { Plus, Server, Loader2, AlertCircle } from 'lucide-react';
import { TargetCard } from './TargetCard';
import { EmptyState } from './EmptyState';

export function TargetManager({
  targets,
  selectedTargetId,
  scanningTargetIds,
  deletingTargetId,
  submittingTarget,
  onSelectTarget,
  onAddTarget,
  onRunScan,
  onDeleteTarget
}) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [environment, setEnvironment] = useState('Production');
  const [formError, setFormError] = useState('');
  const [showForm, setShowForm] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim() || name.trim().length < 2) {
      setFormError('Please enter a target name (at least 2 characters).');
      return;
    }

    if (!url.trim()) {
      setFormError('Please enter a valid http:// or https:// target URL.');
      return;
    }

    try {
      await onAddTarget({
        name: name.trim(),
        url: url.trim(),
        environment
      });
      setName('');
      setUrl('');
      setEnvironment('Production');
      setShowForm(false);
    } catch (err) {
      setFormError(err.message || 'Unable to save target.');
    }
  };

  return (
    <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Monitored Targets</h2>
          <p className="text-xs text-[#94A3B8]">
            Select an application or register a new endpoint
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowForm((prev) => !prev);
            setFormError('');
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#6366F1]/40 bg-[#6366F1]/15 px-3 py-1.5 text-xs font-semibold text-[#F8FAFC] transition-colors hover:bg-[#6366F1]/25"
        >
          <Plus className="h-3.5 w-3.5 text-[#818CF8]" />
          <span>{showForm ? 'Cancel' : 'Add Target'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 space-y-3 rounded-xl border border-[#1E293B] bg-[#0B1120] p-4"
        >
          {formError && (
            <div className="flex items-start gap-2 rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-3 py-2 text-xs text-[#FDA4AF]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F43F5E]" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="target-name"
              className="mb-1 block text-xs font-medium text-[#94A3B8]"
            >
              Application Name
            </label>
            <input
              id="target-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Customer Portal API"
              className="w-full rounded-lg border border-[#1E293B] bg-[#111827] px-3 py-2 text-xs text-[#F8FAFC] placeholder-[#64748B] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="target-url"
              className="mb-1 block text-xs font-medium text-[#94A3B8]"
            >
              Target URL
            </label>
            <input
              id="target-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full rounded-lg border border-[#1E293B] bg-[#111827] px-3 py-2 font-mono text-xs text-[#F8FAFC] placeholder-[#64748B] focus:border-[#6366F1] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="target-env"
              className="mb-1 block text-xs font-medium text-[#94A3B8]"
            >
              Environment
            </label>
            <select
              id="target-env"
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              className="w-full rounded-lg border border-[#1E293B] bg-[#111827] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#6366F1] focus:outline-none"
            >
              <option value="Production">Production</option>
              <option value="Staging">Staging</option>
              <option value="Local Test">Local Test</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submittingTarget}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5558E6] disabled:opacity-60"
          >
            {submittingTarget ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving Target...</span>
              </>
            ) : (
              <span>Save Target</span>
            )}
          </button>
        </form>
      )}

      <div className="mt-4 space-y-3">
        {targets.length === 0 ? (
          <EmptyState
            icon={Server}
            title="No targets registered"
            description="Register an HTTP or HTTPS application endpoint above to begin automated compliance checks."
          />
        ) : (
          targets.map((target) => (
            <TargetCard
              key={target._id}
              target={target}
              isSelected={target._id === selectedTargetId}
              isScanning={scanningTargetIds.includes(target._id)}
              isDeleting={deletingTargetId === target._id}
              onSelect={onSelectTarget}
              onRunScan={onRunScan}
              onDelete={onDeleteTarget}
            />
          ))
        )}
      </div>
    </section>
  );
}
