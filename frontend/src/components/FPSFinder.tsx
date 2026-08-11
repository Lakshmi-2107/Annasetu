import React, { useState } from 'react';
import { Building2, MapPin, Search, Compass, X } from 'lucide-react';

interface FPSFinderProps {
  isOpen: boolean;
  onClose: () => void;
}

interface FPSResult {
  id?: number;
  fps_id: string;
  shop_name: string;
  dealer_name: string;
  district: string;
  pincode?: string;
  address: string;
  opening_time?: string;
  closing_time?: string;
  current_queue_count: number;
  status: string;
  stock?: { rice: string | number; wheat: string | number };
}

const FPSFinder: React.FC<FPSFinderProps> = ({ isOpen, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<FPSResult | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [loading, setLoading] = useState(false);

  const formatShop = (shop: any): FPSResult => ({
    id: shop.id, fps_id: shop.fps_id, shop_name: shop.shop_name || 'Fair Price Shop',
    dealer_name: shop.dealer_name || 'Dealer not assigned', district: shop.district || 'Karnataka',
    pincode: shop.pincode, address: shop.address || 'Address not available',
    opening_time: shop.opening_time || '08:00 AM', closing_time: shop.closing_time || '07:00 PM',
    current_queue_count: shop.current_queue_count ?? 0, status: shop.status || 'Operational',
    stock: { rice: shop.stock?.rice ?? 'Available', wheat: shop.stock?.wheat ?? 'Available' }
  });

  const handleFpsSearchQuery = async (queryStr: string) => {
    const query = queryStr.trim();
    if (!query) { setSearchResult(null); return; }
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('state', 'Karnataka');
      if (/^\d{6}$/.test(query)) {
        params.append('pincode', query);
      } else {
        let district = query;
        const normalized = query.toLowerCase().replace(/\s+/g, '');
        if (normalized === 'viajyapura' || normalized === 'vijayapura' || normalized === 'bijapur') district = 'Vijayapura';
        params.append('district', district);
      }
      const response = await fetch(`/api/admin/shops?${params.toString()}`);
      if (!response.ok) throw new Error('FPS search failed');
      const shops = await response.json();
      if (!shops || shops.length === 0) { setSearchResult(null); alert(`No FPS shops found for "${query}".`); return; }
      setSearchResult(formatShop(shops[0]));
    } catch (error) {
      console.error('FPS search failed:', error); setSearchResult(null); alert('Unable to search FPS shops.');
    } finally { setLoading(false); }
  };

  const trackLiveGpsLocation = () => {
    if (!navigator.geolocation) { alert('Geolocation is not supported by your browser.'); return; }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const response = await fetch(`/api/admin/shops?latitude=${latitude}&longitude=${longitude}`);
        if (!response.ok) throw new Error('Failed to find nearby FPS shops');
        const shops = await response.json();
        if (!shops || shops.length === 0) { setSearchResult(null); alert('No FPS shops found near your location.'); return; }
        setSearchResult(formatShop(shops[0]));
        setSearchQuery(shops[0].district || '');
      } catch (error) {
        console.error('GPS FPS search failed:', error); setSearchResult(null); alert('Unable to find an FPS for your current location.');
      } finally { setIsLocating(false); }
    }, (error) => {
      console.error('GPS error:', error); setIsLocating(false);
      alert(error.code === error.PERMISSION_DENIED ? 'Location permission was denied.' : 'Unable to access your location.');
    }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <section className="glass-panel w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
        <div className="p-5 bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-950/40 rounded-xl border border-white/20"><Building2 className="w-6 h-6 text-amber-300" /></div>
            <div><h2 className="text-lg font-bold">Live Fair Price Shop (FPS) Finder</h2><p className="text-xs text-emerald-100/80 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-amber-300" />Locate active NFSA ration shops across India</p></div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-white transition" aria-label="Close FPS Finder"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={onClose} className="text-xs font-semibold text-slate-300 hover:text-white border border-slate-700 bg-slate-950 px-4 py-2 rounded-xl transition">← Back to Dashboard</button>
            <button type="button" onClick={trackLiveGpsLocation} disabled={isLocating} className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-2 whitespace-nowrap"><Compass className={`w-4 h-4 ${isLocating ? 'animate-spin' : ''}`} />{isLocating ? 'Detecting GPS...' : '📍 Auto-Detect My Live Location'}</button>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); handleFpsSearchQuery(searchQuery); }} className="flex gap-2">
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Enter city, district, area name, or pincode..." className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500" />
            <button type="submit" disabled={loading} className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-amber-400 font-bold text-xs px-5 py-3 rounded-xl border border-slate-700 transition flex items-center gap-1.5"><Search className="w-4 h-4" />{loading ? 'Searching...' : 'Search FPS'}</button>
          </form>
          {searchResult && (
            <div className="p-5 bg-slate-950 rounded-2xl border border-emerald-500/30 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div><h4 className="font-bold text-slate-100 text-sm flex items-center gap-2"><Building2 className="w-4 h-4 text-emerald-400" />{searchResult.shop_name}</h4><p className="text-xs text-slate-400 font-mono mt-0.5">FPS Code: <span className="text-amber-400 font-bold">{searchResult.fps_id}</span> • Dealer: <span className="text-slate-200">{searchResult.dealer_name}</span></p></div>
                <span className={`text-[10px] font-bold font-mono px-3 py-1 rounded-full uppercase border ${searchResult.status.includes('Operational') ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border-amber-500/30'}`}>{searchResult.status}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1"><span className="text-[10px] text-slate-400 block uppercase">Address & Area</span><span className="font-bold text-slate-200 font-sans">{searchResult.address}</span></div>
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1"><span className="text-[10px] text-slate-400 block uppercase">Live Counter Queue</span><span className="font-bold text-amber-400">{searchResult.current_queue_count} Citizens in Line</span></div>
                <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1"><span className="text-[10px] text-slate-400 block uppercase">Stock Balance</span><span className="font-bold text-emerald-400">Rice {searchResult.stock?.rice ?? 'Available'} • Wheat {searchResult.stock?.wheat ?? 'Available'}</span></div>
              </div>
              <div className="text-xs text-slate-400 border-t border-slate-800 pt-3"><span className="text-slate-500">District:</span> {searchResult.district} • <span className="text-slate-500">Hours:</span> {searchResult.opening_time} - {searchResult.closing_time}</div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default FPSFinder;