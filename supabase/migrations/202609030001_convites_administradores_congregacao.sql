begin;

create table if not exists public.convites_admin_congregacao (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text not null,
  criado_por bigint not null references public.usuarios_app(id) on delete restrict,
  auth_user_id uuid,
  congregacao_id bigint references public.congregacoes(id) on delete restrict,
  status text not null default 'pendente',
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default (now() + interval '7 days'),
  aceito_em timestamptz,
  cancelado_em timestamptz,
  constraint convites_admin_congregacao_status_check
    check (status in ('pendente', 'processando', 'aceito', 'cancelado', 'expirado'))
);

create unique index if not exists convites_admin_congregacao_email_pendente_unique
  on public.convites_admin_congregacao (lower(email))
  where status = 'pendente';

alter table public.convites_admin_congregacao enable row level security;
revoke all on public.convites_admin_congregacao from anon, authenticated;

commit;
