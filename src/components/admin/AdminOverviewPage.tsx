import { useEffect, useMemo, useState } from "react";
import { Building2, DollarSign, FileSpreadsheet, GitBranch, Search } from "lucide-react";
import { api, type AdminOverview } from "../../api";

export function AdminOverviewPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getAdminOverview()
      .then(setOverview)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  const filteredBusinesses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (overview?.businesses ?? []).filter(
      (b) =>
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q) ||
        b.industry.toLowerCase().includes(q)
    );
  }, [overview, search]);

  if (loading && !overview) {
    return <div className="text-sm text-[var(--text-muted)] py-12 text-center">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 rounded-md border border-[var(--accent-rose)]/30 bg-[var(--accent-rose)]/10 text-[var(--accent-rose)] text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <div className="dtechel-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Businesses</p>
            <p className="text-2xl font-semibold mt-1">{overview?.total_businesses ?? 0}</p>
          </div>
          <Building2 className="w-5 h-5 text-[var(--text-muted)]" />
        </div>
        <div className="dtechel-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Branches</p>
            <p className="text-2xl font-semibold mt-1">{overview?.total_branches ?? 0}</p>
          </div>
          <GitBranch className="w-5 h-5 text-[var(--text-muted)]" />
        </div>
        <div className="dtechel-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Records</p>
            <p className="text-2xl font-semibold mt-1">{overview?.total_records ?? 0}</p>
          </div>
          <FileSpreadsheet className="w-5 h-5 text-[var(--text-muted)]" />
        </div>
        <div className="dtechel-card p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Total Profit</p>
            <p className="text-2xl font-semibold text-[var(--accent-emerald)] mt-1">
              ${(overview?.total_profit ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
          </div>
          <DollarSign className="w-5 h-5 text-[var(--accent-emerald)]" />
        </div>
      </div>

      <div className="dtechel-card p-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            className="dtechel-input !pl-9"
            placeholder="Filter businesses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="dtechel-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-semibold">Registered Businesses</h2>
          <span className="text-xs text-[var(--text-muted)]">{filteredBusinesses.length}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm tabular-nums">
            <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Business</th>
                <th className="px-4 py-2.5 text-left font-medium">Industry</th>
                <th className="px-4 py-2.5 text-right font-medium">Branches</th>
                <th className="px-4 py-2.5 text-right font-medium">Products</th>
                <th className="px-4 py-2.5 text-right font-medium">Records</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredBusinesses.map((b) => (
                <tr key={b.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-3">
                    <div className="font-medium">{b.name}</div>
                    <div className="text-xs text-[var(--text-muted)]">{b.code}</div>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">{b.industry}</td>
                  <td className="px-4 py-3 text-right">{b.branches_count}</td>
                  <td className="px-4 py-3 text-right">{b.products_count}</td>
                  <td className="px-4 py-3 text-right">{b.records_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
