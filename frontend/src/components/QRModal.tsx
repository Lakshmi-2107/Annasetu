import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Printer, ShieldCheck, Clock, CheckCircle2, AlertCircle, Download, FileText, Store } from 'lucide-react';
import { DigitalToken } from '../types';

interface QRModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: DigitalToken;
  headName?: string;
  rationCard?: string;
  shopName?: string;
  category?: string;
}

export const QRModal: React.FC<QRModalProps> = ({
  isOpen,
  onClose,
  token,
  headName = "Sunita Devi",
  rationCard = "KA230300257137",
  shopName = "Sri Lakshmi Venkateshwara FPS Agency (FPS-KA-1001)",
  category = "BPL"
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadSlip = () => {
    const textContent = `
====================================================
ANNASETU OFFICIAL DIGITAL RATION COLLECTION SLIP
Department of Food, Civil Supplies & Consumer Affairs
====================================================
COLLECTION SLIP ID : ${token.token_number}
ISSUE STATUS       : ${token.status.toUpperCase()} (Active Pass)
BENEFICIARY HEAD   : ${headName}
RATION CARD NO     : ${rationCard}
CARD CATEGORY      : ${category} Cardholder
ASSIGNED FPS SHOP  : ${shopName}
LOCATION / PINCODE : Majestic, Bengaluru - 560001
COLLECTION SLOT    : ${token.slot_time}
GRACE PERIOD       : 30 Minutes from slot end time
QUEUE POSITION     : #${token.queue_position} (Est. Wait ~${token.estimated_wait_minutes} mins)

----------------------------------------------------
MONTHLY ENTITLEMENT COMMODITIES COVERED:
- Subsidized Fortified Rice : 12.0 kg @ ₹3.00/kg = ₹36.00
- Subsidized Whole Wheat    : 8.0 kg  @ ₹2.00/kg = ₹16.00
- Refined Sugar             : 1.0 kg  @ ₹13.50/kg = ₹13.50
TOTAL SUB-TOTAL PAYABLE     : ₹65.50
----------------------------------------------------
INSTRUCTIONS FOR BENEFICIARY:
1. Present this digital QR slip at your assigned FPS counter.
2. Carry original Aadhaar card for biometric fingerprint verification.
3. If you miss your slot + 30-min grace period, the token will expire.
   You may generate a new slot slip from your dashboard.

====================================================
    `;

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Collection_Slip_${token.token_number}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-emerald-800 via-teal-700 to-emerald-900 text-white flex items-center justify-between shadow">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-slate-950/40 rounded-xl border border-white/20">
              <FileText className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-sm">Digital Ration Collection Slip</h3>
              <p className="text-[11px] text-emerald-100/80 font-mono">Present at FPS Counter for Ration Issue</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Area */}
        <div className="p-5 overflow-y-auto flex flex-col items-center text-center space-y-3 font-mono bg-slate-950">
          
          {/* Status Badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>OFFICIAL COLLECTION PASS • {token.status.toUpperCase()}</span>
          </div>

          {/* Token Code Hero */}
          <div className="w-full">
            <div className="text-[10px] text-slate-400 font-mono uppercase tracking-widest mb-1">Collection Slip ID</div>
            <div className="text-2xl font-black text-amber-400 font-mono tracking-wider bg-slate-900 py-2 px-4 rounded-2xl border border-amber-500/30 shadow-inner">
              {token.token_number}
            </div>
          </div>

          {/* Render QR Code */}
          <div className="p-3 bg-white rounded-2xl shadow-xl border-4 border-emerald-500/40 my-1">
            <QRCodeSVG
              value={token.qr_code_str}
              size={150}
              level="H"
              includeMargin={true}
            />
          </div>

          {/* Time Slot & Grace Period Banner */}
          <div className="w-full bg-slate-900 p-3 rounded-2xl border border-emerald-500/30 space-y-1 text-left">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-semibold">Scheduled Slot:</span>
              <strong className="text-emerald-400 font-bold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {token.slot_time}
              </strong>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Grace Period:</span>
              <span className="text-amber-400 font-bold">30 Mins from slot end</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Live Queue Position:</span>
              <span className="text-sky-400 font-bold">#{token.queue_position} (~{token.estimated_wait_minutes} mins)</span>
            </div>
          </div>

          {/* Entitlement Breakdown Covered by this Slip */}
          <div className="w-full bg-slate-900 rounded-2xl p-3 border border-slate-800 text-left text-xs space-y-1.5">
            <div className="text-[10px] text-slate-400 font-bold uppercase border-b border-slate-800 pb-1 flex items-center justify-between">
              <span>Ration Entitlement Breakdown:</span>
              <span className="text-amber-400">{category} Card</span>
            </div>

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between text-slate-300">
                <span>🌾 Fortified Rice (12 kg @ ₹3/kg)</span>
                <span className="text-emerald-400 font-bold">₹36.00</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>🌾 Whole Wheat (8 kg @ ₹2/kg)</span>
                <span className="text-emerald-400 font-bold">₹16.00</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>🍬 Refined Sugar (1 kg @ ₹13.50/kg)</span>
                <span className="text-emerald-400 font-bold">₹13.50</span>
              </div>
              <div className="flex justify-between text-slate-100 font-bold pt-1 border-t border-slate-800">
                <span>Total Payable Amount</span>
                <span className="text-amber-400 text-sm">₹65.50</span>
              </div>
            </div>
          </div>

          {/* Beneficiary & FPS Metadata */}
          <div className="w-full bg-slate-900/60 rounded-xl p-2.5 border border-slate-800 text-left text-[11px] space-y-1 text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-400">Beneficiary Head:</span>
              <strong className="text-slate-100">{headName}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Ration Card No:</span>
              <strong className="text-amber-400">{rationCard}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Assigned FPS:</span>
              <strong className="text-emerald-400 truncate max-w-[200px]">{shopName}</strong>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="p-3.5 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-2">
          <button
            onClick={handleDownloadSlip}
            className="flex-1 flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold py-2.5 rounded-xl border border-slate-700 transition"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            Download Slip
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2.5 rounded-xl shadow-emerald transition"
          >
            <Printer className="w-4 h-4" />
            Print Slip Pass
          </button>
        </div>

      </div>
    </div>
  );
};

