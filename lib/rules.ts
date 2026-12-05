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
  packageEligible?: boolean
  immediateAction?: string
}

export const scenarios = [
  {
    id: 'undelivered', category: 'Products & digital purchases', label: 'Product, digital purchase, or service never arrived', dateLabel: 'Last delivery date promised by the seller',
    question: 'Did the seller arrange delivery, with neither you nor an authorized recipient receiving the item?',
    evidence: ['Order confirmation with the delivery promise', 'Tracking history and delivery address', 'Messages about the missing delivery'],
    confirmation: 'You report the seller arranged delivery and the item never reached you or an authorized recipient.',
    missing: 'Check who arranged shipping and whether the seller delivered to an authorized recipient.',
  },
  {
    id: 'refund', category: 'Services & subscriptions', label: 'Promised refund never arrived', dateLabel: 'Date on the refund receipt or merchant confirmation',
    question: 'Do you have a dated refund receipt from the merchant?',
    evidence: ['Dated credit receipt or written refund confirmation', 'Amount the merchant agreed to refund', 'Redacted statement covering the refund period'],
    confirmation: 'You report having a dated record of the refund owed by the merchant.',
    missing: 'Ask the merchant for a dated credit receipt or written confirmation of the refund.',
  },
  {
    id: 'recurring', category: 'Services & subscriptions', label: 'Charged after cancelling a subscription', dateLabel: 'Date you cancelled recurring payments',
    question: 'Did you withdraw permission before this charge and leave the newly billed service unused?',
    evidence: ['Cancellation confirmation and its timestamp', 'Recurring payment terms', 'Statement showing the later charge'],
    confirmation: 'You report withdrawing permission before the disputed recurring charge and leaving the service unused.',
    missing: 'Check when cancellation took effect and what portion of the service remained unused.',
  },
  {
    id: 'hotel', category: 'Travel & bookings', label: 'Hotel, travel, or booking was not honoured', dateLabel: 'Scheduled check-in date',
    question: 'Did you attend for check-in with a prepaid reservation and receive neither the room nor an agreed replacement?',
    evidence: ['Prepaid reservation and check-in terms', 'Record of attempted check-in', 'Hotel response and any offer of alternative accommodation or voucher'],
    confirmation: 'You report attending for check-in and being refused the prepaid accommodation.',
    missing: 'Ask your bank to distinguish a refused prepaid stay from a no-show charge or a cancelled reservation.',
  },
  {
    id: 'counterfeit', category: 'Products & digital purchases', label: 'Counterfeit product received', dateLabel: 'Date you received the item',
    question: 'Has the brand, a qualified independent expert or a public authority identified the item as counterfeit?',
    evidence: ['Independent authentication or official notice', 'Original listing and proof of purchase', 'Photos and a note of who now holds the item'],
    confirmation: 'You report that an independent source identified the product as counterfeit.',
    missing: 'Obtain independent authentication and keep the item and its packaging available.',
  },
  {
    id: 'duplicate', category: 'Payments & billing', label: 'Charged twice for one purchase', dateLabel: 'Date of the extra posted charge',
    question: 'Do both charges appear as completed debits for the same purchase and amount?',
    evidence: ['Redacted statement showing both completed charges', 'Receipt for the one intended purchase', 'Dates, amounts and merchant names for comparison'],
    confirmation: 'You report two posted debits for a single purchase.',
    missing: 'Verify that both charges have posted and that they relate to one purchase. A pending hold can disappear.',
  },
  {
    id: 'description', category: 'Products & digital purchases', label: 'Product or digital purchase differs from its description', dateLabel: 'Date you received the item',
    question: 'Did you return the item or try to return it after identifying a material mismatch?',
    evidence: ['Listing showing the promised features', 'Photos and description of the actual item', 'Return request, instructions and shipping record'],
    confirmation: 'You report a material mismatch and an attempt to arrange a return.',
    missing: 'Document the material difference and your attempt to arrange a return with the merchant.',
  },
  {
    id: 'cancelled', category: 'Services & subscriptions', label: 'Cancelled service with refund outstanding', dateLabel: 'Date you cancelled the service',
    question: 'Did you cancel an unused service under terms that allowed a refund?',
    evidence: ['Terms shown at the time of purchase', 'Dated cancellation request and response', 'Calculation of the refundable, unused amount'],
    confirmation: 'You report cancelling an unused service under refundable terms.',
    missing: 'Compare your cancellation date with the policy disclosed at purchase. Give your bank any evidence of undisclosed terms.',
  },
  {
    id: 'damaged', category: 'Products & digital purchases', label: 'Product arrived damaged or defective', dateLabel: 'Date you received the item',
    question: 'Did you give the merchant a chance to repair, replace, or refund the damaged or defective item?',
    evidence: ['Photos or video showing the damage or defect', 'Original listing, receipt, and warranty terms', 'Return, repair, replacement, or refund request and response'],
    confirmation: 'You report that the product was damaged or defective and that you gave the merchant an opportunity to resolve it.',
    missing: 'Document the defect and ask the merchant to repair, replace, or refund the item before contacting your bank.',
  },
  {
    id: 'incorrect_amount', category: 'Payments & billing', label: 'The transaction amount was wrong', dateLabel: 'Date the incorrect charge posted',
    question: 'Does your receipt, agreed price, or written merchant confirmation show a different amount from the posted transaction?',
    evidence: ['Receipt, invoice, or agreed price', 'Redacted statement showing the posted amount', 'Merchant correspondence about the difference or any correction'],
    confirmation: 'You report that the posted transaction amount differs from the receipt, agreed price, or documented correction.',
    missing: 'Compare the posted amount with the receipt and ask the merchant to correct the difference.',
  },
  {
    id: 'misleading', category: 'Products & services', label: 'Seller was fraudulent or misleading', dateLabel: 'Date you received the product or service',
    question: 'Does the product or service materially differ from the description or promise made at the time of purchase?',
    evidence: ['Original listing, advertisement, or written promise', 'Photos or records showing what was actually supplied', 'Merchant correspondence and return or cancellation attempt'],
    confirmation: 'You report a material mismatch between the seller’s description or promise and what was supplied.',
    missing: 'Save the original promise, document the difference, and give the seller a chance to resolve it.',
  },
  {
    id: 'unauthorized', category: 'Payments & fraud', label: 'I do not recognize or authorize this transaction', dateLabel: 'Date the unauthorized transaction posted',
    question: 'Do you confirm that you did not make or authorize this transaction and did not receive the purchase?',
    evidence: ['Statement showing the unauthorized transaction', 'Your report to the card issuer or bank', 'Any fraud alert, card-block confirmation, or police report reference'],
    confirmation: 'You report that you did not make or authorize the transaction.',
    missing: 'Call the number on the back of your card immediately and report the transaction as fraud.',
  },
  {
    id: 'business_closed', category: 'Products & services', label: 'The business closed before delivery or service', dateLabel: 'Date delivery or service should have occurred',
    question: 'Did the business close or stop operating before providing the paid product or service?',
    evidence: ['Order confirmation and promised delivery or service date', 'Proof the business closed or stopped responding', 'Messages, refund request, and any insolvency or closure notice'],
    confirmation: 'You report that the business closed or stopped operating before providing what you paid for.',
    missing: 'Document the closure and contact the merchant or its liquidator if any channel remains available.',
  },
  {
    id: 'paid_other_method', category: 'Payments & billing', label: 'I paid for the same purchase another way', dateLabel: 'Date of the duplicate card charge',
    question: 'Was the purchase already paid by cash, bank transfer, another card, or another payment method?',
    evidence: ['Card statement showing the disputed charge', 'Receipt or record of the other payment method', 'Merchant receipt and correspondence confirming one purchase'],
    confirmation: 'You report that the same purchase was paid through another method and also charged to this card.',
    missing: 'Collect proof of the other payment and verify that the card transaction fully posted.',
  },
  {
    id: 'other', category: 'Other', label: 'My problem is not listed', dateLabel: 'Date the problem occurred',
    question: 'Do you have a written description of what happened and the amount you are asking your bank to review?',
    evidence: ['Proof of the card payment', 'A short timeline of what happened', 'Merchant correspondence and any supporting records'],
    confirmation: 'You have a written description and supporting records for a situation that needs issuer review.',
    missing: 'Write down the timeline and ask your bank which dispute or card-protection route applies.',
  },
]

