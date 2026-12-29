import { useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { api, type Business } from "../../api";
import { Modal } from "../Modal";

export function AdminBusinessesPage() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [search, setSearch] = useState("");
  const [industryFilter, setIndustryFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    code: "",
    industry: "Retail & Commerce",
    owner_name: "",
    email: "",
  });

  async function loadBusinesses() {
    setError(null);
    try {
      const res = await api.getBusinesses();
      setBusinesses(res.businesses);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    loadBusinesses();
  }, []);

  const industries = useMemo(() => {
    const s = new Set<string>();
    businesses.forEach((b) => s.add(b.industry));
    return Array.from(s).sort();
  }, [businesses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return businesses.filter((b) => {
      if (industryFilter && b.industry !== industryFilter) return false;
      if (
        q &&
        !b.name.toLowerCase().includes(q) &&
        !b.code.toLowerCase().includes(q) &&
        !b.owner_name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [businesses, industryFilter, search]);

  async function handleCreateBusiness(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const created = await api.createBusiness(form);
      setMessage(`Added ${created.name} (${created.code}).`);
      setForm({ name: "", code: "", industry: "Retail & Commerce", owner_name: "", email: "" });
      setModalOpen(false);
      await loadBusinesses();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Businesses</h1>
        <button onClick={() => setModalOpen(true)} className="btn-ember flex items-center gap-1.5">
          <Plus className="w-4 h-4" />
          <span>Add Business</span>
        </button>
      </div>

      {message && (
        <div className="p-3 rounded-md border border-[var(--accent-emerald)]/30 bg-[var(--accent-emerald)]/10 text-[var(--accent-emerald)] text-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-md border border-[var(--accent-rose)]/30 bg-[var(--accent-rose)]/10 text-[var(--accent-rose)] text-sm">
          {error}
        </div>
      )}

      <div className="dtechel-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            className="dtechel-input !pl-9"
            placeholder="Search by name, code, or owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="dtechel-input !w-52"
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
        >
          <option value="">All Industries</option>
          {industries.map((ind) => (
            <option key={ind} value={ind}>
              {ind}
            </option>
          ))}
        </select>
      </div>

      <div className="dtechel-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <h2 className="text-sm font-semibold">Directory</h2>
          <span className="text-xs text-[var(--text-muted)]">{filtered.length}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm tabular-nums">
            <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
              <tr>
                <th className="px-4 py-2.5 text-left font-medium">Business</th>
                <th className="px-4 py-2.5 text-left font-medium">Industry</th>
                <th className="px-4 py-2.5 text-left font-medium">Owner</th>
                <th className="px-4 py-2.5 text-right font-medium">Branches</th>
                <th className="px-4 py-2.5 text-right font-medium">Products</th>
                <th className="px-4 py-2.5 text-right font-medium">Records</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-3">
                    <div className="font-medium">{b.name}</div>
                    <div className="text-xs text-[var(--text-muted)]">{b.code}</div>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">{b.industry}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">{b.owner_name || "—"}</td>
                  <td className="px-4 py-3 text-right">{b.branches_count}</td>
                  <td className="px-4 py-3 text-right">{b.products_count}</td>
                  <td className="px-4 py-3 text-right">{b.records_count}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--text-muted)]">
                    No matching businesses.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title="Add Business" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreateBusiness} className="space-y-3">
          <input
            required
            className="dtechel-input"
            placeholder="Business Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            required
            className="dtechel-input"
            placeholder="Code (e.g. BIZ-KSE)"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
          />
          <input
            className="dtechel-input"
            placeholder="Industry"
            value={form.industry}
            onChange={(e) => setForm({ ...form, industry: e.target.value })}
          />
          <input
            className="dtechel-input"
            placeholder="Owner"
            value={form.owner_name}
            onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
          />
          <input
            type="email"
            className="dtechel-input"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-ember">
              {busy ? "Saving..." : "Save Business"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
