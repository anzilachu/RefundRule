import { scenarios, type Assessment, type Facts } from './rules'

export const stages = {
  preparing: 'Preparing evidence', submitted: 'Submitted to bank',
  under_review: 'Under bank review', resolved: 'Resolved',
} as const

export type Progress = { checked: string[]; stage: keyof typeof stages; followUp: string; submittedOn: string; letterDraft?: string }
export type CaseRecord = { id: string; paid: boolean; answers: Facts; assessment: Assessment; progress: Progress }

export function dateLabel(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(value + 'T12:00:00Z'))
}
export function amountLabel(value: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'code' }).format(value)
}

export function packageContent(record: CaseRecord) {
  const { answers: facts, assessment: rule, progress } = record
  const scenario = scenarios.find(item => item.id === facts.scenario)!
  const amount = amountLabel(facts.amount, facts.currency)
  const timeline = [
    { date: facts.purchaseDate, label: 'Purchase at ' + facts.merchant },
    { date: facts.eventDate, label: scenario.dateLabel },
    ...(facts.contacted && facts.contactDate ? [{ date: facts.contactDate, label: 'Contacted merchant' }] : []),
    ...(progress.submittedOn ? [{ date: progress.submittedOn, label: 'Submitted to bank' }] : []),
    ...(progress.followUp ? [{ date: progress.followUp, label: 'Planned follow-up' }] : []),
  ].filter(item => item.date).sort((a, b) => a.date.localeCompare(b.date))
  const generatedLetter = [
    'Dear disputes team,',
    'Please review the ' + amount + ' ' + facts.network + ' transaction with ' + facts.merchant + ' dated ' + dateLabel(facts.purchaseDate) + '.',
    scenario.label + '. ' + scenario.dateLabel + ' was ' + dateLabel(facts.eventDate) + '.',
    facts.contacted ? 'I contacted the merchant' + (facts.contactDate ? ' on ' + dateLabel(facts.contactDate) : '') + ' about this transaction.' : 'I have not contacted the merchant about this transaction.',
    facts.resolved ? 'I reported that the issue has been resolved. Please advise whether any further action is needed.' : 'The issue remains unresolved. Please review my supporting documents and tell me if you need any additional information.',
    'Please confirm receipt through my secure banking channel and provide a case reference and the next steps.',
    'Yours sincerely,',
  ]
  const letter = progress.letterDraft?.trim() ? progress.letterDraft.split(/\n+/).map(line => line.trim()).filter(Boolean) : generatedLetter
  const guide = [
    'Open your bank’s official app or website and select the posted transaction. You can also call the number printed on your card.',
    'Ask the disputes team how to submit a dispute, which deadline applies and what evidence it needs. You can contact your bank directly for free.',
    'Review the letter, sign it if required, and attach copies of the relevant evidence through the bank’s secure channel. Keep the originals.',
    'Save the bank’s case reference and any response date. Update your case tracker and reply to requests from your bank.',
  ]
  const evidencePreparation = rule.evidence.map(item => ({
    item,
    instruction: item.toLowerCase().includes('statement')
      ? 'Download a transaction view from your bank, redact unrelated transactions and keep the date, amount and merchant visible.'
      : item.toLowerCase().includes('correspondence') || item.toLowerCase().includes('message')
        ? 'Export the complete conversation with dates and sender details. Keep the merchant response, not only screenshots of selected lines.'
        : item.toLowerCase().includes('photo') || item.toLowerCase().includes('video')
          ? 'Capture clear, dated images that show the issue. Keep the original files and add a short note explaining what each image proves.'
          : 'Keep the original receipt, confirmation or record. Make sure the merchant, date, amount and the promised product or service are visible.',
  }))
  const readiness = [
    ...rule.evidence.filter(item => !progress.checked.includes(item)).map(item => 'Still needed: ' + item),
    ...(!facts.contacted ? ['Merchant contact is not recorded; ask your bank whether an attempt is required for this route.'] : []),
    ...(!progress.letterDraft?.trim() ? ['Personalize the letter with your name, contact details and any facts your bank should know.'] : []),
    ...(!progress.submittedOn ? ['Record the date you submit the package so follow-up timing is clear.'] : []),
  ]
  const templates = {
    merchantFollowUp: `Subject: Request to resolve my ${facts.merchant} transaction\n\nI am requesting a written response about the ${amount} ${facts.network} transaction dated ${dateLabel(facts.purchaseDate)}. Please confirm how you will resolve the issue and provide any return or refund instructions.\n\nPlease reply in writing so I can keep a complete record.`,
    bankInformation: `Subject: Additional information for dispute case\n\nHello,\n\nRegarding my ${amount} ${facts.network} transaction with ${facts.merchant}, I am providing the requested information and supporting documents. Please confirm whether anything else is required and note this material on my dispute file.\n\nThank you.`,
    reconsideration: `Subject: Request to review dispute decision\n\nHello,\n\nI would like to request a review of the decision on my ${amount} ${facts.network} dispute with ${facts.merchant}. I have attached the additional records identified below and explained how they address the reason given for the decision. Please confirm the review process and any applicable deadline.\n\nThank you.`,
  }
  const responseGuide = [
    'Reply through your bank’s official secure channel and quote its case reference in every message.',
    'Answer each question directly, attach only relevant records, and keep a copy of everything submitted.',
    'If the bank asks for a deadline, merchant response or return proof, use the timeline and evidence checklist to locate it.',
    'If the dispute is rejected, ask for the reason in writing, the review or appeal deadline, and which missing evidence would change the decision. RefundRule cannot guarantee reversal.',
  ]
  return { scenario, amount, timeline, letter, generatedLetter, guide, evidencePreparation, readiness, templates, responseGuide, rule }
}
