import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  api,
  type Branch,
  type BranchStock,
  type Business,
  type CustomerSummary,
  type ExpenseRecord,
  type ExternalFactor,
  type Product,
} from "../../api";
import { BusinessHeaderBar } from "./BusinessHeaderBar";
import { CrmModule } from "./erp/CrmModule";
import { ErpModulePanel } from "./erp/ErpModulePanel";
import { ERP_MODULE_CONFIGS } from "./erp/erpConfigs";
import { FinanceModule } from "./erp/FinanceModule";
import { InventoryModule } from "./erp/InventoryModule";
import { SeasonalModule } from "./erp/SeasonalModule";

interface ErpOperationsPageProps {
  businesses: Business[];
  selectedBusinessId: number | null;
  onChangeBusiness: (id: number) => void;
}

export function ErpOperationsPage({
  businesses,
  selectedBusinessId,
  onChangeBusiness,
}: ErpOperationsPageProps) {
  const { module } = useParams<{ module?: string }>();
  const activeModule = module || "inventory";

  const [branches, setBranches] = useState<Branch[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stocks, setStocks] = useState<BranchStock[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [factors, setFactors] = useState<ExternalFactor[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    if (!selectedBusinessId) return;
    setError(null);
    try {
      const [bRes, pRes, sRes, eRes, cRes, fRes] = await Promise.all([
        api.getBranches(selectedBusinessId),
        api.getProducts(selectedBusinessId),
        api.getStocks({ business_id: selectedBusinessId }),
        api.getExpenses({ business_id: selectedBusinessId }),
        api.getCustomers(selectedBusinessId),
        api.getExternalFactors(selectedBusinessId),
      ]);
      setBranches(bRes.branches);
      setProducts(pRes.products);
      setStocks(sRes.stocks);
      setExpenses(eRes.expenses);
      setCustomers(cRes.customers);
      setFactors(fRes.factors);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  useEffect(() => {
    loadAll();
  }, [selectedBusinessId]);

  return (
    <div className="space-y-6">
      <BusinessHeaderBar
        businesses={businesses}
        selectedBusinessId={selectedBusinessId}
        onChangeBusiness={onChangeBusiness}
      />

      {error && (
        <div className="p-3 rounded-md border border-[var(--accent-rose)]/30 bg-[var(--accent-rose)]/10 text-[var(--accent-rose)] text-sm">
          {error}
        </div>
      )}

      {selectedBusinessId && activeModule === "inventory" && (
        <InventoryModule
          businessId={selectedBusinessId}
          branches={branches}
          products={products}
          stocks={stocks}
          onRefresh={loadAll}
        />
      )}

      {selectedBusinessId && activeModule === "expenses" && (
        <FinanceModule
          businessId={selectedBusinessId}
          branches={branches}
          expenses={expenses}
          onRefresh={loadAll}
        />
      )}

      {selectedBusinessId && activeModule === "customers" && (
        <CrmModule customers={customers} onRefresh={loadAll} />
      )}

      {selectedBusinessId && activeModule === "seasonal" && (
        <SeasonalModule factors={factors} />
      )}

      {selectedBusinessId && ERP_MODULE_CONFIGS[activeModule] && (
        <ErpModulePanel
          config={ERP_MODULE_CONFIGS[activeModule]}
          businessId={selectedBusinessId}
          branches={branches}
          products={products}
        />
      )}
    </div>
  );
}
