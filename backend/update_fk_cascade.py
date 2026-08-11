import os, psycopg2
from dotenv import load_dotenv
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres.lvvktpmwhjcyhblzphzh:Lakxshmi%402107@aws-0-ap-south-1.pooler.supabase.com:6543/postgres")

sql_commands = """
DO $$ 
DECLARE
    r RECORD;
BEGIN
    -- Dynamically drop all existing foreign key constraints referencing beneficiaries or users tables
    FOR r IN (
        SELECT tc.table_name, tc.constraint_name
        FROM information_schema.table_constraints AS tc 
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY' 
          AND ccu.table_name IN ('beneficiaries', 'users', 'dealers')
    ) LOOP
        EXECUTE 'ALTER TABLE public.' || quote_ident(r.table_name) || ' DROP CONSTRAINT IF EXISTS ' || quote_ident(r.constraint_name) || ' CASCADE;';
    END LOOP;
END $$;

-- Re-create Foreign Keys with ON DELETE CASCADE
ALTER TABLE public.beneficiaries 
    ADD CONSTRAINT beneficiaries_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.dealers 
    ADD CONSTRAINT dealers_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.officers 
    ADD CONSTRAINT officers_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.fraud_alerts 
    ADD CONSTRAINT fraud_alerts_beneficiary_id_fkey 
    FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries(id) ON DELETE CASCADE;

ALTER TABLE public.tokens 
    ADD CONSTRAINT tokens_beneficiary_id_fkey 
    FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries(id) ON DELETE CASCADE;

ALTER TABLE public.transactions 
    ADD CONSTRAINT transactions_beneficiary_id_fkey 
    FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries(id) ON DELETE CASCADE;

ALTER TABLE public.complaints 
    ADD CONSTRAINT complaints_beneficiary_id_fkey 
    FOREIGN KEY (beneficiary_id) REFERENCES public.beneficiaries(id) ON DELETE CASCADE;

ALTER TABLE public.notifications 
    ADD CONSTRAINT notifications_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;
"""

def apply_cascade_fk():
    print("Updating Supabase PostgreSQL Foreign Key Constraints to ON DELETE CASCADE...")
    try:
        conn = psycopg2.connect(DATABASE_URL)
        cursor = conn.cursor()
        cursor.execute(sql_commands)
        conn.commit()
        cursor.close()
        conn.close()
        print("SUCCESS: Configured ON DELETE CASCADE behavior on all foreign keys (fraud_alerts, tokens, transactions, complaints, etc.)!")
    except Exception as e:
        print(f"Error applying CASCADE Foreign Keys: {e}")

if __name__ == "__main__":
    apply_cascade_fk()
