import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Building2, Sun, Moon, Bell, Globe, LogOut, ShieldCheck, 
  User, Bot, ChevronDown, Check, Sparkles
} from 'lucide-react';

interface NavbarProps {
  onOpenChat: () => void;
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenChat, activeTab, setActiveTab }) => {
  const { user, role, logout, theme, toggleTheme, language, setLanguage } = useAuth();
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);

 const languages = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'हिन्दी' },
  { value: 'Kannada', label: 'ಕನ್ನಡ' }
];

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800/80 px-4 lg:px-8 py-3 transition-all">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Brand Logo & Tagline */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab && setActiveTab('home')}>
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-emerald-500 to-amber-400 p-[2px] shadow-emerald">
            <div className="h-full w-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Building2 className="h-5 w-5 text-emerald-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 font-sans">
                AnnaSetu
              </span>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase tracking-widest flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-400" /> GovTech AI
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
              Smart PDS Distribution & AI Queue Portal
            </p>
          </div>
        </div>

        {/* Right Navigation Controls */}
        <div className="flex items-center gap-3">
          
          {/* AI Assistant Quick Trigger */}
          <button
            onClick={onOpenChat}
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium text-xs sm:text-sm px-3.5 py-2 rounded-xl shadow-emerald transition-all transform hover:-translate-y-0.5 active:translate-y-0"
          >
            <Bot className="w-4 h-4 text-amber-300 animate-pulse" />
            <span className="hidden sm:inline font-semibold">Ask AnnaMitra</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-300 hidden md:inline" />
          </button>

          {/* Language Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowLangMenu(!showLangMenu)}
              className="flex items-center gap-1.5 bg-slate-900/80 hover:bg-slate-800 text-slate-300 text-xs px-3 py-2 rounded-xl border border-slate-700/60 transition"
            >
              <Globe className="w-4 h-4 text-emerald-400" />
              <span className="hidden md:inline font-medium">{language}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>
            {showLangMenu && (
              <div className="absolute right-0 mt-2 w-36 bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl py-1 z-50 animate-in fade-in slide-in-from-top-2">
               {languages.map((lang) => (
  <button
    key={lang.value}
    onClick={() => {
      setLanguage(lang.value);
      setShowLangMenu(false);
    }}
    className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between hover:bg-slate-800 transition ${
      language === lang.value
        ? 'text-emerald-400 font-bold bg-emerald-500/10'
        : 'text-slate-300'
    }`}
  >
    <span>{lang.label}</span>

    {language === lang.value && (
      <Check className="w-3.5 h-3.5 text-emerald-400" />
    )}
  </button>
))}
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-amber-400 border border-slate-700/60 transition"
            title="Toggle Light/Dark Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>

          {/* User Profile Badge & Logout */}
          {user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
              <div className="hidden lg:block text-right">
                <div className="text-xs font-bold text-slate-200 capitalize">
                  {(user.profile as any)?.head_of_family || (user.profile as any)?.name || 'Official User'}
                </div>
                <div className="text-[10px] text-emerald-400 font-mono capitalize">
                  {role} Portal
                </div>
              </div>
              <button
                onClick={logout}
                className="flex items-center gap-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs px-3 py-2 rounded-xl border border-red-500/20 transition"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline font-medium">Logout</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setActiveTab && setActiveTab('auth')}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold px-4 py-2 rounded-xl border border-slate-600/50 transition shadow"
            >
              <User className="w-4 h-4 text-emerald-400" />
              Sign In
            </button>
          )}

        </div>
      </div>
    </header>
  );
};
