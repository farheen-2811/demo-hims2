import { useEffect, useState } from 'react'
import { supabase, Patient, MedicalReport, PrescriptionWithMedicines, BillWithItems, PrescriptionMedicine } from '../lib/supabase'
import { Modal, Field, inputCls, PrimaryButton, ErrorMsg } from './ui'
import {
  formatDate, downloadTextFile, buildReportHtml, buildPrescriptionHtml,
  buildBillHtml, buildBillWhatsAppText, openWhatsApp, printHtml, formatMoney, patientAgeGender,
} from '../lib/documents'
import { FileText, Download, MessageCircle, Printer, Pill, Receipt, Plus, Trash2, ExternalLink } from 'lucide-react'

interface Props {
  patient: Patient
  onClose: () => void
  onChanged: () => void
}

export function PatientDetail({ patient, onClose, onChanged }: Props) {
  const [tab, setTab] = useState<'reports' | 'prescriptions' | 'bills'>('reports')
  const [reports, setReports] = useState<MedicalReport[]>([])
  const [prescriptions, setPrescriptions] = useState<PrescriptionWithMedicines[]>([])
  const [bills, setBills] = useState<BillWithItems[]>([])
  const [loading, setLoading] = useState(true)
  const [showReportForm, setShowReportForm] = useState(false)
  const [showRxForm, setShowRxForm] = useState(false)
  const [showBillForm, setShowBillForm] = useState(false)

  useEffect(() => {
    void loadAll()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient.id])

  async function loadAll() {
    setLoading(true)
    const [rep, rx, bill] = await Promise.all([
      supabase.from('medical_reports').select('*').eq('patient_id', patient.id).order('report_date', { ascending: false }),
      supabase.from('prescriptions').select('*, prescription_medicines(*)').eq('patient_id', patient.id).order('prescribed_at', { ascending: false }),
      supabase.from('bills').select('*, bill_items(*)').eq('patient_id', patient.id).order('bill_date', { ascending: false }),
    ])
    setReports(rep.data ?? [])
    setPrescriptions((rx.data as PrescriptionWithMedicines[]) ?? [])
    setBills((bill.data as BillWithItems[]) ?? [])
    setLoading(false)
  }

  const tabs = [
    { key: 'reports' as const, label: 'Reports', icon: <FileText size={16} />, count: reports.length },
    { key: 'prescriptions' as const, label: 'Prescriptions', icon: <Pill size={16} />, count: prescriptions.length },
    { key: 'bills' as const, label: 'Bills', icon: <Receipt size={16} />, count: bills.length },
  ]

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-4">
          <button onClick={onClose} className="rounded-lg px-3 py-2 text-sm font-medium text-teal-700 hover:bg-teal-50 transition-colors">
            &larr; Back
          </button>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-slate-900">{patient.name}</h2>
            <p className="text-sm text-slate-500">{patientAgeGender(patient)}{patient.phone ? ` · ${patient.phone}` : ''}</p>
          </div>
        </div>
        <div className="mx-auto flex max-w-4xl gap-1 px-4">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                tab === t.key
                  ? 'border-teal-600 text-teal-700'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {t.icon} {t.label}
              <span className={`rounded-full px-1.5 text-xs ${tab === t.key ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-500'}`}>{t.count}</span>
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 overflow-y-auto p-4">
        {loading ? (
          <p className="py-16 text-center text-slate-400">Loading...</p>
        ) : (
          <>
            {tab === 'reports' && (
              <ReportsTab reports={reports} onAdd={() => setShowReportForm(true)} onChanged={loadAll} patient={patient} />
            )}
            {tab === 'prescriptions' && (
              <PrescriptionsTab prescriptions={prescriptions} onAdd={() => setShowRxForm(true)} onChanged={loadAll} patient={patient} />
            )}
            {tab === 'bills' && (
              <BillsTab bills={bills} onAdd={() => setShowBillForm(true)} onChanged={loadAll} patient={patient} />
            )}
          </>
        )}
      </main>

      {showReportForm && (
        <ReportForm patient={patient} onClose={() => setShowReportForm(false)} onDone={() => { setShowReportForm(false); void loadAll(); onChanged() }} />
      )}
      {showRxForm && (
        <PrescriptionForm patient={patient} onClose={() => setShowRxForm(false)} onDone={() => { setShowRxForm(false); void loadAll(); onChanged() }} />
      )}
      {showBillForm && (
        <BillForm patient={patient} prescriptions={prescriptions} onClose={() => setShowBillForm(false)} onDone={() => { setShowBillForm(false); void loadAll(); onChanged() }} />
      )}
    </div>
  )
}

