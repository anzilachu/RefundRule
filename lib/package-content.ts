import { scenarios, type Assessment, type Facts } from './rules'

export const stages = {
  preparing: 'Preparing evidence', submitted: 'Submitted to bank',
  under_review: 'Under bank review', resolved: 'Resolved',
} as const

export type Progress = { checked: string[]; stage: keyof typeof stages; followUp: string; submittedOn: string }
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
  const letter = [
    'Dear disputes team,',
    'Please review the ' + amount + ' ' + facts.network + ' transaction with ' + facts.merchant + ' dated ' + dateLabel(facts.purchaseDate) + '.',
    scenario.label + '. ' + scenario.dateLabel + ' was ' + dateLabel(facts.eventDate) + '.',
    facts.contacted ? 'I contacted the merchant' + (facts.contactDate ? ' on ' + dateLabel(facts.contactDate) : '') + ' about this transaction.' : 'I have not contacted the merchant about this transaction.',
    facts.resolved ? 'I reported that the issue has been resolved. Please advise whether any further action is needed.' : 'The issue remains unresolved. Please review my supporting documents and tell me if you need any additional information.',
    'Please confirm receipt through my secure banking channel and provide a case reference and the next steps.',
    'Yours sincerely,',
  ]
  const guide = [
    'Open your bank’s official app or website and select the posted transaction. You can also call the number printed on your card.',
    'Ask the disputes team how to submit a dispute, which deadline applies and what evidence it needs. You can contact your bank directly for free.',
    'Review the letter, sign it if required, and attach copies of the relevant evidence through the bank’s secure channel. Keep the originals.',
    'Save the bank’s case reference and any response date. Update your case tracker and reply to requests from your bank.',
  ]
  return { scenario, amount, timeline, letter, guide, rule }
}
