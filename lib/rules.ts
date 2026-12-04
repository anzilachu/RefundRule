export const networks = ['Visa', 'Mastercard'] as const
export type Network = typeof networks[number]

export const countryOptions = [
  { id: 'US', label: 'United States' }, { id: 'GB', label: 'United Kingdom' },
  { id: 'CA', label: 'Canada' }, { id: 'AU', label: 'Australia' },
  { id: 'IN', label: 'India' }, { id: 'CN', label: 'Mainland China' },
  { id: 'EEA', label: 'European Economic Area' }, { id: 'Other', label: 'Another country or region' },
]

export type Facts = {
  network: Network
  scenario: string
  country: string
  currency?: string
  amount: number
  merchant: string
  purchaseDate: string
  eventDate: string
  contacted: boolean
  contactDate?: string
  confirmed: boolean
  resolved: boolean
  domestic?: boolean
}

export type Assessment = {
  status: 'potential' | 'action' | 'review'
  title: string
  code: string
  condition: string
  findings: string[]
  evidence: string[]
  deadline: string
  sourceUrl: string
  sourceTitle: string
  verifiedAt: string
}

export const scenarios = [
  {
    id: 'undelivered', label: 'Product never arrived', dateLabel: 'Last delivery date promised by the seller',
    question: 'Did the seller arrange delivery, with neither you nor an authorized recipient receiving the item?',
    evidence: ['Order confirmation with the delivery promise', 'Tracking history and delivery address', 'Messages about the missing delivery'],
    confirmation: 'You report the seller arranged delivery and the item never reached you or an authorized recipient.',
    missing: 'Check who arranged shipping and whether the seller delivered to an authorized recipient.',
  },
  {
    id: 'refund', label: 'Promised refund never arrived', dateLabel: 'Date on the refund receipt or merchant confirmation',
    question: 'Do you have a dated refund receipt from the merchant?',
    evidence: ['Dated credit receipt or written refund confirmation', 'Amount the merchant agreed to refund', 'Redacted statement covering the refund period'],
    confirmation: 'You report having a dated record of the refund owed by the merchant.',
    missing: 'Ask the merchant for a dated credit receipt or written confirmation of the refund.',
  },
  {
    id: 'recurring', label: 'Charged after cancelling a subscription', dateLabel: 'Date you cancelled recurring payments',
    question: 'Did you withdraw permission before this charge and leave the newly billed service unused?',
    evidence: ['Cancellation confirmation and its timestamp', 'Recurring payment terms', 'Statement showing the later charge'],
    confirmation: 'You report withdrawing permission before the disputed recurring charge and leaving the service unused.',
    missing: 'Check when cancellation took effect and what portion of the service remained unused.',
  },
  {
    id: 'hotel', label: 'Hotel booking was not honoured', dateLabel: 'Scheduled check-in date',
    question: 'Did you attend for check-in with a prepaid reservation and receive neither the room nor an agreed replacement?',
    evidence: ['Prepaid reservation and check-in terms', 'Record of attempted check-in', 'Hotel response and any offer of alternative accommodation or voucher'],
    confirmation: 'You report attending for check-in and being refused the prepaid accommodation.',
    missing: 'Ask your bank to distinguish a refused prepaid stay from a no-show charge or a cancelled reservation.',
  },
  {
    id: 'counterfeit', label: 'Counterfeit product received', dateLabel: 'Date you received the item',
    question: 'Has the brand, a qualified independent expert or a public authority identified the item as counterfeit?',
    evidence: ['Independent authentication or official notice', 'Original listing and proof of purchase', 'Photos and a note of who now holds the item'],
    confirmation: 'You report that an independent source identified the product as counterfeit.',
    missing: 'Obtain independent authentication and keep the item and its packaging available.',
  },
  {
    id: 'duplicate', label: 'Charged twice for one purchase', dateLabel: 'Date of the extra posted charge',
    question: 'Do both charges appear as completed debits for the same purchase and amount?',
    evidence: ['Redacted statement showing both completed charges', 'Receipt for the one intended purchase', 'Dates, amounts and merchant names for comparison'],
    confirmation: 'You report two posted debits for a single purchase.',
    missing: 'Verify that both charges have posted and that they relate to one purchase. A pending hold can disappear.',
  },
  {
    id: 'description', label: 'Product significantly different from description', dateLabel: 'Date you received the item',
    question: 'Did you return the item or try to return it after identifying a material mismatch?',
    evidence: ['Listing showing the promised features', 'Photos and description of the actual item', 'Return request, instructions and shipping record'],
    confirmation: 'You report a material mismatch and an attempt to arrange a return.',
    missing: 'Document the material difference and your attempt to arrange a return with the merchant.',
  },
  {
    id: 'cancelled', label: 'Cancelled service with refund outstanding', dateLabel: 'Date you cancelled the service',
    question: 'Did you cancel an unused service under terms that allowed a refund?',
    evidence: ['Terms shown at the time of purchase', 'Dated cancellation request and response', 'Calculation of the refundable, unused amount'],
    confirmation: 'You report cancelling an unused service under refundable terms.',
    missing: 'Compare your cancellation date with the policy disclosed at purchase. Give your bank any evidence of undisclosed terms.',
  },
]

