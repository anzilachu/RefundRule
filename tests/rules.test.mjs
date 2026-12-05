import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { assess, countryOptions, networks, ruleCatalog, scenarios, validateFacts } from '../lib/rules.ts'

const now = new Date('2026-12-04T11:00:00Z')
const facts = { network: 'Visa', scenario: 'undelivered', country: 'US', amount: 350, merchant: 'Example Shop',
  purchaseDate: '2026-10-08', eventDate: '2026-10-12', contacted: true, contactDate: '2026-10-15',
  confirmed: true, resolved: false }
const evaluate = (changes = {}, clock = now) => assess(validateFacts({ ...facts, ...changes }, clock), clock)

test('every scenario has a uniquely keyed rule, official reference, and specific evidence', () => {
  assert.equal(ruleCatalog.length, networks.length * scenarios.length)
  for (const network of networks) for (const { id: scenario } of scenarios) {
    const result = evaluate({ network, scenario, eventDate: scenario === 'recurring' ? '2026-10-01' : facts.eventDate })
    if (scenario === 'unauthorized') assert.equal(result.status, 'action', network + ' ' + scenario)
    else if (scenario === 'other' || scenario === 'misleading') assert.equal(result.status, 'review', network + ' ' + scenario)
    else assert.equal(result.status, 'potential', network + ' ' + scenario)
    assert.match(result.sourceUrl, /^https:\/\/(usa\.visa\.com|www\.mastercard\.com)\/.+#page=\d+$/)
    assert.ok(result.evidence.length >= 4)
  }
})

test('the SQL seed contains exactly the same versioned rules as the bundled engine', () => {
const sql = readFileSync(new URL('../supabase/migrations/202612050002_rules_corrections.sql', import.meta.url), 'utf8')
  assert.deepEqual(JSON.parse(sql.split('$catalog$')[1]), ruleCatalog)
})

test('unauthorized transactions stay on the free fraud-reporting path', () => {
  const result = evaluate({ scenario: 'unauthorized' })
  assert.equal(result.packageEligible, false)
  assert.equal(result.status, 'action')
  assert.match(result.immediateAction, /fraud team/i)
  assert.match(result.findings.join(' '), /immediately/i)
})

test('new dispute scenarios map to distinct network conditions', () => {
  assert.equal(evaluate({ scenario: 'damaged' }).code, '13.3')
  assert.equal(evaluate({ scenario: 'incorrect_amount' }).code, '12.5')
  assert.equal(evaluate({ scenario: 'paid_other_method' }).code, '12.6')
  assert.equal(evaluate({ network: 'Mastercard', scenario: 'damaged' }).code, '4853')
  assert.equal(evaluate({ network: 'Mastercard', scenario: 'unauthorized' }).code, '4837')
  assert.equal(evaluate({ network: 'Mastercard', scenario: 'incorrect_amount' }).code, '4834')
  assert.equal(evaluate({ network: 'Mastercard', scenario: 'paid_other_method' }).code, '4834')
  assert.equal(evaluate({ network: 'Mastercard', scenario: 'description' }).code, '4853')
})

test('generic seller allegations never auto-map to a fraud or merchandise code', () => {
  for (const network of networks) {
    const result = evaluate({ network, scenario: 'misleading' })
    assert.equal(result.status, 'review')
    assert.equal(result.packageEligible, false)
    assert.equal(result.code, 'REVIEW')
    assert.match(result.findings.join(' '), /non-delivery|counterfeit|defective|unauthorized/i)
  }
})

test('business closure keeps the issuer waiting-period guidance', () => {
  const result = evaluate({ network: 'Mastercard', scenario: 'business_closed', eventDate: '2026-12-03' })
  assert.match(result.findings.join(' '), /5-day issuer waiting period/i)
  assert.match(result.deadline, /2027-04-02/)
})

test('stale, future delivery, missing evidence, merchant contact and resolved facts cannot return a positive result', () => {
  assert.equal(evaluate({ purchaseDate: '2025-01-01', eventDate: '2025-01-02' }).status, 'review')
  assert.equal(evaluate({ eventDate: '2026-12-07' }).status, 'action')
  assert.equal(evaluate({ confirmed: false }).status, 'action')
  assert.equal(evaluate({ contacted: false }).status, 'action')
  assert.match(evaluate({ resolved: true }).title, /full resolution/)
  assert.equal(evaluate({ scenario: 'recurring' }).status, 'review')
})

test('network, country, waiting periods and settlement caps switch the time window', () => {
  assert.match(evaluate({ scenario: 'duplicate', network: 'Mastercard' }).deadline, /2027-01-10/)
  assert.match(evaluate({ scenario: 'duplicate', network: 'Visa' }).deadline, /2027-02-09/)
  assert.match(evaluate({ country: 'CN', network: 'Mastercard', domestic: true }).deadline, /2027-01-10/)
  assert.equal(evaluate({ country: 'CN', network: 'Mastercard' }).status, 'review')
  assert.equal(evaluate({ scenario: 'refund', eventDate: '2026-12-03' }).status, 'action')
  assert.equal(evaluate({ scenario: 'refund', eventDate: '2026-11-19' }).status, 'potential')
  assert.match(evaluate({ purchaseDate: '2025-05-01', eventDate: '2026-11-15' }).deadline, /2026-10-23/)
  assert.equal(evaluate({ country: 'Other' }).status, 'review')
  assert.equal(evaluate({ network: 'Mastercard', scenario: 'refund', country: 'GB' }).status, 'review')
  for (const { id } of countryOptions) assert.doesNotThrow(() => evaluate({ country: id }))
})

test('validation discards unknown fields, rejects impossible dates, malformed choices and fractional cents', () => {
  assert.deepEqual(validateFacts({...facts, cardNumber: 'discard me'}, now), facts)
  for (const change of [
    {network: 'Cash'}, {scenario: 'unrecognized'}, {country:'??'}, {amount: NaN}, {amount: 0.005},
    {purchaseDate:'2026-02-30'}, {purchaseDate:'2026-12-05'}, {eventDate:'2026-10-07'},
    {contactDate: ''}, {contactDate: '2026-12-05'}, {confirmed:'yes'}, {resolved: undefined},
  ]) assert.throws(() => validateFacts({...facts, ...change}, now))
})

test('currencies use their native precision and legacy amounts default to USD precision', () => {
  for (const [currency, amount] of [['JPY', 1520], ['INR', 2500.25], ['KWD', 12.345]]) {
    assert.equal(validateFacts({ ...facts, currency, amount }, now).currency, currency)
  }
  for (const [currency, amount] of [['JPY', 1.5], ['EUR', 1.005], ['KWD', 1.0001], ['ZZZ', 5]]) {
    assert.throws(() => validateFacts({ ...facts, currency, amount }, now))
  }
})
