import { jsPDF } from 'jspdf'
import { dateLabel, packageContent, stages, type CaseRecord } from './package-content'

export function buildPackagePdf(record: CaseRecord, sample = false) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const content = packageContent(record)
  const left = 48
  const width = doc.internal.pageSize.getWidth() - left * 2
  const bottom = doc.internal.pageSize.getHeight() - 65
  let y = 0
  doc.setProperties({ title: 'RefundRule dispute package', subject: content.scenario.label, author: 'RefundRule' })
  function header() {
    doc.setFillColor(53, 86, 216).circle(left + 5, 36, 7, 'F')
    doc.setFillColor(203, 222, 92).circle(left + 13, 36, 7, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(27, 37, 56)
    doc.text('RefundRule', left + 27, 40)
    doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(85, 94, 104)
    doc.text(sample ? 'SAMPLE  /  FICTIONAL PURCHASE' : 'CASE ' + record.id.slice(0, 8).toUpperCase(), left + width, 39, { align: 'right' })
    doc.setDrawColor(210, 213, 214).line(left, 55, left + width, 55)
    y = 85
  }
  function nextPage() { doc.addPage(); header() }
  function room(height: number) { if (y + height > bottom) nextPage() }
  function text(value: string, size = 11, bold = false, gap = 8) {
    const leading = size * 1.48
    if (/[^\u0020-\u007e\u00a0-\u00ff\u2010-\u201f\u2022\u2026]/u.test(value) && typeof document !== 'undefined') {
      // The standard PDF font covers Western text. Use the device's fallback fonts for other scripts.
      const canvas = document.createElement('canvas')
      const scale = 3
      const context = canvas.getContext('2d')
      if (context) {
        const font = (bold ? 'bold ' : '') + size * scale + 'px Arial, sans-serif'
        context.font = font
        let line = ''
        const flush = () => {
          if (!line) return
          room(leading)
          canvas.width = Math.ceil(width * scale)
          canvas.height = Math.ceil(leading * scale)
          context.font = font
          context.fillStyle = '#1b2538'
          context.fillText(line.trimEnd(), 0, size * scale)
          doc.addImage(canvas, 'PNG', left, y - size, width, leading)
          y += leading; line = ''
        }
        for (const word of value.split(/(\s+)/u)) {
          if (line && context.measureText(line + word).width > width * scale) flush()
          for (const char of word) {
            if (line && context.measureText(line + char).width > width * scale) flush()
            if (line || char.trim()) line += char
          }
        }
        flush(); y += gap; return
      }
    }
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size)
    const lines = doc.splitTextToSize(value.replace(/[\u2010-\u2011]/g, '-'), width) as string[]
    for (const line of lines) {
      room(leading)
      doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(27, 37, 56)
      doc.text(line, left, y); y += leading
    }
    y += gap
  }
  function heading(value: string) { room(55); text(value, 15, true, 3) }
  function sectionTitle(label: string, title: string) {
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(53, 86, 216)
    doc.text(label, left, y)
    y += 31
    text(title, 27, true, 8)
  }
  header()
  sectionTitle('FOR THE ISSUING BANK', 'Transaction dispute letter')
  text(record.answers.network + '   /   ' + content.amount + '   /   ' + dateLabel(record.answers.purchaseDate), 12, true, 4)
  text(record.answers.merchant, 12, false, 10)
  doc.setDrawColor(210, 213, 214).line(left, y, left + width, y)
  y += 26
  for (const paragraph of content.letter) text(paragraph, 12, false, 10)
  room(45)
  doc.setDrawColor(145, 151, 160).line(left, y + 14, left + 228, y + 14)
  doc.setFontSize(9).setTextColor(85, 94, 104).text('Cardholder name and signature', left, y + 30)
  const letterPages = doc.getNumberOfPages()
  nextPage()
  sectionTitle('FOR YOUR RECORDS', 'Case preparation guide')
  text('Send the bank letter and the supporting records requested by your issuer. Keep these preparation pages for reference.', 11, false, 12)
  heading('Evidence checklist')
  for (const item of content.rule.evidence) text((record.progress.checked.includes(item) ? '[x]  ' : '[ ]  ') + item, 10, false, 4)
  heading('Case timeline')
  for (const item of content.timeline) text(dateLabel(item.date) + '  /  ' + item.label, 10, false, 4)
  text('Current stage: ' + stages[record.progress.stage], 10)
  nextPage()
  sectionTitle('FOR YOUR RECORDS', 'Rule and submission guide')
  heading('Applicable network condition')
  text(record.answers.network + '  /  ' + content.rule.code + '  /  ' + content.rule.condition, 12, true)
  for (const finding of content.rule.findings) text(finding, 10, false, 4)
  text(content.rule.deadline, 10)
  text(content.rule.sourceTitle, 10)
  room(38)
  doc.setTextColor(53, 86, 216).setFont('helvetica', 'normal').setFontSize(10)
  doc.textWithLink('Read the official network rules', left, y, { url: content.rule.sourceUrl })
  y += 32
  heading('Submitting through your bank')
  content.guide.forEach((step, index) => text(index + 1 + '.  ' + step, 10, false, 5))
  text('Your issuing bank determines eligibility, deadlines and the outcome.', 10)
  nextPage()
  sectionTitle('FOR YOUR RECORDS', 'Readiness and response tools')
  heading('Readiness check')
  if (content.readiness.length) content.readiness.forEach(item => text('•  ' + item, 10, false, 5))
  else text('Your current case information is ready for final review.', 10)
  heading('Evidence preparation')
  content.evidencePreparation.forEach(item => {
    text(item.item, 10, true, 2)
    text(item.instruction, 10, false, 5)
  })
  heading('Follow-up templates')
  Object.values(content.templates).forEach(template => text(template, 10, false, 9))
  heading('Responding to bank requests or rejection')
  content.responseGuide.forEach((step, index) => text(index + 1 + '.  ' + step, 10, false, 5))
  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page)
    doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(85, 94, 104)
    doc.text(page <= letterPages ? 'Bank submission letter' : 'Private preparation guide', left, bottom + 28)
    doc.text(page + ' / ' + pages, left + width, bottom + 28, { align: 'right' })
  }
  return doc
}
