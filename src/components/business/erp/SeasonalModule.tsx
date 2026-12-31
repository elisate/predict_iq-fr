import { type ExternalFactor } from "../../../api";

interface SeasonalModuleProps {
  factors: ExternalFactor[];
}

export function SeasonalModule({ factors }: SeasonalModuleProps) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold">Market &amp; Seasonal Factors</h3>
        <p className="text-xs text-[var(--text-muted)]">External holiday, inflation, and weather context ({factors.length} entries)</p>
      </div>
      <div className="dtechel-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm tabular-nums">
            <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Period</th>
                <th className="px-4 py-2.5 text-center font-medium">Holiday</th>
                <th className="px-4 py-2.5 text-right font-medium">Seasonal Index</th>
                <th className="px-4 py-2.5 text-right font-medium">Inflation %</th>
                <th className="px-4 py-2.5 text-left font-medium">Weather</th>
                <th className="px-4 py-2.5 text-left font-medium">Local Event</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {factors.map((f) => (
                <tr key={f.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-2.5 font-mono text-xs">{f.year}-{String(f.month).padStart(2, "0")}</td>
                  <td className="px-4 py-2.5 text-center">{f.is_holiday_season ? "Yes" : "No"}</td>
                  <td className="px-4 py-2.5 text-right">{f.seasonal_index}</td>
                  <td className="px-4 py-2.5 text-right">{f.inflation_rate}%</td>
                  <td className="px-4 py-2.5">{f.weather_condition}</td>
                  <td className="px-4 py-2.5 text-[var(--text-muted)]">{f.local_event || "—"}</td>
                </tr>
              ))}
              {factors.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                    No seasonal factors recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
