-- Shared autosave of the Card Statements review, so it can be picked up on another device.
-- Only the review is stored here. Nothing reaches payments until you press Save. Adds a new table only.
create table if not exists statement_drafts (
  project_id uuid primary key references projects(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table statement_drafts enable row level security;
drop policy if exists "signed-in full access" on statement_drafts;
create policy "signed-in full access" on statement_drafts for all to authenticated using (true) with check (true);