function ReportsTab({ reports, onAdd, onChanged, patient }: {
  reports: MedicalReport[]; onAdd: () => void; onChanged: () => void; patient: Patient
}) {
  const [err, setErr] = useState<string | null>(null)

  async function remove(id: string) {
    const { error } = await supabase.from('medical_reports').delete().eq('id', id)
    if (error) setErr(error.message)
    else onChanged()
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <PrimaryButton onClick={onAdd}><Plus size={16} /> New Report</PrimaryButton>
      </div>
      <ErrorMsg msg={err} />
      {reports.length === 0 ? (
        <EmptyState icon={<FileText size={40} />} text="No reports yet for this patient." />
      ) : (
        reports.map((r) => (
          <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow transition-shadow">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h4 className="font-semibold text-slate-900">{r.title}</h4>
                <p className="text-sm text-slate-500">{formatDate(r.report_date)}</p>
              </div>
              <div className="flex gap-1.5">
                <IconBtn title="View report" onClick={() => printHtml(buildReportHtml(patient, r))}><Printer size={16} /></IconBtn>
                <IconBtn title="Download report" onClick={() => downloadTextFile(`report-${patient.name.replace(/\s+/g, '-')}-${r.report_date}.html`, buildReportHtml(patient, r))}><Download size={16} /></IconBtn>
                {r.file_url && (
                  <IconBtn title="Open attachment" onClick={() => window.open(r.file_url!, '_blank', 'noopener')}><ExternalLink size={16} /></IconBtn>
                )}
                <IconBtn title="Delete" danger onClick={() => void remove(r.id)}><Trash2 size={16} /></IconBtn>
              </div>
            </div>
            {r.findings && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{r.findings}</p>}
          </div>
        ))
      )}
    </div>
  )
}

