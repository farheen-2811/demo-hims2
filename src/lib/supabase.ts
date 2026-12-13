import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export interface Patient {
  id: string
  name: string
  age: number | null
  gender: string | null
  phone: string | null
  address: string | null
  notes: string | null
  created_at: string
}

export interface MedicalReport {
  id: string
  patient_id: string
  title: string
  report_date: string
  findings: string | null
  file_url: string | null
  created_at: string
}

export interface Prescription {
  id: string
  patient_id: string
  diagnosis: string | null
  prescribed_at: string
  created_at: string
}

export interface PrescriptionMedicine {
  id: string
  prescription_id: string
  medicine_name: string
  dosage: string | null
  duration_days: number | null
  price: number
  quantity: number
}

export interface Bill {
  id: string
  patient_id: string
  bill_number: string
  bill_date: string
  status: string
  notes: string | null
  created_at: string
}

export interface BillItem {
  id: string
  bill_id: string
  description: string
  quantity: number
  unit_price: number
}

export interface BillWithItems extends Bill {
  items: BillItem[]
}

export interface PrescriptionWithMedicines extends Prescription {
  medicines: PrescriptionMedicine[]
}