export function questionFor(id: string, network: Network) {
  if (id === 'refund' && network === 'Mastercard') return 'Do you have written confirmation that the merchant owes you a refund?'
  if (id === 'description' && network === 'Mastercard') return 'Did the merchant decline to fix the material mismatch after you offered the item for return or collection?'
  return scenarios.find(s => s.id === id)?.question ?? ''
}

type Timing = {
  anchor: 'transaction' | 'event'
  days: number
  cap?: number
  wait?: number
  note?: string
}

type Rule = {
  network: Network
  scenario: string
  code: string
  condition: string
  sourceTitle: string
  sourceUrl: string
  edition: string
  verifiedAt: string
  timing: Timing
  contactFirst: boolean
  evidence: string[]
  eligibilityQuestion: string
  confirmation: string
  missingCondition: string
}

const visaSource = 'https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf'
const mcSource = 'https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf'
const verifiedAt = '2026-12-04'

type RuleDefinition = [code: string, condition: string, page: number, timing: Timing, contactFirst?: boolean]
const visa: Record<string, RuleDefinition> = {
  undelivered: ['13.1', 'Merchandise or services not received', 752, {anchor: 'event', days: 120, cap: 540}, true],
  hotel: ['13.1', 'Merchandise or services not received', 752, {anchor: 'event', days: 120, cap: 540}, true],
  refund: ['13.6', 'Credit not processed', 784, {anchor: 'event', days: 120, cap: 540, wait: 15}],
  recurring: ['13.2', 'Cancelled recurring transaction', 762, {anchor: 'transaction', days: 120}],
  counterfeit: ['13.4', 'Counterfeit merchandise', 775, {anchor: 'event', days: 120, cap: 540, note: 'A later authentication notice may change the calculation.'}],
  duplicate: ['12.6', 'Duplicate processing', 743, {anchor: 'event', days: 120}],
  description: ['13.3', 'Item differs from its description', 767, {anchor: 'event', days: 120, cap: 540, note: 'The return date, merchant refusal and documented negotiations can change the filing window.'}, true],
  cancelled: ['13.7', 'Cancelled merchandise or services', 787, {anchor: 'transaction', days: 120, note: 'An expected service date can allow a later window. A waiting period can apply after cancellation unless the merchant refuses.'}, true],
}
const mastercard: Record<string, RuleDefinition> = {
  undelivered: ['4853', 'Purchased goods not provided', 150, {anchor: 'event', days: 120}],
  hotel: ['4853', 'Purchased services not provided', 150, {anchor: 'event', days: 120, note: 'A disclosed travel voucher or an intermediary booking may require a different route.'}],
  refund: ['4853', 'Refund not processed', 229, {anchor: 'event', days: 120, wait: 15}],
  recurring: ['4853', 'Recurring charge after cancellation', 261, {anchor: 'transaction', days: 120}],
  counterfeit: ['4853', 'Counterfeit goods', 245, {anchor: 'transaction', days: 120, note: 'If delivery was delayed, the date you received the item may allow more time.'}],
  duplicate: ['4834', 'Duplicate processing', 598, {anchor: 'event', days: 90}],
  description: ['4853', 'Goods materially different from the listing', 133, {anchor: 'event', days: 120, wait: 15}, true],
  cancelled: ['4853', 'Refund not processed after cancellation', 229, {anchor: 'event', days: 120, wait: 15}, true],
}

