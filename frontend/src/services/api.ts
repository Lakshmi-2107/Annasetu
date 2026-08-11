import axios from 'axios';
import { getAuthToken } from './sessionPersistence';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://127.0.0.1:8000/api';
const SUPABASE_URL = (import.meta as any).env?.VITE_SUPABASE_URL || 'https://lvvktpmwhjcyhblzphzh.supabase.co';
const SUPABASE_ANON_KEY = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'sb_publishable_tB0LNQEzmAMB4g2M-_Q1BA_eo9oMZPG';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token && !token.startsWith('demo_jwt_token_')) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
export { API_BASE_URL, SUPABASE_URL, SUPABASE_ANON_KEY };

// Mock Fallback Data Providers for seamless execution guarantee
export const mockData = {
  entitlement: {
    beneficiary_id: 0,
    head_of_family: "Registered Beneficiary",
    ration_card_number: "N/A",
    category: "BPL",
    family_members_count: 1,
    monthly_quota: { rice_kg: 12.0, wheat_kg: 8.0, sugar_kg: 1.0 },
    quota_drawn_this_month: { rice_kg: 0.0, wheat_kg: 0.0, sugar_kg: 0.0 },
    quota_remaining: { rice_kg: 12.0, wheat_kg: 8.0, sugar_kg: 1.0 },
    verification_status: "VERIFIED & ELIGIBLE"
  },
  token: {
    has_token: false,
    token: null
  },
  transactions: [
    {
      id: 1,
      transaction_code: "TXN-MH-88129A",
      items_json: JSON.stringify({ RICE: 12.0, WHEAT: 8.0, SUGAR: 1.0 }),
      total_amount: 65.50,
      payment_mode: "Cash",
      biometric_verified: true,
      date: "2026-07-15 10:45 AM"
    }
  ],
  inventory: [
    { inventory_id: 1, product_code: "RICE", product_name: "Subsidized Fortified Rice", category: "Grain", unit: "kg", subsidized_price: 3.0, stock_available: 1250.0, stock_allocated: 200.0, reorder_threshold: 300.0, low_stock_warning: false },
    { inventory_id: 2, product_code: "WHEAT", product_name: "Subsidized Whole Wheat", category: "Grain", unit: "kg", subsidized_price: 2.0, stock_available: 950.0, stock_allocated: 150.0, reorder_threshold: 300.0, low_stock_warning: false },
    { inventory_id: 3, product_code: "SUGAR", product_name: "Refined Sugar", category: "Essential", unit: "kg", subsidized_price: 13.50, stock_available: 180.0, stock_allocated: 40.0, reorder_threshold: 50.0, low_stock_warning: false },
    { inventory_id: 4, product_code: "OIL", product_name: "Refined Sunflower Oil", category: "Oil", unit: "liter", subsidized_price: 60.0, stock_available: 45.0, stock_allocated: 20.0, reorder_threshold: 50.0, low_stock_warning: true }
  ],
  fraudAlerts: [
    { id: 101, shop_id: 1, shop_name: "Sai Ram FPS Shop #12", beneficiary_card: "MH-MUM-88219901", alert_type: "Biometric Mismatch Anomaly", risk_score: 88, details: "Fingerprint match 54% (below 70% threshold). 3 failed attempts.", status: "investigating", timestamp: "2026-08-06 08:30 AM" },
    { id: 102, shop_id: 3, shop_name: "Jai Hind Ration Agency #05", beneficiary_card: "MH-PUN-99238841", alert_type: "Multiple Token Attempt", risk_score: 75, details: "Attempted token generation at 2 shops within 45 mins.", status: "open", timestamp: "2026-08-06 07:15 AM" }
  ]
};
