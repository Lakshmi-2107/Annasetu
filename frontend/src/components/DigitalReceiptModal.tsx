import React from 'react';
import { Download, Printer, CheckCircle2, X, ShieldCheck, ShoppingBag, FileText, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface ReceiptData {
  transaction_code: string;
  beneficiary_name: string;
  ration_card_number: string;
  category: string;
  fps_id: string;
  shop_name: string;
  dealer_name: string;
  items: { [key: string]: number };
  total_amount: number;
  payment_mode: string;
  biometric_verified: boolean;
  timestamp: string;
}

interface DigitalReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  receipt: ReceiptData | null;
}

export const DigitalReceiptModal: React.FC<DigitalReceiptModalProps> = ({
  isOpen,
  onClose,
  receipt
}) => {
  if (!isOpen || !receipt) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadText = () => {
    const textContent = `
====================================================
ANNASETU PDS DIGITAL RATION COLLECTION RECEIPT
Department of Food & Public Distribution
====================================================
Transaction Code : ${receipt.transaction_code}
Date & Time      : ${receipt.timestamp}
Beneficiary Head : ${receipt.beneficiary_name}
Ration Card No   : ${receipt.ration_card_number}
Card Category    : ${receipt.category}
Assigned FPS Shop: ${receipt.shop_name} (${receipt.fps_id})
Dealer Name      : ${receipt.dealer_name}
Payment Mode     : ${receipt.payment_mode}
Biometric Status : ${receipt.biometric_verified ? 'VERIFIED (Aadhaar Match)' : 'Pending Audit'}

----------------------------------------------------
ITEMS DISTRIBUTED:
${Object.entries(receipt.items).map(([code, qty]) => `- ${code}: ${qty} kg / L`).join('\n')}

TOTAL AMOUNT PAID: ₹${receipt.total_amount.toFixed(2)}
----------------------------------------------------
Verification Seal: OFFICIAL NFSA DIGITAL RECEIPT
Thank you for using AnnaSetu AI Smart PDS.
====================================================
    `;

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Receipt_${receipt.transaction_code}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white flex items-center justify-between shadow">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-slate-950/40 rounded-xl border border-white/20">
              <FileText className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-bold text-sm">Digital Ration Collection Receipt</h3>
              <p className="text-[11px] text-emerald-100/80 font-mono">NFSA Verified Transaction Slip</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Receipt Card Body */}
        <div id="printable-receipt" className="p-6 bg-slate-950 space-y-4 font-mono text-xs text-slate-200">
          <div className="text-center space-y-1 pb-3 border-b border-slate-800">
            <div className="flex items-center justify-center gap-1.5 text-emerald-400 font-bold text-base">
              <ShieldCheck className="w-5 h-5 text-emerald-400" /> AnnaSetu PDS Digital Receipt
            </div>
            <p className="text-[11px] text-slate-400">Department of Food, Civil Supplies & Consumer Affairs</p>
            <span className="inline-block bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-3 py-0.5 rounded-full border border-emerald-500/30 uppercase">
              Transaction Completed ✓
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <div>
              <span className="text-slate-400 block text-[10px]">TXN CODE:</span>
              <strong className="text-amber-400 text-xs">{receipt.transaction_code}</strong>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block text-[10px]">DATE & TIME:</span>
              <strong className="text-slate-200">{receipt.timestamp}</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">HEAD OF FAMILY:</span>
              <strong className="text-slate-200">{receipt.beneficiary_name}</strong>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block text-[10px]">RATION CARD:</span>
              <strong className="text-amber-400">{receipt.ration_card_number}</strong>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px]">FPS SHOP:</span>
              <strong className="text-emerald-400">{receipt.fps_id}</strong>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block text-[10px]">CARD CATEGORY:</span>
              <strong className="text-amber-400">{receipt.category}</strong>
            </div>
          </div>

          {/* Items Table */}
          <div className="space-y-1.5">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Ration Items Distributed:</span>
            <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase border-b border-slate-800">
                  <tr>
                    <th className="p-2">Commodity</th>
                    <th className="p-2 text-center">Quantity</th>
                    <th className="p-2 text-right">Subsidized Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-200">
                  {Object.entries(receipt.items).map(([code, qty]) => {
                    const price = code === 'RICE' ? 3.0 : code === 'WHEAT' ? 2.0 : code === 'SUGAR' ? 13.50 : 60.0;
                    return (
                      <tr key={code}>
                        <td className="p-2 font-bold">{code === 'RICE' ? 'Subsidized Fortified Rice' : code === 'WHEAT' ? 'Whole Wheat' : code === 'SUGAR' ? 'Refined Sugar' : 'Sunflower Oil'}</td>
                        <td className="p-2 text-center font-bold text-emerald-400">{qty} {code === 'OIL' ? 'L' : 'kg'}</td>
                        <td className="p-2 text-right">₹{(qty * price).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Total & Biometric Verification */}
          <div className="flex items-center justify-between p-3 bg-emerald-950/40 rounded-xl border border-emerald-500/30">
            <div>
              <span className="text-[10px] text-slate-400 block uppercase">Payment Mode: {receipt.payment_mode}</span>
              <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Biometric Verified (Aadhaar Seeding)
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block uppercase">Total Subsidized Cost</span>
              <span className="text-lg font-black text-amber-400">₹{receipt.total_amount.toFixed(2)}</span>
            </div>
          </div>

          {/* Verification QR Code Stamp */}
          <div className="flex items-center justify-between pt-2">
            <div className="text-[10px] text-slate-500 space-y-0.5">
              <p>AnnaSetu AI Smart PDS Engine</p>
              <p>Digitally signed by FPS Dealer #{receipt.dealer_name}</p>
            </div>
            <div className="bg-white p-1.5 rounded-lg border border-slate-700">
              <QRCodeSVG
                value={JSON.stringify({
                  txn: receipt.transaction_code,
                  card: receipt.ration_card_number,
                  total: receipt.total_amount
                })}
                size={54}
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={handleDownloadText}
            className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs py-2.5 rounded-xl border border-slate-700 flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4 text-emerald-400" /> Download Receipt (.txt)
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 rounded-xl shadow-emerald flex items-center justify-center gap-2 transition"
          >
            <Printer className="w-4 h-4 text-white" /> Print Digital Receipt
          </button>
        </div>

      </div>
    </div>
  );
};
