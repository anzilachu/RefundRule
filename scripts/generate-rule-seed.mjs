// Node 22.13+: node --experimental-strip-types scripts/generate-rule-seed.mjs
// Use a new migration filename when updating a catalog that has been deployed.
import { writeFileSync } from 'node:fs'
import { ruleCatalog } from '../lib/rules.ts'

const out = process.argv[2] || 'supabase/migrations/202612040002_dispute_rules.sql'
const sql = `-- RefundRule network rule catalog. Generated from lib/rules.ts.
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
from jsonb_array_elements($catalog$${JSON.stringify(ruleCatalog, null, 2)}$catalog$::jsonb) as catalog(entry)
on conflict (payment_network, dispute_category) do update set definition = excluded.definition;
commit;
`
writeFileSync(out, sql)