export const ruleCatalog: Rule[] = networks.flatMap(network => scenarios.map(s => {
  const [code, condition, page, timing, contactFirst = false] = (network === 'Visa' ? visa : mastercard)[s.id]
  const isVisa = network === 'Visa'
  const edition = isVisa ? '2026-10-24' : '2025-05-13'
  return {
    network, scenario: s.id, code, condition, timing, contactFirst, verifiedAt, edition,
    sourceTitle: (isVisa ? 'Visa Core Rules' : 'Mastercard Chargeback Guide, Merchant Edition') + ' · ' + edition + ' · p. ' + page,
    sourceUrl: (isVisa ? visaSource : mcSource) + '#page=' + page,
    eligibilityQuestion: questionFor(s.id, network), confirmation: s.confirmation, missingCondition: s.missing,
    evidence: ['Proof of the disputed card payment', ...s.evidence],
  }
}))

function isDate(input: unknown): input is string {
  if (typeof input !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(input)) return false
  const date = new Date(input + 'T00:00:00Z')
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === input
}

export const currencies = 'AED ARS AUD BDT BGN BHD BRL CAD CHF CLP CNY COP CRC CZK DKK EGP EUR GBP GHS HKD HUF IDR ILS INR ISK JOD JPY KES KRW KWD LKR MAD MXN MYR NGN NOK NPR NZD OMR PEN PHP PKR PLN QAR RON RSD RUB SAR SEK SGD THB TRY TWD UAH USD VND XAF XOF ZAR'.split(' ')

