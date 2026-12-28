import { LoaderCircle } from "lucide-react";

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <LoaderCircle className={`animate-spin ${className}`} aria-hidden />;
}

export function ShapeLoader() {
  return (
    <div className="flex items-center gap-8" aria-hidden>
      <div className="shape-loader">
        <svg viewBox="0 0 80 80">
          <circle r={32} cy={40} cx={40} />
        </svg>
      </div>
      <div className="shape-loader triangle">
        <svg viewBox="0 0 86 80">
          <polygon points="43 8 79 72 7 72" />
        </svg>
      </div>
      <div className="shape-loader">
        <svg viewBox="0 0 80 80">
          <rect height={64} width={64} y={8} x={8} />
        </svg>
      </div>
    </div>
  );
}

export function PageLoader() {
  return (
    <div
      className="grid min-h-[60vh] place-items-center"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-5">
        <ShapeLoader />
        <span className="text-sm text-muted">Loading…</span>
      </div>
    </div>
  );
}