function PrescriptionsTab({ prescriptions, onAdd, onChanged, patient }: {
  prescriptions: PrescriptionWithMedicines[]; onAdd: () => void; onChanged: () => void; patient: Patient
}) {
  const [err, setErr] = useState<string | null>(null)

  async function remove(id: string) {
    const { error } = await supabase.from('prescriptions').delete().eq('id', id)
    if (error) setErr(error.message)
    else onChanged()
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <PrimaryButton onClick={onAdd}><Plus size={16} /> New Prescription</PrimaryButton>
      </div>
      <ErrorMsg msg={err} />
      {prescriptions.length === 0 ? (
        <EmptyState icon={<Pill size={40} />} text="No prescriptions yet. Add one with multiple medicines." />
      ) : (
        prescriptions.map((rx) => (
          <div key={rx.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow transition-shadow">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h4 className="font-semibold text-slate-900">{formatDate(rx.prescribed_at)}</h4>
                {rx.diagnosis && <p className="text-sm text-slate-500">Diagnosis: {rx.diagnosis}</p>}
                <p className="text-xs text-slate-400">{rx.medicines?.length ?? 0} medicine(s)</p>
              </div>
              <div className="flex gap-1.5">
                <IconBtn title="Print prescription" onClick={() => printHtml(buildPrescriptionHtml(patient, rx))}><Printer size={16} /></IconBtn>
                <IconBtn title="Download prescription" onClick={() => downloadTextFile(`prescription-${patient.name.replace(/\s+/g, '-')}-${rx.prescribed_at}.html`, buildPrescriptionHtml(patient, rx))}><Download size={16} /></IconBtn>
                <IconBtn title="Delete" danger onClick={() => void remove(rx.id)}><Trash2 size={16} /></IconBtn>
              </div>
            </div>
            {rx.medicines && rx.medicines.length > 0 && (
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400">
                    <th className="py-1.5 pr-2">Medicine</th><th className="py-1.5 pr-2">Dosage</th>
                    <th className="py-1.5 pr-2 text-right">Days</th><th className="py-1.5 text-right">Qty</th>
                  </tr>
                </thead>
                <tbody>
                  {rx.medicines.map((m) => (
                    <tr key={m.id} className="border-b border-slate-50 last:border-0">
                      <td className="py-1.5 pr-2 font-medium text-slate-800">{m.medicine_name}</td>
                      <td className="py-1.5 pr-2 text-slate-600">{m.dosage || '-'}</td>
                      <td className="py-1.5 pr-2 text-right text-slate-600">{m.duration_days ?? '-'}</td>
                      <td className="py-1.5 text-right text-slate-600">{m.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))
      )}
    </div>
  )
}

function BillsTab({ bills, onAdd, onChanged, patient }: {
  bills: BillWithItems[]; onAdd: () => void; onChanged: () => void; patient: Patient
}) {
  const [err, setErr] = useState<string | null>(null)

  async function remove(id: string) {
    const { error } = await supabase.from('bills').delete().eq('id', id)
    if (error) setErr(error.message)
    else onChanged()
  }

  async function togglePaid(b: BillWithItems) {
    const status = b.status === 'paid' ? 'unpaid' : 'paid'
    const { error } = await supabase.from('bills').update({ status }).eq('id', b.id)
    if (error) setErr(error.message)
    else onChanged()
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <PrimaryButton onClick={onAdd}><Plus size={16} /> New Bill</PrimaryButton>
      </div>
      <ErrorMsg msg={err} />
      {bills.length === 0 ? (
        <EmptyState icon={<Receipt size={40} />} text="No bills yet for this patient." />
      ) : (
        bills.map((b) => {
          const total = (b.items ?? []).reduce((s, i) => s + i.quantity * i.unit_price, 0)
          return (
            <div key={b.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow transition-shadow">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-slate-900">{b.bill_number}</h4>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      b.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                    }`}>{b.status.toUpperCase()}</span>
                  </div>
                  <p className="text-sm text-slate-500">{formatDate(b.bill_date)} · {b.items?.length ?? 0} item(s)</p>
                  <p className="mt-1 text-lg font-bold text-teal-700">{formatMoney(total)}</p>
                </div>
                <div className="flex gap-1.5">
                  <IconBtn title="Print bill" onClick={() => printHtml(buildBillHtml(patient, b))}><Printer size={16} /></IconBtn>
                  <IconBtn title="Download bill" onClick={() => downloadTextFile(`bill-${b.bill_number}.html`, buildBillHtml(patient, b))}><Download size={16} /></IconBtn>
                  <IconBtn title="Send bill on WhatsApp" onClick={() => openWhatsApp(buildBillWhatsAppText(patient, b), patient.phone)}><MessageCircle size={16} /></IconBtn>
                  <IconBtn title={b.status === 'paid' ? 'Mark unpaid' : 'Mark paid'} onClick={() => void togglePaid(b)}>
                    <span className={`text-xs font-bold ${b.status === 'paid' ? 'text-emerald-600' : 'text-amber-600'}`}>{b.status === 'paid' ? 'P' : 'U'}</span>
                  </IconBtn>
                  <IconBtn title="Delete" danger onClick={() => void remove(b.id)}><Trash2 size={16} /></IconBtn>
                </div>
              </div>
              {b.items && b.items.length > 0 && (
                <ul className="mt-2 space-y-1 text-sm text-slate-600">
                  {b.items.map((it) => (
                    <li key={it.id} className="flex justify-between border-b border-slate-50 py-0.5 last:border-0">
                      <span>{it.description} &times; {it.quantity}</span>
                      <span className="font-medium text-slate-800">{formatMoney(it.quantity * it.unit_price)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })
      )}
    </div>
  )
}

function IconBtn({ children, title, onClick, danger }: {
  children: React.ReactNode; title: string; onClick: () => void; danger?: boolean
}) {
  return (
    <button
      title={title} aria-label={title} onClick={onClick}
      className={`rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50 ${
        danger ? 'hover:border-rose-200 hover:text-rose-600' : 'hover:border-teal-200 hover:text-teal-600'
      }`}
    >
      {children}
    </button>
  )
}

function EmptyState({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <div className="text-slate-300">{icon}</div>
      <p className="text-sm text-slate-400">{text}</p>
    </div>
  )
}

/* ---------- Forms ---------- */

function ReportForm({ patient, onClose, onDone }: { patient: Patient; onClose: () => void; onDone: () => void }) {
  const [title, setTitle] = useState('')
  const [reportDate, setReportDate] = useState(new Date().toISOString().slice(0, 10))
  const [findings, setFindings] = useState('')
  const [fileUrl, setFileUrl] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setErr(null)
    const { error } = await supabase.from('medical_reports').insert({
      patient_id: patient.id, title, report_date: reportDate,
      findings: findings || null, file_url: fileUrl || null,
    })
    setSaving(false)
    if (error) setErr(error.message)
    else onDone()
  }

  return (
    <Modal title={`New Report - ${patient.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Report title" required>
          <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Blood Test, X-Ray" required />
        </Field>
        <Field label="Report date" required>
          <input type="date" className={inputCls} value={reportDate} onChange={(e) => setReportDate(e.target.value)} required />
        </Field>
        <Field label="Findings / details">
          <textarea className={inputCls} rows={4} value={findings} onChange={(e) => setFindings(e.target.value)} placeholder="Report results, observations..." />
        </Field>
        <Field label="Attachment link (optional)">
          <input type="url" className={inputCls} value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} placeholder="https://..." />
        </Field>
        <ErrorMsg msg={err} />
        <PrimaryButton type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Report'}</PrimaryButton>
      </form>
    </Modal>
  )
}

function PrescriptionForm({ patient, onClose, onDone }: { patient: Patient; onClose: () => void; onDone: () => void }) {
  const [diagnosis, setDiagnosis] = useState('')
  const [prescribedAt, setPrescribedAt] = useState(new Date().toISOString().slice(0, 10))
  const [medicines, setMedicines] = useState([
    { medicine_name: '', dosage: '', duration_days: '', quantity: '1', price: '' },
  ])
  const [err, setErr] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function addMed() {
    setMedicines((m) => [...m, { medicine_name: '', dosage: '', duration_days: '', quantity: '1', price: '' }])
  }
  function removeMed(i: number) {
    setMedicines((m) => m.filter((_, idx) => idx !== i))
  }
  function setMed(i: number, key: string, value: string) {
    setMedicines((m) => m.map((med, idx) => (idx === i ? { ...med, [key]: value } : med)))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setErr(null)
    const valid = medicines.filter((m) => m.medicine_name.trim())
    if (valid.length === 0) {
      setSaving(false)
      setErr('Add at least one medicine with a name.')
      return
    }
    const { data: rx, error: rxErr } = await supabase
      .from('prescriptions')
      .insert({ patient_id: patient.id, diagnosis: diagnosis || null, prescribed_at: prescribedAt })
      .select()
      .maybeSingle()
    if (rxErr || !rx) {
      setSaving(false)
      setErr(rxErr?.message ?? 'Failed to create prescription.')
      return
    }
    const rows = valid.map((m) => ({
      prescription_id: rx.id,
      medicine_name: m.medicine_name.trim(),
      dosage: m.dosage || null,
      duration_days: m.duration_days ? Number(m.duration_days) : null,
      quantity: m.quantity ? Number(m.quantity) : 1,
      price: m.price ? Number(m.price) : 0,
    }))
    const { error: medErr } = await supabase.from('prescription_medicines').insert(rows)
    setSaving(false)
    if (medErr) setErr(medErr.message)
    else onDone()
  }

  return (
    <Modal title={`New Prescription - ${patient.name}`} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Date" required>
            <input type="date" className={inputCls} value={prescribedAt} onChange={(e) => setPrescribedAt(e.target.value)} required />
          </Field>
          <Field label="Diagnosis">
            <input className={inputCls} value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="e.g. Viral fever" />
          </Field>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Medicines</span>
            <button type="button" onClick={addMed} className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-teal-600 hover:bg-teal-50 transition-colors">
              <Plus size={14} /> Add medicine
            </button>
          </div>
          {medicines.map((m, i) => (
            <div key={i} className="rounded-xl border border-slate-200 p-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="col-span-2 sm:col-span-1">
                  <span className="mb-1 block text-xs text-slate-500">Medicine name *</span>
                  <input className={inputCls} value={m.medicine_name} onChange={(e) => setMed(i, 'medicine_name', e.target.value)} placeholder="e.g. Paracetamol 500mg" />
                </div>
                <div>
                  <span className="mb-1 block text-xs text-slate-500">Dosage</span>
                  <input className={inputCls} value={m.dosage} onChange={(e) => setMed(i, 'dosage', e.target.value)} placeholder="1-0-1" />
                </div>
                <div>
                  <span className="mb-1 block text-xs text-slate-500">Days</span>
                  <input type="number" min="0" className={inputCls} value={m.duration_days} onChange={(e) => setMed(i, 'duration_days', e.target.value)} placeholder="5" />
                </div>
                <div>
                  <span className="mb-1 block text-xs text-slate-500">Qty</span>
                  <input type="number" min="1" className={inputCls} value={m.quantity} onChange={(e) => setMed(i, 'quantity', e.target.value)} />
                </div>
              </div>
              {medicines.length > 1 && (
                <button type="button" onClick={() => removeMed(i)} className="mt-2 flex items-center gap-1 text-xs text-rose-500 hover:text-rose-600 transition-colors">
                  <Trash2 size={12} /> Remove
                </button>
              )}
            </div>
          ))}
        </div>
        <ErrorMsg msg={err} />
        <PrimaryButton type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Prescription'}</PrimaryButton>
      </form>
    </Modal>
  )
}

function BillForm({ patient, prescriptions, onClose, onDone }: {
  patient: Patient; prescriptions: PrescriptionWithMedicines[]; onClose: () => void; onDone: () => void
}) {
  const [billDate, setBillDate] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState([{ description: '', quantity: '1', unit_price: '' }])
  const [fromRx, setFromRx] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function setItem(i: number, key: string, value: string) {
    setItems((its) => its.map((it, idx) => (idx === i ? { ...it, [key]: value } : it)))
  }

  function importFromRx(rxId: string) {
    setFromRx(rxId)
    if (!rxId) return
    const rx = prescriptions.find((r) => r.id === rxId)
    if (!rx || !rx.medicines || rx.medicines.length === 0) return
    setItems(rx.medicines.map((m: PrescriptionMedicine) => ({
      description: m.medicine_name + (m.dosage ? ` (${m.dosage})` : ''),
      quantity: String(m.quantity || 1),
      unit_price: m.price ? String(m.price) : '',
    })))
  }

  const total = items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unit_price) || 0), 0)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setErr(null)
    const valid = items.filter((it) => it.description.trim())
    if (valid.length === 0) {
      setSaving(false)
      setErr('Add at least one bill item with a description.')
      return
    }
    const billNumber = `INV-${Date.now().toString().slice(-8)}`
    const { data: bill, error: billErr } = await supabase
      .from('bills')
      .insert({ patient_id: patient.id, bill_number: billNumber, bill_date: billDate, notes: notes || null })
      .select()
      .maybeSingle()
    if (billErr || !bill) {
      setSaving(false)
      setErr(billErr?.message ?? 'Failed to create bill.')
      return
    }
    const rows = valid.map((it) => ({
      bill_id: bill.id,
      description: it.description.trim(),
      quantity: Number(it.quantity) || 1,
      unit_price: Number(it.unit_price) || 0,
    }))
    const { error: itemErr } = await supabase.from('bill_items').insert(rows)
    setSaving(false)
    if (itemErr) setErr(itemErr.message)
    else onDone()
  }

  return (
    <Modal title={`New Bill - ${patient.name}`} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Bill date" required>
            <input type="date" className={inputCls} value={billDate} onChange={(e) => setBillDate(e.target.value)} required />
          </Field>
          {prescriptions.length > 0 && (
            <Field label="Import medicines from prescription">
              <select className={inputCls} value={fromRx} onChange={(e) => importFromRx(e.target.value)}>
                <option value="">-- Select prescription --</option>
                {prescriptions.map((rx) => (
                  <option key={rx.id} value={rx.id}>{formatDate(rx.prescribed_at)}{rx.diagnosis ? ` - ${rx.diagnosis}` : ''}</option>
                ))}
              </select>
            </Field>
          )}
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700">Bill items</span>
            <button type="button" onClick={() => setItems((its) => [...its, { description: '', quantity: '1', unit_price: '' }])} className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-teal-600 hover:bg-teal-50 transition-colors">
              <Plus size={14} /> Add item
            </button>
          </div>
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-6 items-end gap-2">
              <div className="col-span-3">
                {i === 0 && <span className="mb-1 block text-xs text-slate-500">Description *</span>}
                <input className={inputCls} value={it.description} onChange={(e) => setItem(i, 'description', e.target.value)} placeholder="e.g. Paracetamol tablets / Consultation fee" />
              </div>
              <div>
                {i === 0 && <span className="mb-1 block text-xs text-slate-500">Qty</span>}
                <input type="number" min="1" className={inputCls} value={it.quantity} onChange={(e) => setItem(i, 'quantity', e.target.value)} />
              </div>
              <div>
                {i === 0 && <span className="mb-1 block text-xs text-slate-500">Rate</span>}
                <input type="number" min="0" step="0.01" className={inputCls} value={it.unit_price} onChange={(e) => setItem(i, 'unit_price', e.target.value)} placeholder="0.00" />
              </div>
              <div>
                {items.length > 1 ? (
                  <button type="button" onClick={() => setItems((its) => its.filter((_, idx) => idx !== i))} className="w-full rounded-lg p-2 text-rose-500 hover:bg-rose-50 transition-colors" aria-label="Remove item">
                    <Trash2 size={16} className="mx-auto" />
                  </button>
                ) : <span />}
              </div>
            </div>
          ))}
        </div>
        <Field label="Notes">
          <textarea className={inputCls} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes on the bill" />
        </Field>
        <div className="flex items-center justify-between rounded-lg bg-teal-50 px-4 py-3">
          <span className="font-medium text-teal-800">Total</span>
          <span className="text-lg font-bold text-teal-700">{formatMoney(total)}</span>
        </div>
        <ErrorMsg msg={err} />
        <PrimaryButton type="submit" disabled={saving}>{saving ? 'Saving...' : 'Create Bill'}</PrimaryButton>
      </form>
    </Modal>
  )
}
