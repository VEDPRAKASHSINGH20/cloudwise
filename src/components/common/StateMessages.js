import Link from "next/link";
import { AlertTriangle, Inbox, Loader2 } from "lucide-react";

// Empty state: nothing to show yet, tell the person what to do next.
export function EmptyState({ title, message, actionHref, actionLabel }) {
  return (
    <div className="panel flex flex-col items-center py-12 text-center">
      <Inbox className="mb-3 text-slate-400" size={32} />
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-slate-600">{message}</p>
      {actionHref && (
        <Link href={actionHref} className="btn-primary mt-4">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

// Error state: say what went wrong.
export function ErrorBanner({ message, details = [] }) {
  return (
    <div className="mb-4 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800" role="alert">
      <div className="flex items-center gap-2 font-medium">
        <AlertTriangle size={16} /> {message}
      </div>
      {details.length > 0 && (
        <ul className="ml-6 mt-2 list-disc">
          {details.map((detail, index) => (
            <li key={index}>{detail.message || String(detail)}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Loading state
export function LoadingBlock({ label = "Loading..." }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-600">
      <Loader2 className="animate-spin" size={18} /> {label}
    </div>
  );
}
