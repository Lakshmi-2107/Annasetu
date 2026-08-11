import React from 'react';
import { Building2, PhoneCall, ShieldCheck, Cpu, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-slate-950 border-t border-slate-800/80 text-slate-400 text-xs py-10 px-4 lg:px-8 mt-16">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        
        {/* Col 1 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-400" />
            <span className="font-bold text-slate-100 text-base">AnnaSetu Portal</span>
          </div>
          <p className="text-slate-400 text-xs leading-relaxed">
            National Smart Public Distribution System (PDS) Powered by Autonomous Multi-Agent AI Architecture.
          </p>
          <div className="flex items-center gap-2 text-emerald-400 font-mono text-[11px] bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg w-fit">
            <Cpu className="w-3.5 h-3.5 animate-pulse text-amber-400" />
            8 AI Agents Active & Operational
          </div>
        </div>

        {/* Col 2 */}
        <div>
          <h4 className="font-semibold text-slate-200 text-sm mb-3">Key Initiatives</h4>
          <ul className="space-y-2 text-slate-400">
            <li><a href="#" className="hover:text-emerald-400 transition">PMGKAY Scheme Details</a></li>
            <li><a href="#" className="hover:text-emerald-400 transition">One Nation One Ration Card (ONORC)</a></li>
            <li><a href="#" className="hover:text-emerald-400 transition">Aadhaar Biometric Seeding</a></li>
            <li><a href="#" className="hover:text-emerald-400 transition">AI Demand Forecasting Desk</a></li>
          </ul>
        </div>

        {/* Col 3 */}
        <div>
          <h4 className="font-semibold text-slate-200 text-sm mb-3">Citizen Support</h4>
          <ul className="space-y-2 text-slate-400">
            <li className="flex items-center gap-2">
              <PhoneCall className="w-3.5 h-3.5 text-amber-400" />
              <span>National Toll-Free: <strong className="text-slate-200">1967</strong></span>
            </li>
            <li><a href="#" className="hover:text-emerald-400 transition">File AI Grievance</a></li>
            <li><a href="#" className="hover:text-emerald-400 transition">Locate Nearest FPS Shop</a></li>
            <li><a href="#" className="hover:text-emerald-400 transition">Check Monthly Entitlement</a></li>
          </ul>
        </div>

        {/* Col 4 */}
        <div>
          <h4 className="font-semibold text-slate-200 text-sm mb-3">Security & Compliance</h4>
          <p className="text-slate-400 text-xs leading-relaxed mb-3">
            Encrypted End-to-End JWT Session Management & Aadhaar Luhn Hash Biometric Verification.
          </p>
          <div className="flex items-center gap-1.5 text-slate-300 bg-slate-900 px-3 py-2 rounded-xl border border-slate-800 text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>ISO 27001 & GovTech Certified</span>
          </div>
        </div>

      </div>

      <div className="max-w-7xl mx-auto pt-6 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500">
        <div>
          © 2026 AnnaSetu Smart Ration Distribution Platform. All Rights Reserved.
        </div>
        <div className="flex items-center gap-1 mt-2 sm:mt-0">
          <span>Engineered for</span>
          <Heart className="w-3 h-3 text-red-500 fill-red-500 inline" />
          <span>Public Good & Transparent Welfare Delivery</span>
        </div>
      </div>
    </footer>
  );
};