export function questionFor(id: string, network: Network) {
  if (id === 'refund' && network === 'Mastercard') return 'Do you have written confirmation that the merchant owes you a refund?'
  if (id === 'description' && network === 'Mastercard') return 'Did the merchant decline to fix the material mismatch after you offered the item for return or collection?'
  if (id === 'damaged' && network === 'Mastercard') return 'Did you offer the merchant a chance to repair, replace, or refund the damaged or defective item?'
  if (id === 'unauthorized') return 'Do you confirm that you did not make or authorize this transaction?'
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

const visaSource = 'https://usa.visa.com/content/dam/VCOM/download/about-visa/visa-rules-public.pdf'
const mcSource = 'https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf'
const verifiedAt = '2026-12-05'

type RuleDefinition = [code: string, condition: string, page: number, timing: Timing, contactFirst?: boolean]
const visa: Record<string, RuleDefinition> = {
  undelivered: ['13.1', 'Merchandise or services not received', 752, {anchor: 'event', days: 120, cap: 540}, true],
  hotel: ['13.1', 'Merchandise or services not received', 752, {anchor: 'event', days: 120, cap: 540}, true],
  refund: ['13.6', 'Credit not processed', 784, {anchor: 'event', days: 120, cap: 540, wait: 15}],
  recurring: ['13.2', 'Cancelled recurring transaction', 762, {anchor: 'transaction', days: 120}],
  counterfeit: ['13.4', 'Counterfeit merchandise', 775, {anchor: 'event', days: 120, cap: 540, note: 'A later authentication notice may change the calculation.'}],
  duplicate: ['12.6', 'Duplicate processing', 743, {anchor: 'event', days: 120}],
  description: ['13.3', 'Item differs from its description', 758, {anchor: 'event', days: 120, cap: 540, note: 'The return date, merchant refusal and documented negotiations can change the filing window.'}, true],
  cancelled: ['13.7', 'Cancelled merchandise or services', 787, {anchor: 'transaction', days: 120, note: 'An expected service date can allow a later window. A waiting period can apply after cancellation unless the merchant refuses.'}, true],
  damaged: ['13.3', 'Not as described or defective merchandise/services', 758, {anchor: 'event', days: 120, cap: 540}, true],
  incorrect_amount: ['12.5', 'Incorrect amount', 735, {anchor: 'transaction', days: 120}],
  misleading: ['REVIEW', 'Issuer review required — identify the underlying issue', 1, {anchor: 'transaction', days: 0}],
  unauthorized: ['10.4', 'Other fraud — card-absent environment', 676, {anchor: 'transaction', days: 120}],
  business_closed: ['13.1', 'Merchandise or services not received', 752, {anchor: 'event', days: 120, cap: 540}],
  paid_other_method: ['12.6', 'Duplicate processing/paid by other means', 735, {anchor: 'event', days: 120}],
  other: ['REVIEW', 'Issuer review required', 1, {anchor: 'transaction', days: 0}],
}
const mastercard: Record<string, RuleDefinition> = {
  undelivered: ['4853', 'Purchased goods not provided', 150, {anchor: 'event', days: 120}],
  hotel: ['4853', 'Purchased services not provided', 150, {anchor: 'event', days: 120, note: 'A disclosed travel voucher or an intermediary booking may require a different route.'}],
  refund: ['4853', 'Refund not processed', 229, {anchor: 'event', days: 120, wait: 15}],
  recurring: ['4853', 'Recurring charge after cancellation', 261, {anchor: 'transaction', days: 120}],
  counterfeit: ['4853', 'Counterfeit goods', 245, {anchor: 'transaction', days: 120, note: 'If delivery was delayed, the date you received the item may allow more time.'}],
  duplicate: ['4834', 'Duplicate processing', 597, {anchor: 'event', days: 90}],
  description: ['4853', 'Goods materially different from the listing', 133, {anchor: 'event', days: 120, wait: 15}, true],
  cancelled: ['4853', 'Refund not processed after cancellation', 229, {anchor: 'event', days: 120, wait: 15}, true],
  damaged: ['4853', 'Goods or services were not as described or defective', 133, {anchor: 'event', days: 120}, true],
  incorrect_amount: ['4834', 'Transaction amount differs', 607, {anchor: 'transaction', days: 120}],
  misleading: ['REVIEW', 'Issuer review required — identify the underlying issue', 1, {anchor: 'transaction', days: 0}],
  unauthorized: ['4837', 'No cardholder authorization', 418, {anchor: 'transaction', days: 120}],
  business_closed: ['4853', 'Goods or services not provided', 150, {anchor: 'event', days: 120, wait: 5, note: 'If the merchant is confirmed closed, your issuer may permit an immediate filing; it will confirm the applicable route.'}],
  paid_other_method: ['4834', 'Duplicate processing', 597, {anchor: 'event', days: 120}],
  other: ['REVIEW', 'Issuer review required', 1, {anchor: 'transaction', days: 0}],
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
  const packageEligible = !['unauthorized', 'other', 'misleading'].includes(facts.scenario)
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
  if (facts.scenario === 'unauthorized') {
    status = 'action'
    title = 'Report this transaction to your bank now'
    findings.push('Do not wait for a merchant response. Call the number on the back of your card and report an unauthorized transaction immediately.')
    findings.push('Ask your bank whether it should block or replace the card and whether any additional fraud report is required.')
  }
  if (facts.scenario === 'other') {
    status = 'review'
    title = 'Your bank should review this situation'
    findings.push('The situation is outside the scenarios covered by this assessment. Give your issuer the timeline and supporting records so it can identify the correct route.')
  }
  if (facts.scenario === 'misleading') {
    status = 'review'
    title = 'Choose the dispute route with your bank'
    findings.push('“Fraudulent or misleading” is not one universal network condition. Your issuer must distinguish non-delivery, counterfeit goods, defective merchandise, misrepresentation, or an unauthorized payment.')
    findings.push('The free assessment remains available, but a paid package is not offered until the underlying issue is identified.')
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
    deadline, sourceUrl: rule.sourceUrl, sourceTitle: rule.sourceTitle, verifiedAt: rule.verifiedAt,
    packageEligible, immediateAction: facts.scenario === 'unauthorized' ? 'Contact your bank’s fraud team using the number on the back of your card. This is free and time-sensitive.' : undefined}
}
