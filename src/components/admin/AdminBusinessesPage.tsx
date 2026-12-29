import { useEffect, useMemo, useState } from "react";
import { Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { api, type Business } from "../../api";
import { Modal } from "../Modal";
import { PAGE_SIZE, Pagination } from "../Pagination";

export function AdminBusinessesPage() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [search, setSearch] = useState("");
  const [industryFilter, setIndustryFilter] = useState("");
  const [page, setPage] = useState(1);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingBiz, setEditingBiz] = useState<Business | null>(null);
  const [viewingBiz, setViewingBiz] = useState<Business | null>(null);
  const [deletingBiz, setDeletingBiz] = useState<Business | null>(null);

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

  useEffect(() => {
    setPage(1);
  }, [industryFilter, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function openAdd() {
    setEditingBiz(null);
    setForm({ name: "", code: "", industry: "Retail & Commerce", owner_name: "", email: "" });
    setFormModalOpen(true);
  }

  function openEdit(b: Business) {
    setEditingBiz(b);
    setForm({
      name: b.name,
      code: b.code,
      industry: b.industry,
      owner_name: b.owner_name,
      email: b.email,
    });
    setFormModalOpen(true);
  }

  async function handleSaveBusiness(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (editingBiz) {
        const updated = await api.updateBusiness(editingBiz.id, form);
        setMessage(`Updated ${updated.name} (${updated.code}).`);
      } else {
        const created = await api.createBusiness(form);
        setMessage(`Added ${created.name} (${created.code}).`);
      }
      setFormModalOpen(false);
      await loadBusinesses();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!deletingBiz) return;
    setBusy(true);
    setError(null);
    try {
      await api.deleteBusiness(deletingBiz.id);
      setMessage(`Deleted ${deletingBiz.name}.`);
      setDeletingBiz(null);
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
        <button onClick={openAdd} className="btn-ember flex items-center gap-1.5">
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
                <th className="px-4 py-2.5 text-right font-medium">Records</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {paged.map((b) => (
                <tr key={b.id} className="hover:bg-[var(--bg-hover)]">
                  <td className="px-4 py-3">
                    <div className="font-medium">{b.name}</div>
                    <div className="text-xs text-[var(--text-muted)]">{b.code}</div>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">{b.industry}</td>
                  <td className="px-4 py-3 text-[var(--text-muted)]">{b.owner_name || "—"}</td>
                  <td className="px-4 py-3 text-right">{b.branches_count}</td>
                  <td className="px-4 py-3 text-right">{b.records_count}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setViewingBiz(b)}
                        className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="View"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => openEdit(b)}
                        className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--accent-ember)] cursor-pointer"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeletingBiz(b)}
                        className="p-1.5 rounded hover:bg-[var(--bg-panel)] text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[var(--text-muted)]">
                    No matching businesses.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination totalItems={filtered.length} currentPage={page} onPageChange={setPage} />
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={formModalOpen}
        title={editingBiz ? "Edit Business" : "Add Business"}
        onClose={() => setFormModalOpen(false)}
      >
        <form onSubmit={handleSaveBusiness} className="space-y-3">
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
              onClick={() => setFormModalOpen(false)}
              className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-ember">
              {busy ? "Saving..." : editingBiz ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal open={Boolean(viewingBiz)} title="Business Details" onClose={() => setViewingBiz(null)}>
        {viewingBiz && (
          <div className="grid grid-cols-2 gap-3 p-3 rounded bg-[var(--bg-panel)] border border-[var(--border-subtle)] text-sm tabular-nums">
            <div>
              <div className="text-xs text-[var(--text-muted)]">Name</div>
              <div className="font-medium">{viewingBiz.name}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-muted)]">Code</div>
              <div className="font-mono text-xs">{viewingBiz.code}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-muted)]">Industry</div>
              <div>{viewingBiz.industry}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-muted)]">Owner</div>
              <div>{viewingBiz.owner_name || "—"}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-muted)]">Email</div>
              <div>{viewingBiz.email || "—"}</div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-muted)]">Branches / Products / Records</div>
              <div className="font-medium">
                {viewingBiz.branches_count} / {viewingBiz.products_count} / {viewingBiz.records_count}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={Boolean(deletingBiz)}
        title="Delete Business"
        onClose={() => setDeletingBiz(null)}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4 text-sm">
          <p className="text-[var(--text-secondary)]">
            Delete <strong>{deletingBiz?.name}</strong> and all its branches, products, and records?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeletingBiz(null)}
              className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleDelete}
              className="px-4 py-2 rounded-md bg-[var(--accent-rose)] text-white text-sm font-medium cursor-pointer"
            >
              {busy ? "Deleting..." : "Delete"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
