import { MedicalReport, Patient, PrescriptionWithMedicines, BillWithItems } from './supabase'

const INR = '\u20B9'

export function formatMoney(n: number): string {
  return `${INR}${n.toFixed(2)}`
}

export function formatDate(d: string | null | undefined): string {
  if (!d) return '-'
  try {
    return new Date(d + 'T00:00:00').toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    })
  } catch {
    return d
  }
}

export function sanitizePhone(phone: string | null | undefined): string {
  if (!phone) return ''
  return phone.replace(/[^0-9]/g, '')
}

export function patientAgeGender(p: Patient): string {
  const parts: string[] = []
  if (p.age != null) parts.push(`${p.age} yrs`)
  if (p.gender) parts.push(p.gender)
  return parts.join(' · ') || '-'
}

export function downloadTextFile(filename: string, content: string, mime = 'text/html') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

const PRINT_STYLE = `
  body { font-family: Georgia, 'Times New Roman', serif; color: #1a1a2e; margin: 0; padding: 32px; }
  .doc { max-width: 720px; margin: 0 auto; }
  .header { text-align: center; border-bottom: 3px solid #0d9488; padding-bottom: 12px; margin-bottom: 24px; }
  .header h1 { margin: 0; font-size: 22px; color: #0d9488; letter-spacing: 1px; }
  .header p { margin: 4px 0 0; font-size: 12px; color: #64748b; }
  .doc-title { font-size: 16px; font-weight: bold; margin: 20px 0 8px; text-transform: uppercase; letter-spacing: 2px; }
  .meta { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 16px; }
  .meta div { line-height: 1.6; }
  .label { color: #64748b; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
  th { background: #f0fdfa; color: #0f766e; }
  .num { text-align: right; }
  .total-row td { font-weight: bold; background: #f0fdfa; }
  .section { margin-top: 20px; }
  .findings { white-space: pre-wrap; font-size: 13px; line-height: 1.7; border: 1px solid #e2e8f0; padding: 12px; background: #fafafa; }
  .footer { margin-top: 32px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 10px; }
  .signature { margin-top: 48px; display: flex; justify-content: flex-end; }
  .signature div { text-align: center; font-size: 12px; }
  .signature .line { border-top: 1px solid #1a1a2e; padding-top: 4px; margin-top: 40px; }
  .status { display: inline-block; padding: 2px 10px; border: 1px solid; font-size: 11px; border-radius: 3px; }
  .paid { color: #15803d; border-color: #15803d; }
  .unpaid { color: #b45309; border-color: #b45309; }
`

function wrapDoc(title: string, body: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>${PRINT_STYLE}</style></head><body><div class="doc">${body}</div></body></html>`
}

function esc(s: string | null | undefined): string {
  if (!s) return ''
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function patientBlock(p: Patient): string {
  return `<div class="meta"><div>
    <div><span class="label">Patient:</span> <strong>${esc(p.name)}</strong></div>
    <div><span class="label">Age/Gender:</span> ${patientAgeGender(p)}</div>
    ${p.phone ? `<div><span class="label">Phone:</span> ${esc(p.phone)}</div>` : ''}
  </div></div>`
}

const CLINIC_NAME = 'City Care Clinic'
const CLINIC_ADDR = 'Shop No. 4, Main Market Road · Ph: +91 00000 00000'

function billTotal(b: BillWithItems): number {
  return b.items.reduce((s, i) => s + i.quantity * i.unit_price, 0)
}

export function buildReportHtml(p: Patient, r: MedicalReport): string {
  const body = `
    <div class="header"><h1>${CLINIC_NAME}</h1><p>${CLINIC_ADDR}</p></div>
    <div class="doc-title">Medical Report</div>
    ${patientBlock(p)}
    <div class="meta"><div>
      <div><span class="label">Report:</span> <strong>${esc(r.title)}</strong></div>
      <div><span class="label">Date:</span> ${formatDate(r.report_date)}</div>
    </div></div>
    ${r.findings ? `<div class="section"><div class="doc-title" style="margin-top:0">Findings</div><div class="findings">${esc(r.findings)}</div></div>` : ''}
    ${r.file_url ? `<div class="section"><span class="label">Attachment:</span> ${esc(r.file_url)}</div>` : ''}
    <div class="signature"><div><div class="line">Doctor's Signature</div></div></div>
    <div class="footer">This report is generated electronically by ${CLINIC_NAME}.</div>`
  return wrapDoc(`Medical Report - ${p.name}`, body)
}

export function buildPrescriptionHtml(p: Patient, rx: PrescriptionWithMedicines): string {
  const rows = rx.medicines.map((m, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${esc(m.medicine_name)}</strong></td>
      <td>${esc(m.dosage) || '-'}</td>
      <td class="num">${m.duration_days ?? '-'}</td>
      <td class="num">${m.quantity}</td>
    </tr>`).join('')
  const body = `
    <div class="header"><h1>${CLINIC_NAME}</h1><p>${CLINIC_ADDR}</p></div>
    <div class="doc-title">Prescription</div>
    ${patientBlock(p)}
    <div class="meta"><div><div><span class="label">Date:</span> ${formatDate(rx.prescribed_at)}</div>
    ${rx.diagnosis ? `<div><span class="label">Diagnosis:</span> ${esc(rx.diagnosis)}</div>` : ''}</div></div>
    <table>
      <thead><tr><th>#</th><th>Medicine</th><th>Dosage</th><th class="num">Days</th><th class="num">Qty</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="5">No medicines added.</td></tr>'}</tbody>
    </table>
    <div class="signature"><div><div class="line">Doctor's Signature</div></div></div>
    <div class="footer">Take medicines as directed. ${CLINIC_NAME}.</div>`
  return wrapDoc(`Prescription - ${p.name}`, body)
}

