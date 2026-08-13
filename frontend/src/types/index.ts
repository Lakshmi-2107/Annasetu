export type UserRole = 'beneficiary' | 'dealer' | 'admin';

export interface User {
  id: number;
  mobile_number: string;
  role: UserRole;
  profile: BeneficiaryProfile | DealerProfile | AdminProfile;
}

export interface BeneficiaryProfile {
  id: number;
  ration_card_number: string;
  head_of_family: string;
  category: 'BPL' | 'AAY' | 'APL' | 'PHH';
  family_members_count: number;
  assigned_shop_id: number;
  address?: string;
  district?: string;
}

export interface DealerProfile {
  id: number;
  dealer_code: string;
  fps_id: string;
  name: string;
  shop_name: string;
  district: string;
}

export interface AdminProfile {
  id: number;
  officer_code: string;
  official_email?: string;
  name: string;
  designation: string;
  district: string;
}

export interface DigitalToken {
  id: number;
  token_number: string;
  slot_time: string;
  qr_code_str: string;
  queue_position: number;
  estimated_wait_minutes: number;
  status: 'booked' | 'waiting' | 'called' | 'fulfilled' | 'cancelled' | 'expired';
  priority_flag: boolean;
}

export interface QuotaBreakdown {
  rice_kg: number;
  wheat_kg: number;
  sugar_kg: number;
  total_foodgrain_kg?: number;
}

export interface EntitlementData {
  beneficiary_id: number;
  head_of_family: string;
  ration_card_number: string;
  category: string;
  family_members_count: number;

  assigned_shop_id?: number | null;

  assigned_shop?: {
    id: number;
    fps_id?: string | null;
    shop_name?: string | null;
    district?: string | null;
    pincode?: string | null;
    state?: string | null;
    address?: string | null;
    current_queue_count: number;
    est_wait_per_person_mins: number;
    dealer_name?: string | null;
  };

  monthly_quota: QuotaBreakdown;
  quota_drawn_this_month: QuotaBreakdown;
  quota_remaining: QuotaBreakdown;

  collection_summary?: {
    collected: boolean;
    total_collected_kg: number;
    last_collection_date?: string | null;
    last_collection_method?: string | null;
  };

  verification_status: string;
}

export interface TransactionRecord {
  id: number;
  transaction_code: string;
  items_json: string;
  total_amount: number;
  payment_mode: string;
  biometric_verified: boolean;
  date: string;
  created_at?: string;
}

export interface GrievanceItem {
  id: number;
  complaint_code: string;
  title: string;
  category: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'submitted' | 'under_review' | 'resolved' | 'rejected';
  resolution_notes?: string;
  date: string;
  beneficiary_name?: string;
  ration_card?: string;
}

export interface InventoryItem {
  inventory_id: number;
  product_code: string;
  product_name: string;
  category: string;
  unit: string;
  subsidized_price: number;
  stock_available: number;
  stock_allocated: number;
  reorder_threshold: number;
  low_stock_warning: boolean;
}

export interface FraudAlertItem {
  id: number;
  shop_id: number;
  shop_name?: string;
  beneficiary_card?: string;
  alert_type: string;
  risk_score: number;
  details: string;
  status: 'open' | 'investigating' | 'resolved' | 'dismissed';
  timestamp: string;
}
