import { useEffect, useState } from 'react'
import { supabase, Patient } from './lib/supabase'
import { Modal, Field, inputCls, PrimaryButton, ErrorMsg } from './components/ui'
import { PatientDetail } from './components/PatientDetail'
import { patientAgeGender, formatDate } from './lib/documents'
import { Plus, Search, UserRound, MessageCircle } from 'lucide-react'

export default function App() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [selected, setSelected] = useState<Patient | null>(null)

  useEffect(() => {
    void loadPatients()
  }, [])

  async function loadPatients() {
    setLoading(true)
    const { data, error } = await supabase
      .from('patients')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) setErr(error.message)
    else { setPatients(data ?? []); setErr(null) }
    setLoading(false)
  }

  const filtered = patients.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase()) ||
    (p.phone ?? '').includes(query)
  )

  async function deletePatient(id: string) {
    if (!window.confirm('Delete this patient with all their reports, prescriptions and bills?')) return
    const { error } = await supabase.from('patients').delete().eq('id', id)
    if (error) window.alert('Could not delete: ' + error.message)
    else await loadPatients()
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
              <UserRound size={20} />
            </div>
            <div>
              <h1 className="text-lg font-bold">Clinic Manager</h1>
              <p className="text-xs text-slate-500">Patients · Reports · Pharmacy · Bills</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                className="w-44 rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 sm:w-64"
                placeholder="Search name or phone..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <PrimaryButton onClick={() => setShowAdd(true)}><Plus size={16} /> Add Patient</PrimaryButton>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl p-4">
        {err && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{err}</div>}
        {loading ? (
          <p className="py-20 text-center text-slate-400">Loading patients...</p>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <UserRound size={44} className="text-slate-300" />
            <p className="text-slate-400">{query ? 'No patients match your search.' : 'No patients yet. Add your first patient to get started.'}</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((p) => (
              <div key={p.id} className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
                <button className="w-full text-left" onClick={() => setSelected(p)}>
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 font-semibold text-teal-700">
                      {p.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-semibold text-slate-900 group-hover:text-teal-700 transition-colors">{p.name}</h3>
                      <p className="text-sm text-slate-500">{patientAgeGender(p)}</p>
                      {p.phone && <p className="text-xs text-slate-400">{p.phone}</p>}
                    </div>
                  </div>
                </button>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-400">Added {formatDate(p.created_at?.slice(0, 10))}</span>
                  <div className="flex gap-2">
                    {p.phone && (
                      <a
                        href={`https://wa.me/${p.phone.replace(/[^0-9]/g, '')}`}
                        target="_blank" rel="noopener noreferrer"
                        className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50 transition-colors"
                        title="Chat on WhatsApp"
                      >
                        <MessageCircle size={16} />
                      </a>
                    )}
                    <button
                      onClick={() => void deletePatient(p.id)}
                      className="rounded-lg px-2 py-1 text-xs font-medium text-rose-500 hover:bg-rose-50 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showAdd && <AddPatientForm onClose={() => setShowAdd(false)} onDone={() => { setShowAdd(false); void loadPatients() }} />}
      {selected && <PatientDetail patient={selected} onClose={() => { setSelected(null); void loadPatients() }} onChanged={() => { void loadPatients() }} />}
    </div>
  )
}

function AddPatientForm({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setErr(null)
    const { error } = await supabase.from('patients').insert({
      name: name.trim(),
      age: age ? Number(age) : null,
      gender: gender || null,
      phone: phone || null,
      address: address || null,
      notes: notes || null,
    })
    setSaving(false)
    if (error) setErr(error.message)
    else onDone()
  }

  return (
    <Modal title="Add Patient" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" required>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Patient name" required />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Age">
            <input type="number" min="0" max="150" className={inputCls} value={age} onChange={(e) => setAge(e.target.value)} placeholder="e.g. 34" />
          </Field>
          <Field label="Gender">
            <select className={inputCls} value={gender} onChange={(e) => setGender(e.target.value)}>
              <option value="">Select...</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </Field>
        </div>
        <Field label="Phone (WhatsApp)">
          <input type="tel" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
        </Field>
        <Field label="Address">
          <input className={inputCls} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address" />
        </Field>
        <Field label="Notes">
          <textarea className={inputCls} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Allergies, history, etc." />
        </Field>
        <ErrorMsg msg={err} />
        <PrimaryButton type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Patient'}</PrimaryButton>
      </form>
    </Modal>
  )
}
