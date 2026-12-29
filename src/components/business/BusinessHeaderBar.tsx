import { RefreshCw } from "lucide-react";
import type { Business } from "../../api";

interface BusinessHeaderBarProps {
  businesses: Business[];
  selectedBusinessId: number | null;
  onChangeBusiness: (id: number) => void;
  onRetrain?: () => void;
  busy?: boolean;
  actions?: React.ReactNode;
}

export function BusinessHeaderBar({
  businesses,
  selectedBusinessId,
  onChangeBusiness,
  onRetrain,
  busy,
  actions,
}: BusinessHeaderBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <select
        className="dtechel-input !w-64"
        value={selectedBusinessId ?? ""}
        onChange={(e) => onChangeBusiness(Number(e.target.value))}
      >
        {businesses.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name} ({b.code})
          </option>
        ))}
      </select>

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
