


import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/StatCard';
import FPSFinder from '../components/FPSFinder';

import {
  Building2,
  ShieldCheck,
  AlertTriangle,
  TrendingUp,
  Users,
  Package,
  FileText,
  Download,
  CheckCircle2,
  XCircle,
  Sparkles,
  RefreshCw,
  BarChart2,
  Store,
  MapPin
} from 'lucide-react';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';

import api from '../services/api';
import { FraudAlertItem, GrievanceItem } from '../types';

interface AdminDashboardProps {
  onBackToHome?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onBackToHome }) => {
  const { user } = useAuth();
  const profile: any = user?.profile || {};

  const [activeTab, setActiveTab] = useState<'overview' | 'beneficiaries' | 'shops' | 'inventory' | 'announcements'>('overview');

  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annCategory, setAnnCategory] = useState('Quota Update');
  const [annStatus, setAnnStatus] = useState<string | null>(null);
  const [isFpsFinderOpen, setIsFpsFinderOpen] = useState(false);

  const [metrics, setMetrics] = useState<any>({});
  const [inventoryData, setInventoryData] = useState<any>(null);
  const [revenueData, setRevenueData] = useState<any>(null);
  const [subsidyData, setSubsidyData] = useState<any>(null);
  const [fpsData, setFpsData] = useState<any[]>([]);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [monthlyReport, setMonthlyReport] = useState<any>(null);
  const [demandForecast, setDemandForecast] = useState<any>(null);
  

  const [fraudAlerts, setFraudAlerts] = useState<any[]>([]);
  const [investigatingAlert, setInvestigatingAlert] = useState<any | null>(null);
  const [officerNotes, setOfficerNotes] = useState("");
  const [isProcessingFraud, setIsProcessingFraud] = useState(false);
  const [grievanceList, setGrievanceList] = useState<any[]>([]);
  const [shopsList, setShopsList] = useState<any[]>([]);
  const [beneficiaryList, setBeneficiaryList] = useState<any[]>([]);
  const [stockAllocations, setStockAllocations] = useState<any[]>([]);
  const [stockMovements, setStockMovements] = useState<any[]>([]);
  const [movementFilter, setMovementFilter] = useState<'ALL' | 'ALLOCATED' | 'RECEIVED' | 'DISTRIBUTED'>('ALL');
  const [selectedAllocationShop, setSelectedAllocationShop] = useState('');
  const [selectedAllocationProduct, setSelectedAllocationProduct] = useState('');
  const [allocationQuantity, setAllocationQuantity] = useState('');
  const [allocationStatus, setAllocationStatus] = useState<string | null>(null);
  const [isAllocating, setIsAllocating] = useState(false);
  const categoryPieData = (() => {
  if (!beneficiaryList.length) {
    return [];
  }

  const categoryCounts: Record<string, number> = {};

  beneficiaryList.forEach((beneficiary: any) => {
    const category = String(
      beneficiary.category || "Unknown"
    ).trim();

    categoryCounts[category] =
      (categoryCounts[category] || 0) + 1;
  });

  const total = beneficiaryList.length;

  return Object.entries(categoryCounts).map(
    ([name, count], index) => ({
      name,
      count,
      value: Number(
        ((count / total) * 100).toFixed(1)
      ),
      color: [
        "#10b981",
        "#f59e0b",
        "#38bdf8",
        "#a78bfa",
        "#f43f5e"
      ][index % 5]
    })
  );
})();
  const fetchAdminData = async () => {
  try {
    const results = await Promise.allSettled([
  api.get('/admin/dashboard'),
  api.get('/admin/network-overview'),
  api.get('/admin/fraud-alerts'),
  api.get('/admin/grievances'),
  api.get('/admin/shops'),
 
  api.get('/admin/beneficiaries'),
  api.get('/admin/inventory-analytics'),
  api.get('/admin/revenue-analytics'),
  api.get('/admin/subsidy-analytics'),
  api.get('/admin/fps-analytics'),
  api.get('/admin/ai-insights'),
  api.get('/admin/monthly-report'),
  api.get('/admin/stock-allocations'),
  api.get('/admin/stock-movements'),
  
  api.post('/ai/demand-forecast', {
    shop_id: 0,
    month_year: new Date().toISOString().slice(0, 7)
  })
]);

const [
  dashboardResult,
  netResult,
  frdResult,
  grvResult,
  shpResult,
  beneficiariesResult,
  inventoryResult,
  revenueResult,
  subsidyResult,
  fpsResult,
  aiResult,
  reportResult,
  allocationsResult,
  stockMovementsResult,
  demandForecastResult
] = results;

const dashboardRes =
  dashboardResult.status === 'fulfilled'
    ? dashboardResult.value
    : null;

const netRes =
  netResult.status === 'fulfilled'
    ? netResult.value
    : null;

const frdRes =
  frdResult.status === 'fulfilled'
    ? frdResult.value
    : null;

const grvRes =
  grvResult.status === 'fulfilled'
    ? grvResult.value
    : null;

const shpRes =
  shpResult.status === 'fulfilled'
    ? shpResult.value
    : null;



const inventoryRes =
  inventoryResult.status === 'fulfilled'
    ? inventoryResult.value
    : null;

const revenueRes =
  revenueResult.status === 'fulfilled'
    ? revenueResult.value
    : null;

const subsidyRes =
  subsidyResult.status === 'fulfilled'
    ? subsidyResult.value
    : null;

const fpsRes =
  fpsResult.status === 'fulfilled'
    ? fpsResult.value
    : null;

const aiRes =
  aiResult.status === 'fulfilled'
    ? aiResult.value
    : null;

const reportRes =
  reportResult.status === 'fulfilled'
    ? reportResult.value
    : null;

const stockMovementsRes =
  stockMovementsResult.status === 'fulfilled'
    ? stockMovementsResult.value
    : null;
if (netRes?.data?.metrics) {
  setMetrics((prev: any) => ({
    ...prev,
    ...netRes.data.metrics
  }));
}

if (frdRes?.data) {
  setFraudAlerts(frdRes.data);
}

if (grvRes?.data) {
  setGrievanceList(grvRes.data);
}

if (shpRes?.data) {
  const shopData = shpRes.data;

  const shops = Array.isArray(shopData)
    ? shopData
    : Array.isArray(shopData.results)
    ? shopData.results
    : Array.isArray(shopData.shops)
    ? shopData.shops
    : Array.isArray(shopData.fps_shops)
    ? shopData.fps_shops
    : Array.isArray(shopData.data)
    ? shopData.data
    : [];
  
  setShopsList(shops);
}
if (
  beneficiariesResult.status === 'fulfilled' &&
  beneficiariesResult.value?.data
) {
  setBeneficiaryList(
    Array.isArray(beneficiariesResult.value.data)
      ? beneficiariesResult.value.data
      : []
  );
}
if (inventoryRes?.data) {
  setInventoryData(inventoryRes.data);
}

if (revenueRes?.data) {
  setRevenueData(revenueRes.data);
}

if (subsidyRes?.data) {
  setSubsidyData(subsidyRes.data);
}

if (fpsRes?.data) {
  setFpsData(fpsRes.data);
}

if (aiRes?.data) {
  setAiInsights(aiRes.data);
}

if (reportRes?.data) {
  setMonthlyReport(reportRes.data);
}

if (demandForecastResult.status === 'fulfilled' && demandForecastResult.value?.data) {
  setDemandForecast(demandForecastResult.value.data);
} else {
  setDemandForecast(null);
}

const allocationsRes =
  allocationsResult.status === 'fulfilled'
    ? allocationsResult.value
    : null;

if (allocationsRes?.data) {
  setStockAllocations(
    Array.isArray(allocationsRes.data)
      ? allocationsRes.data
      : []
  );
}

if (stockMovementsRes?.data) {
  setStockMovements(
    Array.isArray(stockMovementsRes.data?.movements)
      ? stockMovementsRes.data.movements
      : []
  );
}

  } catch (err) {
    console.error('Failed to load admin dashboard data:', err);
  }
};

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleAllocateStock = async () => {
    const shopId = Number(selectedAllocationShop);
    const productId = Number(selectedAllocationProduct);
    const quantity = Number(allocationQuantity);

    if (!Number.isInteger(shopId) || shopId <= 0) {
      setAllocationStatus('❌ Please select a valid FPS shop.');
      return;
    }

    if (!Number.isInteger(productId) || productId <= 0) {
      setAllocationStatus('❌ Please select a valid product.');
      return;
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setAllocationStatus('❌ Enter a quantity greater than 0.');
      return;
    }

    try {
      setIsAllocating(true);
      setAllocationStatus(null);

      const response = await api.post(
        '/admin/allocate-stock',
        null,
        {
          params: {
            shop_id: shopId,
            product_id: productId,
            quantity,
            allocated_by: profile.name || 'District Supply Officer'
          }
        }
      );

      setAllocationStatus(
        `✓ ${response.data?.message || 'Stock allocated successfully.'} Allocation #${response.data?.allocation_id ?? '—'} is PENDING.`
      );

      setAllocationQuantity('');
      await fetchAdminData();
    } catch (err: any) {
      console.error('Stock allocation failed:', err);
      setAllocationStatus(
        `❌ ${err?.response?.data?.detail || 'Failed to allocate stock.'}`
      );
    } finally {
      setIsAllocating(false);
    }
  };

