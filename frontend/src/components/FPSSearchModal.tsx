import React, { useState, useEffect } from 'react';
import { Search, MapPin, Store, Clock, Users, X, Package, ShieldCheck, PhoneCall } from 'lucide-react';
import api from '../services/api';

interface FPSItem {
  id: number;
  fps_id: string;
  shop_name: string;
  dealer_name?: string;
  district: string;
  pincode?: string;
  address: string;
  opening_time?: string;
  closing_time?: string;
  current_queue_count: number;
  est_wait_per_person_mins?: number;
  stock?: {
    rice_kg: number;
    wheat_kg: number;
    sugar_kg: number;
    oil_l: number;
  };
}

interface FPSSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFPS?: (fps: FPSItem) => void;
  currentAssignedShopId?: number;
}

export const FPSSearchModal: React.FC<FPSSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectFPS,
  currentAssignedShopId
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [districtFilter, setDistrictFilter] = useState('All');
  const [shops, setShops] = useState<FPSItem[]>([]);
  const [locationLoading, setLocationLoading] = useState(false);
  const [loading, setLoading] = useState(false);

const handleAutoLocation = () => {
  if (!navigator.geolocation) {
    alert("Geolocation is not supported by your browser.");
    return;
  }

  setLocationLoading(true);

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;

        const res = await api.get("/admin/shops", {
          params: {
            latitude,
            longitude
          }
        });

        const shops = res.data || [];

        if (shops.length === 0) {
          setShops([]);
          alert("No FPS shops found near your current location.");
          return;
        }

        setShops(shops);
        setSearchTerm("");
        setDistrictFilter("All");
      } catch (error) {
        console.error("Failed to find nearby FPS shops:", error);
        setShops([]);
        alert("Unable to find FPS shops near your location.");
      } finally {
        setLocationLoading(false);
      }
    },
    (error) => {
      console.error("Geolocation error:", error);
      setLocationLoading(false);
      alert("Unable to access your live location.");
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    }
  );
};
  const fetchShops = async () => {
  setLoading(true);

  try {
   const res = await api.get('/auth/shops');

const loadedShops = (res.data || []).map((s: any) => ({
        id: s.id,
        fps_id: s.fps_id,
        shop_name: s.shop_name,
        dealer_name: s.dealer_name || "Authorized FPS Dealer",
        district: s.district || "Vijayapura",
        pincode: s.pincode || null,
        state: s.state || "Karnataka",
        address: s.address || "Address not available",
        opening_time: s.opening_time || "08:00 AM",
        closing_time: s.closing_time || "07:00 PM",
        current_queue_count: s.current_queue_count || 0,
        est_wait_per_person_mins: s.est_wait_per_person_mins || 4.5
      }));

    setShops(loadedShops);
  } catch (err) {
    console.error("Failed to load FPS shops:", err);
    setShops([]);
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    if (isOpen) {
      fetchShops();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredShops = shops.filter((s) => {
    const query = searchTerm.toLowerCase().trim();
    const matchesDistrict = districtFilter === 'All' || s.district.toLowerCase() === districtFilter.toLowerCase();
    const matchesSearch = !query || 
      s.shop_name.toLowerCase().includes(query) ||
      s.fps_id.toLowerCase().includes(query) ||
      s.district.toLowerCase().includes(query) ||
      (s.pincode && s.pincode.includes(query)) ||
      (s.address || "").toLowerCase().includes(query)

    return matchesDistrict && matchesSearch;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
      <div className="w-full max-w-4xl bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
<div className="p-5 bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-900 text-white flex items-center justify-between shadow">
  <div className="flex items-center gap-3">
    <div className="p-2.5 bg-slate-950/40 rounded-xl border border-white/20">
      <MapPin className="w-6 h-6 text-emerald-400" />
    </div>

    <div>
      <h2 className="text-lg font-bold">
        Live Fair Price Shop (FPS) Finder
      </h2>

      <p className="text-xs text-emerald-100/80 flex items-center gap-1">
        <MapPin className="w-3.5 h-3.5 text-amber-300" />
        Locate active NFSA ration shops, live queue length, and operating hours across India
      </p>
    </div>
  </div>

  <button
    onClick={onClose}
    className="p-1.5 rounded-lg hover:bg-white/10 text-white transition"
  >
    <X className="w-5 h-5" />
  </button>
</div>
       {/* FPS Search */}
<div className="p-5 border-b border-slate-800 bg-slate-950">
  <form
    onSubmit={(e) => {
      e.preventDefault();
      setDistrictFilter("All");
    }}
    className="flex gap-2"
  >
    <input
      type="text"
      value={searchTerm}
      onChange={(e) => setSearchTerm(e.target.value)}
      placeholder="Enter city, district, area name, or pincode (e.g. Bangalore, Pune, Belagavi, 560001)..."
      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
    />

    <button
      type="submit"
      className="bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-xs px-5 py-3 rounded-xl border border-slate-700 transition flex items-center gap-1.5"
    >
      <Search className="w-4 h-4" />
      Search FPS
    </button>
  </form>

  <div className="mt-3">
    <button
      type="button"
      onClick={handleAutoLocation}
      disabled={locationLoading}
      className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition"
    >
      <MapPin className="w-4 h-4" />

      {locationLoading
        ? "Detecting Location..."
        : "📍 Auto-Detect My Live Location"}
    </button>
  </div>
</div>

        {/* Shop List Stream */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-950/40">
          {loading ? (
            <div className="p-8 text-center text-slate-400 text-xs font-mono">
              Loading Supabase Fair Price Shops data...
            </div>
          ) : filteredShops.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <Store className="w-8 h-8 text-amber-400 mx-auto opacity-50" />
              <p className="text-sm font-semibold">No Fair Price Shops found matching "{searchTerm}"</p>
              <p className="text-xs text-slate-500">Try searching by district, FPS name, FPS code, or pincode.</p>
            </div>
          ) : (
            filteredShops.map((shop) => {
              const isAssigned = shop.id === currentAssignedShopId;
              const estWait = shop.current_queue_count * (shop.est_wait_per_person_mins || 4);

              return (
                <div
                  key={shop.id}
                  className={`p-4 rounded-2xl border transition ${
                    isAssigned
                      ? 'bg-emerald-950/40 border-emerald-500/50 shadow-emerald'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-amber-400 bg-amber-400/10 px-2.5 py-0.5 rounded-md border border-amber-400/20">
                          {shop.fps_id}
                        </span>
                        <h3 className="font-bold text-slate-100 text-sm">{shop.shop_name}</h3>
                        {isAssigned && (
                          <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/40 flex items-center gap-1 font-mono">
                            <ShieldCheck className="w-3 h-3" /> Assigned FPS
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-300 flex items-center gap-1 font-mono">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400 inline shrink-0" />
                        {shop.address} • <span className="text-amber-300 font-bold">Pincode: {shop.pincode}</span> ({shop.district})
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-1 font-mono">
                        <span>👤 Dealer: <strong className="text-slate-200">{shop.dealer_name}</strong></span>
                        <span>🕒 Timings: <strong className="text-slate-200">{shop.opening_time} - {shop.closing_time}</strong></span>
                      </div>
                    </div>

                    <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-slate-800">
                      <div className="flex items-center gap-3 text-xs font-mono">
                        <span className="bg-slate-950 p-2 rounded-xl border border-slate-800 flex items-center gap-1 text-slate-300">
                          <Users className="w-3.5 h-3.5 text-amber-400" /> Queue: <strong className="text-amber-400">{shop.current_queue_count}</strong>
                        </span>
                        <span className="bg-slate-950 p-2 rounded-xl border border-slate-800 flex items-center gap-1 text-slate-300">
                          <Clock className="w-3.5 h-3.5 text-sky-400" /> Wait: <strong className="text-sky-400">~{estWait}m</strong>
                        </span>
                      </div>

                      {onSelectFPS && !isAssigned && (
                        <button
                          onClick={() => onSelectFPS(shop)}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-emerald transition"
                        >
                          Select FPS Shop
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Stock Availability Pill Badges */}
                  {shop.stock && (
                    <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className="text-slate-400 font-semibold flex items-center gap-1">
                        <Package className="w-3 h-3 text-emerald-400" /> Available Stock:
                      </span>
                      <span className="bg-slate-950 text-slate-200 px-2.5 py-0.5 rounded-lg border border-slate-800">
                        🌾 Rice: <strong className="text-emerald-400">{shop.stock.rice_kg} kg</strong>
                      </span>
                      <span className="bg-slate-950 text-slate-200 px-2.5 py-0.5 rounded-lg border border-slate-800">
                        🌾 Wheat: <strong className="text-emerald-400">{shop.stock.wheat_kg} kg</strong>
                      </span>
                      <span className="bg-slate-950 text-slate-200 px-2.5 py-0.5 rounded-lg border border-slate-800">
                        🍬 Sugar: <strong className="text-emerald-400">{shop.stock.sugar_kg} kg</strong>
                      </span>
                      <span className="bg-slate-950 text-slate-200 px-2.5 py-0.5 rounded-lg border border-slate-800">
                        🛢️ Oil: <strong className="text-emerald-400">{shop.stock.oil_l} L</strong>
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 text-center text-xs text-slate-400 font-mono">
          AnnaSetu National PDS Network Database • Realtime FPS Queue Synchronization Enabled
        </div>

      </div>
    </div>
  );
};
