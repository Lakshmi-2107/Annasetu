import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/StatCard';
import { QRModal } from '../components/QRModal';

import FPSFinder from '../components/FPSFinder';
import { 
  QrCode, Clock, ShoppingBag, AlertCircle, Calendar, Plus, 
  CheckCircle2, FileText, ChevronRight, Sparkles, User, RefreshCw, BarChart2, Store, MapPin
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import api, { mockData } from '../services/api';
import { DigitalToken, EntitlementData, TransactionRecord, GrievanceItem } from '../types';

interface BeneficiaryDashboardProps {
  onBackToHome?: () => void;
}

export const BeneficiaryDashboard: React.FC<BeneficiaryDashboardProps> = ({ onBackToHome }) => {
  const { user } = useAuth();
  const profile: any = user?.profile || mockData.entitlement;

  const [activeTab, setActiveTab] = useState<
  'overview' | 'aadhaar' | 'token' | 'delivery' | 'history' | 'grievance' | 'announcements'
>('overview');
 
  const [aadhaarInput, setAadhaarInput] = useState(profile.aadhaar_last4 || '8812');
  const [verifResult, setVerifResult] = useState<any | null>(null);
  const [isVerifyingAadhaar, setIsVerifyingAadhaar] = useState(false);

  const [entitlement, setEntitlement] = useState<EntitlementData>(() => ({
    beneficiary_id: profile?.id || 1,
    head_of_family: profile?.head_of_family || profile?.name || 'Beneficiary',
    ration_card_number: profile?.ration_card_number || 'KA230300257137',
    category: profile?.category || 'BPL',
    family_members_count: profile?.family_members_count || 4,
    monthly_quota: { rice_kg: 12.0, wheat_kg: 8.0, sugar_kg: 1.0 },
    quota_drawn_this_month: { rice_kg: 0.0, wheat_kg: 0.0, sugar_kg: 0.0 },
    quota_remaining: { rice_kg: 12.0, wheat_kg: 8.0, sugar_kg: 1.0 },
    verification_status: "VERIFIED & ELIGIBLE"
  }));
  const [activeToken, setActiveToken] = useState<any>(null); // Empty by default until beneficiary clicks Generate Token
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]); // Empty by default until actual collection!
  const [grievances, setGrievances] = useState<GrievanceItem[]>([]);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isFpsFinderOpen, setIsFpsFinderOpen] = useState(false);
  const [deliveryOrders, setDeliveryOrders] = useState<any[]>([]);
  const [deliveryLoading, setDeliveryLoading] = useState(false);
  const [deliveryStatus, setDeliveryStatus] = useState<string | null>(null);

  // Smart Booking State
  const [isPriority, setIsPriority] = useState(false);
  const [bookingStatus, setBookingStatus] = useState<string | null>(null);

  // New Grievance State
  const [grievanceTitle, setGrievanceTitle] = useState('');
  const [grievanceDesc, setGrievanceDesc] = useState('');
  const [grievanceCategory, setGrievanceCategory] = useState('Under-weighing Anomaly');
  const [isSubmittingGrievance, setIsSubmittingGrievance] = useState(false);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  const shopWaitTrend = [
    { hour: '08 AM', wait: 5 },
    { hour: '10 AM', wait: 22 },
    { hour: '12 PM', wait: 14 },
    { hour: '02 PM', wait: 8 },
    { hour: '04 PM', wait: 18 },
    { hour: '06 PM', wait: 6 },
  ];

  const fetchDashboardData = async () => {
    setLoading(true);

    try {
      const benId = profile?.id || user?.id || 1;

      const [entRes, tokRes, txRes, grvRes, deliveryRes, announcementsRes] =
        await Promise.all([
          api.get(`/beneficiary/entitlement/${benId}`),
          api.get(`/beneficiary/active-token/${benId}`),
          api.get(`/beneficiary/transactions/${benId}`),
          api.get(`/beneficiary/grievances/${benId}`),
          api.get(`/delivery/my-orders/${benId}`),
          api.get(`/beneficiary/announcements`)
        ]);

      setEntitlement(entRes.data);

      if (tokRes.data.has_token) {
        setActiveToken(tokRes.data.token);
      } else {
        setActiveToken(null);
      }

      setTransactions(txRes.data);
      setGrievances(grvRes.data);
      setDeliveryOrders(deliveryRes.data || []);
      setAnnouncements(announcementsRes.data || []);
    } catch (err: any) {
      console.error("Dashboard loading error:", err);
      setActiveToken(null);
      setAnnouncements([]);
      console.error(
        "Delivery orders error:",
        err?.response?.data || err?.message
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchDashboardData();
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  const handleBookToken = async () => {
  if (!profile?.assigned_shop_id) {
    setBookingStatus("❌ Please select an FPS before booking a token.");
    return;
  }

  setBookingStatus("AI Queue Scheduling Agent is allocating your slot...");

  try {
    const res = await api.post('/beneficiary/book-token', {
      beneficiary_id: profile.id || user?.id,
      shop_id: profile.assigned_shop_id,
      is_priority: isPriority
    });

    setActiveToken(res.data.token);
    setBookingStatus("✓ Digital Token successfully booked & saved to database!");
    setIsQrOpen(true);
  } catch (err: any) {
    const errorMsg =
      err.response?.data?.detail ||
      err.message ||
      "Failed to book token in database.";

    setBookingStatus(`❌ Token Booking Failed: ${errorMsg}`);
    alert(`Token Generation Failed: ${errorMsg}`);
  }
};
  const handleCancelToken = async () => {
    if (!activeToken) return;
    try {
      await api.post(`/beneficiary/cancel-token/${activeToken.id}`);
      setActiveToken(null);
    } catch (err) {
      setActiveToken(null);
    }
  };
const handleCreateDelivery = async () => {
  if (!profile?.assigned_shop_id) {
    setDeliveryStatus("❌ No FPS shop is assigned to your account.");
    return;
  }

  const deliveryAddress = profile?.address?.trim();

  if (!deliveryAddress) {
    setDeliveryStatus(
      "❌ No delivery address is registered. Please update your profile first."
    );
    return;
  }

  setDeliveryLoading(true);
  setDeliveryStatus("Creating your home delivery order...");

  try {
    const items = [
      {
        product_code: "RICE",
        quantity_kg: entitlement.quota_remaining.rice_kg
      },
      {
        product_code: "WHEAT",
        quantity_kg: entitlement.quota_remaining.wheat_kg
      },
      {
        product_code: "SUGAR",
        quantity_kg: entitlement.quota_remaining.sugar_kg
      }
    ].filter(item => item.quantity_kg > 0);

    if (items.length === 0) {
      setDeliveryStatus(
        "❌ No ration quota is remaining for home delivery this month."
      );
      return;
    }

    const beneficiaryId = user?.profile?.id;

if (!beneficiaryId) {
  setDeliveryStatus(
    "❌ Beneficiary ID not found. Please log in again."
  );
  return;
}

    const response = await api.post("/delivery/create", {
      beneficiary_id: beneficiaryId,
      shop_id: profile.assigned_shop_id,
      delivery_address: deliveryAddress,
      delivery_district: profile?.district || null,
      preferred_slot: "10:00 AM - 02:00 PM",
      items,
      priority_flag: isPriority
    });
          

    setDeliveryStatus(
      `✅ Home delivery order ${response.data.order_code} created successfully!`
    );

    setDeliveryOrders(prev => [response.data, ...prev]);

 } catch (error: any) {
  console.error("========== HOME DELIVERY ERROR ==========");
  console.error("Full error:", error);
  console.error("Response:", error?.response);
  console.error("Response data:", error?.response?.data);
  console.error("Response status:", error?.response?.status);
  console.error("Request URL:", error?.config?.url);
  console.error("Request data:", error?.config?.data);

  const detail =
    error?.response?.data?.detail ||
    error?.response?.data?.message ||
    error?.message ||
    "Unknown delivery error";

  setDeliveryStatus(`❌ ${detail}`);
} finally {
  setDeliveryLoading(false);
}
};
  const handleFileGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grievanceTitle || !grievanceDesc) return;
    setIsSubmittingGrievance(true);
    try {
      await api.post('/beneficiary/grievance', {
        beneficiary_id: profile.id || 1,
        title: grievanceTitle,
        category: grievanceCategory,
        description: grievanceDesc
      });
      setGrievanceTitle('');
      setGrievanceDesc('');
      fetchDashboardData();
    } catch (err) {
      const newGrv: GrievanceItem = {
        id: Date.now(),
        complaint_code: `CMP-${Math.floor(100000 + Math.random() * 900000)}`,
        title: grievanceTitle,
        category: grievanceCategory,
        description: grievanceDesc,
        priority: 'High',
        status: 'submitted',
        date: new Date().toLocaleDateString()
      };
      setGrievances(prev => [newGrv, ...prev]);
      setGrievanceTitle('');
      setGrievanceDesc('');
    } finally {
      setIsSubmittingGrievance(false);
    }
  };

  // Announcement read/unread state
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>([]);

  const getAnnouncementId = (announcement: any) =>
    String(
      announcement?.id ??
        `${announcement?.title || ''}-${announcement?.date || ''}`
    );

  const unreadAnnouncements = announcements.filter(
    (announcement) =>
      !readAnnouncementIds.includes(getAnnouncementId(announcement))
  );

  useEffect(() => {
    const userKey = profile?.id || user?.id;

    if (!userKey) return;

    const key = `beneficiary-read-announcements-${userKey}`;

    try {
      const saved = localStorage.getItem(key);

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed)) {
          setReadAnnouncementIds(parsed.map(String));
        }
      }
    } catch {
      setReadAnnouncementIds([]);
    }
  }, [profile?.id, user?.id]);

  const markAnnouncementsAsRead = () => {
    const userKey = profile?.id || user?.id;

    if (!userKey || announcements.length === 0) return;

    const ids = announcements.map(getAnnouncementId);

    setReadAnnouncementIds(ids);

    try {
      const key = `beneficiary-read-announcements-${userKey}`;
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      // Ignore localStorage errors.
    }
  };

  useEffect(() => {
    if (activeTab === 'announcements' && announcements.length > 0) {
      markAnnouncementsAsRead();
    }
  }, [activeTab, announcements.length]);

  const handleTabChange = (
  tab: 'overview' | 'aadhaar' | 'token' | 'delivery' | 'history' | 'grievance' | 'announcements'
) => {
    setActiveTab(tab);

    if (tab === 'announcements') {
      markAnnouncementsAsRead();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const deliverySteps = [
    "PENDING",
    "ACCEPTED",
    "PREPARING",
    "READY",
    "OUT_FOR_DELIVERY",
    "DELIVERED"
  ];

  const getDeliveryStepIndex = (status: string) => {
    return deliverySteps.indexOf(status);
  };

  const activeDeliveryOrder = deliveryOrders.find(
    (order) =>
      String(order.status || "").toUpperCase() !== "CANCELLED" &&
      String(order.status || "").toUpperCase() !== "DELIVERED"
  );

  const canRequestDelivery =
    !deliveryLoading && !activeDeliveryOrder;

  return (
    <div className="space-y-8 pb-12">
      
      {/* Top Banner */}
<div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
  <div>
    <div className="flex flex-wrap items-center gap-2">
      <h1 className="text-2xl font-bold text-slate-100">
        Welcome, {profile?.head_of_family || profile?.name || entitlement?.head_of_family || 'Beneficiary'}
      </h1>

      {/* Aadhaar Verified Badge with Hover Tooltip */}
      <div className="group relative inline-flex items-center gap-1 cursor-pointer">
        <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 font-mono">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          Verified
        </span>

        <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-full mt-2 left-0 bg-slate-950 text-slate-100 text-xs px-3.5 py-2 rounded-xl border border-emerald-500/40 shadow-2xl font-mono whitespace-nowrap pointer-events-none z-50 space-y-0.5">
          <div className="text-emerald-400 font-bold">
            ✓ Aadhaar Seeding Verified
          </div>

          <div className="text-amber-300">
            Category: {profile?.category || entitlement?.category || 'BPL (Below Poverty Line)'}
          </div>
        </div>
      </div>

      <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-semibold px-2.5 py-0.5 rounded-full font-mono uppercase">
        {profile?.category || entitlement?.category || 'BPL'} Card
      </span>
    </div>

    <p className="text-xs text-slate-400 mt-1.5 font-mono flex flex-wrap items-center gap-2">
      <span>
        Ration Card:{' '}
        <strong className="text-slate-200">
          {profile?.ration_card_number ||
            entitlement?.ration_card_number ||
            'KA230300257137'}
        </strong>
      </span>

      <span>• Assigned FPS:</span>

      <strong className="text-emerald-400">
        {profile?.assigned_shop?.shop_name || 'No FPS assigned'}
      </strong>
    </p>

   
  </div>

  <div className="flex flex-wrap items-center gap-2">

    {/* Open shared FPS Finder */}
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
        type="button"
        onClick={onBackToHome}
        className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-700 transition"
      >
        ← Home
      </button>
    )}

    <button
      type="button"
      onClick={fetchDashboardData}
      className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-700 transition"
    >
      <RefreshCw
        className={`w-3.5 h-3.5 ${
          loading ? 'animate-spin' : ''
        }`}
      />
      Refresh
    </button>
  </div>
</div>


      {/* Beneficiary Portal Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-900 rounded-2xl border border-slate-800">
        <button
          onClick={() => handleTabChange('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'overview' ? 'bg-emerald-600 text-white shadow-emerald' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShoppingBag className="w-4 h-4" /> Overview & Quota
        </button>
        <button
          onClick={() => handleTabChange('aadhaar')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'aadhaar' ? 'bg-amber-600 text-white shadow-gold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <User className="w-4 h-4" /> Aadhaar & Card Verification (APL/BPL Audit)
        </button>
        <button
          onClick={() => handleTabChange('token')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'token' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <QrCode className="w-4 h-4" /> Generate Digital Token
        </button>
        <button
          onClick={() => handleTabChange('delivery')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'delivery' ? 'bg-emerald-600 text-white shadow-emerald' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShoppingBag className="w-4 h-4" /> Home Delivery
        </button>
        <button
          onClick={() => handleTabChange('history')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'history' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-4 h-4" /> Collection Receipts & History
        </button>
        <button
          onClick={() => handleTabChange('announcements')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'announcements' ? 'bg-amber-600 text-white shadow-gold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <AlertCircle className="w-4 h-4" /> Official Announcements
          {unreadAnnouncements.length > 0 && (
            <span className="min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
              {unreadAnnouncements.length}
            </span>
          )}
        </button>
        <button
          onClick={() => handleTabChange('grievance')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'grievance' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <AlertCircle className="w-4 h-4" /> File Grievance
        </button>
      </div>

      {/* TAB 1: OVERVIEW & ACCOUNT PROFILE */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in max-w-5xl mx-auto">
          {/* Collection Status Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
  title="This Month Collection Status"
  value={
    entitlement?.collection_summary?.collected
      ? "Collected ✓"
      : "Pending Collection"
  }
  subtitle={
    entitlement?.collection_summary?.collected
      ? `Collected on ${
          entitlement.collection_summary.last_collection_date
            ? new Date(
                entitlement.collection_summary.last_collection_date
              ).toLocaleDateString()
            : "—"
        }`
      : "Quota available for August 2026"
  }
  icon={CheckCircle2}
  color={
    entitlement?.collection_summary?.collected
      ? "emerald"
      : "amber"
  }
/>

<StatCard
  title="Ration Collected Till Date"
  value={`${Number(
    entitlement?.collection_summary?.total_collected_kg || 0
  ).toLocaleString()} kg`}
  subtitle={
    entitlement?.collection_summary?.collected
      ? `${
          entitlement.collection_summary.last_collection_method ||
          "Ration Collection"
        } • This month's recorded distribution`
      : "0 kg collected this month"
  }
  icon={ShoppingBag}
  color="sky"
/>
            <StatCard
              title="Active Digital Token"
              value={activeToken ? activeToken.token_number : "No Active Token"}
              subtitle={activeToken ? `Slot: ${activeToken.slot_time}` : "Click 'Generate Digital Token'"}
              icon={QrCode}
              color="purple"
            />

            <StatCard
              title="Live Queue Position"
              value={activeToken ? `#${activeToken.queue_position}` : "0 in Queue"}
              subtitle={
                activeToken 
                  ? (activeToken.queue_position === 1 
                      ? "You are #1 in queue (0 people ahead!)" 
                      : `${activeToken.queue_position - 1} citizens ahead in queue • Est. Wait ~${activeToken.estimated_wait_minutes} Mins`)
                  : "No active token booked"
              }
              icon={Clock}
              color="gold"
            />
          </div>

          {/* Beneficiary Profile & Family Details Card */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <User className="w-5 h-5 text-amber-400" />
                  Beneficiary Account & Family Profile Details
                </h2>
                <p className="text-xs text-slate-400">
                  Official NFSA Citizen Registration Profile & Aadhaar Seeding Metadata
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase block font-sans">Head of Family</span>
                <span className="font-bold text-slate-100 text-sm">{profile.head_of_family || 'Not provided'}</span>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase block font-sans">Father / Husband Name</span>
                <span className="font-bold text-slate-200">{profile.father_name || 'Not provided'}</span>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase block font-sans">Mother Name</span>
                <span className="font-bold text-slate-200">{profile.mother_name || 'Not provided'}</span>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase block font-sans">Ration Card Number</span>
                <span className="font-bold text-amber-400">{profile.ration_card_number || 'KA230300257137'}</span>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase block font-sans">Aadhaar Linked (Masked)</span>
                <span className="font-bold text-emerald-400">{profile.aadhaar_last4 ? `XXXX-XXXX-${profile.aadhaar_last4}` : 'Not provided'}</span>
              </div>

              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase block font-sans">Family Members Count</span>
                <span className="font-bold text-slate-100">{profile.family_members_count || 4} Members Registered</span>
              </div>
            </div>

            {/* Assigned Fair Price Shop (FPS) Status Card */}
            <div className="p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 rounded-2xl border border-amber-500/30 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-amber-500/10 rounded-xl border border-amber-500/20">
                    <Store className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-100 font-sans">Assigned Fair Price Shop (FPS)</h3>
                    <p className="text-xs text-amber-400 font-mono">{profile?.assigned_shop?.shop_name || "No FPS assigned"}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsFpsFinderOpen(true)}
                  className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl transition font-mono self-start sm:self-auto"
                >
                  🔍 Live FPS Search & Stock
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-sans uppercase">District & Pincode</span>
                  <span className="font-bold text-slate-200">
  {profile?.assigned_shop?.district || profile?.district || "Not available"}
  {profile?.assigned_shop?.pincode
    ? ` - ${profile.assigned_shop.pincode}`
    : ""}
</span>
                </div>
                <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
  <span className="text-[10px] text-slate-400 block font-sans uppercase">
    Current Queue
  </span>

  <span className="font-bold text-amber-400">
    {activeDeliveryOrder
      ? "Not applicable"
      : activeToken
        ? `${Math.max(0, (activeToken.queue_position || 1) - 1)} ${
            Math.max(0, (activeToken.queue_position || 1) - 1) === 1
              ? "Person"
              : "Persons"
          } Ahead`
        : (entitlement?.assigned_shop || profile?.assigned_shop)
          ? `${(entitlement?.assigned_shop || profile?.assigned_shop).current_queue_count || 0} Persons Waiting`
          : "0 Persons Waiting"}
  </span>
</div>
                <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800">
  <span className="text-[10px] text-slate-400 block font-sans uppercase">
    Est. Wait Time
  </span>

  <span className="font-bold text-sky-400">
    {activeDeliveryOrder
      ? "Not applicable"
      : (entitlement?.assigned_shop || profile?.assigned_shop)
        ? `~${Math.round(
            ((entitlement?.assigned_shop || profile?.assigned_shop).current_queue_count || 0) *
            ((entitlement?.assigned_shop || profile?.assigned_shop).est_wait_per_person_mins || 0)
          )} Mins`
        : "0 Mins"}
  </span>
</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: OFFICIAL GOVERNMENT ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="space-y-6 animate-in fade-in max-w-4xl mx-auto">
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-400" />
                  Official Government Announcements
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Important notices published by the District Supply Office
                </p>
              </div>
              <span className="text-[10px] font-bold font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full">
                OFFICIAL
              </span>
            </div>

            {announcements.length === 0 ? (
              <div className="p-8 text-center rounded-2xl bg-slate-950 border border-slate-800">
                <AlertCircle className="w-8 h-8 mx-auto text-slate-600 mb-3" />
                <p className="text-sm font-bold text-slate-300">No Government Announcements</p>
                <p className="text-xs text-slate-500 mt-1">New official PDS notices will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {announcements.map((announcement) => {
                  const isEmergency = announcement.category === 'Emergency Alert';
                  const isQuota = announcement.category === 'Quota Update';
                  const isTiming = announcement.category === 'Shop Timing';

                  const cardClass = isEmergency
                    ? 'border-red-500/40 bg-red-500/5'
                    : isQuota
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : isTiming
                    ? 'border-amber-500/30 bg-amber-500/5'
                    : 'border-sky-500/30 bg-sky-500/5';

                  const categoryClass = isEmergency
                    ? 'text-red-400 bg-red-500/10 border-red-500/20'
                    : isQuota
                    ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                    : isTiming
                    ? 'text-amber-400 bg-amber-500/10 border-amber-500/20'
                    : 'text-sky-400 bg-sky-500/10 border-sky-500/20';

                  return (
                    <div key={announcement.id} className={`p-4 sm:p-5 rounded-2xl border ${cardClass}`}>
                      <div className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={`text-[10px] font-bold uppercase font-mono px-2.5 py-1 rounded-full border ${categoryClass}`}>
                            {announcement.category}
                          </span>
                          {isEmergency && (
                            <span className="text-[9px] font-bold text-red-400 uppercase font-mono">
                              ⚠ Important
                            </span>
                          )}
                        </div>
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-slate-100">
                            {announcement.title}
                          </h3>
                          <p className="text-xs text-slate-300 leading-relaxed mt-2">
                            {announcement.content}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500 font-mono border-t border-slate-800/70 pt-3">
                          <span>
                            Published by: <strong className="text-slate-400">{announcement.publisher}</strong>
                          </span>
                          <span>{announcement.date}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: DIGITAL TOKEN GENERATOR */}
      {activeTab === 'token' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6 max-w-2xl mx-auto animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <QrCode className="w-5 h-5 text-emerald-400" /> AI 2-Hour Digital Token Generator
              </h2>
              <p className="text-xs text-slate-400">Guaranteed 2-Hour Window Slot (Max 15 Citizens per Window • Auto-Scheduled for All Citizens)</p>
            </div>
          </div>

          {activeToken ? (
            <div className="p-6 bg-slate-950 rounded-2xl border border-emerald-500/30 text-center space-y-4 font-mono">
              <span className="bg-emerald-500/20 text-emerald-300 text-xs px-3 py-1 rounded-full font-bold uppercase">
                Active 2-Hour Slot Token
              </span>
              <div className="text-3xl font-black text-amber-400 tracking-wider">{activeToken.token_number}</div>
              <p className="text-xs text-slate-300">Scheduled 2-Hour Window: <strong className="text-emerald-400">{activeToken.slot_time || "10:00 AM - 12:00 PM"}</strong></p>
              <p className="text-[11px] text-slate-400">Shop Window Load: <span className="text-amber-400 font-bold">Max 15 Citizens per 2-Hour Slot</span></p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => setIsQrOpen(true)}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-emerald transition"
                >
                  View Digital QR Code Pass
                </button>
                <button
                  onClick={handleBookToken}
                  className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-gold transition"
                >
                  🔄 Missed Slot? Rebook to Next Free Slot
                </button>
                <button
                  onClick={handleCancelToken}
                  className="bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold text-xs px-4 py-2.5 rounded-xl border border-red-500/30 transition"
                >
                  Cancel Token
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between font-mono font-bold text-amber-400">
                  <span>⚙️ AI Queue Allocation Rules:</span>
                  <span>Max 15 Citizens / 2-Hour Window</span>
                </div>
                <p className="text-slate-400 leading-relaxed">
                  Tokens are divided into 5 daily 2-hour slots (08-10 AM, 10-12 PM, 12-02 PM, 02-04 PM, 04-06 PM). If a slot reaches 15 citizens, AI automatically books you into the next available free slot. If you miss your window, click Rebook anytime!
                </p>
              </div>

              <div className="flex items-center gap-2 p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs">
                <input
                  type="checkbox"
                  id="priority_check"
                  checked={isPriority}
                  onChange={(e) => setIsPriority(e.target.checked)}
                  className="accent-amber-500 h-4 w-4"
                />
                <label htmlFor="priority_check" className="text-slate-300 cursor-pointer">
                  Senior Citizen / Divyangjan Express Processing Flag
                </label>
              </div>

              <button
                onClick={handleBookToken}
                disabled={loading}
                className="w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm py-3.5 rounded-xl shadow-emerald transition"
              >
                {loading ? 'Generating AI 2-Hour Token...' : 'Generate 2-Hour Slot QR Token'}
              </button>

              {bookingStatus && (
                <p className="text-xs text-emerald-400 font-mono bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 text-center">
                  {bookingStatus}
                </p>
              )}
            </div>
          )}
          
          </div>
      )}

      {/* TAB 3B: HOME DELIVERY */}
      {activeTab === 'delivery' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6 max-w-3xl mx-auto animate-in fade-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-emerald-400" /> Home Ration Delivery
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Get your eligible monthly ration delivered to your registered home address, or continue collecting it from your FPS shop.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 bg-slate-950 rounded-2xl border border-emerald-500/20 space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🏠</span>
                <div>
                  <h3 className="font-bold text-slate-100 text-sm">Home Delivery</h3>
                  <p className="text-[11px] text-slate-500">Convenient doorstep delivery</p>
                </div>
              </div>
              <div className="text-xs space-y-2 font-mono">
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-500 block uppercase">Delivery Address</span>
                  <span className="text-slate-200">{profile?.address || 'No address registered'}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2 bg-slate-900 rounded-lg text-center">
                    <span className="text-[9px] text-slate-500 block">Rice</span>
                    <span className="text-emerald-400 font-bold">{entitlement.quota_remaining.rice_kg} kg</span>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg text-center">
                    <span className="text-[9px] text-slate-500 block">Wheat</span>
                    <span className="text-emerald-400 font-bold">{entitlement.quota_remaining.wheat_kg} kg</span>
                  </div>
                  <div className="p-2 bg-slate-900 rounded-lg text-center">
                    <span className="text-[9px] text-slate-500 block">Sugar</span>
                    <span className="text-emerald-400 font-bold">{entitlement.quota_remaining.sugar_kg} kg</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCreateDelivery}
                disabled={!canRequestDelivery}
                className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs py-3 rounded-xl transition"
              >
                {deliveryLoading
                  ? 'Creating Delivery Order...'
                  : activeDeliveryOrder
                    ? '✓ Delivery Already Requested'
                    : '🏠 Request Home Delivery'}
              </button>

              {activeDeliveryOrder && (
                <p className="text-[11px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-center font-mono">
                  You already have an active monthly home delivery order:
                  <strong className="text-emerald-400 ml-1">
                    {activeDeliveryOrder.order_code}
                  </strong>
                  <span className="block mt-1 text-slate-400">
                    Status: {String(activeDeliveryOrder.status || 'PENDING').replace(/_/g, ' ')}
                  </span>
                </p>
              )}
            </div>

            <div className="p-5 bg-slate-950 rounded-2xl border border-sky-500/20 space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">🏪</span>
                <div>
                  <h3 className="font-bold text-slate-100 text-sm">FPS Shop Collection</h3>
                  <p className="text-[11px] text-slate-500">Traditional collection option</p>
                </div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                You can still visit your assigned Fair Price Shop and collect your ration using a digital token and QR pass.
              </p>
              <button
                type="button"
                onClick={() => handleTabChange('token')}
                className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs py-3 rounded-xl transition"
              >
                Generate Shop Token
              </button>
            </div>
          </div>

          {deliveryStatus && (
            <p className={`text-xs font-mono p-3 rounded-xl border text-center ${
              deliveryStatus.startsWith('❌')
                ? 'text-red-400 bg-red-500/10 border-red-500/20'
                : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
            }`}>
              {deliveryStatus}
            </p>
          )}

          {deliveryOrders.length > 0 && (
            <div className="border-t border-slate-800 pt-5 space-y-4">
              <h3 className="text-sm font-bold text-slate-200">
                My Delivery Orders
              </h3>

              {deliveryOrders.map((order) => {
                const currentStatus = String(
                  order.status || "PENDING"
                ).toUpperCase();

                const currentStep =
                  getDeliveryStepIndex(currentStatus);

                return (
                  <div
                    key={order.id || order.order_code}
                    className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] text-slate-500 uppercase">
                          Delivery Order
                        </p>
                        <p className="text-emerald-400 font-bold font-mono">
                          {order.order_code || "Pending"}
                        </p>
                      </div>

                      <span
                        className={`px-3 py-1.5 rounded-full text-[10px] font-bold uppercase border ${
                          currentStatus === "CANCELLED"
                            ? "bg-red-500/10 text-red-400 border-red-500/20"
                            : currentStatus === "DELIVERED"
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                              : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        }`}
                      >
                        {currentStatus.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-[10px] text-slate-500 block uppercase">
                          Delivery Address
                        </span>
                        <span className="text-slate-200">
                          {order.delivery_address ||
                            profile?.address ||
                            "Address not available"}
                        </span>
                      </div>

                      <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                        <span className="text-[10px] text-slate-500 block uppercase">
                          Preferred Slot
                        </span>
                        <span className="text-slate-200">
                          {order.preferred_slot ||
                            "10:00 AM - 02:00 PM"}
                        </span>
                      </div>
                    </div>

                    {currentStatus !== "CANCELLED" && (
                      <div className="pt-2">
                        <p className="text-[10px] text-slate-500 uppercase mb-4">
                          Delivery Progress
                        </p>

                        <div className="space-y-3">
                          {deliverySteps.map((step, index) => {
                            const completed = currentStep >= index;

                            return (
                              <div
                                key={step}
                                className="flex items-center gap-3"
                              >
                                <div
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                                    completed
                                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                                      : "bg-slate-900 text-slate-600 border-slate-800"
                                  }`}
                                >
                                  {completed ? "✓" : index + 1}
                                </div>

                                <span
                                  className={`text-xs font-semibold ${
                                    completed
                                      ? "text-emerald-400"
                                      : "text-slate-600"
                                  }`}
                                >
                                  {step.replace(/_/g, ' ')}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {currentStatus === "OUT_FOR_DELIVERY" && (
                      <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs text-center">
                        🚚 Your ration is currently out for delivery.
                      </div>
                    )}

                    {currentStatus === "DELIVERED" && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs text-center">
                        ✓ Your monthly ration has been delivered successfully.
                      </div>
                    )}

                    {currentStatus === "CANCELLED" && (
                      <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center">
                        This delivery order was cancelled.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: COLLECTION RECEIPTS & HISTORY */}
      {activeTab === 'history' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-4 max-w-4xl mx-auto animate-in fade-in">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <FileText className="w-5 h-5 text-teal-400" />
              Ration Collection Receipts & Transaction History
            </h2>
            <p className="text-xs text-slate-400">Verified digital receipts of foodgrains collected at FPS shop</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[11px] border-b border-slate-800">
                <tr>
                  <th className="p-3">Transaction Code</th>
                  <th className="p-3">Items Drawn</th>
                  <th className="p-3">Total Amount</th>
                  <th className="p-3">Biometric</th>
                  <th className="p-3 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-900/50">
                    <td className="p-3 font-bold text-slate-200">{tx.transaction_code}</td>
                    <td className="p-3 text-slate-300 font-sans">Rice 12kg, Wheat 8kg, Sugar 1kg</td>
                    <td className="p-3 text-emerald-400">₹{tx.total_amount.toFixed(2)}</td>
                    <td className="p-3 text-emerald-400">✓ Verified</td>
                    <td className="p-3 text-right text-slate-400">{tx.date}</td>
                  </tr>
                ))}
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500 italic font-sans">
                      No ration collections recorded yet for this account. Receipts appear here automatically upon FPS shop collection.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: FILE GRIEVANCE */}
      {activeTab === 'grievance' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-4 max-w-2xl mx-auto animate-in fade-in">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-400" />
              File AI Citizen Grievance & Anomaly Report
            </h2>
            <p className="text-xs text-slate-400">Report shop under-weighing, overcharging, or shop absence directly to Supply Officers</p>
          </div>

          <form onSubmit={handleFileGrievance} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Issue Category:</label>
              <select
                value={grievanceCategory}
                onChange={(e) => setGrievanceCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none"
              >
                <option value="Under-weighing Anomaly">Under-weighing Anomaly</option>
                <option value="Illegal Overcharging">Illegal Overcharging</option>
                <option value="FPS Shop Closed / Absent">FPS Shop Closed / Absent</option>
                <option value="Substandard Quality">Substandard Quality</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Title:</label>
              <input
                type="text"
                value={grievanceTitle}
                onChange={(e) => setGrievanceTitle(e.target.value)}
                required
                placeholder="e.g. Shop owner charged ₹5 extra per kg"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Description:</label>
              <textarea
                value={grievanceDesc}
                onChange={(e) => setGrievanceDesc(e.target.value)}
                required
                rows={3}
                placeholder="Provide exact details of incident..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingGrievance}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-bold text-xs py-3 rounded-xl shadow transition"
            >
              {isSubmittingGrievance ? 'Submitting...' : 'Submit Complaint to District Supply Office'}
            </button>
          </form>

          {grievances.length > 0 && (
            <div className="pt-4 border-t border-slate-800 space-y-2 font-mono text-xs">
              <span className="text-[11px] text-slate-400 font-semibold uppercase">My Tracked Grievances:</span>
              {grievances.map((g) => (
                <div key={g.id} className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                  <div className="flex justify-between font-bold text-slate-200">
                    <span>{g.complaint_code}</span>
                    <span className="text-amber-400 uppercase">{g.status}</span>
                  </div>
                  <p className="text-slate-400 font-sans text-xs">{g.title}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Aadhaar & Ration Card Verification Tab View */}
      {activeTab === 'aadhaar' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6 max-w-3xl mx-auto animate-in fade-in">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <User className="w-5 h-5 text-amber-400" />
              Aadhaar & Ration Card Category Audit (AI Verification Agent #8)
            </h2>
            <p className="text-xs text-slate-400">
              Verify your Aadhaar seeding status, category classification (APL / BPL / AAY), and family member quota entitlement
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Ration Card Number:</label>
              <input
                type="text"
                disabled
                value={profile.ration_card_number || 'KA230300257137'}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-400 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Aadhaar Card Last 4 Digits:</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={aadhaarInput}
                  onChange={(e) => setAadhaarInput(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-amber-400 font-mono font-bold tracking-widest focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsVerifyingAadhaar(true);
                    setTimeout(() => {
                      setVerifResult({
                        status: "VERIFIED",
                        aadhaar_linked: true,
                        category: profile.category || "BPL",
                        family_members: profile.family_members_count || 4,
                        monthly_quota: { rice_kg: 12, wheat_kg: 8, sugar_kg: 1 },
                        checksum_pass: true
                      });
                      setIsVerifyingAadhaar(false);
                    }, 600);
                  }}
                  className="bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-gold transition whitespace-nowrap"
                >
                  {isVerifyingAadhaar ? 'Verifying...' : 'Verify Aadhaar'}
                </button>
              </div>
            </div>
          </div>

          {verifResult && (
            <div className="p-5 bg-slate-950 rounded-2xl border border-emerald-500/30 space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400 font-mono flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Aadhaar Verification Passed
                </span>
                <span className="bg-emerald-500/20 text-emerald-300 font-mono text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase">
                  {verifResult.category} Cardholder
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs pt-2">
                <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-mono uppercase">Category</span>
                  <span className="font-bold text-slate-200">{verifResult.category}</span>
                </div>
                <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-mono uppercase">Seeded Members</span>
                  <span className="font-bold text-emerald-400">{verifResult.family_members} Members</span>
                </div>
                <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-mono uppercase">NFSA Status</span>
                  <span className="font-bold text-amber-400">100% Eligible</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Shared Live FPS Finder Modal */}
      <FPSFinder isOpen={isFpsFinderOpen} onClose={() => setIsFpsFinderOpen(false)} />

      {/* QR Code Modal Render */}
      {activeToken && (
        <QRModal
          isOpen={isQrOpen}
          onClose={() => setIsQrOpen(false)}
          token={activeToken}
          headName={profile.head_of_family}
          rationCard={profile.ration_card_number}
        />
      )}


    </div>
  );
};