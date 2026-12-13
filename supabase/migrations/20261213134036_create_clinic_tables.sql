/*
# Create clinic management tables

1. New Tables
- `patients`: clinic patients
  - `id` (uuid, primary key)
  - `name` (text, not null) - patient full name
  - `age` (integer) - patient age in years
  - `gender` (text) - male / female / other
  - `phone` (text) - contact number, used for WhatsApp
  - `address` (text)
  - `notes` (text)
  - `created_at` (timestamp)
- `medical_reports`: individual reports per patient
  - `id` (uuid, primary key)
  - `patient_id` (uuid, not null, FK to patients, cascade delete)
  - `title` (text, not null) - e.g. "Blood Test"
  - `report_date` (date, not null)
  - `findings` (text) - report details / results
  - `file_url` (text) - optional link to a report document
  - `created_at` (timestamp)
- `prescriptions`: one prescription per visit, per patient
  - `id` (uuid, primary key)
  - `patient_id` (uuid, not null, FK to patients, cascade delete)
  - `diagnosis` (text)
  - `prescribed_at` (date, not null)
  - `created_at` (timestamp)
- `prescription_medicines`: multiple medicines per prescription (like a pharmacy list)
  - `id` (uuid, primary key)
  - `prescription_id` (uuid, not null, FK to prescriptions, cascade delete)
  - `medicine_name` (text, not null)
  - `dosage` (text) - e.g. "1-0-1 after food"
  - `duration_days` (integer)
  - `price` (numeric, default 0) - per-unit price used in bills
  - `quantity` (integer, default 1)
- `bills`: bill per patient, generated from pharmacy items
  - `id` (uuid, primary key)
  - `patient_id` (uuid, not null, FK to patients, cascade delete)
  - `bill_number` (text, not null)
  - `bill_date` (date, not null)
  - `status` (text, default 'unpaid') - unpaid / paid
  - `notes` (text)
  - `created_at` (timestamp)
- `bill_items`: line items on a bill (medicines, consultation fee, etc.)
  - `id` (uuid, primary key)
  - `bill_id` (uuid, not null, FK to bills, cascade delete)
  - `description` (text, not null)
  - `quantity` (integer, default 1)
  - `unit_price` (numeric, default 0)

2. Security
- Enable RLS on all six tables.
- Single-tenant clinic app with no sign-in: policies allow anon + authenticated CRUD.
- Grant SELECT/INSERT/UPDATE/DELETE to anon and authenticated on all tables.
- Indexes on patient_id / prescription_id / bill_id for fast child lookups.
*/

CREATE TABLE IF NOT EXISTS patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  age integer,
  gender text,
  phone text,
  address text,
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS medical_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  title text NOT NULL,
  report_date date NOT NULL DEFAULT CURRENT_DATE,
  findings text,
  file_url text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  diagnosis text,
  prescribed_at date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prescription_medicines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id uuid NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
  medicine_name text NOT NULL,
  dosage text,
  duration_days integer,
  price numeric(10,2) NOT NULL DEFAULT 0,
  quantity integer NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  bill_number text NOT NULL,
  bill_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'unpaid',
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bill_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id uuid NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  description text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric(10,2) NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_reports_patient ON medical_reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_patient ON prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_medicines_prescription ON prescription_medicines(prescription_id);
CREATE INDEX IF NOT EXISTS idx_bills_patient ON bills(patient_id);
CREATE INDEX IF NOT EXISTS idx_bill_items_bill ON bill_items(bill_id);

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescription_medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE bill_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON patients TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON medical_reports TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON prescriptions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON prescription_medicines TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON bills TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON bill_items TO anon, authenticated;

DROP POLICY IF EXISTS "patients_select" ON patients;
CREATE POLICY "patients_select" ON patients FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "patients_insert" ON patients;
CREATE POLICY "patients_insert" ON patients FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "patients_update" ON patients;
CREATE POLICY "patients_update" ON patients FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "patients_delete" ON patients;
CREATE POLICY "patients_delete" ON patients FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "reports_select" ON medical_reports;
CREATE POLICY "reports_select" ON medical_reports FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "reports_insert" ON medical_reports;
CREATE POLICY "reports_insert" ON medical_reports FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "reports_update" ON medical_reports;
CREATE POLICY "reports_update" ON medical_reports FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "reports_delete" ON medical_reports;
CREATE POLICY "reports_delete" ON medical_reports FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "prescriptions_select" ON prescriptions;
CREATE POLICY "prescriptions_select" ON prescriptions FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "prescriptions_insert" ON prescriptions;
CREATE POLICY "prescriptions_insert" ON prescriptions FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "prescriptions_update" ON prescriptions;
CREATE POLICY "prescriptions_update" ON prescriptions FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "prescriptions_delete" ON prescriptions;
CREATE POLICY "prescriptions_delete" ON prescriptions FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "medicines_select" ON prescription_medicines;
CREATE POLICY "medicines_select" ON prescription_medicines FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "medicines_insert" ON prescription_medicines;
CREATE POLICY "medicines_insert" ON prescription_medicines FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "medicines_update" ON prescription_medicines;
CREATE POLICY "medicines_update" ON prescription_medicines FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "medicines_delete" ON prescription_medicines;
CREATE POLICY "medicines_delete" ON prescription_medicines FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "bills_select" ON bills;
CREATE POLICY "bills_select" ON bills FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "bills_insert" ON bills;
CREATE POLICY "bills_insert" ON bills FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "bills_update" ON bills;
CREATE POLICY "bills_update" ON bills FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "bills_delete" ON bills;
CREATE POLICY "bills_delete" ON bills FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "bill_items_select" ON bill_items;
CREATE POLICY "bill_items_select" ON bill_items FOR SELECT
TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "bill_items_insert" ON bill_items;
CREATE POLICY "bill_items_insert" ON bill_items FOR INSERT
TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "bill_items_update" ON bill_items;
CREATE POLICY "bill_items_update" ON bill_items FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "bill_items_delete" ON bill_items;
CREATE POLICY "bill_items_delete" ON bill_items FOR DELETE
TO anon, authenticated USING (true);
