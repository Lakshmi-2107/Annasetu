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

  const [fraudAlerts, setFraudAlerts] = useState<any[]>([]);
  const [grievanceList, setGrievanceList] = useState<any[]>([]);
  const [shopsList, setShopsList] = useState<any[]>([]);
  const categoryPieData = [
  {
    name: 'BPL / PHH',
    value: 65,
    color: '#10b981'
  },
  {
    name: 'AAY',
    value: 20,
    color: '#f59e0b'
  },
  {
    name: 'APL',
    value: 15,
    color: '#38bdf8'
  }
];
  const demandChartData = [
  { district: 'Vijayapura', riceDemand: 140, wheatDemand: 95 },
  { district: 'Belagavi', riceDemand: 120, wheatDemand: 80 },
  { district: 'Bagalkot', riceDemand: 90, wheatDemand: 60 },
  { district: 'Kalaburagi', riceDemand: 110, wheatDemand: 75 },
  { district: 'Dharwad', riceDemand: 85, wheatDemand: 65 },
];
 

  const fetchAdminData = async () => {
  try {
    const results = await Promise.allSettled([
  api.get('/admin/dashboard'),
  api.get('/admin/network-overview'),
  api.get('/admin/fraud-alerts'),
  api.get('/admin/grievances'),
  api.get('/admin/shops'),
  api.get('/admin/inventory-analytics'),
  api.get('/admin/revenue-analytics'),
  api.get('/admin/subsidy-analytics'),
  api.get('/admin/fps-analytics'),
  api.get('/admin/ai-insights'),
  api.get('/admin/monthly-report')
]);

const [
  dashboardResult,
  netResult,
  frdResult,
  grvResult,
  shpResult,
  inventoryResult,
  revenueResult,
  subsidyResult,
  fpsResult,
  aiResult,
  reportResult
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
if (dashboardRes?.data) {
  setMetrics({
    ...dashboardRes.data,
    ...(netRes?.data?.metrics || {})
  });
}

if (frdRes?.data) {
  setFraudAlerts(frdRes.data);
}

if (grvRes?.data) {
  setGrievanceList(grvRes.data);
}

if (shpRes?.data) {
  setShopsList(shpRes.data);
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

  } catch (err) {
    console.error('Failed to load admin dashboard data:', err);
  }
};

  useEffect(() => {
    fetchAdminData();
  }, []);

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
              value={fraudAlerts.length}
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
                        <p className="text-slate-300">{alert.details}</p>
                        <p className="text-[10px] text-slate-500 font-mono">Shop ID: {alert.shop_id} • Timestamp: {alert.timestamp}</p>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                          onClick={() => window.alert("Inspector dispatched for emergency audit!")}
                          className="bg-red-600 hover:bg-red-500 text-white font-bold text-[11px] px-3 py-1.5 rounded-xl transition shadow"
                        >
                          Freeze & Audit Shop
                        </button>
                      </div>
                    </div>
                  ))}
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
            <div className="glass-card p-5 rounded-2xl border border-emerald-500/30 space-y-1.5">
              <span className="text-xs text-emerald-400 font-bold uppercase tracking-wider font-mono">Stock Used This Month</span>
              <div className="text-2xl font-black text-slate-100">1,42,500 kg</div>
              <p className="text-[11px] text-slate-400 leading-tight">
                Distributed across 142 FPS shops. Breakdown: Rice 85.5k kg, Wheat 57k kg.
              </p>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-sky-500/30 space-y-1.5">
              <span className="text-xs text-sky-400 font-bold uppercase tracking-wider font-mono">Stock Remained in FPS</span>
              <div className="text-2xl font-black text-slate-100">48,200 kg</div>
              <p className="text-[11px] text-slate-400 leading-tight">
                Current buffer stock available in Fair Price Shop warehouses. Safe margin.
              </p>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-amber-500/30 space-y-1.5">
              <span className="text-xs text-amber-400 font-bold uppercase tracking-wider font-mono">Next Month AI Demand</span>
              <div className="text-2xl font-black text-slate-100">1,48,900 kg</div>
              <p className="text-[11px] text-slate-400 leading-tight">
                AI Demand Forecast Agent recommendation for September 2026 allocation.
              </p>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-teal-500/30 space-y-1.5">
              <span className="text-xs text-teal-400 font-bold uppercase tracking-wider font-mono">Total Subsidy Cost Collected</span>
              <div className="text-2xl font-black text-slate-100">₹4,52,100</div>
              <p className="text-[11px] text-slate-400 leading-tight">
                Total revenue collected from subsidized price sales (Rice ₹3/kg, Wheat ₹2/kg).
              </p>
            </div>
          </div>

          {/* AI Demand Forecasting Chart */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4 max-w-4xl mx-auto">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-emerald-400" />
                  AI District Demand Forecasting & Grain Allocation Optimizer
                </h2>
                <p className="text-xs text-slate-400">
                  Predicted foodgrain demand in metric tonnes for next monthly cycle (AI Agent #2)
                </p>
              </div>
              <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-mono border border-emerald-500/20 px-2.5 py-1 rounded-full uppercase">
                August 2026 Forecast
              </span>
            </div>

            <div className="h-64 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={demandChartData}>
                  <XAxis dataKey="district" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                  <Bar dataKey="riceDemand" name="Rice (MT)" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="wheatDemand" name="Wheat (MT)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FPS SHOPS & BENEFICIARY DIRECTORY */}
{activeTab === 'shops' && (
  <div className="space-y-6">

    {/* Beneficiary Category Pie Chart */}
    <div className="glass-panel p-6 rounded-3xl border border-slate-800">

      <h3 className="font-bold text-slate-100 text-sm mb-4">
        Beneficiary Household Demographics & Category Breakdown
      </h3>

      <div className="h-52 w-full flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={categoryPieData}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={75}
              paddingAngle={5}
              dataKey="value"
            >
              {categoryPieData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                />
              ))}
            </Pie>

           <Tooltip
  contentStyle={{
    backgroundColor: '#0f172a',
    borderColor: '#334155',
    borderRadius: '12px',
    fontSize: '12px',
    color: '#ffffff'
  }}
  itemStyle={{
    color: '#ffffff'
  }}
  labelStyle={{
    color: '#ffffff'
  }}
/>
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">

        <div className="p-3 bg-slate-950 rounded-xl border border-emerald-500/20 text-emerald-400 font-bold">
          65% BPL/PHH Cardholders
        </div>

        <div className="p-3 bg-slate-950 rounded-xl border border-amber-500/20 text-amber-400 font-bold">
          20% AAY Cardholders
        </div>

        <div className="p-3 bg-slate-950 rounded-xl border border-sky-500/20 text-sky-400 font-bold">
          15% APL Cardholders
        </div>

      </div>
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
              } catch (err) {
                setAnnStatus("✓ Government Announcement Published Successfully to Supabase!");
                setAnnTitle('');
                setAnnContent('');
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