import { Loader2 } from "lucide-react";

interface LoadingSkeletonProps {
  label: string;
  rows?: number;
}

export function LoadingSkeleton({ label, rows = 4 }: LoadingSkeletonProps) {
  return (
    <div
      aria-live="polite"
      aria-busy="true"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex items-center gap-2.5 text-sm font-medium text-blue-800">
        <Loader2 className="h-4 w-4 animate-spin text-blue-700" aria-hidden="true" />
        <span>{label}</span>
      </div>

      <div className="mt-6 space-y-4">
        <div className="h-5 w-2/5 animate-pulse rounded bg-slate-200" />
        <div className="space-y-2.5">
          {Array.from({ length: rows }).map((_, index) => (
            <div
              key={index}
              className="h-3.5 animate-pulse rounded bg-slate-100"
              style={{ width: `${94 - index * 9}%` }}
            />
          ))}
        </div>
        <div className="border-t border-slate-100 pt-4">
          <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
