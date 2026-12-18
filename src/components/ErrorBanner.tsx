import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import { getErrorGuidance } from '../api/errors';

interface ErrorBannerProps {
  error: unknown;
  onRetryOrRefresh?: () => void;
  onDismiss?: () => void;
}

export function ErrorBanner({ error, onRetryOrRefresh, onDismiss }: ErrorBannerProps) {
  if (!error) return null;
  const guidance = getErrorGuidance(error);

  return (
    <div
      role="alert"
      className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-red-900">{guidance.title}</span>
              <code className="rounded border border-red-300 bg-surface px-1.5 py-0.5 text-xs font-semibold text-red-800">
                {guidance.code}
              </code>
            </div>
            <p className="text-red-900">{guidance.serverMessage || guidance.description}</p>
            {guidance.serverMessage && guidance.serverMessage !== guidance.description && (
              <p className="text-xs text-red-800">{guidance.description}</p>
            )}
            {onRetryOrRefresh && guidance.recoveryActionLabel && (
              <div className="pt-1.5">
                <button
                  type="button"
                  onClick={onRetryOrRefresh}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-red-400 bg-surface px-3 py-1.5 text-xs font-semibold text-red-900 hover:bg-red-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  {guidance.recoveryActionLabel}
                </button>
              </div>
            )}
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup pesan error"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-red-800 hover:bg-red-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
