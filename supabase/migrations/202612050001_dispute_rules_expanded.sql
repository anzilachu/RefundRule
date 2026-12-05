-- RefundRule network rule catalog. Generated from lib/rules.ts.
-- Edition identifies the source publication. Individual provisions can have earlier effective dates.
begin;
create table if not exists public.dispute_rules (
  payment_network text not null check (payment_network in ('Visa', 'Mastercard')),
  dispute_category text not null,
  definition jsonb not null,
  reason_code text generated always as (definition->>'code') stored,
  official_source_url text generated always as (definition->>'sourceUrl') stored,
  source_edition text generated always as (definition->>'edition') stored,
  last_verified_at text generated always as (definition->>'verifiedAt') stored,
  required_evidence jsonb generated always as (definition->'evidence') stored,
  deadline_rules jsonb generated always as (definition->'timing') stored,
  primary key (payment_network, dispute_category),
  check (definition->>'network' = payment_network and definition->>'scenario' = dispute_category)
);
alter table public.dispute_rules enable row level security;
revoke all on public.dispute_rules from public, anon, authenticated;
grant select on public.dispute_rules to service_role;
insert into public.dispute_rules (payment_network, dispute_category, definition)
select entry->>'network', entry->>'scenario', entry
from jsonb_array_elements($catalog$[
  {
    "network": "Visa",
    "scenario": "undelivered",
    "code": "13.1",
    "condition": "Merchandise or services not received",
    "timing": {
      "anchor": "event",
      "days": 120,
      "cap": 540
    },
    "contactFirst": true,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 752",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=752",
    "eligibilityQuestion": "Did the seller arrange delivery, with neither you nor an authorized recipient receiving the item?",
    "confirmation": "You report the seller arranged delivery and the item never reached you or an authorized recipient.",
    "missingCondition": "Check who arranged shipping and whether the seller delivered to an authorized recipient.",
    "evidence": [
      "Proof of the disputed card payment",
      "Order confirmation with the delivery promise",
      "Tracking history and delivery address",
      "Messages about the missing delivery"
    ]
  },
  {
    "network": "Visa",
    "scenario": "refund",
    "code": "13.6",
    "condition": "Credit not processed",
    "timing": {
      "anchor": "event",
      "days": 120,
      "cap": 540,
      "wait": 15
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 784",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=784",
    "eligibilityQuestion": "Do you have a dated refund receipt from the merchant?",
    "confirmation": "You report having a dated record of the refund owed by the merchant.",
    "missingCondition": "Ask the merchant for a dated credit receipt or written confirmation of the refund.",
    "evidence": [
      "Proof of the disputed card payment",
      "Dated credit receipt or written refund confirmation",
      "Amount the merchant agreed to refund",
      "Redacted statement covering the refund period"
    ]
  },
  {
    "network": "Visa",
    "scenario": "recurring",
    "code": "13.2",
    "condition": "Cancelled recurring transaction",
    "timing": {
      "anchor": "transaction",
      "days": 120
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 762",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=762",
    "eligibilityQuestion": "Did you withdraw permission before this charge and leave the newly billed service unused?",
    "confirmation": "You report withdrawing permission before the disputed recurring charge and leaving the service unused.",
    "missingCondition": "Check when cancellation took effect and what portion of the service remained unused.",
    "evidence": [
      "Proof of the disputed card payment",
      "Cancellation confirmation and its timestamp",
      "Recurring payment terms",
      "Statement showing the later charge"
    ]
  },
  {
    "network": "Visa",
    "scenario": "hotel",
    "code": "13.1",
    "condition": "Merchandise or services not received",
    "timing": {
      "anchor": "event",
      "days": 120,
      "cap": 540
    },
    "contactFirst": true,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 752",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=752",
    "eligibilityQuestion": "Did you attend for check-in with a prepaid reservation and receive neither the room nor an agreed replacement?",
    "confirmation": "You report attending for check-in and being refused the prepaid accommodation.",
    "missingCondition": "Ask your bank to distinguish a refused prepaid stay from a no-show charge or a cancelled reservation.",
    "evidence": [
      "Proof of the disputed card payment",
      "Prepaid reservation and check-in terms",
      "Record of attempted check-in",
      "Hotel response and any offer of alternative accommodation or voucher"
    ]
  },
  {
    "network": "Visa",
    "scenario": "counterfeit",
    "code": "13.4",
    "condition": "Counterfeit merchandise",
    "timing": {
      "anchor": "event",
      "days": 120,
      "cap": 540,
      "note": "A later authentication notice may change the calculation."
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 775",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=775",
    "eligibilityQuestion": "Has the brand, a qualified independent expert or a public authority identified the item as counterfeit?",
    "confirmation": "You report that an independent source identified the product as counterfeit.",
    "missingCondition": "Obtain independent authentication and keep the item and its packaging available.",
    "evidence": [
      "Proof of the disputed card payment",
      "Independent authentication or official notice",
      "Original listing and proof of purchase",
      "Photos and a note of who now holds the item"
    ]
  },
  {
    "network": "Visa",
    "scenario": "duplicate",
    "code": "12.6",
    "condition": "Duplicate processing",
    "timing": {
      "anchor": "event",
      "days": 120
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 743",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=743",
    "eligibilityQuestion": "Do both charges appear as completed debits for the same purchase and amount?",
    "confirmation": "You report two posted debits for a single purchase.",
    "missingCondition": "Verify that both charges have posted and that they relate to one purchase. A pending hold can disappear.",
    "evidence": [
      "Proof of the disputed card payment",
      "Redacted statement showing both completed charges",
      "Receipt for the one intended purchase",
      "Dates, amounts and merchant names for comparison"
    ]
  },
  {
    "network": "Visa",
    "scenario": "description",
    "code": "13.3",
    "condition": "Item differs from its description",
    "timing": {
      "anchor": "event",
      "days": 120,
      "cap": 540,
      "note": "The return date, merchant refusal and documented negotiations can change the filing window."
    },
    "contactFirst": true,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 767",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=767",
    "eligibilityQuestion": "Did you return the item or try to return it after identifying a material mismatch?",
    "confirmation": "You report a material mismatch and an attempt to arrange a return.",
    "missingCondition": "Document the material difference and your attempt to arrange a return with the merchant.",
    "evidence": [
      "Proof of the disputed card payment",
      "Listing showing the promised features",
      "Photos and description of the actual item",
      "Return request, instructions and shipping record"
    ]
  },
  {
    "network": "Visa",
    "scenario": "cancelled",
    "code": "13.7",
    "condition": "Cancelled merchandise or services",
    "timing": {
      "anchor": "transaction",
      "days": 120,
      "note": "An expected service date can allow a later window. A waiting period can apply after cancellation unless the merchant refuses."
    },
    "contactFirst": true,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 787",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=787",
    "eligibilityQuestion": "Did you cancel an unused service under terms that allowed a refund?",
    "confirmation": "You report cancelling an unused service under refundable terms.",
    "missingCondition": "Compare your cancellation date with the policy disclosed at purchase. Give your bank any evidence of undisclosed terms.",
    "evidence": [
      "Proof of the disputed card payment",
      "Terms shown at the time of purchase",
      "Dated cancellation request and response",
      "Calculation of the refundable, unused amount"
    ]
  },
  {
    "network": "Visa",
    "scenario": "damaged",
    "code": "13.3",
    "condition": "Not as described or defective merchandise/services",
    "timing": {
      "anchor": "event",
      "days": 120,
      "cap": 540
    },
    "contactFirst": true,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 758",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=758",
    "eligibilityQuestion": "Did you give the merchant a chance to repair, replace, or refund the damaged or defective item?",
    "confirmation": "You report that the product was damaged or defective and that you gave the merchant an opportunity to resolve it.",
    "missingCondition": "Document the defect and ask the merchant to repair, replace, or refund the item before contacting your bank.",
    "evidence": [
      "Proof of the disputed card payment",
      "Photos or video showing the damage or defect",
      "Original listing, receipt, and warranty terms",
      "Return, repair, replacement, or refund request and response"
    ]
  },
  {
    "network": "Visa",
    "scenario": "incorrect_amount",
    "code": "12.5",
    "condition": "Incorrect amount",
    "timing": {
      "anchor": "transaction",
      "days": 120
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 735",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=735",
    "eligibilityQuestion": "Does your receipt, agreed price, or written merchant confirmation show a different amount from the posted transaction?",
    "confirmation": "You report that the posted transaction amount differs from the receipt, agreed price, or documented correction.",
    "missingCondition": "Compare the posted amount with the receipt and ask the merchant to correct the difference.",
    "evidence": [
      "Proof of the disputed card payment",
      "Receipt, invoice, or agreed price",
      "Redacted statement showing the posted amount",
      "Merchant correspondence about the difference or any correction"
    ]
  },
  {
    "network": "Visa",
    "scenario": "misleading",
    "code": "13.3",
    "condition": "Not as described or defective merchandise/services",
    "timing": {
      "anchor": "event",
      "days": 120,
      "cap": 540
    },
    "contactFirst": true,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 758",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=758",
    "eligibilityQuestion": "Does the product or service materially differ from the description or promise made at the time of purchase?",
    "confirmation": "You report a material mismatch between the seller’s description or promise and what was supplied.",
    "missingCondition": "Save the original promise, document the difference, and give the seller a chance to resolve it.",
    "evidence": [
      "Proof of the disputed card payment",
      "Original listing, advertisement, or written promise",
      "Photos or records showing what was actually supplied",
      "Merchant correspondence and return or cancellation attempt"
    ]
  },
  {
    "network": "Visa",
    "scenario": "unauthorized",
    "code": "10.4",
    "condition": "Other fraud — card-absent environment",
    "timing": {
      "anchor": "transaction",
      "days": 120
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 676",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=676",
    "eligibilityQuestion": "Do you confirm that you did not make or authorize this transaction?",
    "confirmation": "You report that you did not make or authorize the transaction.",
    "missingCondition": "Call the number on the back of your card immediately and report the transaction as fraud.",
    "evidence": [
      "Proof of the disputed card payment",
      "Statement showing the unauthorized transaction",
      "Your report to the card issuer or bank",
      "Any fraud alert, card-block confirmation, or police report reference"
    ]
  },
  {
    "network": "Visa",
    "scenario": "business_closed",
    "code": "13.1",
    "condition": "Merchandise or services not received",
    "timing": {
      "anchor": "event",
      "days": 120,
      "cap": 540
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 752",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=752",
    "eligibilityQuestion": "Did the business close or stop operating before providing the paid product or service?",
    "confirmation": "You report that the business closed or stopped operating before providing what you paid for.",
    "missingCondition": "Document the closure and contact the merchant or its liquidator if any channel remains available.",
    "evidence": [
      "Proof of the disputed card payment",
      "Order confirmation and promised delivery or service date",
      "Proof the business closed or stopped responding",
      "Messages, refund request, and any insolvency or closure notice"
    ]
  },
  {
    "network": "Visa",
    "scenario": "paid_other_method",
    "code": "12.6",
    "condition": "Duplicate processing/paid by other means",
    "timing": {
      "anchor": "event",
      "days": 120
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 735",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=735",
    "eligibilityQuestion": "Was the purchase already paid by cash, bank transfer, another card, or another payment method?",
    "confirmation": "You report that the same purchase was paid through another method and also charged to this card.",
    "missingCondition": "Collect proof of the other payment and verify that the card transaction fully posted.",
    "evidence": [
      "Proof of the disputed card payment",
      "Card statement showing the disputed charge",
      "Receipt or record of the other payment method",
      "Merchant receipt and correspondence confirming one purchase"
    ]
  },
  {
    "network": "Visa",
    "scenario": "other",
    "code": "REVIEW",
    "condition": "Issuer review required",
    "timing": {
      "anchor": "transaction",
      "days": 0
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2026-10-24",
    "sourceTitle": "Visa Core Rules · 2026-10-24 · p. 1",
    "sourceUrl": "https://usa.visa.com/dam/VCOM/download/about-visa/visa-rules-public.pdf#page=1",
    "eligibilityQuestion": "Do you have a written description of what happened and the amount you are asking your bank to review?",
    "confirmation": "You have a written description and supporting records for a situation that needs issuer review.",
    "missingCondition": "Write down the timeline and ask your bank which dispute or card-protection route applies.",
    "evidence": [
      "Proof of the disputed card payment",
      "Proof of the card payment",
      "A short timeline of what happened",
      "Merchant correspondence and any supporting records"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "undelivered",
    "code": "4853",
    "condition": "Purchased goods not provided",
    "timing": {
      "anchor": "event",
      "days": 120
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 150",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=150",
    "eligibilityQuestion": "Did the seller arrange delivery, with neither you nor an authorized recipient receiving the item?",
    "confirmation": "You report the seller arranged delivery and the item never reached you or an authorized recipient.",
    "missingCondition": "Check who arranged shipping and whether the seller delivered to an authorized recipient.",
    "evidence": [
      "Proof of the disputed card payment",
      "Order confirmation with the delivery promise",
      "Tracking history and delivery address",
      "Messages about the missing delivery"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "refund",
    "code": "4853",
    "condition": "Refund not processed",
    "timing": {
      "anchor": "event",
      "days": 120,
      "wait": 15
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 229",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=229",
    "eligibilityQuestion": "Do you have written confirmation that the merchant owes you a refund?",
    "confirmation": "You report having a dated record of the refund owed by the merchant.",
    "missingCondition": "Ask the merchant for a dated credit receipt or written confirmation of the refund.",
    "evidence": [
      "Proof of the disputed card payment",
      "Dated credit receipt or written refund confirmation",
      "Amount the merchant agreed to refund",
      "Redacted statement covering the refund period"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "recurring",
    "code": "4853",
    "condition": "Recurring charge after cancellation",
    "timing": {
      "anchor": "transaction",
      "days": 120
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 261",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=261",
    "eligibilityQuestion": "Did you withdraw permission before this charge and leave the newly billed service unused?",
    "confirmation": "You report withdrawing permission before the disputed recurring charge and leaving the service unused.",
    "missingCondition": "Check when cancellation took effect and what portion of the service remained unused.",
    "evidence": [
      "Proof of the disputed card payment",
      "Cancellation confirmation and its timestamp",
      "Recurring payment terms",
      "Statement showing the later charge"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "hotel",
    "code": "4853",
    "condition": "Purchased services not provided",
    "timing": {
      "anchor": "event",
      "days": 120,
      "note": "A disclosed travel voucher or an intermediary booking may require a different route."
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 150",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=150",
    "eligibilityQuestion": "Did you attend for check-in with a prepaid reservation and receive neither the room nor an agreed replacement?",
    "confirmation": "You report attending for check-in and being refused the prepaid accommodation.",
    "missingCondition": "Ask your bank to distinguish a refused prepaid stay from a no-show charge or a cancelled reservation.",
    "evidence": [
      "Proof of the disputed card payment",
      "Prepaid reservation and check-in terms",
      "Record of attempted check-in",
      "Hotel response and any offer of alternative accommodation or voucher"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "counterfeit",
    "code": "4853",
    "condition": "Counterfeit goods",
    "timing": {
      "anchor": "transaction",
      "days": 120,
      "note": "If delivery was delayed, the date you received the item may allow more time."
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 245",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=245",
    "eligibilityQuestion": "Has the brand, a qualified independent expert or a public authority identified the item as counterfeit?",
    "confirmation": "You report that an independent source identified the product as counterfeit.",
    "missingCondition": "Obtain independent authentication and keep the item and its packaging available.",
    "evidence": [
      "Proof of the disputed card payment",
      "Independent authentication or official notice",
      "Original listing and proof of purchase",
      "Photos and a note of who now holds the item"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "duplicate",
    "code": "4834",
    "condition": "Duplicate processing",
    "timing": {
      "anchor": "event",
      "days": 90
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 598",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=598",
    "eligibilityQuestion": "Do both charges appear as completed debits for the same purchase and amount?",
    "confirmation": "You report two posted debits for a single purchase.",
    "missingCondition": "Verify that both charges have posted and that they relate to one purchase. A pending hold can disappear.",
    "evidence": [
      "Proof of the disputed card payment",
      "Redacted statement showing both completed charges",
      "Receipt for the one intended purchase",
      "Dates, amounts and merchant names for comparison"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "description",
    "code": "4853",
    "condition": "Goods materially different from the listing",
    "timing": {
      "anchor": "event",
      "days": 120,
      "wait": 15
    },
    "contactFirst": true,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 133",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=133",
    "eligibilityQuestion": "Did the merchant decline to fix the material mismatch after you offered the item for return or collection?",
    "confirmation": "You report a material mismatch and an attempt to arrange a return.",
    "missingCondition": "Document the material difference and your attempt to arrange a return with the merchant.",
    "evidence": [
      "Proof of the disputed card payment",
      "Listing showing the promised features",
      "Photos and description of the actual item",
      "Return request, instructions and shipping record"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "cancelled",
    "code": "4853",
    "condition": "Refund not processed after cancellation",
    "timing": {
      "anchor": "event",
      "days": 120,
      "wait": 15
    },
    "contactFirst": true,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 229",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=229",
    "eligibilityQuestion": "Did you cancel an unused service under terms that allowed a refund?",
    "confirmation": "You report cancelling an unused service under refundable terms.",
    "missingCondition": "Compare your cancellation date with the policy disclosed at purchase. Give your bank any evidence of undisclosed terms.",
    "evidence": [
      "Proof of the disputed card payment",
      "Terms shown at the time of purchase",
      "Dated cancellation request and response",
      "Calculation of the refundable, unused amount"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "damaged",
    "code": "4855",
    "condition": "Goods or services were not as described or defective",
    "timing": {
      "anchor": "event",
      "days": 120
    },
    "contactFirst": true,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 133",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=133",
    "eligibilityQuestion": "Did you offer the merchant a chance to repair, replace, or refund the damaged or defective item?",
    "confirmation": "You report that the product was damaged or defective and that you gave the merchant an opportunity to resolve it.",
    "missingCondition": "Document the defect and ask the merchant to repair, replace, or refund the item before contacting your bank.",
    "evidence": [
      "Proof of the disputed card payment",
      "Photos or video showing the damage or defect",
      "Original listing, receipt, and warranty terms",
      "Return, repair, replacement, or refund request and response"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "incorrect_amount",
    "code": "4834",
    "condition": "Point-of-interaction error",
    "timing": {
      "anchor": "transaction",
      "days": 120
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 324",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=324",
    "eligibilityQuestion": "Does your receipt, agreed price, or written merchant confirmation show a different amount from the posted transaction?",
    "confirmation": "You report that the posted transaction amount differs from the receipt, agreed price, or documented correction.",
    "missingCondition": "Compare the posted amount with the receipt and ask the merchant to correct the difference.",
    "evidence": [
      "Proof of the disputed card payment",
      "Receipt, invoice, or agreed price",
      "Redacted statement showing the posted amount",
      "Merchant correspondence about the difference or any correction"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "misleading",
    "code": "4855",
    "condition": "Goods or services were not as described or defective",
    "timing": {
      "anchor": "event",
      "days": 120
    },
    "contactFirst": true,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 133",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=133",
    "eligibilityQuestion": "Does the product or service materially differ from the description or promise made at the time of purchase?",
    "confirmation": "You report a material mismatch between the seller’s description or promise and what was supplied.",
    "missingCondition": "Save the original promise, document the difference, and give the seller a chance to resolve it.",
    "evidence": [
      "Proof of the disputed card payment",
      "Original listing, advertisement, or written promise",
      "Photos or records showing what was actually supplied",
      "Merchant correspondence and return or cancellation attempt"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "unauthorized",
    "code": "4837",
    "condition": "No cardholder authorization",
    "timing": {
      "anchor": "transaction",
      "days": 120
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 418",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=418",
    "eligibilityQuestion": "Do you confirm that you did not make or authorize this transaction?",
    "confirmation": "You report that you did not make or authorize the transaction.",
    "missingCondition": "Call the number on the back of your card immediately and report the transaction as fraud.",
    "evidence": [
      "Proof of the disputed card payment",
      "Statement showing the unauthorized transaction",
      "Your report to the card issuer or bank",
      "Any fraud alert, card-block confirmation, or police report reference"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "business_closed",
    "code": "4853",
    "condition": "Goods or services not provided",
    "timing": {
      "anchor": "event",
      "days": 120
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 150",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=150",
    "eligibilityQuestion": "Did the business close or stop operating before providing the paid product or service?",
    "confirmation": "You report that the business closed or stopped operating before providing what you paid for.",
    "missingCondition": "Document the closure and contact the merchant or its liquidator if any channel remains available.",
    "evidence": [
      "Proof of the disputed card payment",
      "Order confirmation and promised delivery or service date",
      "Proof the business closed or stopped responding",
      "Messages, refund request, and any insolvency or closure notice"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "paid_other_method",
    "code": "4834",
    "condition": "Point-of-interaction error",
    "timing": {
      "anchor": "event",
      "days": 120
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 324",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=324",
    "eligibilityQuestion": "Was the purchase already paid by cash, bank transfer, another card, or another payment method?",
    "confirmation": "You report that the same purchase was paid through another method and also charged to this card.",
    "missingCondition": "Collect proof of the other payment and verify that the card transaction fully posted.",
    "evidence": [
      "Proof of the disputed card payment",
      "Card statement showing the disputed charge",
      "Receipt or record of the other payment method",
      "Merchant receipt and correspondence confirming one purchase"
    ]
  },
  {
    "network": "Mastercard",
    "scenario": "other",
    "code": "REVIEW",
    "condition": "Issuer review required",
    "timing": {
      "anchor": "transaction",
      "days": 0
    },
    "contactFirst": false,
    "verifiedAt": "2026-12-04",
    "edition": "2025-05-13",
    "sourceTitle": "Mastercard Chargeback Guide, Merchant Edition · 2025-05-13 · p. 1",
    "sourceUrl": "https://www.mastercard.com/content/dam/public/mastercardcom/na/global-site/documents/chargeback-guide.pdf#page=1",
    "eligibilityQuestion": "Do you have a written description of what happened and the amount you are asking your bank to review?",
    "confirmation": "You have a written description and supporting records for a situation that needs issuer review.",
    "missingCondition": "Write down the timeline and ask your bank which dispute or card-protection route applies.",
    "evidence": [
      "Proof of the disputed card payment",
      "Proof of the card payment",
      "A short timeline of what happened",
      "Merchant correspondence and any supporting records"
    ]
  }
]$catalog$::jsonb) as catalog(entry)
on conflict (payment_network, dispute_category) do update set definition = excluded.definition;
commit;