const dispatchFraudAlert = async (alert: any) => {
  try {
    setIsProcessingFraud(true);

    await api.post(
      `/admin/fraud-alerts/${alert.id}/dispatch`
    );

    setFraudAlerts((prev: any[]) =>
      prev.map((item) =>
        item.id === alert.id
          ? {
              ...item,
              status: "investigating"
            }
          : item
      )
    );

    setInvestigatingAlert({
      ...alert,
      status: "investigating"
    });

  } catch (error) {
    console.error(
      "Failed to dispatch fraud alert:",
      error
    );

    window.alert(
      "Failed to dispatch officer. Please try again."
    );
  } finally {
    setIsProcessingFraud(false);
  }
};


const resolveFraudAlert = async (
  alert: any,
  outcome: string
) => {
  try {
    setIsProcessingFraud(true);

    const response = await api.post(
      `/admin/fraud-alerts/${alert.id}/resolve`,
      null,
      {
        params: {
          outcome,
          officer_notes: officerNotes
        }
      }
    );

    setFraudAlerts((prev: any[]) =>
      prev.map((item) =>
        item.id === alert.id
          ? {
              ...item,
              status: response.data.status
            }
          : item
      )
    );

    setInvestigatingAlert(null);
    setOfficerNotes("");

  } catch (error) {
    console.error(
      "Failed to resolve fraud alert:",
      error
    );

    window.alert(
      "Failed to update investigation."
    );
  } finally {
    setIsProcessingFraud(false);
  }
};
  const handleResolveGrievance = async (id: number, status: string) => {
    try {
      await api.post('/admin/resolve-grievance', {
        complaint_id: id,
        status: status,
        resolution_notes: "Actioned by District Supply Officer. Shop inspected."
      });
      setGrievanceList(prev => prev.map(g => g.id === id ? { ...g, status } : g));
    } catch (err) {
      setGrievanceList(prev => prev.map(g => g.id === id ? { ...g, status } : g));
    }
  };

  const handleDownloadReport = () => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Metric,Value\n"
      + `Total Beneficiaries,${metrics.total_registered_beneficiaries}\n`
      + `Total FPS Shops,${metrics.total_fps_shops}\n`
      + `Efficiency Score,${metrics.pds_efficiency_index}%\n`
      + `Leakage Reduction,${metrics.estimated_leakage_reduction_pct}%\n`;
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AnnaSetu_PDS_Audit_Report_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleTabChange = (tab: 'overview' | 'inventory' | 'shops' | 'announcements') => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* Top Banner */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-100">
              Statewide PDS Command & Intelligence Desk
            </h1>
            <span className="bg-sky-500/10 text-sky-400 border border-sky-500/20 text-xs font-semibold px-2.5 py-0.5 rounded-full font-mono uppercase">
              Admin Access
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Officer: <strong className="text-slate-200">{profile.name || '—'}</strong> ({profile.designation || '—'}) • Jurisdiction: <strong className="text-sky-400">{profile.district || '—'}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsFpsFinderOpen(true)}
  className="flex items-center gap-1.5 bg-gradient-to-r from-amber-600 to-emerald-600 hover:from-amber-500 hover:to-emerald-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-gold transition"
