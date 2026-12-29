begin;

create table public.spotify_oauth_connections (
  owner_key text primary key,
  access_token_enc text not null check (access_token_enc ~ '^v1:[A-Za-z0-9_-]+:[A-Za-z0-9_-]+:[A-Za-z0-9_-]+$'),
  refresh_token_enc text not null check (refresh_token_enc ~ '^v1:[A-Za-z0-9_-]+:[A-Za-z0-9_-]+:[A-Za-z0-9_-]+$'),
  token_expires_at timestamptz not null
);

alter table public.spotify_oauth_connections enable row level security;
alter table public.spotify_oauth_connections force row level security;

revoke all on table public.spotify_oauth_connections from public, anon, authenticated, service_role;
grant select, insert, update on table public.spotify_oauth_connections to service_role;

commit;
