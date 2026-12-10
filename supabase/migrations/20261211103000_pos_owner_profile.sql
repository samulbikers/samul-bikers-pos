-- Owner profile: rename the store owner and let a signed-in user edit their
-- own name, username and sign-in PIN from the POS.

update public.pos_staff_accounts
set name = 'Jeff Mwangi', updated_at = now()
where id = 'acct-owner';

-- Users can edit their own display name and username (the owner included).
create or replace function public.pos_profile_update(
  p_id text,
  p_name text,
  p_username text
)
returns table (id text, name text, username text, role text, branch_id text, shift text, source text)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if coalesce(trim(p_name), '') = '' then
    raise exception 'Name cannot be empty';
  end if;
  if coalesce(trim(p_username), '') !~ '^[a-z0-9._-]{3,32}$' then
    raise exception 'Username must be 3-32 characters (letters, numbers, dot, dash or underscore)';
  end if;

  update public.pos_staff_accounts s
  set name = trim(p_name),
      username = lower(trim(p_username)),
      updated_at = now()
  where s.id = p_id;

  if not found then
    raise exception 'Account was not found';
  end if;

  return query
    select s.id, s.name, s.username, s.role, s.branch_id, s.shift, s.source
    from public.pos_staff_accounts s where s.id = p_id;
exception
  when unique_violation then
    raise exception 'An account with that username already exists';
end;
$$;

-- Changing a PIN requires the current PIN, so a shared till cannot hijack an
-- account that is merely left signed in.
create or replace function public.pos_profile_change_pin(
  p_id text,
  p_current_pin text,
  p_new_pin text
)
returns table (id text, name text, username text, role text, branch_id text, shift text, source text)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if p_new_pin !~ '^[0-9]{4}$' then
    raise exception 'PIN must contain exactly 4 digits';
  end if;

  update public.pos_staff_accounts s
  set pin_hash = crypt(p_new_pin, gen_salt('bf')), updated_at = now()
  where s.id = p_id
    and s.pin_hash = crypt(p_current_pin, s.pin_hash);

  if not found then
    raise exception 'Current PIN is incorrect';
  end if;

  return query
    select s.id, s.name, s.username, s.role, s.branch_id, s.shift, s.source
    from public.pos_staff_accounts s where s.id = p_id;
end;
$$;

revoke all on function public.pos_profile_update(text, text, text) from public;
revoke all on function public.pos_profile_change_pin(text, text, text) from public;
grant execute on function public.pos_profile_update(text, text, text) to anon, authenticated;
grant execute on function public.pos_profile_change_pin(text, text, text) to anon, authenticated;
