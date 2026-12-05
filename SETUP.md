# Run RefundRule

Use Node.js 22.13 or later with `npm ci` and `npm run dev`. Open [the free assessment](http://localhost:3000/check). For a production Next.js host use `npm run build` and `npm start`. The free report can use the bundled catalog before the database is initialized.

## Initialize Supabase

In your project's SQL Editor run each entire file in this order on the empty database. Alternatively, link the Supabase CLI to the project and run `supabase db push` to apply the migrations.

1. [Cases, payments, access controls, and settlement functions](supabase/migrations/202612040001_chargebacklens.sql)
2. [Visa and Mastercard rule catalog](supabase/migrations/202612040002_dispute_rules.sql)

3. [Verified checkout email ownership](supabase/migrations/202612040003_case_ownership.sql)
4. [Expanded Visa and Mastercard scenario catalog](supabase/migrations/202612050001_dispute_rules_expanded.sql)
5. [Corrected rule mappings and source references](supabase/migrations/202612050002_rules_corrections.sql)

If you already applied `202612050001_dispute_rules_expanded.sql`, run only `202612050002_rules_corrections.sql` before deploying the updated app. Do not rerun an earlier migration.

The first migration creates the private case and checkout tables. The second seeds the original network and scenario combinations. The fourth migration adds the expanded scenarios, and the fifth safely corrects catalog definitions in place. The Next.js server uses the service role to read and write records. Browsers receive a case-specific HttpOnly cookie for immediate guest access. Returning customers verify their checkout email through Supabase Auth. Evidence files stay with the customer.

## Configure passwordless My cases

Enable the Email provider and new user signups in Supabase Auth. Add `http://localhost:3000/cases` and your deployed `/cases` URL to **Authentication → URL Configuration → Redirect URLs**. Supabase's default free email service sends the standard one-time sign-in link, which RefundRule supports. A numeric-code email requires custom SMTP, but that does not require Supabase Pro. Connect a provider such as Resend, Brevo, Postmark, or SES, then put `{{ .Token }}` in both the **Magic Link** and **Confirm signup** templates and remove the confirmation-link button. My cases verifies the email with Supabase and stores a time-limited HttpOnly session. After expiry the customer can verify their email again. Assessment and payment are available to guests.

For previous purchases, replay the original signed `payment.succeeded` event after deploying the new function. The function retrieves the checkout email from Dodo and associates the existing payment atomically. If Dodo already issued a full refund, access stays revoked.

## Configure the $3 product

In the Dodo **test mode** dashboard create a one-time USD product priced at **$3.00** with tax included. Use fixed pricing, disable purchasing-power adjustments and keep discounts off. Copy its product ID. Configure the following in the Next.js server environment, retaining your existing Supabase and Dodo credentials.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
DODO_PAYMENTS_API_KEY=YOUR_TEST_API_KEY
DODO_PAYMENTS_ENVIRONMENT=test_mode
DODO_PAYMENTS_PRODUCT_ID=YOUR_TEST_PRODUCT_ID
DODO_PAYMENTS_RETURN_URL=http://localhost:3000/success
```

Use the same app origin when starting checkout and returning from Dodo. Restart Next.js after changing its environment.

## Connect Dodo to the Edge Function

1. Deploy [dodo-webhook](supabase/functions/dodo-webhook/index.ts) to your Supabase project. From this directory run `supabase functions deploy dodo-webhook --project-ref YOUR_PROJECT_REF --no-verify-jwt`. The function verifies Dodo's signature on the raw request. The repository's Supabase configuration also sets the JWT option for this function.
2. In Dodo's test-mode webhook settings, create an endpoint with URL `https://YOUR_PROJECT_REF.supabase.co/functions/v1/dodo-webhook`. Subscribe it to **payment.succeeded** and **refund.succeeded**.
3. Copy the endpoint's **signing secret** from Dodo into the Supabase Edge Function secrets as `DODO_PAYMENTS_WEBHOOK_KEY`. Also set `DODO_PAYMENTS_API_KEY` and `DODO_PAYMENTS_ENVIRONMENT=test_mode` there. Supabase supplies the hosted function's `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. A local Next.js .env does not populate hosted function secrets.
4. Start a free assessment and continue directly to guest checkout. Complete a Dodo test purchase. The success page waits for signed confirmation and then opens the case workspace. Check that the PDF downloads, checklist changes survive a reload, and verification of the checkout email opens the same case in another browser. Dodo's webhook delivery log should show HTTP 200. Use the delivery retry control after correcting a configuration failure.

### If the success page stays on “Awaiting confirmation”

The Dodo webhook URL must end in `/functions/v1/dodo-webhook`. A log entry for another function such as `/functions/v1/quick-action` does not process RefundRule payments. In that situation, update the Dodo test-mode webhook endpoint to:

```text
https://YOUR_PROJECT_REF.supabase.co/functions/v1/dodo-webhook
```

Make sure the endpoint subscribes to `payment.succeeded` and `refund.succeeded`, and that the function was deployed with JWT verification disabled. After correcting it, open the failed delivery in Dodo and choose **Retry**. The function should return HTTP 200, and a row should appear in `case_payments`. The success page then unlocks the case after its next status check.

Opening the webhook URL directly in a browser sends an unsigned `GET` request. After JWT verification is disabled, that request should return `POST required` with HTTP 405. A response such as `UNAUTHORIZED_NO_AUTH_HEADER` means the Supabase gateway is still requiring a Supabase JWT before the function can run.

Each Dodo webhook endpoint has its own signing secret. Copy the secret from this exact test-mode endpoint into the Supabase secret named `DODO_PAYMENTS_WEBHOOK_KEY`. Do not reuse the secret from `quick-action`, another Dodo endpoint, or live mode. The checkout URL in this test is on `test.checkout.dodopayments.com`, so the matching Dodo endpoint and Edge Function secrets must also be test mode.

You can inspect one case with this query in Supabase SQL Editor:

```sql
select c.session_id, c.case_id, d.paid, p.payment_id, p.refunded
from public.case_checkouts c
join public.dispute_cases d on d.id = c.case_id
left join public.case_payments p on p.session_id = c.session_id
order by c.created_at desc;
```

The Dodo session ID in the checkout URL identifies the matching `case_checkouts.session_id`. If two rows have different `case_id` values, they came from two separate assessment attempts. Only the case attached to the paid checkout should be opened.

For live payments use the live product, API key, webhook endpoint subscription, and signing secret from the same Dodo environment. Set the environment to `live_mode` on both services and the return URL to your deployed HTTPS app's `/success` route. Store server credentials in the hosting platform's secrets settings.

[Dodo checkout sessions](https://docs.dodopayments.com/api-reference/checkout-sessions/create) · [Supabase function secrets](https://supabase.com/docs/guides/functions/secrets)

## Maintain the rules

The catalog records source editions, page links, and verification dates. [Rule definitions and assessment logic](lib/rules.ts) cover the eight purchase problems in the questionnaire. Processing route, local rules, and exceptional facts can require issuer review. Filing estimates use the dates supplied by the customer. The issuing bank confirms the actual deadline.

After checking a new official edition, update the definitions and any affected conditional logic. Generate a new dated SQL migration with `node --experimental-strip-types scripts/generate-rule-seed.mjs supabase/migrations/YYYYMMDDHHMM_updated_rules.sql` and update the seed parity test to reference that migration. Run `node --experimental-strip-types --test tests/rules.test.mjs`, deploy the migration and app together, and keep earlier migrations intact. Existing cases retain their assessment snapshot.