>
  <Store className="w-4 h-4" />
  Search FPS
</button>
          {onBackToHome && (
            <button
              onClick={onBackToHome}
              className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-semibold px-3.5 py-2.5 rounded-xl border border-slate-700 transition"
            >
              ← Home
            </button>
          )}
          <button
            onClick={handleDownloadReport}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-emerald transition"
          >
            <Download className="w-4 h-4" /> Audit Report (CSV)
          </button>
        </div>
      </div>

      {/* Admin Portal Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-900 rounded-2xl border border-slate-800">
        <button
          onClick={() => handleTabChange('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'overview' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Building2 className="w-4 h-4" /> Statewide Command Overview
        </button>
        <button
          onClick={() => handleTabChange('inventory')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'inventory' ? 'bg-emerald-600 text-white shadow-emerald' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Package className="w-4 h-4" /> Stock Analytics & Warehouse Inventory
        </button>
        <button
          onClick={() => handleTabChange('shops')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'shops' ? 'bg-amber-600 text-white shadow-gold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4" /> FPS Shops & Beneficiary Directory
        </button>
        <button
          onClick={() => handleTabChange('announcements')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'announcements' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" /> Publish Govt Announcements
        </button>
      </div>

      {/* TAB 1: STATEWIDE COMMAND OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8 animate-in fade-in">
          {/* Metrics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Active Beneficiaries"
              value={
                  metrics.total_registered_beneficiaries !== undefined
                    ? metrics.total_registered_beneficiaries.toLocaleString()
                    : "—"
                }
              subtitle="99.2% Aadhaar Seeded"
              icon={Users}
              color="emerald"
            />

            <StatCard
              title="Licensed FPS Shops"
              value={
                  metrics.total_fps_shops !== undefined
                    ? metrics.total_fps_shops
                    : "—"
                }
              subtitle="100% Digital Token Ready"
              icon={Building2}
              color="gold"
            />

            <StatCard
              title="AI Leakage Reduction Rate"
              value={
                  metrics.estimated_leakage_reduction_pct !== undefined
                    ? `${metrics.estimated_leakage_reduction_pct}%`
                    : "—"
                }
              subtitle="Zero Ghost Beneficiaries"
              icon={ShieldCheck}
              color="purple"
            />

            <StatCard
              title="Active Fraud Anomaly Alerts"
              value={fraudAlerts.filter(
                (alert: any) =>
                  !alert.status ||
                  ['open', 'investigating', 'active'].includes(
                    String(alert.status).toLowerCase()
                  )
              ).length}
              subtitle="AI Agent #3 Monitoring"
              icon={AlertTriangle}
              color="red"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Col 1 & 2: AI Fraud Detection Desk */}
            <div className="lg:col-span-2 space-y-8">
              <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-400" />
                    AI Fraud Detection Risk Desk & Anomaly Feed
                  </h2>
                  <span className="bg-red-500/10 text-red-400 text-[10px] font-mono border border-red-500/20 px-2.5 py-0.5 rounded-full uppercase">
                    AI Agent #3 Risk Engine
                  </span>
                </div>

                <div className="space-y-3">
                  {fraudAlerts.map((alert) => (
                    <div key={alert.id} className="p-4 bg-slate-950 rounded-2xl border border-red-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-red-400 font-mono">[{alert.alert_type}]</span>
                          <span className="bg-red-500/20 text-red-300 font-mono text-[10px] px-2 py-0.5 rounded font-bold">
                            Risk Score: {alert.risk_score}/100
                          </span>
                        </div>
                        <p className="text-slate-300">
                          {Array.isArray(alert.details)
                            ? alert.details.join(' • ')
                            : alert.details || 'No additional details provided.'}
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono">Shop ID: {alert.shop_id} • Timestamp: {alert.timestamp}</p>
                        <div className="mt-2">
  {alert.status === "open" && (
    <span className="text-[10px] font-bold text-red-400">
      ● OPEN — Awaiting investigation
    </span>
  )}

  {alert.status === "investigating" && (
    <span className="text-[10px] font-bold text-amber-400">
      ● INVESTIGATION IN PROGRESS — Officer dispatched
    </span>
  )}

  {alert.status === "resolved" && (
    <span className="text-[10px] font-bold text-emerald-400">
      ● RESOLVED — Investigation completed
    </span>
  )}

  {alert.status === "dismissed" && (
    <span className="text-[10px] font-bold text-slate-400">
      ● DISMISSED — No fraud confirmed
    </span>
  )}
</div>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        {alert.status === "open" && (
  <button
    onClick={() => dispatchFraudAlert(alert)}
    disabled={isProcessingFraud}
    className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-[11px] px-3 py-1.5 rounded-xl transition shadow"
  >
    Freeze & Audit Shop
  </button>
)}

{alert.status === "investigating" && (
  <button
    onClick={() => {
      setInvestigatingAlert(alert);
      setOfficerNotes("");
    }}
    className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] px-3 py-1.5 rounded-xl transition shadow"
  >
    Investigation in Progress
  </button>
)}

{alert.status === "resolved" && (
  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1.5 rounded-xl font-bold text-[11px]">
    Resolved
  </span>
)}

{alert.status === "dismissed" && (
  <span className="bg-slate-500/10 text-slate-400 border border-slate-500/20 px-3 py-1.5 rounded-xl font-bold text-[11px]">
    Dismissed
  </span>
)}
                      </div>
                    </div>
                  ))}
                {investigatingAlert && (
  <div className="mt-6 p-5 rounded-2xl border border-amber-500/30 bg-amber-500/5">

    <div className="flex items-center justify-between mb-4">
      <div>
        <h3 className="text-sm font-bold text-slate-100">
          FPS Investigation
        </h3>

        <p className="text-[11px] text-slate-400 mt-1">
          Shop ID: {investigatingAlert.shop_id}
          {" • "}
          {investigatingAlert.alert_type}
        </p>
      </div>

      <span className="text-[10px] font-bold text-amber-400 uppercase">
        Officer Dispatched
      </span>
    </div>

    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 mb-4">
      <p className="text-xs text-slate-300">
        {Array.isArray(investigatingAlert.details)
          ? investigatingAlert.details.join(" • ")
          : investigatingAlert.details}
      </p>
    </div>

    <label className="block text-[11px] text-slate-400 mb-2">
      Officer Investigation Notes
    </label>

    <textarea
      value={officerNotes}
      onChange={(e) => setOfficerNotes(e.target.value)}
      placeholder="Enter investigation findings..."
      className="w-full min-h-[90px] bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none focus:border-amber-500"
    />

    <div className="flex flex-wrap gap-2 mt-4">

      <button
        onClick={() =>
          resolveFraudAlert(
            investigatingAlert,
            "FRAUD_CONFIRMED"
          )
        }
        disabled={isProcessingFraud}
        className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold text-[11px] px-4 py-2 rounded-xl"
      >
        Confirm Fraud
      </button>

      <button
        onClick={() =>
          resolveFraudAlert(
            investigatingAlert,
            "NO_FRAUD"
          )
        }
        disabled={isProcessingFraud}
        className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-[11px] px-4 py-2 rounded-xl"
      >
        No Fraud — Valid Distribution
      </button>

      <button
        onClick={() =>
          resolveFraudAlert(
            investigatingAlert,
            "INCONCLUSIVE"
          )
        }
        disabled={isProcessingFraud}
        className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white font-bold text-[11px] px-4 py-2 rounded-xl"
      >
        Inconclusive
      </button>

      <button
        onClick={() => {
          setInvestigatingAlert(null);
          setOfficerNotes("");
        }}
        className="text-slate-400 hover:text-slate-200 text-[11px] px-3 py-2"
      >
        Cancel
      </button>

    </div>
  </div>
)}
                </div>
              </div>
            </div>

            {/* Col 3: Citizen Grievance Resolution Desk */}
            <div className="space-y-8">
              <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4 text-sky-400" />
                    Citizen Grievance Desk
                  </h3>
                  <span className="bg-sky-500/10 text-sky-400 text-[10px] font-mono px-2 py-0.5 rounded-full">
                    AI Agent #7 Priority
                  </span>
                </div>

                <div className="space-y-3">
                  {grievanceList.map((g) => (
                    <div key={g.id} className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-mono font-bold text-emerald-400">{g.complaint_code}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          g.priority === 'Urgent' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-300'
                        }`}>
                          {g.priority} Priority
                        </span>
                      </div>
                      <p className="text-slate-200 font-medium">{g.title}</p>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{g.description}</p>
                      {g.resolution_notes && (
                        <div className="p-2 bg-slate-900 rounded-lg text-[10px] text-emerald-300 font-mono">
                          💡 AI Recommendation: {g.resolution_notes}
                        </div>
                      )}

                      {g.status !== 'resolved' && (
                        <button
                          onClick={() => handleResolveGrievance(g.id, 'resolved')}
                          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] py-1.5 rounded-lg transition"
                        >
                          Mark Resolved & Dispatch Officer Note
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STOCK ANALYTICS & WAREHOUSE INVENTORY */}
      {activeTab === 'inventory' && (
        <div className="space-y-8 animate-in fade-in">
          {/* Officer Stock Intelligence Breakdown Cards */}
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

  {/* Stock Used This Month */}
  <div className="glass-card p-5 rounded-2xl border border-emerald-500/30 space-y-1.5">
    <span className="text-xs text-emerald-400 font-bold uppercase tracking-wider font-mono">
      Stock Used This Month
    </span>

    <div className="text-2xl font-black text-slate-100">
      {Number(
        subsidyData?.summary?.total_distributed_quantity || 0
      ).toLocaleString()} kg
    </div>

    <p className="text-[11px] text-slate-400 leading-tight">
      Distributed across {shopsList.length.toLocaleString()} FPS shops.
      {subsidyData?.products?.length > 0 && (
        <>
          {" "}
          Breakdown:{" "}
          {subsidyData.products
            .filter((p: any) => Number(p.quantity_distributed || 0) > 0)
            .map((p: any) =>
              `${p.product_code} ${Number(
                p.quantity_distributed
              ).toLocaleString()} ${p.unit || "kg"}`
            )
            .join(", ")}
          .
        </>
      )}
    </p>
  </div>


  {/* Stock Remaining in FPS */}
  <div className="glass-card p-5 rounded-2xl border border-sky-500/30 space-y-1.5">
    <span className="text-xs text-sky-400 font-bold uppercase tracking-wider font-mono">
      Stock Remained in FPS
    </span>

    <div className="text-2xl font-black text-slate-100">
      {Number(
        inventoryData?.summary?.total_available_stock || 0
      ).toLocaleString()} kg
    </div>

    <p className="text-[11px] text-slate-400 leading-tight">
      Current available stock across Fair Price Shop inventories.
    </p>
  </div>


  {/* Next Month AI Demand */}
  <div className="glass-card p-5 rounded-2xl border border-amber-500/30 space-y-1.5">
    <span className="text-xs text-amber-400 font-bold uppercase tracking-wider font-mono">
      Next Month AI Demand
    </span>

    <div className="text-2xl font-black text-slate-100">
      {demandForecast?.demand_breakdown?.length
        ? Number(
            demandForecast.demand_breakdown.reduce(
              (sum: number, item: any) =>
                sum + Number(
                  item.recommended_allocation_kg || 0
                ),
              0
            )
          ).toLocaleString()
        : "—"} kg
    </div>

    <p className="text-[11px] text-slate-400 leading-tight">
      AI Agent #2 recommended allocation for{" "}
      {demandForecast?.month_year || "next monthly cycle"}.
    </p>
  </div>


  {/* Monthly Subsidized Collection */}
  <div className="glass-card p-5 rounded-2xl border border-teal-500/30 space-y-1.5">
    <span className="text-xs text-teal-400 font-bold uppercase tracking-wider font-mono">
      Subsidized Sales Collected
    </span>

    <div className="text-2xl font-black text-slate-100">
      ₹{Number(
        revenueData?.summary?.monthly_collection || 0
      ).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}
    </div>

    <p className="text-[11px] text-slate-400 leading-tight">
      Citizen payments collected from subsidized ration sales this month.
    </p>
  </div>

</div>

          {/* Stock Allocation */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Package className="w-5 h-5 text-sky-400" />
                  Allocate Stock to FPS
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Allocate a product quantity to a specific Fair Price Shop.
                </p>
              </div>
              <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2.5 py-1 rounded-full">
                OFFICER ACTION
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-2">
                  FPS Shop
                </label>
                <select
                  value={selectedAllocationShop}
                  onChange={(e) => setSelectedAllocationShop(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-sky-500"
                >
                  <option value="">Select FPS</option>
                  {shopsList.map((shop: any) => (
                    <option key={shop.id} value={shop.id}>
                      {shop.fps_id || `FPS-${shop.id}`} — {shop.shop_name || shop.name || `Shop ${shop.id}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-2">
                  Product
                </label>
                <select
                  value={selectedAllocationProduct}
                  onChange={(e) => setSelectedAllocationProduct(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-sky-500"
                >
                  <option value="">Select Product</option>
                  {Array.from(
                    new Map(
                      (inventoryData?.inventory || []).map((item: any) => [
                        item.product_id,
                        item
                      ])
                    ).values()
                  ).map((product: any) => (
                    <option key={product.product_id} value={product.product_id}>
                      {product.product_name || product.product_code}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase text-slate-500 mb-2">
                  Quantity
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={allocationQuantity}
                  onChange={(e) => setAllocationQuantity(e.target.value)}
                  placeholder="Enter quantity"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {allocationStatus ? (
                <p className={`text-xs font-mono ${
                  allocationStatus.startsWith('✓')
                    ? 'text-emerald-400'
                    : 'text-red-400'
                }`}>
                  {allocationStatus}
                </p>
              ) : (
                <p className="text-[10px] text-slate-500 font-mono">
                  The allocation will appear as PENDING for the selected FPS.
                </p>
              )}

              <button
                type="button"
                onClick={handleAllocateStock}
                disabled={isAllocating}
                className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs px-5 py-2.5 rounded-xl transition"
              >
                {isAllocating ? 'Allocating...' : 'Allocate Stock'}
              </button>
            </div>
          </div>

          {/* Stock Allocation Tracking */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-sky-400" />
                  Stock Allocation Tracking
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  See exactly which FPS has pending or received stock.
                </p>
              </div>
              <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2.5 py-1 rounded-full">
                {stockAllocations.length} ALLOCATIONS
              </span>
            </div>

            {stockAllocations.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-500 font-mono uppercase text-[10px]">
                      <th className="text-left py-3 px-3">FPS</th>
                      <th className="text-left py-3 px-3">Shop</th>
                      <th className="text-left py-3 px-3">Product</th>
                      <th className="text-right py-3 px-3">Quantity</th>
                      <th className="text-center py-3 px-3">Status</th>
                      <th className="text-left py-3 px-3">Allocated By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockAllocations.map((allocation: any) => (
                      <tr
                        key={allocation.id}
                        className="border-b border-slate-900 hover:bg-slate-950"
                      >
                        <td className="py-3 px-3 font-mono font-bold text-sky-400">
                          {allocation.fps_id || `FPS-${allocation.shop_id}`}
                        </td>
                        <td className="py-3 px-3 text-slate-300">
                          {allocation.shop_name || `Shop ${allocation.shop_id}`}
                        </td>
                        <td className="py-3 px-3 font-bold text-slate-200">
                          {allocation.product_name || allocation.product_code || 'Unknown'}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-200">
                          {Number(allocation.quantity || 0).toLocaleString()} {allocation.unit || 'kg'}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-1 rounded-full border text-[9px] font-bold uppercase ${
                              allocation.status === 'RECEIVED'
                                ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                                : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                            }`}
                          >
                            {allocation.status || 'PENDING'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-400">
                          {allocation.allocated_by || 'District Supply Officer'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">
                No stock allocations have been created yet.
              </div>
            )}
          </div>

          {/* STOCK MOVEMENT */}
<div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-5">

  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

    <div>
      <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
        <TrendingUp className="w-5 h-5 text-emerald-400" />
        Stock Movement
      </h2>

      <p className="text-xs text-slate-400 mt-1">
        Live movement history from stock allocations and ration distributions.
      </p>
    </div>

    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
      {stockMovements.length} MOVEMENTS
    </span>

  </div>

  {/* FILTERS */}

  <div className="flex flex-wrap gap-2">

    {[
      { key: 'ALL', label: 'All' },
      { key: 'ALLOCATED', label: 'Allocated' },
      { key: 'RECEIVED', label: 'Received' },
      { key: 'DISTRIBUTED', label: 'Distributed' }
    ].map((filter) => (

      <button
        key={filter.key}
        type="button"
        onClick={() =>
          setMovementFilter(
            filter.key as
              'ALL' |
              'ALLOCATED' |
              'RECEIVED' |
              'DISTRIBUTED'
          )
        }
        className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition ${
          movementFilter === filter.key
            ? 'bg-emerald-600 text-white'
            : 'bg-slate-900 text-slate-400 border border-slate-700 hover:text-slate-200'
        }`}
      >
        {filter.label}
      </button>

    ))}

  </div>

  {/* TABLE */}

  {(() => {

    const filteredMovements =
      movementFilter === 'ALL'
        ? stockMovements
        : stockMovements.filter(
            (movement: any) =>
              movement.type === movementFilter
          );

    if (!filteredMovements.length) {
      return (
        <div className="p-8 text-center text-xs text-slate-500">
          No stock movements available for this filter.
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">

        <table className="w-full text-xs">

          <thead>

            <tr className="border-b border-slate-800 text-slate-500 font-mono uppercase text-[10px]">

              <th className="text-left py-3 px-3">
                Movement
              </th>

              <th className="text-left py-3 px-3">
                Product
              </th>

              <th className="text-left py-3 px-3">
                FPS
              </th>

              <th className="text-right py-3 px-3">
                Quantity
              </th>

              <th className="text-center py-3 px-3">
                Status
              </th>

              <th className="text-left py-3 px-3">
                Date
              </th>

            </tr>

          </thead>

          <tbody>

            {filteredMovements.map(
              (movement: any, index: number) => {

                const movementType =
                  String(movement.type || '').toUpperCase();

                const typeClass =
                  movementType === 'RECEIVED'
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                    : movementType === 'DISTRIBUTED'
                    ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                    : 'text-sky-400 bg-sky-500/10 border-sky-500/20';

                return (

                  <tr
                    key={`${movement.type}-${movement.transaction_id || movement.shop_id}-${movement.date}-${index}`}
                    className="border-b border-slate-900 hover:bg-slate-950"
                  >

                    <td className="py-3 px-3">

                      <span
                        className={`px-2 py-1 rounded-full border text-[9px] font-bold uppercase ${typeClass}`}
                      >
                        {movementType}
                      </span>

                    </td>

                    <td className="py-3 px-3">

                      <div className="font-bold text-slate-200">
                        {movement.product || 'Unknown Product'}
                      </div>

                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        {movement.product_code || '—'}
                      </div>

                    </td>

                    <td className="py-3 px-3">

                      <div className="text-slate-200 font-semibold">
                        {movement.fps_name || 'Unknown FPS'}
                      </div>

                      <div className="text-[10px] text-slate-500 font-mono">
                        Shop ID: {movement.shop_id ?? '—'}
                      </div>

                    </td>

                    <td className="py-3 px-3 text-right">

                      <span className="font-mono font-bold text-slate-100">
                        {Number(
                          movement.quantity || 0
                        ).toLocaleString()}
                      </span>

                      <span className="text-slate-500 ml-1">
                        {movement.unit || 'kg'}
                      </span>

                    </td>

                    <td className="py-3 px-3 text-center">

                      <span className="text-[9px] font-bold uppercase text-slate-300">
                        {movement.status || '—'}
                      </span>

                    </td>

                    <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                      {movement.date || '—'}
                    </td>

                  </tr>

                );
              }
            )}

          </tbody>

        </table>

      </div>
    );

  })()}

</div>

          {/* AI Demand Forecasting Chart */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4 max-w-4xl mx-auto">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-emerald-400" />
                  AI Foodgrain Demand Forecasting & Grain Allocation Optimizer
                </h2>
                <p className="text-xs text-slate-400">
                  Product-level predicted demand and recommended allocation for the next monthly cycle (AI Agent #2)
                </p>
              </div>
              <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-mono border border-emerald-500/20 px-2.5 py-1 rounded-full uppercase">
                {demandForecast?.month_year || new Date().toISOString().slice(0, 7)} Forecast
              </span>
            </div>

            {Array.isArray(demandForecast?.demand_breakdown) && demandForecast.demand_breakdown.length > 0 ? (
              <>
                <div className="h-72 w-full pt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={demandForecast.demand_breakdown.map((item: any) => ({
                      product: item.product_name,
                      predictedDemand: Number(item.predicted_demand_kg || 0) / 1000,
                      recommendedAllocation: Number(item.recommended_allocation_kg || 0) / 1000
                    }))} margin={{ top: 10, right: 20, left: 10, bottom: 45 }}>
                      <XAxis dataKey="product" stroke="#64748b" fontSize={10} angle={-15} textAnchor="end" interval={0} />
                      <YAxis stroke="#64748b" fontSize={11} tickFormatter={(value) => `${value} MT`} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} formatter={(value: any, name: any) => [`${Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 })} MT`, name]} />
                      <Bar dataKey="predictedDemand" name="Predicted Demand (MT)" fill="#10b981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="recommendedAllocation" name="Recommended Allocation (MT)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {demandForecast.demand_breakdown.map((item: any) => (
                    <div key={item.product_code} className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase text-slate-300 truncate">{item.product_name}</span>
                        <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${item.stockout_risk === 'Low' ? 'text-emerald-400 bg-emerald-500/10' : item.stockout_risk === 'Moderate' ? 'text-amber-400 bg-amber-500/10' : 'text-red-400 bg-red-500/10'}`}>
                          {item.stockout_risk || 'Unknown'}
                        </span>
                      </div>
                      <div className="mt-2 text-xs text-slate-400">Predicted: <span className="text-slate-100 font-bold">{Number(item.predicted_demand_kg || 0).toLocaleString()} kg</span></div>
                      <div className="text-xs text-slate-400">Recommended: <span className="text-amber-300 font-bold">{Number(item.recommended_allocation_kg || 0).toLocaleString()} kg</span></div>
                    </div>
                  ))}
                </div>

                {demandForecast.ai_insights && (
                  <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl text-xs text-slate-300">
                    <span className="font-bold text-emerald-400">AI Insight:</span> {demandForecast.ai_insights}
                  </div>
                )}
              </>
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">
                AI Agent #2 forecast data is currently unavailable.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: FPS SHOPS & BENEFICIARY DIRECTORY */}

{activeTab === 'shops' && (
  <div className="space-y-6">

    {/* BENEFICIARY DIRECTORY */}
    <div className="glass-card rounded-2xl border border-slate-700/50 overflow-hidden">
      <div className="p-5 border-b border-slate-700/50">
        <h2 className="text-lg font-black text-slate-100">
          Beneficiary Directory
        </h2>

        <p className="text-xs text-slate-400 mt-1">
          Registered ration-card beneficiaries with assigned FPS and dealer
        </p>
      </div>

      {beneficiaryList.length === 0 ? (
        <div className="p-8 text-center text-slate-400">
          No beneficiary records available.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50 text-left">
                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  Ration Card
                </th>
                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  Head of Family
                </th>
                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  Category
                </th>
                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  Family Size
                </th>
                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  District
                </th>
                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  FPS
                </th>
                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  Dealer
                </th>
              </tr>
            </thead>

            <tbody>
              {beneficiaryList.map((beneficiary: any, index: number) => {
                const shopId =
                  beneficiary.shop_id ??
                  beneficiary.fps_shop_id ??
                  beneficiary.assigned_shop_id ??
                  beneficiary.fair_price_shop_id;

                const fpsId =
                  beneficiary.fps_id ??
                  beneficiary.fps_code ??
                  beneficiary.assigned_fps_id ??
                  beneficiary.fps_number;
                
                const assignedShop = shopsList.find((shop: any) => {
                  const sameShop =
                    shopId !== undefined &&
                    shopId !== null &&
                    String(shop.id) === String(shopId);

                  const sameFps =
                    fpsId &&
                    String(shop.fps_id ?? shop.fps_code ?? "")
                      .trim()
                      .toLowerCase() ===
                    String(fpsId)
                      .trim()
                      .toLowerCase();

                  return sameShop || sameFps;
                });

                const familySize =
                  beneficiary.family_size ??
                  beneficiary.family_members_count ??
                  beneficiary.family_members ??
                  beneficiary.members_count ??
                  beneficiary.member_count ??
                  beneficiary.number_of_members ??
                  beneficiary.number_of_family_members ??
                  beneficiary.total_members;

                const rationCard =
                  beneficiary.ration_card_number ??
                  beneficiary.card_number ??
                  beneficiary.ration_card ??
                  beneficiary.rationCardNumber;

                const headOfFamily =
                  beneficiary.head_of_family ??
                  beneficiary.headOfFamily ??
                  beneficiary.name ??
                  beneficiary.full_name ??
                  beneficiary.fullName;

                const category =
                  beneficiary.category ??
                  beneficiary.card_category ??
                  beneficiary.beneficiary_category ??
                  beneficiary.scheme_category ??
                  beneficiary.card_type;

                const district =
                  beneficiary.district ??
                  beneficiary.district_name ??
                  assignedShop?.district;

                const fpsName =
                  assignedShop?.shop_name ??
                  assignedShop?.name ??
                  beneficiary.shop_name ??
                  beneficiary.fps_shop_name ??
                  beneficiary.assigned_shop_name;

                const finalFpsId =
                  assignedShop?.fps_id ??
                  assignedShop?.fps_code ??
                  fpsId;

                const dealerName =
                  assignedShop?.dealer_name ??
                  assignedShop?.dealer ??
                  beneficiary.dealer_name ??
                  beneficiary.dealer;

                return (
                  <tr
                    key={
                      beneficiary.id ??
                      rationCard ??
                      index
                    }
                    className="border-b border-slate-800/50 hover:bg-slate-800/30"
                  >
                    <td className="px-5 py-4">
                      <span className="font-mono text-sky-400">
                        {rationCard || "—"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="font-semibold text-slate-100">
                        {headOfFamily || "—"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex px-2.5 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200">
                        {category || "Unknown"}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-300">
                      {familySize !== undefined &&
                      familySize !== null &&
                      familySize !== ""
                        ? `${familySize} member${
                            Number(familySize) === 1 ? "" : "s"
                          }`
                        : "—"}
                    </td>

                    <td className="px-5 py-4 text-slate-300">
                      {district || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-100">
                        {fpsName || "—"}
                      </div>

                      <div className="text-[11px] text-sky-400 font-mono mt-1">
                        {finalFpsId || "—"}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-300">
                      {dealerName || "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>


    {/* BENEFICIARY CATEGORY DISTRIBUTION */}
    <div className="glass-card rounded-2xl border border-slate-700/50 p-6">
      <div className="mb-5">
        <h2 className="text-lg font-black text-slate-100">
          Beneficiary Category Distribution
        </h2>

        <p className="text-xs text-slate-400 mt-1">
          Distribution calculated from registered beneficiary records
        </p>
      </div>

      {categoryPieData.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-slate-400">
          No beneficiary category data available.
        </div>
      ) : (
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categoryPieData}
                dataKey="count"
                nameKey="name"
                cx="50%"
                cy="45%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={4}
                label={({ name, count, value }) =>
                  `${name} ${count} (${value}%)`
                }
              >
                {categoryPieData.map(
                  (entry: any, index: number) => (
                    <Cell
                      key={`category-${index}`}
                      fill={entry.color}
                    />
                  )
                )}
              </Pie>

              <Tooltip
                formatter={(
                  value: any,
                  name: any,
                  props: any
                ) => {
                  const percentage =
                    props?.payload?.value ?? 0;

                  return [
                    `${value} beneficiaries (${percentage}%)`,
                    name
                  ];
                }}
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "12px",
                  fontSize: "12px"
                }}
              />

              <Legend
                verticalAlign="bottom"
                height={36}
                formatter={(value: any, entry: any) => {
                  const data = entry?.payload;

                  return `${value} — ${
                    data?.count ?? 0
                  } beneficiaries`;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>


    {/* FPS SHOPS DIRECTORY */}
    <div className="glass-card rounded-2xl border border-slate-700/50 overflow-hidden">
      <div className="p-5 border-b border-slate-700/50">
        <h2 className="text-lg font-black text-slate-100">
          FPS Shops Directory
        </h2>

        <p className="text-xs text-slate-400 mt-1">
          Live Fair Price Shop network, dealer, queue and inventory status
        </p>
      </div>

      {shopsList.length === 0 ? (
        <div className="p-8 text-center text-slate-400">
          No FPS shop records available.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50 text-left">
                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  FPS ID
                </th>

                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  Shop
                </th>

                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  Dealer
                </th>

                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  District
                </th>

                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  Queue
                </th>

                <th className="px-5 py-4 text-xs text-slate-400 uppercase">
                  Stock
                </th>
              </tr>
            </thead>

            <tbody>
              {shopsList.map((shop: any) => (
                <tr
                  key={shop.id}
                  className="border-b border-slate-800/50 hover:bg-slate-800/30"
                >
                  <td className="px-5 py-4 font-mono text-sky-400">
                    {shop.fps_id || "—"}
                  </td>

                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-100">
                      {shop.shop_name ||
                        shop.name ||
                        "Unnamed FPS"}
                    </div>

                    <div className="text-xs text-slate-500 mt-1">
                      Shop ID: {shop.id}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-slate-300">
                    {shop.dealer_name ||
                      shop.dealer ||
                      "Dealer not assigned"}
                  </td>

                  <td className="px-5 py-4 text-slate-300">
                    {shop.district || "—"}
                  </td>

                  <td className="px-5 py-4">
                    <span className="text-slate-200 font-semibold">
                      {Number(
                        shop.current_queue_count || 0
                      )}
                    </span>

                    <div className="text-[11px] text-slate-500">
                      ~
                      {Number(
                        shop.est_wait_per_person_mins || 0
                      ).toFixed(1)}{" "}
                      min/person
                    </div>
                  </td>

                  <td className="px-5 py-4">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">

                      <span className="text-slate-400">
                        Rice:
                        <span className="text-slate-200 ml-1">
                          {Number(
                            shop.stock?.rice || 0
                          ).toLocaleString()}{" "}
                          kg
                        </span>
                      </span>

                      <span className="text-slate-400">
                        Wheat:
                        <span className="text-slate-200 ml-1">
                          {Number(
                            shop.stock?.wheat || 0
                          ).toLocaleString()}{" "}
                          kg
                        </span>
                      </span>

                      <span className="text-slate-400">
                        Sugar:
                        <span className="text-slate-200 ml-1">
                          {Number(
                            shop.stock?.sugar || 0
                          ).toLocaleString()}{" "}
                          kg
                        </span>
                      </span>

                      <span className="text-slate-400">
                        Oil:
                        <span className="text-slate-200 ml-1">
                          {Number(
                            shop.stock?.oil || 0
                          ).toLocaleString()}{" "}
                          L
                        </span>
                      </span>

                      <span className="text-slate-400">
                        Pulses:
                        <span className="text-slate-200 ml-1">
                          {Number(
                            shop.stock?.pulses || 0
                          ).toLocaleString()}{" "}
                          kg
                        </span>
                      </span>

                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>

  </div>
)}
      {/* Shared Live FPS Finder Modal */}
      <FPSFinder isOpen={isFpsFinderOpen} onClose={() => setIsFpsFinderOpen(false)} />

      {/* TAB 4: PUBLISH GOVT ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-4 max-w-2xl mx-auto animate-in fade-in">
          <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-teal-400" />
            Publish Official Government Announcement
          </h2>
          <p className="text-xs text-slate-400">
            Broadcasting PDS directives directly to citizen Beneficiary and Dealer dashboards across the state
          </p>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!annTitle || !annContent) return;
              try {
                await api.post('/admin/announcements', null, {
                  params: { title: annTitle, content: annContent, category: annCategory, publisher: profile.name || "District Supply Office" }
                });
                setAnnStatus("✓ Government Announcement Published Successfully to Supabase!");
                setAnnTitle('');
                setAnnContent('');
              } catch (err: any) {
                console.error('Announcement publish failed:', err);
                setAnnStatus(
                  `❌ ${err?.response?.data?.detail || 'Failed to publish government announcement.'}`
                );
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Announcement Title:</label>
              <input
                type="text"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                required
                placeholder="e.g. Special PMGKAY Additional Rice Allocation for Festive Month"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Notice Category:</label>
              <select
                value={annCategory}
                onChange={(e) => setAnnCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none"
              >
                <option value="Quota Update">Quota Update</option>
                <option value="Shop Timing">Shop Timing & Hours</option>
                <option value="Policy Directive">Policy Directive</option>
                <option value="Emergency Alert">Emergency Alert</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Detailed Announcement Content:</label>
              <textarea
                rows={4}
                value={annContent}
                onChange={(e) => setAnnContent(e.target.value)}
                required
                placeholder="Enter detailed notice text to broadcast to beneficiaries and dealers..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs py-3 rounded-xl shadow transition"
            >
              Broadcast Official Announcement
            </button>
          </form>

          {annStatus && (
            <p className="text-xs text-emerald-400 font-mono bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
              {annStatus}
            </p>
          )}
        </div>
      )}

      

    </div>
  );
};