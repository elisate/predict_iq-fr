import { RefreshCw } from "lucide-react";
import type { Business } from "../../api";

interface BusinessHeaderBarProps {
  businesses: Business[];
  selectedBusinessId: number | null;
  onChangeBusiness?: (id: number) => void;
  onRetrain?: () => void;
  busy?: boolean;
  actions?: React.ReactNode;
}

export function BusinessHeaderBar({
  businesses,
  selectedBusinessId,
  onRetrain,
  busy,
  actions,
}: BusinessHeaderBarProps) {
  const activeBusiness = businesses.find((b) => b.id === selectedBusinessId) || businesses[0];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="text-base font-semibold tracking-tight">
          {activeBusiness ? activeBusiness.name : "Business Workspace"}
        </div>
        {activeBusiness && (
          <div className="text-xs text-[var(--text-muted)]">
            {activeBusiness.code} &middot; {activeBusiness.industry}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {actions}
        {onRetrain && (
          <button
            onClick={onRetrain}
            disabled={busy || !selectedBusinessId}
            className="btn-ember flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} />
            <span>Retrain</span>
          </button>
        )}
      </div>
    </div>
  );
}