export function currencyPrecision(code: string) {
  return new Intl.NumberFormat('en', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2
}

export function validateFacts(value: unknown, now = new Date()): Facts {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Enter the details of your purchase.')
  const v = value as Record<string, unknown>
  const today = now.toISOString().slice(0, 10)
  if (v.network !== 'Visa' && v.network !== 'Mastercard') throw new Error('Choose your payment network.')
  if (typeof v.scenario !== 'string' || !scenarios.some(s => s.id === v.scenario)) throw new Error('Choose what happened.')
  if (typeof v.country !== 'string' || !countryOptions.some(c => c.id === v.country)) throw new Error('Choose where your card was issued.')
  const currency = v.currency === undefined ? 'USD' : v.currency
  if (typeof currency !== 'string' || !currencies.includes(currency)) throw new Error('Choose a supported currency.')
  const precision = currencyPrecision(currency)
  if (typeof v.amount !== 'number' || !Number.isFinite(v.amount) || v.amount <= 0 || v.amount >= 1_000_000_000 || Number(v.amount.toFixed(precision)) !== v.amount) {
    throw new Error('Enter a positive ' + currency + ' amount with up to ' + precision + ' decimal places.')
  }
  if (typeof v.merchant !== 'string' || !v.merchant.trim() || v.merchant.trim().length > 120 || /[\u0000-\u001f\u007f]/.test(v.merchant)) throw new Error('Enter the merchant name, up to 120 characters.')
  if (!isDate(v.purchaseDate) || v.purchaseDate > today) throw new Error('Enter a valid transaction date on or before today.')
  if (!isDate(v.eventDate)) throw new Error('Enter a valid date for the selected situation.')
  if (v.scenario !== 'recurring' && v.eventDate < v.purchaseDate) throw new Error('The event date cannot come before the transaction.')
  if (v.scenario !== 'undelivered' && v.scenario !== 'hotel' && v.eventDate > today) throw new Error('The event date cannot be in the future.')
  if (typeof v.confirmed !== 'boolean' || typeof v.contacted !== 'boolean' || typeof v.resolved !== 'boolean') throw new Error('Answer each question about your case.')
  if (v.contacted && (!isDate(v.contactDate) || v.contactDate > today)) throw new Error('Enter a valid merchant contact date on or before today.')
  if (v.domestic !== undefined && typeof v.domestic !== 'boolean') throw new Error('Check the merchant location answer.')
  return {
    network: v.network, scenario: v.scenario, country: v.country, ...(v.currency !== undefined && { currency }), amount: v.amount, merchant: v.merchant.trim(),
    purchaseDate: v.purchaseDate, eventDate: v.eventDate, contacted: v.contacted,
    ...(v.contacted ? { contactDate: v.contactDate as string } : {}), confirmed: v.confirmed, resolved: v.resolved,
    ...(v.country === 'CN' && v.domestic !== undefined ? { domestic: v.domestic } : {}),
  }
}

function plusDays(date: string, days: number) {
  const result = new Date(date + 'T00:00:00Z')
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}

export function assess(facts: Facts, now = new Date(), catalog = ruleCatalog): Assessment {
  const rule = catalog.find(r => r.network === facts.network && r.scenario === facts.scenario)
  if (!rule) throw new Error('The selected rule is unavailable.')
  const today = now.toISOString().slice(0, 10)
  const isMC = facts.network === 'Mastercard'
  const chinaDomestic = isMC && facts.country === 'CN' && facts.domestic === true
  const { timing } = rule
  const days = chinaDomestic ? 90 : timing.days
  const anchor = timing.anchor === 'event' ? facts.eventDate : facts.purchaseDate
  let estimate = plusDays(anchor, days)
  if (timing.cap) {
    const cap = plusDays(facts.purchaseDate, timing.cap)
    if (cap < estimate) estimate = cap
  }

  const findings: string[] = []
  let status: Assessment['status'] = 'potential'
  let title = 'Potentially eligible dispute'
  let deadline = 'Estimated network filing date: ' + estimate + ', using the dates you entered. Your bank can require earlier notice and will confirm the processing dates. Contact it promptly.'
  if (timing.note) deadline += ' ' + timing.note
  if (facts.country === 'Other' || (isMC && facts.country === 'CN' && facts.domestic === undefined)) {
    status = 'review'
    findings.push('Your issuer should confirm the regional rules before you rely on this assessment.')
    deadline = 'Ask your issuing bank now for the deadline that applies to your merchant location and processing route.'
  } else if (today > estimate) {
    status = 'review'
    findings.push('The estimated network filing date has passed. Ask your issuer promptly about exceptions and other options.')
  }

  if (facts.purchaseDate < rule.edition) {
    findings.push('The cited edition was published after your transaction. Ask your issuer to confirm the provisions effective for your case.')
  }
  if (isMC) findings.push('The reference code is for Mastercard dual-message processing. Your issuer can identify the actual route.')
  if (facts.country === 'GB' && isMC && ['refund','cancelled'].includes(facts.scenario)) {
    status = 'review'
    findings.push('UK domestic refund disputes have additional issuer rules. Ask whether the transaction was processed domestically.')
  }
  if (['GB','EEA'].includes(facts.country) && facts.scenario === 'hotel') {
    status = 'review'
    findings.push('Ask your bank about travel bonding or insurance if the booking provider became insolvent.')
  }
  if (facts.confirmed) {
    findings.push(rule.confirmation)
  } else {
    if (status === 'potential') status = 'action'
    findings.push(rule.missingCondition)
  }
  if (facts.contacted) findings.push('You report contacting the merchant on ' + facts.contactDate + '. Keep a copy of the exchange.')
  else if (rule.contactFirst) {
    if (status === 'potential') status = 'action'
    findings.push('Attempt to resolve this with the merchant and record the date and response. Tell your bank if contact is impossible.')
  } else {
    findings.push('You have not reported a merchant contact. Your bank can advise whether an attempt is needed for this route.')
  }

  if (['undelivered','hotel'].includes(facts.scenario) && facts.eventDate >= today) {
    if (status === 'potential') status = 'action'
    findings.push('The agreed delivery or service date has not yet passed. If the seller has already refused performance, tell your issuer now.')
  }
  if (facts.scenario === 'recurring' && facts.eventDate >= facts.purchaseDate) {
    status = 'review'
    findings.push('The dates do not establish that cancellation took effect before the charge. Provide timestamps to your bank.')
  }
  const wait = chinaDomestic && facts.scenario === 'duplicate' ? 5 : timing.wait
  if (wait && today < plusDays(anchor, wait)) {
    if (status === 'potential') status = 'action'
    findings.push('A standard ' + wait + '-day issuer waiting period may run until ' + plusDays(anchor, wait) + '. You can notify your bank today.')
  }
  if (status === 'review') title = 'Your bank should review these details'
  if (status === 'action') title = 'One more step before you prepare a dispute'
  if (facts.resolved) {
    status = 'review'
    title = 'You reported a full resolution'
    findings.unshift('There is no outstanding amount to recover on the facts you entered.')
  }
  const evidence = [...rule.evidence]
  if (facts.contacted) evidence.push('Dated merchant correspondence about the dispute')
  return {status, title, code: rule.code, condition: rule.condition, findings, evidence,
    deadline, sourceUrl: rule.sourceUrl, sourceTitle: rule.sourceTitle, verifiedAt: rule.verifiedAt}
}
