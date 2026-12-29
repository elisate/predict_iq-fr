import { useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { api, type Branch, type Business, type Product } from "../../api";
import { Modal } from "../Modal";
import { BusinessHeaderBar } from "./BusinessHeaderBar";

interface CatalogPageProps {
  businesses: Business[];
  selectedBusinessId: number | null;
  onChangeBusiness: (id: number) => void;
  onRefreshBusinesses: () => void;
}

type CatalogTab = "branches" | "products";

export function CatalogPage({
  businesses,
  selectedBusinessId,
  onChangeBusiness,
  onRefreshBusinesses,
}: CatalogPageProps) {
  const [activeTab, setActiveTab] = useState<CatalogTab>("branches");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [branchModal, setBranchModal] = useState(false);
  const [productModal, setProductModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  async function loadCatalog(bizId: number) {
    setError(null);
    try {
      const [bRes, pRes] = await Promise.all([api.getBranches(bizId), api.getProducts(bizId)]);
      setBranches(bRes.branches);
      setProducts(pRes.products);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    if (selectedBusinessId) {
      loadCatalog(selectedBusinessId);
    }
  }, [selectedBusinessId]);

  const categories = useMemo(() => {
    const s = new Set<string>();
    products.forEach((p) => s.add(p.category));
    return Array.from(s).sort();
  }, [products]);

  const filteredBranches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return branches.filter((b) => {
      if (tierFilter && b.tier !== tierFilter) return false;
      if (
        q &&
        !b.name.toLowerCase().includes(q) &&
        !b.location.toLowerCase().includes(q) &&
        !b.code.toLowerCase().includes(q) &&
        !b.region.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [branches, tierFilter, search]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.sku.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, categoryFilter, search]);

  async function handleAddBranch(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBusinessId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.createBranch({ ...branchForm, business: selectedBusinessId });
      setMessage(`Branch "${branchForm.name}" added.`);
      setBranchForm({ name: "", code: "", location: "", region: "", tier: "Standard" });
      setBranchModal(false);
      await loadCatalog(selectedBusinessId);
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
    setMessage(null);
    try {
      await api.createProduct({ ...productForm, business: selectedBusinessId });
      setMessage(`Product "${productForm.name}" added.`);
      setProductForm({ name: "", sku: "", category: "Electronics", unit_cost: "", unit_price: "" });
      setProductModal(false);
      await loadCatalog(selectedBusinessId);
      onRefreshBusinesses();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <BusinessHeaderBar
        businesses={businesses}
        selectedBusinessId={selectedBusinessId}
        onChangeBusiness={onChangeBusiness}
        actions={
          activeTab === "branches" ? (
            <button onClick={() => setBranchModal(true)} className="btn-ember flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Add Branch</span>
            </button>
          ) : (
            <button onClick={() => setProductModal(true)} className="btn-ember flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
          )
        }
      />

      {/* Switch Tabs: Branches | Products */}
      <div className="flex gap-1 border-b border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => {
            setActiveTab("branches");
            setSearch("");
          }}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
            activeTab === "branches"
              ? "border-[var(--accent-ember)] text-[var(--text-primary)]"
              : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          }`}
        >
          Branches ({branches.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab("products");
            setSearch("");
          }}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
            activeTab === "products"
              ? "border-[var(--accent-ember)] text-[var(--text-primary)]"
              : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          }`}
        >
          Products ({products.length})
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

      {/* Search & Tab-Specific Filter */}
      <div className="dtechel-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-2.5" />
          <input
            className="dtechel-input !pl-9"
            placeholder={activeTab === "branches" ? "Search branches, location, or code..." : "Search products, SKU, or category..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {activeTab === "branches" ? (
          <select className="dtechel-input !w-44" value={tierFilter} onChange={(e) => setTierFilter(e.target.value)}>
            <option value="">All Tiers</option>
            <option value="Flagship">Flagship</option>
            <option value="Standard">Standard</option>
            <option value="Express">Express</option>
          </select>
        ) : (
          <select
            className="dtechel-input !w-48"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Active Tab Table */}
      {activeTab === "branches" ? (
        <div className="dtechel-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-semibold">Branches</h2>
            <span className="text-xs text-[var(--text-muted)]">{filteredBranches.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm tabular-nums">
              <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Code</th>
                  <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                  <th className="px-4 py-2.5 text-left font-medium">Location</th>
                  <th className="px-4 py-2.5 text-left font-medium">Region</th>
                  <th className="px-4 py-2.5 text-left font-medium">Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredBranches.map((b) => (
                  <tr key={b.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="px-4 py-2.5 font-mono text-xs text-[var(--text-muted)]">{b.code}</td>
                    <td className="px-4 py-2.5 font-medium">{b.name}</td>
                    <td className="px-4 py-2.5 text-[var(--text-muted)]">{b.location}</td>
                    <td className="px-4 py-2.5 text-[var(--text-muted)]">{b.region}</td>
                    <td className="px-4 py-2.5 text-xs">{b.tier}</td>
                  </tr>
                ))}
                {filteredBranches.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[var(--text-muted)]">
                      No matching branches.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="dtechel-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="text-sm font-semibold">Products</h2>
            <span className="text-xs text-[var(--text-muted)]">{filteredProducts.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm tabular-nums">
              <thead className="bg-[var(--bg-panel)] text-[var(--text-muted)] text-xs uppercase border-b border-[var(--border-subtle)]">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">SKU</th>
                  <th className="px-4 py-2.5 text-left font-medium">Product</th>
                  <th className="px-4 py-2.5 text-left font-medium">Category</th>
                  <th className="px-4 py-2.5 text-right font-medium">Unit Cost</th>
                  <th className="px-4 py-2.5 text-right font-medium">Unit Price</th>
                  <th className="px-4 py-2.5 text-right font-medium">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--bg-hover)]">
                    <td className="px-4 py-2.5 font-mono text-xs text-[var(--text-muted)]">{p.sku}</td>
                    <td className="px-4 py-2.5 font-medium">{p.name}</td>
                    <td className="px-4 py-2.5 text-xs text-[var(--text-muted)]">{p.category}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs">${p.unit_cost}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs">${p.unit_price}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-[var(--accent-emerald)]">
                      ${p.unit_margin}
                    </td>
                  </tr>
                ))}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--text-muted)]">
                      No matching products.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Branch Modal */}
      <Modal open={branchModal} title="Add Branch" onClose={() => setBranchModal(false)}>
        <form onSubmit={handleAddBranch} className="space-y-3">
          <input
            required
            className="dtechel-input"
            placeholder="Branch Name"
            value={branchForm.name}
            onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              className="dtechel-input"
              placeholder="Code (e.g. BR-KGL)"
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
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBranchModal(false)}
              className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-ember">
              {busy ? "Saving..." : "Save Branch"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Product Modal */}
      <Modal open={productModal} title="Add Product" onClose={() => setProductModal(false)}>
        <form onSubmit={handleAddProduct} className="space-y-3">
          <input
            required
            className="dtechel-input"
            placeholder="Product Name"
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
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProductModal(false)}
              className="px-4 py-2 rounded-md border border-[var(--border-strong)] text-sm cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-ember">
              {busy ? "Saving..." : "Save Product"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
