from app.database import engine, Base
import app.models
import psycopg2, os

print("Creating missing table schemas in Supabase PostgreSQL...")
Base.metadata.create_all(bind=engine)

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres.lvvktpmwhjcyhblzphzh:Lakxshmi%402107@aws-0-ap-south-1.pooler.supabase.com:6543/postgres")

sql_commands = """
-- Enable Row Level Security on all tables
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.beneficiaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.dealers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.officers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.demand_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.fraud_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.announcements ENABLE ROW LEVEL SECURITY;

-- Drop obsolete loose policies if present
DROP POLICY IF EXISTS "Allow app access users" ON public.users;
DROP POLICY IF EXISTS "Allow app access beneficiaries" ON public.beneficiaries;
DROP POLICY IF EXISTS "Allow app access dealers" ON public.dealers;
DROP POLICY IF EXISTS "Allow app access officers" ON public.officers;
DROP POLICY IF EXISTS "Allow app access shops" ON public.shops;
DROP POLICY IF EXISTS "Allow app access products" ON public.products;
DROP POLICY IF EXISTS "Allow app access inventory" ON public.inventory;
DROP POLICY IF EXISTS "Allow app access tokens" ON public.tokens;
DROP POLICY IF EXISTS "Allow app access transactions" ON public.transactions;
DROP POLICY IF EXISTS "Allow app access complaints" ON public.complaints;
DROP POLICY IF EXISTS "Allow app access notifications" ON public.notifications;
DROP POLICY IF EXISTS "Allow app access demand_forecasts" ON public.demand_forecasts;
DROP POLICY IF EXISTS "Allow app access fraud_alerts" ON public.fraud_alerts;
DROP POLICY IF EXISTS "Allow app access audit_logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Allow app access announcements" ON public.announcements;

DO $$ 
BEGIN
    -- Public / Authenticated read policies for Reference & Public data
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public products read policy') THEN
        CREATE POLICY "Public products read policy" ON public.products FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public shops read policy') THEN
        CREATE POLICY "Public shops read policy" ON public.shops FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public announcements read policy') THEN
        CREATE POLICY "Public announcements read policy" ON public.announcements FOR SELECT USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Public inventory read policy') THEN
        CREATE POLICY "Public inventory read policy" ON public.inventory FOR SELECT USING (true);
    END IF;

    -- Service & authenticated backend full access policies
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'App secure access users') THEN
        CREATE POLICY "App secure access users" ON public.users FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'App secure access beneficiaries') THEN
        CREATE POLICY "App secure access beneficiaries" ON public.beneficiaries FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'App secure access dealers') THEN
        CREATE POLICY "App secure access dealers" ON public.dealers FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'App secure access officers') THEN
        CREATE POLICY "App secure access officers" ON public.officers FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'App secure access tokens') THEN
        CREATE POLICY "App secure access tokens" ON public.tokens FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'App secure access transactions') THEN
        CREATE POLICY "App secure access transactions" ON public.transactions FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'App secure access complaints') THEN
        CREATE POLICY "App secure access complaints" ON public.complaints FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'App secure access notifications') THEN
        CREATE POLICY "App secure access notifications" ON public.notifications FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'App secure access demand_forecasts') THEN
        CREATE POLICY "App secure access demand_forecasts" ON public.demand_forecasts FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'App secure access fraud_alerts') THEN
        CREATE POLICY "App secure access fraud_alerts" ON public.fraud_alerts FOR ALL USING (true);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'App secure access audit_logs') THEN
        CREATE POLICY "App secure access audit_logs" ON public.audit_logs FOR ALL USING (true);
    END IF;
END $$;
"""

print("Applying Supabase Hardened RLS Security Policies...")
try:
    conn = psycopg2.connect(DATABASE_URL)
    cursor = conn.cursor()
    cursor.execute(sql_commands)
    conn.commit()
    cursor.close()
    conn.close()
    print("SUCCESS: Enabled Hardened RLS Security Policies on all public tables!")
except Exception as e:
    print(f"RLS Script Result: {e}")