export function buildBillHtml(p: Patient, b: BillWithItems): string {
  const rows = b.items.map((it, i) => {
    const line = it.quantity * it.unit_price
    return `<tr><td>${i + 1}</td><td>${esc(it.description)}</td><td class="num">${it.quantity}</td><td class="num">${formatMoney(it.unit_price)}</td><td class="num">${formatMoney(line)}</td></tr>`
  }).join('')
  const total = billTotal(b)
  const body = `
    <div class="header"><h1>${CLINIC_NAME}</h1><p>${CLINIC_ADDR}</p></div>
    <div class="doc-title">Invoice / Bill</div>
    <div class="meta">
      <div>
        <div><span class="label">Bill No:</span> <strong>${esc(b.bill_number)}</strong></div>
        <div><span class="label">Date:</span> ${formatDate(b.bill_date)}</div>
        <div><span class="label">Status:</span> <span class="status ${esc(b.status)}">${esc(b.status).toUpperCase()}</span></div>
      </div>
      <div>
        <div><span class="label">Patient:</span> <strong>${esc(p.name)}</strong></div>
        <div><span class="label">Phone:</span> ${esc(p.phone) || '-'}</div>
      </div>
    </div>
    <table>
      <thead><tr><th>#</th><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="5">No items.</td></tr>'}
        <tr class="total-row"><td colspan="4" class="num">TOTAL</td><td class="num">${formatMoney(total)}</td></tr>
      </tbody>
    </table>
    ${b.notes ? `<div class="section"><span class="label">Notes:</span> ${esc(b.notes)}</div>` : ''}
    <div class="signature"><div><div class="line">Authorized Signatory</div></div></div>
    <div class="footer">Thank you for visiting ${CLINIC_NAME}. Get well soon!</div>`
  return wrapDoc(`Bill ${b.bill_number} - ${p.name}`, body)
}

export function buildBillWhatsAppText(p: Patient, b: BillWithItems): string {
  const lines: string[] = []
  lines.push(`*${CLINIC_NAME}*`)
  lines.push(`Invoice: *${b.bill_number}*  (${formatDate(b.bill_date)})`)
  lines.push(`Patient: ${p.name}`)
  lines.push('')
  b.items.forEach((it, i) => {
    lines.push(`${i + 1}. ${it.description}  ${it.quantity} x ${formatMoney(it.unit_price)} = ${formatMoney(it.quantity * it.unit_price)}`)
  })
  lines.push('')
  lines.push(`*TOTAL: ${formatMoney(billTotal(b))}*`)
  lines.push(`Status: ${b.status.toUpperCase()}`)
  if (b.notes) {
    lines.push('')
    lines.push(`Note: ${b.notes}`)
  }
  lines.push('')
  lines.push('Thank you for visiting us. Get well soon!')
  return lines.join('\n')
}

export function openWhatsApp(text: string, phone?: string | null) {
  const p = sanitizePhone(phone)
  const base = p
    ? `https://wa.me/${p}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`
  window.open(base, '_blank', 'noopener')
}

export function printHtml(html: string) {
  const w = window.open('', '_blank')
  if (!w) return
  w.document.open()
  w.document.write(html)
  w.document.close()
  w.focus()
  setTimeout(() => w.print(), 300)
}
