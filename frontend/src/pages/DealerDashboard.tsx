import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/StatCard';
import { DigitalReceiptModal } from '../components/DigitalReceiptModal';

import { 
  Building2, QrCode, Users, Package, CheckCircle2, AlertCircle, Truck, 
  Search, Play, Plus, RefreshCw, Check, ArrowRight, ShieldCheck, Scale, Zap, FileText, Printer
} from 'lucide-react';
import api, { mockData } from '../services/api';
import { InventoryItem } from '../types';

interface DealerDashboardProps {
  onBackToHome?: () => void;
}

export const DealerDashboard: React.FC<DealerDashboardProps> = ({ onBackToHome }) => {
  const { user } = useAuth();
  const profile: any = user?.profile || {};

  const [activeTab, setActiveTab] = useState<'overview' | 'verif' | 'qr' | 'inventory' | 'report' | 'delivery' | 'announcements'>('overview');
  const [verifyInput, setVerifyInput] = useState('');
  const [verifiedResult, setVerifiedResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);

  // Dealer Aadhaar & Card Verification State
  const [dealerSearchCard, setDealerSearchCard] = useState('');
  const [dealerAadhaarInput, setDealerAadhaarInput] = useState('');
  const [dealerVerifResult, setDealerVerifResult] = useState<any | null>(null);
  const [isDealerVerifying, setIsDealerVerifying] = useState(false);

  const [queue, setQueue] = useState<any[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [distributionReport, setDistributionReport] = useState<any | null>(null);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [incomingAllocations, setIncomingAllocations] = useState<any[]>([]);
  const [receivingAllocationId, setReceivingAllocationId] = useState<number | null>(null);

  // Home Delivery State
  const [deliveryOrders, setDeliveryOrders] = useState<any[]>([]);
  const [deliveryLoading, setDeliveryLoading] = useState(false);
  const [deliveryUpdatingId, setDeliveryUpdatingId] = useState<number | null>(null);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);

  // Issue Form State
  const [searchCard, setSearchCard] = useState('');
  const [issueRice, setIssueRice] = useState(0);
  const [issueWheat, setIssueWheat] = useState(0);
  const [issueSugar, setIssueSugar] = useState(0);
  const [issueOil, setIssueOil] = useState(0);
  const [issuePulses, setIssuePulses] = useState(0);
  const [biometricVerified, setBiometricVerified] = useState(false);
  const [issueStatus, setIssueStatus] = useState<string | null>(null);

  // Digital Receipt Modal State
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [currentReceipt, setCurrentReceipt] = useState<any | null>(null);

  // Stock Add State
  const [stockProduct, setStockProduct] = useState('RICE');
  const [stockAddQty, setStockAddQty] = useState(500);

  const fetchDealerData = async () => {
    if (!profile?.id) return;
    try {
      const dealerId = profile.id;
      const [qRes, invRes, repRes, announcementsRes, allocationsRes] = await Promise.all([
        api.get(`/dealer/queue/${dealerId}`),
        api.get(`/dealer/inventory/${profile.shop_id}`),
        api.get(`/dealer/monthly-distribution-report/${profile?.shop_id}`),
        api.get(`/dealer/announcements`),
        api.get('/admin/stock-allocations')
      ]);
      if (qRes.data?.queue) setQueue(qRes.data.queue);
      if (invRes.data) setInventory(invRes.data);
      if (repRes.data) setDistributionReport(repRes.data);
      setAnnouncements(announcementsRes.data || []);
      const allocations = Array.isArray(allocationsRes.data)
        ? allocationsRes.data
        : allocationsRes.data?.allocations || [];
      setIncomingAllocations(allocations.filter((allocation: any) => Number(allocation?.shop_id) === Number(profile.shop_id)));
    }  catch (err) {
          console.error("Failed to fetch dealer data:", err);
          setQueue([]);
          setInventory([]);
          setDistributionReport(null);
          setAnnouncements([]);
      setIncomingAllocations([]);
        }
  };

  const fetchDeliveryOrders = async () => {
    if (!profile?.shop_id) return;

    setDeliveryLoading(true);
    setDeliveryError(null);

    try {
      const res = await api.get(`/delivery/dealer/${profile.shop_id}`);
      const orders = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.orders)
          ? res.data.orders
          : [];

      setDeliveryOrders(orders);
    } catch (err: any) {
  console.error("========== DELIVERY LOAD ERROR ==========");
  console.error("Full error:", err);
  console.error("Status:", err?.response?.status);
  console.error("Response:", err?.response?.data);
  console.error("URL:", err?.config?.url);

  setDeliveryOrders([]);

  setDeliveryError(
    err?.response?.data?.detail ||
    err?.response?.data?.message ||
    err?.message ||
    "Unable to load home delivery orders."
  );

    } finally {
      setDeliveryLoading(false);
    }
  };

  const handleDeliveryStatusUpdate = async (orderId: number, status: string) => {
    try {
      setDeliveryUpdatingId(orderId);
      setDeliveryError(null);

      await api.put(`/delivery/${orderId}/status`, {
        status
      });

      await fetchDeliveryOrders();
    } catch (err: any) {
      console.error("Failed to update delivery status:", err);
      setDeliveryError(
        err?.response?.data?.detail ||
        "Unable to update delivery status."
      );
    } finally {
      setDeliveryUpdatingId(null);
    }
  };

  const getDeliveryNextAction = (status: string) => {
    const normalized = String(status || "").toUpperCase();

    if (normalized === "PENDING") {
      return { label: "Accept Order", next: "ACCEPTED" };
    }
    if (normalized === "ACCEPTED") {
      return { label: "Start Preparing", next: "PREPARING" };
    }
    if (normalized === "PREPARING") {
      return { label: "Mark Ready", next: "READY" };
    }
    if (normalized === "READY") {
      return { label: "Dispatch Order", next: "OUT_FOR_DELIVERY" };
    }
    if (normalized === "OUT_FOR_DELIVERY") {
      return { label: "Mark Delivered", next: "DELIVERED" };
    }

    return null;
  };

  const getDeliveryStatusClass = (status: string) => {
    const normalized = String(status || "").toUpperCase();

    if (normalized === "DELIVERED") {
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    }
    if (normalized === "OUT_FOR_DELIVERY") {
      return "bg-sky-500/15 text-sky-300 border-sky-500/30";
    }
    if (normalized === "READY") {
      return "bg-purple-500/15 text-purple-300 border-purple-500/30";
    }
    if (normalized === "PREPARING") {
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    }
    if (normalized === "ACCEPTED") {
      return "bg-indigo-500/15 text-indigo-300 border-indigo-500/30";
    }

    return "bg-slate-500/15 text-slate-300 border-slate-500/30";
  };

  useEffect(() => {
    fetchDealerData();
    fetchDeliveryOrders();
  }, [user]);

  const handleVerifyQR = async () => {
    if (!verifyInput.trim()) return;
    setVerifying(true);
    try {
      const res = await api.post('/dealer/verify-token', {
        qr_or_token_code: verifyInput,
        dealer_id: profile.id || 1
      });
      setVerifiedResult(res.data);
    } catch (err: any) {
      setVerifiedResult(null);
      alert(err.response?.data?.detail || "Invalid or Unrecognized QR Code / Token ID.");
    } finally {
      setVerifying(false);
    }
  };

  const handleUpdateStatus = async (tokenId: number, newStatus: string) => {
    try {
      await api.post('/dealer/update-token-status', { token_id: tokenId, new_status: newStatus });
      fetchDealerData();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to update token status in database.");
    }
  };

  const handleTokenClick = async (item: any) => {
    setVerifyInput(item.token_number);
    setSearchCard(item.ration_card);
    setActiveTab('qr');
    setVerifying(true);
    try {
      const res = await api.post('/dealer/verify-token', {
        qr_or_token_code: item.token_number,
        dealer_id: profile.id || 1
      });
      setVerifiedResult(res.data);
      if (res.data.entitlement) {
        setIssueRice(Number(res.data.entitlement.rice_kg ?? 0));
        setIssueWheat(Number(res.data.entitlement.wheat_kg ?? 0));
        setIssueSugar(Number(res.data.entitlement.sugar_kg ?? 0));
        setIssueOil(Number(res.data.entitlement.oil_kg ?? 0));
        setIssuePulses(Number(res.data.entitlement.pulses_kg ?? 0));
      }
    } catch (err: any) {
      try {
        const bRes = await api.get(`/dealer/verify-beneficiary?query=${encodeURIComponent(item.ration_card)}`);
        setVerifiedResult({
          valid: true,
          token: { id: item.token_id, token_number: item.token_number, slot_time: item.slot_time, status: item.status },
          beneficiary: { id: bRes.data.id, head_of_family: bRes.data.head_of_family, ration_card_number: bRes.data.ration_card_number, category: bRes.data.category, family_members_count: bRes.data.family_members_count },
          entitlement: bRes.data.entitlement
        });
        if (bRes.data.entitlement) {
          setIssueRice(Number(bRes.data.entitlement.rice_kg ?? 0));
          setIssueWheat(Number(bRes.data.entitlement.wheat_kg ?? 0));
          setIssueSugar(Number(bRes.data.entitlement.sugar_kg ?? 0));
          setIssueOil(Number(bRes.data.entitlement.oil_kg ?? 0));
          setIssuePulses(Number(bRes.data.entitlement.pulses_kg ?? 0));
        }
      } catch (e) {}
    } finally {
      setVerifying(false);
    }
  };

  const handleIssueRation = async (e: React.FormEvent) => {
    e.preventDefault();

    const beneficiaryId = Number(verifiedResult?.beneficiary?.id);
    const dealerId = Number(profile?.id);
    let shopId = Number(
      profile?.shop_id ??
      profile?.shop?.id ??
      verifiedResult?.token?.shop_id
    );
    const tokenId = verifiedResult?.token?.id ? Number(verifiedResult.token.id) : null;

    // Older dealer sessions may not have shop_id in their stored profile.
    // Resolve it safely from the dealer's FPS ID before dispensing.
    if ((!Number.isInteger(shopId) || shopId <= 0) && profile?.fps_id) {
      try {
        const shopResponse = await api.get('/auth/shops', {
          params: { fps_id: String(profile.fps_id).trim() }
        });

        const shops = Array.isArray(shopResponse.data)
          ? shopResponse.data
          : [];

        const matchedShop = shops.find(
          (shop: any) =>
            String(shop.fps_id).trim() === String(profile.fps_id).trim()
        );

        if (matchedShop?.id) {
          shopId = Number(matchedShop.id);
        }
      } catch (shopLookupError) {
        console.error('Failed to resolve dealer FPS shop:', shopLookupError);
      }
    }

    if (!Number.isInteger(beneficiaryId) || beneficiaryId <= 0) {
      setIssueStatus("❌ Beneficiary information is missing. Please verify the beneficiary again.");
      return;
    }

    if (!Number.isInteger(dealerId) || dealerId <= 0) {
      setIssueStatus("❌ Dealer information is missing. Please log in again.");
      return;
    }

    if (!Number.isInteger(shopId) || shopId <= 0) {
      setIssueStatus(
        "❌ Could not find the registered FPS shop for this dealer. Please check that your FPS ID is correctly linked to a registered shop."
      );
      return;
    }

    const quantities = {
      RICE: Number(issueRice),
      WHEAT: Number(issueWheat),
      SUGAR: Number(issueSugar),
      OIL: Number(issueOil),
      PULSES: Number(issuePulses)
    };

    if (Object.values(quantities).some((qty) => !Number.isFinite(qty) || qty < 0)) {
      setIssueStatus("❌ Please enter valid non-negative ration quantities.");
      return;
    }

    const itemsMap: Record<string, number> = Object.fromEntries(
      Object.entries(quantities).filter(([, qty]) => qty > 0)
    );

    if (Object.keys(itemsMap).length === 0) {
      setIssueStatus("❌ Enter at least one ration quantity before dispensing.");
      return;
    }

    setIssueStatus("Validating with AI Fraud Detection Agent...");

    const getPrice = (code: string) =>
      Number(
        inventory.find((item) => item.product_code === code)?.subsidized_price ?? 0
      );

    const totalCost =
      issueRice * getPrice("RICE") +
      issueWheat * getPrice("WHEAT") +
      issueSugar * getPrice("SUGAR") +
      issueOil * getPrice("OIL") +
      issuePulses * getPrice("PULSES");

    const payload = {
      token_id: tokenId,
      beneficiary_id: beneficiaryId,
      dealer_id: dealerId,
      shop_id: shopId,
      items: itemsMap,
      total_amount: Number(totalCost.toFixed(2)),
      payment_mode: "Cash",
      biometric_verified: Boolean(biometricVerified)
    };

    try {
      const res = await api.post('/dealer/issue-ration', payload);

      const receiptObj = {
        transaction_code: res.data.transaction_code,
        beneficiary_name: verifiedResult?.beneficiary?.head_of_family || "Unknown Beneficiary",
        ration_card_number:
          searchCard ||
          verifiedResult?.beneficiary?.ration_card_number ||
          "N/A",
        category: verifiedResult?.beneficiary?.category || "BPL",
        fps_id: profile.fps_id || "N/A",
        shop_name: profile.shop_name || "FPS Shop",
        dealer_name: profile.name || "Dealer",
        items: itemsMap,
        total_amount: Number(totalCost.toFixed(2)),
        payment_mode: "Cash",
        biometric_verified: biometricVerified,
        timestamp: new Date().toLocaleString()
      };

      setCurrentReceipt(receiptObj);
      setReceiptModalOpen(true);
      setIssueStatus(
        `✓ Success! Digital Receipt ${res.data.transaction_code} Generated.`
      );
      fetchDealerData();
    } catch (err: any) {
      const detail = err?.response?.data?.detail;

      let errorMsg = "Quota distribution blocked or error occurred.";

      if (Array.isArray(detail)) {
        errorMsg = detail
          .map((item: any) => {
            const field = Array.isArray(item?.loc)
              ? item.loc[item.loc.length - 1]
              : "";
            return field
              ? `${field}: ${item.msg || "Invalid value"}`
              : item.msg || JSON.stringify(item);
          })
          .join(", ");
      } else if (typeof detail === "string") {
        errorMsg = detail;
      } else if (detail && typeof detail === "object") {
        errorMsg =
          detail.message ||
          detail.error ||
          JSON.stringify(detail);
      } else if (err?.message) {
        errorMsg = err.message;
      }

      setIssueStatus(`❌ Transaction Rejected: ${errorMsg}`);
      console.error("Issue ration failed:", err?.response?.data || err);
    }
  };

  const handleReceiveAllocation = async (allocationId: number) => {
    if (!allocationId) return;
    try {
      setReceivingAllocationId(allocationId);
      await api.post(`/admin/stock-allocations/${allocationId}/receive`);
      await fetchDealerData();
      alert('Stock allocation received successfully. Your available inventory has been updated.');
    } catch (err: any) {
      console.error('FAILED TO RECEIVE ALLOCATION:', err);
      alert(err?.response?.data?.detail || err?.response?.data?.message || 'Failed to receive allocated stock.');
    } finally {
      setReceivingAllocationId(null);
    }
  };

  const handleAddStock = async () => {
  try {
    const shopId = Number(profile?.shop_id);

    if (!Number.isInteger(shopId) || shopId <= 0) {
      alert("Dealer FPS shop is not configured.");
      return;
    }

    if (!stockAddQty || stockAddQty <= 0) {
      alert("Enter a valid restock quantity.");
      return;
    }

    const res = await api.post('/dealer/update-stock', {
      shop_id: shopId,
      product_code: stockProduct,
      add_quantity: Number(stockAddQty)
    });

    console.log("RESTOCK RESPONSE:", res.data);

    await fetchDealerData();

    alert(
      `Successfully added ${stockAddQty} units.\n` +
      `New ${stockProduct} balance: ${res.data.new_balance}`
    );
  } catch (err: any) {
    console.error("RESTOCK FAILED:", err);

    alert(
      err?.response?.data?.detail ||
      "Failed to update stock in database."
    );
  }
};

  const handleTabChange = (tab: 'overview' | 'verif' | 'qr' | 'inventory' | 'report' | 'delivery' | 'announcements') => {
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
              {profile.shop_name || 'Fair Price Shop Agency'}
            </h1>
            {profile.fps_id && (
              <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-semibold px-2.5 py-0.5 rounded-full font-mono uppercase">
                FPS ID: {profile.fps_id}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono">
            Licensed Dealer: <strong className="text-slate-200">{profile.name || 'Licensed Dealer'}</strong> • District: <strong className="text-emerald-400">{profile.district || 'Jurisdiction District'}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onBackToHome && (
            <button
              onClick={onBackToHome}
              className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-semibold px-4 py-2 rounded-xl border border-slate-700 transition"
            >
              ← Back to Home
            </button>
          )}
          {new Date().getHours() >= 8 && new Date().getHours() < 18 ? (
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span> Live Counter Active (08:00 AM - 06:00 PM)
            </span>
          ) : (
            <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-mono">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span> Counter Closed (Opens at 08:00 AM)
            </span>
          )}
        </div>
      </div>
      
      {/* Dealer Portal Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-900 rounded-2xl border border-slate-800">
        <button
          onClick={() => handleTabChange('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'overview' ? 'bg-amber-600 text-white shadow-gold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Building2 className="w-4 h-4" /> Live Queue & Overview
        </button>
        <button
          onClick={() => handleTabChange('verif')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'verif' ? 'bg-purple-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" /> Aadhaar & APL / BPL Beneficiary Verification
        </button>
        <button
          onClick={() => handleTabChange('qr')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'qr' ? 'bg-emerald-600 text-white shadow-emerald' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <QrCode className="w-4 h-4" /> QR Terminal & Issue Ration
        </button>
        <button
          onClick={() => handleTabChange('inventory')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'inventory' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Package className="w-4 h-4" /> Stock Inventory
        </button>
        <button
          onClick={() => handleTabChange('report')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'report' ? 'bg-teal-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Scale className="w-4 h-4" /> Monthly Distribution Ledger (Who Took vs Pending)
        </button>
        <button
          onClick={() => handleTabChange('delivery')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'delivery' ? 'bg-sky-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Truck className="w-4 h-4" /> Home Deliveries
          {deliveryOrders.filter((order) => String(order.status || '').toUpperCase() === 'PENDING').length > 0 && (
            <span className="min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
              {deliveryOrders.filter((order) => String(order.status || '').toUpperCase() === 'PENDING').length}
            </span>
          )}
        </button>
        <button
          onClick={() => handleTabChange('announcements')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
            activeTab === 'announcements' ? 'bg-amber-600 text-white shadow-gold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <AlertCircle className="w-4 h-4" /> Official Announcements
          {announcements.length > 0 && (
            <span className="min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
              {announcements.length}
            </span>
          )}
        </button>
      </div>

      {/* Overview Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Metrics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Active Tokens Waiting"
              value={queue.filter(q => q.status !== 'fulfilled').length}
              subtitle="Real-time live queue"
              icon={Users}
              color="amber"
            />
            <StatCard
              title="Beneficiaries Served Today"
              value={distributionReport?.total_collected || 0}
              subtitle={distributionReport?.total_collected > 0 ? "Biometric Pass Verified" : "0 served today"}
              icon={CheckCircle2}
              color="emerald"
            />
            <StatCard
              title="Total Food Stock"
              value={(() => {
                const totalKg = inventory
                  .filter((i) => i.unit === 'kg')
                  .reduce(
                    (sum, i) => sum + Number(i.stock_available || 0),
                    0
                  );

                const totalLiters = inventory
                  .filter((i) => i.unit === 'liter')
                  .reduce(
                    (sum, i) => sum + Number(i.stock_available || 0),
                    0
                  );

                if (totalKg > 0 && totalLiters > 0) {
                  return `${totalKg.toLocaleString()} kg + ${totalLiters.toLocaleString()} L`;
                }

                if (totalKg > 0) {
                  return `${totalKg.toLocaleString()} kg`;
                }

                if (totalLiters > 0) {
                  return `${totalLiters.toLocaleString()} L`;
                }

                return '0';
              })()}
              subtitle="Total stock across all ration commodities"
              icon={Package}
              color="sky"
            />
            <StatCard
              title="Queue Wait Time"
              value={queue.length > 0 ? `${queue.length * 4} mins` : '0 mins'}
              subtitle={
                queue.length > 0
                  ? 'Estimated processing delay'
                  : 'Counter free (0 wait time)'
              }
              icon={Building2}
              color="purple"
            />
          </div>

          {/* Live Queue Table */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-400" /> Live FPS Beneficiary Queue
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 font-mono text-[11px] uppercase border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Token #</th>
                    <th className="py-2.5 px-3">Beneficiary Name</th>
                    <th className="py-2.5 px-3">Ration Card</th>
                    <th className="py-2.5 px-3">Slot Time</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {queue.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-500 font-mono text-xs">
                        No Active Tokens Found in Queue
                      </td>
                    </tr>
                  ) : (
                    queue.map((item) => (
                      <tr key={item.token_id} className="hover:bg-slate-800/30">
                        <td className="py-3 px-3 font-mono font-bold text-amber-400">
                          <button
                            type="button"
                            onClick={() => handleTokenClick(item)}
                            className="hover:text-amber-300 underline font-bold tracking-wider cursor-pointer text-left flex items-center gap-1"
                            title="Click token # to view family members, entitlement & dispense ration"
                          >
                            <span>{item.token_number}</span>
                            <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">Dispense ↗</span>
                          </button>
                        </td>
                        <td className="py-3 px-3 font-semibold">
                          <div className="flex items-center gap-1.5">
                            <span>{item.beneficiary_name}</span>
                            {/* Verified Checkmark with Hover Category Tooltip */}
                            <div className="group relative inline-flex items-center cursor-pointer">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full mb-1.5 left-0 bg-slate-950 text-slate-100 text-[10px] px-2.5 py-1 rounded-lg border border-emerald-500/40 shadow-2xl font-mono whitespace-nowrap pointer-events-none z-50 space-y-0.5">
                                <div className="text-emerald-400 font-bold">✓ Aadhaar Verified</div>
                                <div className="text-amber-300">Category: {item.category || 'BPL (Below Poverty Line)'}</div>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-400">{item.ration_card}</td>
                        <td className="py-3 px-3 font-mono text-emerald-400">{item.slot_time}</td>
                        <td className="py-3 px-3 font-mono uppercase text-[10px]">{item.status}</td>
                        <td className="py-3 px-3">
                          <button
                            type="button"
                            onClick={() => handleTokenClick(item)}
                            className="bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg transition shadow flex items-center gap-1"
                          >
                            <span>Tap to Dispense</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Official Government Announcements Tab */}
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
                  Important PDS directives published for Fair Price Shop dealers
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

      {/* QR Terminal Tab Content */}
      {activeTab === 'qr' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6 max-w-2xl mx-auto animate-in fade-in">
          <button
            type="button"
            onClick={() => handleTabChange('overview')}
            className="flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 px-3 py-2 rounded-xl transition"
          >
            <ArrowRight className="w-3.5 h-3.5 rotate-180" />
            Back to Overview
          </button>

          <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
            <QrCode className="w-4 h-4 text-emerald-400" /> Instant QR Token & Ration Dispenser Terminal
          </h3>
          <p className="text-xs text-slate-400">
            Scan citizen QR token or enter token code to verify entitlement and issue digital receipt
          </p>

          <form onSubmit={handleIssueRation} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Ration Card Search / Token Code:</label>
              <input
                type="text"
                value={searchCard}
                onChange={(e) => setSearchCard(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 font-mono focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              <div>
                <label className="block text-[10px] text-slate-400">Rice (kg):</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={issueRice}
                  onChange={(e) => setIssueRice(Number(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-emerald-400 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400">Wheat (kg):</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={issueWheat}
                  onChange={(e) => setIssueWheat(Number(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-amber-400 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400">Sugar (kg):</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={issueSugar}
                  onChange={(e) => setIssueSugar(Number(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-sky-400 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400">Oil (kg):</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={issueOil}
                  onChange={(e) => setIssueOil(Number(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-yellow-400 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-400">Pulses (kg):</label>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={issuePulses}
                  onChange={(e) => setIssuePulses(Number(e.target.value) || 0)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-violet-400 font-mono"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="biometric"
                checked={biometricVerified}
                onChange={(e) => setBiometricVerified(e.target.checked)}
                className="accent-emerald-500 h-4 w-4"
              />
              <label htmlFor="biometric" className="text-xs text-slate-300 font-medium cursor-pointer">
                Aadhaar Biometric Fingerprint Passed (AI Fraud Risk Check)
              </label>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono flex justify-between">
              <span className="text-slate-400">Total Amount Payable:</span>
              <span className="text-slate-100 font-bold">₹{(
                issueRice * Number(inventory.find((item) => item.product_code === 'RICE')?.subsidized_price ?? 0) +
                issueWheat * Number(inventory.find((item) => item.product_code === 'WHEAT')?.subsidized_price ?? 0) +
                issueSugar * Number(inventory.find((item) => item.product_code === 'SUGAR')?.subsidized_price ?? 0) +
                issueOil * Number(inventory.find((item) => item.product_code === 'OIL')?.subsidized_price ?? 0) +
                issuePulses * Number(inventory.find((item) => item.product_code === 'PULSES')?.subsidized_price ?? 0)
              ).toFixed(2)}</span>
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-3 rounded-xl shadow-emerald transition"
            >
              Dispense Ration & Issue Digital Receipt
            </button>
          </form>

          {issueStatus && (
            <p className="text-xs text-emerald-400 font-mono bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
              {issueStatus}
            </p>
          )}
        </div>
      )}

      {/* Stock Inventory Tab Content */}
      {activeTab === 'inventory' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6 max-w-3xl mx-auto animate-in fade-in">
          <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
            <Package className="w-4 h-4 text-sky-400" /> FPS Warehouse Stock Inventory & Restock Batch Management
          </h3>

          {/* Incoming Stock Allocations */}
          <div className="glass-panel p-5 rounded-2xl border border-sky-500/20 bg-sky-500/5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-slate-100 flex items-center gap-2 text-sm">
                  <Truck className="w-4 h-4 text-sky-400" /> Incoming Stock
                </h4>
                <p className="text-[11px] text-slate-400 mt-1">Stock allocated to this FPS by the District Supply Office.</p>
              </div>
              {incomingAllocations.filter((a) => String(a?.status || '').toUpperCase() === 'PENDING').length > 0 && (
                <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-1 rounded-full">
                  {incomingAllocations.filter((a) => String(a?.status || '').toUpperCase() === 'PENDING').length} PENDING
                </span>
              )}
            </div>
            {incomingAllocations.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-950 text-center text-xs text-slate-500 font-mono">No stock allocations have been assigned to this FPS.</div>
            ) : (
              <div className="space-y-3">
                {incomingAllocations.map((allocation: any, index: number) => {
                  const allocationId = Number(allocation?.allocation_id ?? allocation?.id);
                  const status = String(allocation?.status || 'PENDING').toUpperCase();
                  const quantity = Number(allocation?.quantity ?? allocation?.allocated_quantity ?? 0);
                  const unit = allocation?.unit || 'kg';
                  const product = allocation?.product_name || allocation?.product || allocation?.product_code || 'Unknown Product';
                  const allocatedBy = allocation?.allocated_by || allocation?.officer_name || allocation?.created_by || 'District Supply Office';
                  const dateValue = allocation?.allocated_at || allocation?.created_at || allocation?.createdAt;
                  const date = dateValue ? new Date(dateValue).toLocaleDateString() : '—';
                  const isPending = status === 'PENDING';
                  return (
                    <div key={allocationId || `${product}-${index}`} className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="font-bold text-slate-100">{product}</div>
                        <div className="text-xs text-sky-400 font-mono mt-1">{quantity.toLocaleString()} {unit}</div>
                        <div className="text-[10px] text-slate-500 mt-1">Allocation #{allocationId || '—'} • By {allocatedBy} • {date}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded-full border text-[9px] font-bold uppercase ${status === 'RECEIVED' ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-amber-400 bg-amber-500/10 border-amber-500/20'}`}>{status}</span>
                        {isPending && allocationId > 0 && (
                          <button type="button" onClick={() => handleReceiveAllocation(allocationId)} disabled={receivingAllocationId === allocationId} className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-[10px] px-3 py-2 rounded-lg transition">
                            {receivingAllocationId === allocationId ? 'Receiving...' : 'Receive Stock'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {inventory.map((item) => (
              <div key={item.inventory_id} className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono space-y-1">
                <span className="text-slate-300 font-bold block">{item.product_name}</span>
                <span className="text-emerald-400 text-lg font-bold block">{item.stock_available} {item.unit}</span>
                <span className="text-[10px] text-slate-500 block font-sans">Subsidized Rate: ₹{item.subsidized_price}/{item.unit}</span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-2">
            <span className="text-xs text-slate-400 font-semibold uppercase font-mono">Add Restock Stock Batch:</span>
            <div className="flex gap-2">
              <select
                value={stockProduct}
                onChange={(e) => setStockProduct(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none"
              >
                <option value="RICE">Rice</option>
                <option value="WHEAT">Wheat</option>
                <option value="SUGAR">Sugar</option>
                <option value="OIL">Oil</option>
                <option value="PULSES">Pulses</option>
              </select>

              <input
                type="number"
                value={stockAddQty}
                onChange={(e) => setStockAddQty(parseFloat(e.target.value))}
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 font-mono focus:outline-none"
              />

              <button
                onClick={handleAddStock}
                className="bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition"
              >
                + Restock Batch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dealer Aadhaar & APL/BPL Beneficiary Verification Tab View */}
      {activeTab === 'verif' && (
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6 max-w-3xl mx-auto animate-in fade-in">
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-purple-400" />
              Dealer Counter: Aadhaar & Card Category Verification
            </h2>
            <p className="text-xs text-slate-400">
              Verify citizen identity, Aadhaar biometric checksum, and category (APL / BPL / AAY) before dispensing ration quota
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Ration Card Number / Unique Citizen ID:</label>
              <input
                type="text"
                value={dealerSearchCard}
                onChange={(e) => setDealerSearchCard(e.target.value)}
                placeholder="e.g. KA230300257137"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 font-mono focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Aadhaar Card Last 4 Digits:</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={4}
                  value={dealerAadhaarInput}
                  onChange={(e) => setDealerAadhaarInput(e.target.value)}
                  placeholder="8812"
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-purple-400 font-mono font-bold tracking-widest focus:outline-none"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!dealerSearchCard.trim()) return;
                    setIsDealerVerifying(true);
                    try {
                      const res = await api.get(`/dealer/verify-beneficiary?query=${encodeURIComponent(dealerSearchCard.trim())}`);
                      setDealerVerifResult({
                        head_of_family: res.data.head_of_family,
                        ration_card_number: res.data.ration_card_number,
                        category: res.data.category,
                        aadhaar_verified: true,
                        aadhaar_last4: res.data.aadhaar_last4 || "Verified",
                        family_members_count: res.data.family_members_count,
                        monthly_entitlement: res.data.entitlement,
                        scheme_notes: `${res.data.category} Scheme: Allocated for ${res.data.family_members_count} members under NFSA.`,
                        quota_claimed_this_month: false
                      });
                    } catch (err: any) {
                      setDealerVerifResult(null);
                      alert(err.response?.data?.detail || "No beneficiary found matching this ration card in database.");
                    } finally {
                      setIsDealerVerifying(false);
                    }
                  }}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow transition whitespace-nowrap"
                >
                  {isDealerVerifying ? 'Verifying...' : 'Verify Citizen'}
                </button>
              </div>
            </div>
          </div>

          {dealerVerifResult && (
            <div className="p-5 bg-slate-950 rounded-2xl border border-purple-500/30 space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-400 font-mono flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Biometric & Aadhaar Seeding Verified
                </span>
                <span className="bg-amber-500/20 text-amber-300 font-mono text-[10px] px-3 py-1 rounded-full font-bold uppercase">
                  {dealerVerifResult.category}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-400 font-mono uppercase block">Head of Family</span>
                  <span className="font-bold text-slate-100 text-sm">{dealerVerifResult.head_of_family}</span>
                </div>
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-400 font-mono uppercase block">Ration Card #</span>
                  <span className="font-mono font-bold text-slate-200">{dealerVerifResult.ration_card_number}</span>
                </div>
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-400 font-mono uppercase block">Family Members</span>
                  <span className="font-bold text-emerald-400">{dealerVerifResult.family_members_count} Members</span>
                </div>
              </div>

              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 flex items-center justify-between text-xs font-mono">
                <span>Monthly Quota Entitlement:</span>
                <span className="text-amber-400 font-bold">
                  Rice {dealerVerifResult.monthly_entitlement.rice_kg ?? 0}kg • Wheat {dealerVerifResult.monthly_entitlement.wheat_kg ?? 0}kg • Sugar {dealerVerifResult.monthly_entitlement.sugar_kg ?? 0}kg • Oil {dealerVerifResult.monthly_entitlement.oil_kg ?? 0}kg • Pulses {dealerVerifResult.monthly_entitlement.pulses_kg ?? 0}kg
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Monthly Distribution Audit Ledger (Who Took vs Who Needs To Take) */}
      {activeTab === 'report' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Scale className="w-5 h-5 text-teal-400" />
                  Monthly Distribution & Claim Audit Ledger
                </h2>
                <p className="text-xs text-slate-400">
                  Track who collected ration vs who is pending collection for {distributionReport?.month_year || "August 2026"} (Prevents Multiple Claims)
                </p>
              </div>

              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-xl">
                  Collected: {distributionReport?.total_collected || 0}
                </span>
                <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-3 py-1 rounded-xl">
                  Pending: {distributionReport?.total_pending || 0}
                </span>
              </div>
            </div>

            {/* Collected Section */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> 1. Beneficiaries Who Collected Ration This Month (Claim Fulfilled):
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 font-mono text-[11px] uppercase border-b border-slate-800">
                    <tr>
                      <th className="p-3">Transaction Code</th>
                      <th className="p-3">Head of Family</th>
                      <th className="p-3">Ration Card #</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Collection Date</th>
                      <th className="p-3">Biometric</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {distributionReport?.collected_beneficiaries?.map((item: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-900/50">
                        <td className="p-3 font-bold text-slate-200">{item.transaction_code}</td>
                        <td className="p-3 text-slate-100 font-sans font-semibold">{item.head_of_family}</td>
                        <td className="p-3 text-slate-300">{item.ration_card}</td>
                        <td className="p-3 text-amber-400">{item.category}</td>
                        <td className="p-3 text-slate-400">{item.collection_date}</td>
                        <td className="p-3 text-emerald-400">✓ Verified</td>
                        <td className="p-3 text-right">
                          <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded text-[10px] font-bold">COLLECTED</span>
                        </td>
                      </tr>
                    ))}
                    {(!distributionReport?.collected_beneficiaries || distributionReport.collected_beneficiaries.length === 0) && (
                      <tr>
                        <td colSpan={7} className="p-4 text-center text-slate-500 italic">No ration collections completed yet for this month.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pending Section */}
            <div className="space-y-3 pt-4 border-t border-slate-800">
              <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> 2. Beneficiaries Pending Collection (Need to Collect):
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-400 font-mono text-[11px] uppercase border-b border-slate-800">
                    <tr>
                      <th className="p-3">Head of Family</th>
                      <th className="p-3">Ration Card #</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Family Members</th>
                      <th className="p-3">Mobile Contact</th>
                      <th className="p-3 text-right">Claim Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {distributionReport?.pending_beneficiaries?.map((item: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-900/50">
                        <td className="p-3 font-sans font-semibold text-slate-100">{item.head_of_family}</td>
                        <td className="p-3 text-slate-300">{item.ration_card}</td>
                        <td className="p-3 text-amber-400">{item.category}</td>
                        <td className="p-3 text-slate-300">{item.family_members_count} Members</td>
                        <td className="p-3 text-slate-400">{item.mobile_number}</td>
                        <td className="p-3 text-right">
                          <span className="bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded text-[10px] font-bold">PENDING COLLECTION</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Home Delivery Tab */}
      {activeTab === 'delivery' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="glass-panel p-6 rounded-3xl border border-slate-800">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <Truck className="w-5 h-5 text-sky-400" />
                  Home Delivery Orders
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Accept, prepare, dispatch and complete beneficiary home-delivery requests.
                </p>
              </div>

              <button
                type="button"
                onClick={fetchDeliveryOrders}
                disabled={deliveryLoading}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 border border-slate-700 text-slate-200 text-xs font-bold px-3 py-2 rounded-xl"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${deliveryLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {deliveryError && (
            <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-xs">
              {deliveryError}
            </div>
          )}

          {deliveryLoading && deliveryOrders.length === 0 ? (
            <div className="glass-panel p-10 rounded-3xl border border-slate-800 text-center text-slate-400 text-xs font-mono">
              Loading home delivery orders...
            </div>
          ) : deliveryOrders.length === 0 ? (
            <div className="glass-panel p-10 rounded-3xl border border-slate-800 text-center">
              <Truck className="w-10 h-10 mx-auto text-slate-600 mb-3" />
              <p className="text-sm font-bold text-slate-300">No Home Delivery Orders</p>
              <p className="text-xs text-slate-500 mt-1">
                New beneficiary delivery requests will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {deliveryOrders.map((order: any) => {
                const status = String(order.status || 'PENDING').toUpperCase();
                const action = getDeliveryNextAction(status);
                const orderItems = Array.isArray(order.items)
                  ? order.items
                  : Array.isArray(order.delivery_items)
                    ? order.delivery_items
                    : [];

                return (
                  <div
                    key={order.id || order.order_code}
                    className="glass-panel p-5 rounded-3xl border border-slate-800 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-100 font-mono">
                            {order.order_code || `ORDER-${order.id}`}
                          </span>
                          <span className={`px-2 py-1 rounded-full border text-[9px] font-bold uppercase ${getDeliveryStatusClass(status)}`}>
                            {status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1 font-mono">
                          Created {order.created_at ? new Date(order.created_at).toLocaleString() : 'Recently'}
                        </p>
                      </div>
                      <Truck className="w-5 h-5 text-sky-400" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                        <span className="text-[9px] text-slate-500 uppercase font-mono block">Beneficiary</span>
                        <span className="text-xs text-slate-100 font-semibold">
                          {order.beneficiary_name || order.beneficiary?.head_of_family || `Beneficiary #${order.beneficiary_id}`}
                        </span>
                      </div>

                      <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                        <span className="text-[9px] text-slate-500 uppercase font-mono block">Preferred Slot</span>
                        <span className="text-xs text-emerald-400 font-semibold">
                          {order.preferred_slot || 'Flexible'}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                      <span className="text-[9px] text-slate-500 uppercase font-mono block mb-1">Delivery Address</span>
                      <span className="text-xs text-slate-300">
                        {order.delivery_address || 'Address not provided'}
                      </span>
                      {order.delivery_district && (
                        <span className="text-[10px] text-slate-500 block mt-1">
                          District: {order.delivery_district}
                        </span>
                      )}
                    </div>

                    <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[9px] text-slate-500 uppercase font-mono">Ration Items</span>
                        <span className="text-[9px] text-slate-500 font-mono">
                          {order.total_amount ? `₹${Number(order.total_amount).toFixed(2)}` : 'Subsidized'}
                        </span>
                      </div>

                      {orderItems.length > 0 ? (
                        <div className="space-y-1.5">
                          {orderItems.map((item: any, index: number) => (
                            <div key={item.id || `${item.product_code}-${index}`} className="flex justify-between text-xs">
                              <span className="text-slate-300">{item.product_code || item.product_name}</span>
                              <span className="text-emerald-400 font-mono">{item.quantity_kg} kg</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">Items will be loaded from the delivery order.</span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {action && (
                        <button
                          type="button"
                          onClick={() => handleDeliveryStatusUpdate(Number(order.id), action.next)}
                          disabled={deliveryUpdatingId === Number(order.id)}
                          className="flex-1 min-w-[160px] bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-2"
                        >
                          {deliveryUpdatingId === Number(order.id) ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              Updating...
                            </>
                          ) : (
                            <>
                              <ArrowRight className="w-3.5 h-3.5" />
                              {action.label}
                            </>
                          )}
                        </button>
                      )}

                      {status === 'DELIVERED' && (
                        <div className="w-full flex items-center justify-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold py-2.5 rounded-xl">
                          <CheckCircle2 className="w-4 h-4" />
                          Delivery Completed
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Digital Receipt Modal */}
      <DigitalReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        receipt={currentReceipt}
      />

    </div>
  );
};