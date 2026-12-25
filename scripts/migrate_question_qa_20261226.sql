-- Question QA gate (26 Dec 2026): a generated question (source_type 'ai') can only go live after
-- it passes the QA check in lib/qa/check.ts: a blind second answer that agrees with the key, and
-- a code-evaluated calculation check. app/api/admin/questions/[id]/qa runs the check and writes
-- question_qa; the trigger below refuses to make a generated question active without a passing
-- row for its current wording and options. Questions that are already live are not affected
-- (the trigger fires only when a question becomes active). Run by hand in the SQL editor.

create table if not exists public.question_qa (
  question_id  uuid primary key references public.questions(id) on delete cascade,
  status       text not null check (status in ('pass', 'fail')),
  content_hash text not null,
  key_letter   text,
  blind_answer text,
  blind_model  text,
  calc         jsonb,
  reasons      jsonb not null default '[]'::jsonb,
  checked_at   timestamptz not null default now()
);
alter table public.question_qa enable row level security;
revoke all on public.question_qa from anon, authenticated;

-- The question's wording, options and key, as one hash: a pass applies only to the exact
-- content that was checked.
create or replace function public.qa_content_hash(qid uuid, qtext text)
returns text language sql stable security definer set search_path = public as $$
  select md5(coalesce(qtext, '') || '|' || coalesce((
    select string_agg(option_letter || ':' || option_text || ':' || is_correct::text, '|' order by option_letter)
    from public.question_options where question_id = qid), ''))
$$;
revoke execute on function public.qa_content_hash(uuid, text) from public, anon, authenticated;
grant execute on function public.qa_content_hash(uuid, text) to service_role;

create or replace function public.questions_qa_gate()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.active and new.source_type = 'ai' and (tg_op = 'INSERT' or not old.active) then
    if not exists (
      select 1 from public.question_qa q
      where q.question_id = new.id and q.status = 'pass'
        and q.content_hash = public.qa_content_hash(new.id, new.question_text)
    ) then
      raise exception 'qa_required: a generated question goes live only after passing the QA check (blind answer and calculation check)'
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end
$$;

drop trigger if exists questions_qa_gate on public.questions;
create trigger questions_qa_gate
  before insert or update of active on public.questions
  for each row execute function public.questions_qa_gate();
