import React, { useEffect, useState } from 'react';
import { 
  Building2, QrCode, Clock, ShieldCheck, Cpu, ArrowRight, 
  MapPin, Search, CheckCircle2, AlertTriangle, Users, Sparkles,
  BarChart3, FileText, ChevronRight, Zap, Check, ExternalLink,
  Newspaper, HelpCircle, UserPlus, Info, BookOpen, Compass
} from 'lucide-react';

interface LandingPageProps {
  onNavigateAuth: () => void;
  onOpenChat: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigateAuth, onOpenChat }) => {
  const [activeTab, setActiveTab] = useState<'about' | 'how' | 'auth' | 'news'>('about');
  
  // Entitlement calculator
  const [calculatorMembers, setCalculatorMembers] = useState(4);
  const [calculatorCategory, setCalculatorCategory] = useState('BPL');

  // FPS Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<any | null>(null);

  const calculateQuota = () => {
    if (calculatorCategory === 'AAY') {
      return { rice: 20, wheat: 15, sugar: 1, total: 36 };
    }
    const perHead = calculatorCategory === 'APL' ? 3.5 : 5.0;
    const rice = calculatorMembers * (perHead * 0.6);
    const wheat = calculatorMembers * (perHead * 0.4);
    const sugar = 1.0;
    return { rice, wheat, sugar, total: rice + wheat + sugar };
  };

  const currentQuota = calculateQuota();

  const [pdsNews, setPdsNews] = useState<any[]>([]);
  const [pdsNewsLoading, setPdsNewsLoading] = useState(false);
  const [pdsNewsError, setPdsNewsError] = useState<string | null>(null);

  const fetchPdsNews = async () => {
    try {
      setPdsNewsLoading(true);
      setPdsNewsError(null);
      const response = await fetch('/api/admin/pds-news');
      if (!response.ok) throw new Error('Failed to fetch live PDS news');
      const data = await response.json();
      setPdsNews(Array.isArray(data?.items) ? data.items : []);
    } catch (error) {
      console.error('Live PDS news fetch failed:', error);
      setPdsNewsError('Unable to load the latest official PDS updates right now.');
      setPdsNews([]);
    } finally {
      setPdsNewsLoading(false);
    }
  };

  useEffect(() => {
    fetchPdsNews();
    const interval = window.setInterval(fetchPdsNews, 10 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, []);

  const [isLocating, setIsLocating] = useState(false);

  const trackLiveGpsLocation = () => {
  if (!navigator.geolocation) {
    alert("Geolocation is not supported by your browser.");
    return;
  }

  setIsLocating(true);

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;

        const response = await fetch(
          `/api/admin/shops?latitude=${latitude}&longitude=${longitude}`
        );

        if (!response.ok) {
          throw new Error("Failed to find nearby FPS shops");
        }

        const shops = await response.json();

        if (shops.length > 0) {
          setSearchResult(shops[0]);
          setSearchQuery(shops[0].district || "");
        } else {
          setSearchResult(null);
          alert("No FPS shops found near your location.");
        }
      } catch (error) {
        console.error("GPS FPS search failed:", error);
        setSearchResult(null);
        alert("Unable to find an FPS for your current location.");
      } finally {
        setIsLocating(false);
      }
    },
    (error) => {
      console.error("GPS error:", error);
      setIsLocating(false);
      alert("Unable to access your location.");
    },
    { timeout: 8000 }
  );
};

  const handleFpsSearchQuery = async (queryStr: string) => {
  const query = queryStr.trim();

  if (!query) {
    setSearchResult(null);
    return;
  }

  try {
    const params = new URLSearchParams();

    params.append("state", "Karnataka");

    if (/^\d{6}$/.test(query)) {
      params.append("pincode", query);
    } else {
      params.append("district", query);
    }

    const response = await fetch(
      `/api/admin/shops?${params.toString()}`
    );

    if (!response.ok) {
      throw new Error("FPS search failed");
    }

    const shops = await response.json();

    if (shops.length === 0) {
      setSearchResult(null);
      alert(`No FPS shops found for "${query}".`);
      return;
    }

    const shop = shops[0];

    setSearchResult({
      fps_id: shop.fps_id,
      shop_name: shop.shop_name,
      dealer_name: shop.dealer_name || "Dealer not assigned",
      district: shop.district,
      address: shop.address || "Address not available",
      opening_hours:
        shop.opening_time && shop.closing_time
          ? `${shop.opening_time} - ${shop.closing_time}`
          : "Operating hours not available",
      current_queue: shop.current_queue_count ?? 0,
      est_wait_time: "Live data",
      status: "Operational",
      stock: {
        rice: "Available",
        wheat: "Available"
      }
    });
  } catch (error) {
    console.error("FPS search failed:", error);
    setSearchResult(null);
    alert("Unable to search FPS shops.");
  }
};

  const handleFpsSearch = (e: React.FormEvent) => {
    e.preventDefault();
    handleFpsSearchQuery(searchQuery);
  };

  return (
    <div className="space-y-8 pb-12">
      
      {/* 4 Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-center gap-2 p-2 bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-800 shadow-xl max-w-3xl mx-auto">
        <button
          onClick={() => setActiveTab('about')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'about'
              ? 'bg-emerald-600 text-white shadow-emerald'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Info className="w-4 h-4" /> About AnnaSetu
        </button>
        
        <button
          onClick={() => setActiveTab('how')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'how'
              ? 'bg-amber-600 text-white shadow-gold'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <HelpCircle className="w-4 h-4" /> How It Works
        </button>

        <button
          onClick={() => { setActiveTab('auth'); onNavigateAuth(); }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'auth'
              ? 'bg-sky-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <UserPlus className="w-4 h-4" /> Sign Up & Login
        </button>

        <button
          onClick={() => setActiveTab('news')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'news'
              ? 'bg-teal-600 text-white shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Newspaper className="w-4 h-4" /> Latest PDS News
        </button>
      </div>

      {/* TAB 1: ABOUT ANNASETU */}
      {activeTab === 'about' && (
        <div className="space-y-12 animate-in fade-in">
          {/* Hero Banner */}
          <section className="relative overflow-hidden pt-8 pb-12 rounded-3xl glass-panel border border-slate-800/80 p-6 lg:p-12">
            <div className="max-w-4xl mx-auto text-center space-y-6 relative z-10">
              <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold px-4 py-1.5 rounded-full shadow-emerald">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>
  AI-Powered Smart Ration Distribution & Queue Management
</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-100 tracking-tight leading-tight">
                Modernizing India's Public Distribution <br />
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300">
                  Zero Queue Standing. 100% Transparency.
                </span>
              </h1>

              <p className="text-slate-300 text-sm sm:text-base lg:text-lg max-w-2xl mx-auto leading-relaxed">
                AnnaSetu replaces manual ration shop queues with <strong>AI Digital QR Tokens</strong>, 15-minute scheduled time slots, and automated fraud prevention for over 80 Crore citizens under NFSA.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                <button
                  onClick={onNavigateAuth}
                  className="flex items-center gap-2 bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm sm:text-base px-7 py-3.5 rounded-2xl shadow-emerald transition transform hover:-translate-y-0.5 active:translate-y-0"
                >
                  <span>Sign Up / Log In Now</span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <button
                  onClick={onOpenChat}
                  className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-slate-200 font-semibold text-sm sm:text-base px-6 py-3.5 rounded-2xl border border-slate-700/80 shadow transition"
                >
                  <Cpu className="w-5 h-5 text-amber-400" />
                  <span>Talk to AnnaMitra AI</span>
                </button>
              </div>
            </div>
          </section>

          {/* Live FPS Finder & GPS Tracker Section */}
          <section className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6 max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-emerald-400" /> Live Fair Price Shop (FPS) Finder
                </h3>
                <p className="text-xs text-slate-400">Locate active NFSA ration shops, live queue length, and operating hours across India</p>
              </div>

              <button
                type="button"
                onClick={trackLiveGpsLocation}
                disabled={isLocating}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-emerald transition flex items-center gap-2 whitespace-nowrap"
              >
                <Compass className={`w-4 h-4 ${isLocating ? 'animate-spin' : ''}`} />
                {isLocating ? 'Detecting GPS...' : '📍 Auto-Detect My Live Location'}
              </button>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); handleFpsSearchQuery(searchQuery); }} className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter city, district, area name, or pincode (e.g. Bangalore, Pune, Belagavi, 560001)..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="bg-slate-900 hover:bg-slate-800 text-amber-400 font-bold text-xs px-5 py-3 rounded-xl border border-slate-700 transition flex items-center gap-1.5"
              >
                <Search className="w-4 h-4" /> Search FPS
              </button>
            </form>

            {searchResult && (
              <div className="p-5 bg-slate-950 rounded-2xl border border-emerald-500/30 space-y-4 animate-in fade-in">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
                  <div>
                    <h4 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-emerald-400" /> {searchResult.shop_name}
                    </h4>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      FPS Code: <span className="text-amber-400 font-bold">{searchResult.fps_id}</span> • Dealer: <span className="text-slate-200">{searchResult.dealer_name}</span>
                    </p>
                  </div>
                  <span className={`text-[10px] font-bold font-mono px-3 py-1 rounded-full uppercase border ${
                    searchResult.status?.includes('Operational') 
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' 
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  }`}>
                  {searchResult.status || 'Status unavailable'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block uppercase">Address & Area</span>
                    <span className="font-bold text-slate-200 font-sans">{searchResult.address}</span>
                  </div>
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block uppercase">Live Counter Queue</span>
                    <span className="font-bold text-amber-400">{searchResult.current_queue} Citizens in Line</span>
                  </div>
                  <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-400 block uppercase">Stock Balance</span>
                    <span className="font-bold text-emerald-400"> Rice {searchResult.stock?.rice ?? 0} kg • Wheat {searchResult.stock?.wheat ?? 0} kg</span>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Calculator Section */}
          <section className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-800 space-y-6 max-w-4xl mx-auto">
            <div className="text-center space-y-1">
              <h3 className="text-xl font-bold text-slate-100">Monthly Foodgrain Quota Calculator</h3>
              <p className="text-xs text-slate-400">Calculate subsidized foodgrain entitlement under official NFSA norms</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Ration Card Category:</label>
                <select
                  value={calculatorCategory}
                  onChange={(e) => setCalculatorCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none"
                >
                  <option value="BPL">BPL (Below Poverty Line)</option>
                  <option value="AAY">AAY (Antyodaya Anna Yojana)</option>
                  <option value="APL">APL (Above Poverty Line)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Family Members Count:</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={calculatorMembers}
                  onChange={(e) => setCalculatorMembers(parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 text-center">
              <div className="p-3 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                <span className="text-xs text-emerald-400 block font-semibold">Subsidized Rice</span>
                <span className="text-lg font-black text-slate-100">{currentQuota.rice.toFixed(1)} kg</span>
                <span className="text-[10px] text-slate-400 block">@ ₹3.00/kg</span>
              </div>
              <div className="p-3 bg-amber-500/10 rounded-xl border border-amber-500/20">
                <span className="text-xs text-amber-400 block font-semibold">Subsidized Wheat</span>
                <span className="text-lg font-black text-slate-100">{currentQuota.wheat.toFixed(1)} kg</span>
                <span className="text-[10px] text-slate-400 block">@ ₹2.00/kg</span>
              </div>
              <div className="p-3 bg-sky-500/10 rounded-xl border border-sky-500/20">
                <span className="text-xs text-sky-400 block font-semibold">Subsidized Sugar</span>
                <span className="text-lg font-black text-slate-100">{currentQuota.sugar.toFixed(1)} kg</span>
                <span className="text-[10px] text-slate-400 block">@ ₹13.50/kg</span>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: HOW IT WORKS */}
      {activeTab === 'how' && (
        <div className="space-y-8 animate-in fade-in max-w-4xl mx-auto">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-black text-slate-100">How AnnaSetu Works in 4 Simple Steps</h2>
            <p className="text-xs text-slate-400">Designed for Seamless PDS Distribution Across All 3 Roles</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass-card p-6 rounded-2xl border border-emerald-500/30 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-lg">1</div>
              <h3 className="text-base font-bold text-slate-100">Sign Up & Assign FPS Shop</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Beneficiaries register with Ration Card & Mobile Number. They are automatically linked to their nearest Fair Price Shop (FPS).
              </p>
            </div>

            <div className="glass-card p-6 rounded-2xl border border-amber-500/30 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center text-lg">2</div>
              <h3 className="text-base font-bold text-slate-100">Generate Digital QR Token</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Beneficiaries click "Generate Token" to get a unique 15-minute slot QR Code. AI assigns priority to senior citizens & divyangjan.
              </p>
            </div>

            <div className="glass-card p-6 rounded-2xl border border-sky-500/30 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-sky-500/20 text-sky-400 font-bold flex items-center justify-center text-lg">3</div>
              <h3 className="text-base font-bold text-slate-100">Dealer Terminal QR Verification</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Dealer scans the QR code at the shop terminal. AI Fraud Agent checks biometric match score & quota limits in real time.
              </p>
            </div>

            <div className="glass-card p-6 rounded-2xl border border-teal-500/30 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-teal-500/20 text-teal-400 font-bold flex items-center justify-center text-lg">4</div>
              <h3 className="text-base font-bold text-slate-100">Ration Distribution & Receipt</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Ration is issued, stock is auto-deducted from Supabase database inventory, and token status is saved as "Collected" for auditing.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SIGN UP & LOGIN */}
      {activeTab === 'auth' && (
        <div className="text-center space-y-4 py-8 animate-in fade-in">
          <h2 className="text-2xl font-bold text-slate-100">Redirecting to Secure Authentication Portal...</h2>
          <p className="text-xs text-slate-400">Click below if you are not automatically redirected.</p>
          <button
            onClick={onNavigateAuth}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-emerald transition"
          >
            Launch Sign Up / Login Screen
          </button>
        </div>
      )}

      {/* TAB 4: LATEST PDS NEWS */}
      {activeTab === 'news' && (
        <div className="space-y-6 animate-in fade-in max-w-4xl mx-auto">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-black text-slate-100">Latest PDS & Indian Ration Shop News</h2>
            <p className="text-xs text-slate-400">Live Policy Updates, PMGKAY Announcements & State Ration Directives</p>
          </div>

          {pdsNewsLoading && pdsNews.length === 0 ? (
            <div className="glass-panel p-8 rounded-2xl border border-slate-800 text-center text-xs text-slate-400">
              Fetching the latest official PDS updates...
            </div>
          ) : pdsNewsError && pdsNews.length === 0 ? (
            <div className="glass-panel p-8 rounded-2xl border border-red-500/20 text-center space-y-3">
              <p className="text-xs text-red-300">{pdsNewsError}</p>
              <button onClick={fetchPdsNews} className="text-xs font-bold text-amber-400 hover:text-amber-300">Retry</button>
            </div>
          ) : pdsNews.length === 0 ? (
            <div className="glass-panel p-8 rounded-2xl border border-slate-800 text-center text-xs text-slate-400">
              No official PDS updates are currently available.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pdsNews.map((news) => (
                <div key={news.id || news.url || news.title} className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-2.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-md border border-amber-500/20 inline-block">
                    {news.tag || 'PDS Update'}
                  </span>
                  <h3 className="text-sm font-bold text-slate-100 leading-snug">{news.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{news.summary}</p>
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3 text-[11px] text-slate-400">
                    <span>Source: {news.source}</span>
                    <span className="font-mono whitespace-nowrap">{news.date}</span>
                  </div>
                  {news.url && (
                    <a href={news.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-400 hover:text-sky-300">
                      View official update <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
                    )}
        </div>
      )}

    </div>
  );
};