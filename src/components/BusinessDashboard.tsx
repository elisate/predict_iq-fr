import { useEffect, useState } from "react";
import { BarChart3, Eye, Package, Plus, RefreshCw, Store, TrendingUp } from "lucide-react";
import {
  api,
  type Branch,
  type Business,
  type BusinessRecord,
  type ModelTrainingRun,
  type PredictionResponse,
  type Product,
} from "../api";
import { ModelEvaluationModal } from "./ModelEvaluationModal";

interface BusinessDashboardProps {
  section: "forecast" | "transactions" | "catalog" | "models";
  businesses: Business[];
  selectedBusinessId: number | null;
  onChangeBusiness: (id: number) => void;
  onRefreshBusinesses: () => void;
}

export function BusinessDashboard({
  section,
  businesses,
  selectedBusinessId,
  onChangeBusiness,
  onRefreshBusinesses,
}: BusinessDashboardProps) {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [records, setRecords] = useState<BusinessRecord[]>([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [modelRuns, setModelRuns] = useState<ModelTrainingRun[]>([]);
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [selectedBranchFilter, setSelectedBranchFilter] = useState<number | undefined>(undefined);
  const [targetYear, setTargetYear] = useState<string>("");
  const [targetMonth, setTargetMonth] = useState<string>("");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedRun, setSelectedRun] = useState<ModelTrainingRun | null>(null);

  const [recordForm, setRecordForm] = useState({
    branch: "",
    product: "",
    record_date: new Date().toISOString().slice(0, 10),
    units_stocked: "60",
    units_sold: "50",
    marketing_spend: "200",
    notes: "",
  });

  const [branchForm, setBranchForm] = useState({
    name: "",
    code: "",
    location: "",
    region: "",
    tier: "Standard",
  });

  const [productForm, setProductForm] = useState({
    name: "",
    sku: "",
    category: "Electronics",
    unit_cost: "",
    unit_price: "",
  });

  async function loadBusinessData(bizId: number, branchId?: number) {
    setError(null);
    try {
      const [bRes, pRes, rRes, runsRes] = await Promise.all([
        api.getBranches(bizId),
        api.getProducts(bizId),
        api.getRecords({ business_id: bizId, branch_id: branchId, limit: 60 }),
        api.getModelRuns(bizId),
      ]);
      setBranches(bRes.branches);
      setProducts(pRes.products);
      setRecords(rRes.records);
      setTotalRecords(rRes.total_count);
      setModelRuns(runsRes.runs);

      if (bRes.branches.length > 0 && !recordForm.branch) {
        setRecordForm((f) => ({ ...f, branch: String(bRes.branches[0].id) }));
      }
      if (pRes.products.length > 0 && !recordForm.product) {
        setRecordForm((f) => ({ ...f, product: String(pRes.products[0].id) }));
      }

      if (rRes.total_count > 0) {
        try {
          const pred = await api.getPredictions({
            business_id: bizId,
            branch_id: branchId,
            year: targetYear ? Number(targetYear) : undefined,
            month: targetMonth ? Number(targetMonth) : undefined,
          });
          setPrediction(pred);
        } catch {
          setPrediction(null);
        }
      } else {
        setPrediction(null);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    if (selectedBusinessId) {
      setSelectedBranchFilter(undefined);
      loadBusinessData(selectedBusinessId);
    }
  }, [selectedBusinessId]);

  useEffect(() => {
    if (selectedBusinessId) {
      loadBusinessData(selectedBusinessId, selectedBranchFilter);
    }
  }, [selectedBranchFilter]);

  async function handleAddRecord(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.createRecord({
        business: selectedBusinessId,
        branch: Number(recordForm.branch),
        product: Number(recordForm.product),
        record_date: recordForm.record_date,
        units_stocked: Number(recordForm.units_stocked),
        units_sold: Number(recordForm.units_sold),
        marketing_spend: Number(recordForm.marketing_spend),
        notes: recordForm.notes,
      });
      setMessage("Saved.");
      setRecordForm((f) => ({ ...f, notes: "" }));
      await loadBusinessData(selectedBusinessId, selectedBranchFilter);
      onRefreshBusinesses();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRetrain() {
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await api.retrainModel(selectedBusinessId);
      setMessage(res.training_run.promoted ? `Promoted ${res.training_run.model_version}.` : "Kept production model.");
      await loadBusinessData(selectedBusinessId, selectedBranchFilter);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddBranch(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    try {
      await api.createBranch({ ...branchForm, business: selectedBusinessId });
      setMessage(`Branch "${branchForm.name}" added.`);
      setBranchForm({ name: "", code: "", location: "", region: "", tier: "Standard" });
      await loadBusinessData(selectedBusinessId, selectedBranchFilter);
      onRefreshBusinesses();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    try {
      await api.createProduct({ ...productForm, business: selectedBusinessId });
      setMessage(`Product "${productForm.name}" added.`);
      setProductForm({ name: "", sku: "", category: "Electronics", unit_cost: "", unit_price: "" });
      await loadBusinessData(selectedBusinessId, selectedBranchFilter);
      onRefreshBusinesses();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const totalPredProfit =
    prediction?.branch_summaries.reduce((acc, b) => acc + b.total_predicted_profit, 0) ?? 0;
  const topRec = prediction?.predictions?.[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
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

        <button
          onClick={handleRetrain}
          disabled={busy || !selectedBusinessId}
          className="btn-ember flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${busy ? "animate-spin" : ""}`} />
          <span>Retrain</span>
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

      {/* FORECAST SECTION */}
      {section === "forecast" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
            <div className="dtechel-card p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Profit ({prediction?.target_period ?? "—"})</p>
                <p className="text-2xl font-semibold text-[var(--accent-emerald)] mt-1">
                  ${totalPredProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              <TrendingUp className="w-5 h-5 text-[var(--accent-emerald)]" />
            </div>
            <div className="dtechel-card p-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-[var(--text-muted)]">Top Product</p>
                <p className="text-base font-semibold mt-1 truncate">{topRec ? topRec.product_name : "—"}</p>
                <p className="text-xs text-[var(--text-muted)] truncate">{topRec ? topRec.branch_name : ""}</p>
              </div>
              <Package className="w-5 h-5 text-[var(--accent-ember)] shrink-0" />
            </div>
            <div className="dtechel-card p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Branches</p>
                <p className="text-2xl font-semibold mt-1">{branches.length}</p>
              </div>
              <Store className="w-5 h-5 text-[var(--text-muted)]" />
            </div>
            <div className="dtechel-card p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-[var(--text-muted)]">Model R&sup2;</p>
                <p className="text-2xl font-semibold mt-1">
                  {prediction?.metrics?.r2_score?.toFixed(3) ?? "—"}
                </p>
              </div>
              <BarChart3 className="w-5 h-5 text-[var(--text-muted)]" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              className="dtechel-input !w-64"
              value={selectedBranchFilter ?? ""}
              onChange={(e) => setSelectedBranchFilter(e.target.value ? Number(e.target.value) : undefined)}
            >
              <option value="">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} — {b.location}
                </option>
              ))}
            </select>
            <input
              type="number"
              className="dtechel-input !w-28"
              placeholder="Year"
              value={targetYear}
              onChange={(e) => setTargetYear(e.target.value)}
            />
            <input
              type="number"
              min="1"
              max="12"
              className="dtechel-input !w-28"
              placeholder="Month"
              value={targetMonth}
              onChange={(e) => setTargetMonth(e.target.value)}
            />
            <button
              type="button"
              onClick={() => selectedBusinessId && loadBusinessData(selectedBusinessId, selectedBranchFilter)}
              className="px-3.5 py-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-hover)] text-sm font-medium cursor-pointer"
            >
              Apply
            </button>
          </div>

          {prediction && prediction.branch_summaries.length > 0 ? (
            <>
              <div className="dtechel-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
                  <h2 className="text-sm font-semibold">By Branch ({prediction.target_period})</h2>
                  <span className="text-xs text-[var(--text-muted)] font-mono">{prediction.model_version}</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm tabular-nums">
                    <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                      <tr>
                        <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                        <th className="px-4 py-2.5 text-left font-medium">Location</th>
                        <th className="px-4 py-2.5 text-right font-medium">Profit</th>
                        <th className="px-4 py-2.5 text-right font-medium">Budget</th>
                        <th className="px-4 py-2.5 text-right font-medium">ROI</th>
                        <th className="px-4 py-2.5 text-left font-medium">Top Product</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {prediction.branch_summaries.map((b) => (
                        <tr key={b.branch_id} className="hover:bg-[var(--bg-hover)]">
                          <td className="px-4 py-3 font-medium">{b.branch_name}</td>
                          <td className="px-4 py-3 text-[var(--text-muted)]">{b.branch_location}</td>
                          <td className="px-4 py-3 text-right font-medium text-[var(--accent-emerald)]">
                            ${b.total_predicted_profit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-4 py-3 text-right text-[var(--text-secondary)]">
                            ${b.total_recommended_investment.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-4 py-3 text-right text-[var(--text-muted)]">{b.branch_expected_roi_pct}%</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-[var(--accent-ember)]/15 text-[var(--accent-ember)]">
                              {b.top_product_name}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="dtechel-card overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[var(--border-subtle)]">
                  <h2 className="text-sm font-semibold">By Product</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm tabular-nums">
                    <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                      <tr>
                        <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                        <th className="px-4 py-2.5 text-left font-medium">Product</th>
                        <th className="px-4 py-2.5 text-right font-medium">Prior</th>
                        <th className="px-4 py-2.5 text-right font-medium">Forecast</th>
                        <th className="px-4 py-2.5 text-right font-medium">ROI</th>
                        <th className="px-4 py-2.5 text-right font-medium">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {prediction.predictions.slice(0, 30).map((p, idx) => (
                        <tr key={`${p.branch_id}-${p.product_id}-${idx}`} className="hover:bg-[var(--bg-hover)]">
                          <td className="px-4 py-2.5">
                            <div className="font-medium">{p.branch_name}</div>
                            <div className="text-xs text-[var(--text-muted)]">{p.branch_location}</div>
                          </td>
                          <td className="px-4 py-2.5 text-[var(--text-secondary)]">{p.product_name}</td>
                          <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">${p.last_month_profit.toFixed(2)}</td>
                          <td className="px-4 py-2.5 text-right font-medium text-[var(--accent-emerald)]">
                            ${p.predicted_profit.toFixed(2)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-[var(--text-muted)]">{p.expected_roi_pct}%</td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs">{p.investment_score}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="dtechel-card p-8 text-center text-sm text-[var(--text-muted)]">
              No forecast yet. Add transactions and retrain.
            </div>
          )}
        </div>
      )}

      {/* TRANSACTIONS SECTION */}
      {section === "transactions" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="dtechel-card p-5 h-fit">
            <h2 className="text-sm font-semibold mb-4">Add Transaction</h2>
            <form onSubmit={handleAddRecord} className="space-y-3">
              <select
                required
                className="dtechel-input"
                value={recordForm.branch}
                onChange={(e) => setRecordForm({ ...recordForm, branch: e.target.value })}
              >
                <option value="">Branch...</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.location})
                  </option>
                ))}
              </select>
              <select
                required
                className="dtechel-input"
                value={recordForm.product}
                onChange={(e) => setRecordForm({ ...recordForm, product: e.target.value })}
              >
                <option value="">Product...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (${p.unit_price})
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                className="dtechel-input"
                value={recordForm.record_date}
                onChange={(e) => setRecordForm({ ...recordForm, record_date: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min="0"
                  required
                  className="dtechel-input"
                  placeholder="Stocked"
                  value={recordForm.units_stocked}
                  onChange={(e) => setRecordForm({ ...recordForm, units_stocked: e.target.value })}
                />
                <input
                  type="number"
                  min="0"
                  required
                  className="dtechel-input"
                  placeholder="Sold"
                  value={recordForm.units_sold}
                  onChange={(e) => setRecordForm({ ...recordForm, units_sold: e.target.value })}
                />
              </div>
              <input
                type="number"
                step="0.01"
                min="0"
                className="dtechel-input"
                placeholder="Marketing ($)"
                value={recordForm.marketing_spend}
                onChange={(e) => setRecordForm({ ...recordForm, marketing_spend: e.target.value })}
              />
              <input
                className="dtechel-input"
                placeholder="Notes"
                value={recordForm.notes}
                onChange={(e) => setRecordForm({ ...recordForm, notes: e.target.value })}
              />
              <button type="submit" disabled={busy} className="btn-ember w-full flex items-center justify-center gap-1.5">
                <Plus className="w-4 h-4" />
                <span>Save</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 dtechel-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h2 className="text-sm font-semibold">History</h2>
              <span className="text-xs text-[var(--text-muted)]">{totalRecords}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm tabular-nums">
                <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">Date</th>
                    <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                    <th className="px-4 py-2.5 text-left font-medium">Product</th>
                    <th className="px-4 py-2.5 text-right font-medium">Sold</th>
                    <th className="px-4 py-2.5 text-right font-medium">Revenue</th>
                    <th className="px-4 py-2.5 text-right font-medium">Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {records.map((r) => (
                    <tr key={r.id} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 text-[var(--text-muted)] whitespace-nowrap">{r.record_date}</td>
                      <td className="px-4 py-2.5">{r.branch_name}</td>
                      <td className="px-4 py-2.5 text-[var(--text-secondary)]">{r.product_name}</td>
                      <td className="px-4 py-2.5 text-right">{r.units_sold}</td>
                      <td className="px-4 py-2.5 text-right">${Number(r.revenue).toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-right font-medium text-[var(--accent-emerald)]">
                        ${Number(r.profit).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CATALOG SECTION (BRANCHES & PRODUCTS) */}
      {section === "catalog" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="dtechel-card p-5">
              <h2 className="text-sm font-semibold mb-4">New Branch</h2>
              <form onSubmit={handleAddBranch} className="space-y-3">
                <input
                  required
                  className="dtechel-input"
                  placeholder="Name"
                  value={branchForm.name}
                  onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    className="dtechel-input"
                    placeholder="Code"
                    value={branchForm.code}
                    onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value.toUpperCase() })}
                  />
                  <select
                    className="dtechel-input"
                    value={branchForm.tier}
                    onChange={(e) => setBranchForm({ ...branchForm, tier: e.target.value })}
                  >
                    <option value="Flagship">Flagship</option>
                    <option value="Standard">Standard</option>
                    <option value="Express">Express</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    className="dtechel-input"
                    placeholder="Location"
                    value={branchForm.location}
                    onChange={(e) => setBranchForm({ ...branchForm, location: e.target.value })}
                  />
                  <input
                    className="dtechel-input"
                    placeholder="Region"
                    value={branchForm.region}
                    onChange={(e) => setBranchForm({ ...branchForm, region: e.target.value })}
                  />
                </div>
                <button type="submit" disabled={busy} className="btn-ember flex items-center gap-1.5">
                  <Plus className="w-4 h-4" />
                  <span>Add Branch</span>
                </button>
              </form>
            </div>
            <div className="dtechel-card p-4 space-y-2">
              {branches.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-2 border-b border-[var(--border-subtle)] last:border-0 text-sm">
                  <div>
                    <span className="font-medium">{b.name}</span>{" "}
                    <span className="text-xs text-[var(--text-muted)]">({b.code})</span>
                    <div className="text-xs text-[var(--text-muted)]">{b.location}</div>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{b.tier}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="dtechel-card p-5">
              <h2 className="text-sm font-semibold mb-4">New Product</h2>
              <form onSubmit={handleAddProduct} className="space-y-3">
                <input
                  required
                  className="dtechel-input"
                  placeholder="Name"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    className="dtechel-input"
                    placeholder="SKU"
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value.toUpperCase() })}
                  />
                  <input
                    required
                    className="dtechel-input"
                    placeholder="Category"
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    step="0.01"
                    required
                    className="dtechel-input"
                    placeholder="Cost ($)"
                    value={productForm.unit_cost}
                    onChange={(e) => setProductForm({ ...productForm, unit_cost: e.target.value })}
                  />
                  <input
                    type="number"
                    step="0.01"
                    required
                    className="dtechel-input"
                    placeholder="Price ($)"
                    value={productForm.unit_price}
                    onChange={(e) => setProductForm({ ...productForm, unit_price: e.target.value })}
                  />
                </div>
                <button type="submit" disabled={busy} className="btn-ember flex items-center gap-1.5">
                  <Plus className="w-4 h-4" />
                  <span>Add Product</span>
                </button>
              </form>
            </div>
            <div className="dtechel-card p-4 space-y-2">
              {products.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-2 border-b border-[var(--border-subtle)] last:border-0 text-sm">
                  <div>
                    <span className="font-medium">{p.name}</span>{" "}
                    <span className="text-xs text-[var(--text-muted)]">[{p.category}]</span>
                  </div>
                  <span className="text-xs text-[var(--accent-emerald)] font-mono">
                    ${p.unit_cost} / ${p.unit_price}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODEL RUNS SECTION */}
      {section === "models" && (
        <div className="space-y-6">
          {modelRuns[0] && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 tabular-nums">
              <div className="dtechel-card p-4">
                <p className="text-xs text-[var(--text-muted)]">R&sup2; Score</p>
                <p className="text-xl font-semibold text-[var(--accent-emerald)] mt-1">
                  {modelRuns[0].profit_r2.toFixed(3)}
                </p>
              </div>
              <div className="dtechel-card p-4">
                <p className="text-xs text-[var(--text-muted)]">MAE</p>
                <p className="text-xl font-semibold mt-1">${modelRuns[0].profit_mae.toFixed(2)}</p>
              </div>
              <div className="dtechel-card p-4">
                <p className="text-xs text-[var(--text-muted)]">Accuracy</p>
                <p className="text-xl font-semibold mt-1">{(modelRuns[0].invest_accuracy * 100).toFixed(1)}%</p>
              </div>
              <div className="dtechel-card p-4">
                <p className="text-xs text-[var(--text-muted)]">Precision</p>
                <p className="text-xl font-semibold mt-1">{(modelRuns[0].invest_precision * 100).toFixed(1)}%</p>
              </div>
              <div className="dtechel-card p-4">
                <p className="text-xs text-[var(--text-muted)]">Recall</p>
                <p className="text-xl font-semibold mt-1">{(modelRuns[0].invest_recall * 100).toFixed(1)}%</p>
              </div>
              <div className="dtechel-card p-4">
                <p className="text-xs text-[var(--text-muted)]">F1 Score</p>
                <p className="text-xl font-semibold text-[var(--accent-ember)] mt-1">
                  {(modelRuns[0].invest_f1 * 100).toFixed(1)}%
                </p>
              </div>
            </div>
          )}

          <div className="dtechel-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h2 className="text-sm font-semibold">Model Training &amp; Validation History (.joblib)</h2>
              <span className="text-xs text-[var(--text-muted)]">{modelRuns.length}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm tabular-nums">
                <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-medium">Ver</th>
                    <th className="px-4 py-2.5 text-right font-medium">R&sup2; / MAE</th>
                    <th className="px-4 py-2.5 text-right font-medium">Acc</th>
                    <th className="px-4 py-2.5 text-right font-medium">Prec</th>
                    <th className="px-4 py-2.5 text-right font-medium">Recall</th>
                    <th className="px-4 py-2.5 text-right font-medium">F1</th>
                    <th className="px-4 py-2.5 text-left font-medium">Fit</th>
                    <th className="px-4 py-2.5 text-left font-medium">Status</th>
                    <th className="px-4 py-2.5 text-right font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {modelRuns.map((r) => (
                    <tr key={r.id} className="hover:bg-[var(--bg-hover)]">
                      <td className="px-4 py-2.5 font-mono text-xs">{r.model_version}</td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <span className="text-[var(--accent-emerald)]">{r.profit_r2.toFixed(3)}</span>
                        <span className="text-xs text-[var(--text-muted)]"> / ${r.profit_mae.toFixed(0)}</span>
                      </td>
                      <td className="px-4 py-2.5 text-right">{(r.invest_accuracy * 100).toFixed(1)}%</td>
                      <td className="px-4 py-2.5 text-right">{(r.invest_precision * 100).toFixed(1)}%</td>
                      <td className="px-4 py-2.5 text-right">{(r.invest_recall * 100).toFixed(1)}%</td>
                      <td className="px-4 py-2.5 text-right font-medium">{(r.invest_f1 * 100).toFixed(1)}%</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                            r.fit_status === "Best Fit"
                              ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                              : r.fit_status === "Overfit"
                              ? "bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]"
                              : "bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]"
                          }`}
                        >
                          {r.fit_status}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                            r.promoted
                              ? "bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]"
                              : "bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]"
                          }`}
                        >
                          {r.is_production ? "Production" : r.promoted ? "Promoted" : "Rejected"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() => setSelectedRun(r)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-strong)] bg-[var(--bg-panel)] hover:bg-[var(--bg-hover)] text-xs font-medium cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {modelRuns.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-8 text-center text-[var(--text-muted)]">
                        No training runs yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ModelEvaluationModal run={selectedRun} onClose={() => setSelectedRun(null)} />
    </div>
  );
}
