-- SMART CANTEEN database schema
-- Run this entire file in Supabase Dashboard > SQL Editor.
--
-- Design assumptions:
-- 1. App users will sign in with Supabase Auth before database integration.
-- 2. One user can have only one confirmed lunch booking per service date.
-- 3. Zones A/B are reserved by whole table. Zone C is reserved by seat and a
--    single booking may contain seats from multiple Zone C tables.
-- 4. The hard-coded "booked" examples currently shown by the React UI are
--    presentation placeholders and are intentionally not inserted here.

begin;

create extension if not exists pgcrypto;

do $$
begin
  create type public.table_booking_mode as enum ('whole_table', 'individual_seats');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.booking_status as enum ('confirmed', 'cancelled', 'completed', 'no_show');
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  create type public.resource_claim_type as enum ('whole_table', 'seat');
exception
  when duplicate_object then null;
end
$$;

create table if not exists public.student_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 1 and 200),
  grade_level smallint not null check (grade_level between 4 and 6),
  room_number smallint not null check (room_number between 1 and 15),
  student_number text not null unique check (student_number ~ '^[0-9]{5,12}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lunch_rounds (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  starts_at time not null,
  ends_at time not null,
  allowed_grades smallint[] not null,
  display_order smallint not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_at < ends_at),
  check (cardinality(allowed_grades) > 0),
  check (allowed_grades <@ array[4, 5, 6]::smallint[])
);

create table if not exists public.time_slots (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.lunch_rounds(id) on delete restrict,
  code text not null unique,
  group_name text not null,
  starts_at time not null,
  ends_at time not null,
  display_order smallint not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (round_id, display_order),
  check (starts_at < ends_at)
);

create table if not exists public.cafeteria_tables (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[ABC][0-9]{2}$'),
  zone text not null check (zone in ('A', 'B', 'C')),
  capacity smallint not null check (capacity > 0),
  booking_mode public.table_booking_mode not null,
  display_order smallint not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (zone in ('A', 'B') and booking_mode = 'whole_table') or
    (zone = 'C' and booking_mode = 'individual_seats')
  )
);

create table if not exists public.cafeteria_seats (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.cafeteria_tables(id) on delete restrict,
  seat_number smallint not null check (seat_number > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (table_id, seat_number)
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  user_id uuid not null references auth.users(id) on delete restrict,
  student_id uuid not null references public.student_profiles(id) on delete restrict,
  student_name text not null,
  student_grade smallint not null check (student_grade between 4 and 6),
  student_room smallint not null check (student_room between 1 and 15),
  student_number text not null check (student_number ~ '^[0-9]{5,12}$'),
  service_date date not null,
  time_slot_id uuid not null references public.time_slots(id) on delete restrict,
  selection_type public.table_booking_mode not null,
  status public.booking_status not null default 'confirmed',
  cancelled_at timestamptz,
  cancellation_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (status = 'cancelled' and cancelled_at is not null) or
    status <> 'cancelled'
  )
);

-- Claims are the concurrency boundary. Active claims have released_at = null.
-- Cancellation keeps an audit trail while partial unique indexes release the
-- table/seat for a new booking immediately.
create table if not exists public.booking_resource_claims (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  service_date date not null,
  time_slot_id uuid not null references public.time_slots(id) on delete restrict,
  table_id uuid not null references public.cafeteria_tables(id) on delete restrict,
  seat_id uuid references public.cafeteria_seats(id) on delete restrict,
  claim_type public.resource_claim_type not null,
  released_at timestamptz,
  created_at timestamptz not null default now(),
  check (
    (claim_type = 'whole_table' and seat_id is null) or
    (claim_type = 'seat' and seat_id is not null)
  )
);

create unique index if not exists one_confirmed_booking_per_user_per_date
  on public.bookings (user_id, service_date)
  where status = 'confirmed';

create unique index if not exists one_active_whole_table_claim
  on public.booking_resource_claims (service_date, time_slot_id, table_id)
  where claim_type = 'whole_table' and released_at is null;

create unique index if not exists one_active_seat_claim
  on public.booking_resource_claims (service_date, time_slot_id, seat_id)
  where claim_type = 'seat' and released_at is null;

create index if not exists bookings_user_date_idx
  on public.bookings (user_id, service_date desc);

create index if not exists active_claims_lookup_idx
  on public.booking_resource_claims (service_date, time_slot_id)
  where released_at is null;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists student_profiles_set_updated_at on public.student_profiles;
create trigger student_profiles_set_updated_at
before update on public.student_profiles
for each row execute function public.set_updated_at();

drop trigger if exists lunch_rounds_set_updated_at on public.lunch_rounds;
create trigger lunch_rounds_set_updated_at
before update on public.lunch_rounds
for each row execute function public.set_updated_at();

drop trigger if exists time_slots_set_updated_at on public.time_slots;
create trigger time_slots_set_updated_at
before update on public.time_slots
for each row execute function public.set_updated_at();

drop trigger if exists cafeteria_tables_set_updated_at on public.cafeteria_tables;
create trigger cafeteria_tables_set_updated_at
before update on public.cafeteria_tables
for each row execute function public.set_updated_at();

drop trigger if exists cafeteria_seats_set_updated_at on public.cafeteria_seats;
create trigger cafeteria_seats_set_updated_at
before update on public.cafeteria_seats
for each row execute function public.set_updated_at();

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

-- Derive the date/slot from the parent booking and reject claims that do not
-- match the table's booking mode. This also protects service-role writes.
create or replace function public.prepare_booking_resource_claim()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_mode public.table_booking_mode;
  v_seat_table_id uuid;
begin
  select b.service_date, b.time_slot_id
    into new.service_date, new.time_slot_id
  from public.bookings b
  where b.id = new.booking_id;

  if not found then
    raise exception 'Booking does not exist';
  end if;

  select t.booking_mode
    into v_mode
  from public.cafeteria_tables t
  where t.id = new.table_id and t.is_active;

  if v_mode is null then
    raise exception 'Table does not exist or is inactive';
  end if;

  if new.claim_type = 'whole_table' then
    if v_mode <> 'whole_table' or new.seat_id is not null then
      raise exception 'This table cannot be reserved as a whole table';
    end if;
  else
    select s.table_id
      into v_seat_table_id
    from public.cafeteria_seats s
    where s.id = new.seat_id and s.is_active;

    if v_mode <> 'individual_seats' or v_seat_table_id is distinct from new.table_id then
      raise exception 'Seat does not belong to an active individual-seat table';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists booking_resource_claims_prepare on public.booking_resource_claims;
create trigger booking_resource_claims_prepare
before insert or update of booking_id, table_id, seat_id, claim_type
on public.booking_resource_claims
for each row execute function public.prepare_booking_resource_claim();

-- Seed the two lunch rounds used by the current React application.
insert into public.lunch_rounds (
  code, name, starts_at, ends_at, allowed_grades, display_order, is_active
)
values
  ('ROUND_1', 'รอบที่ 1', '11:00', '11:50', array[4]::smallint[], 1, true),
  ('ROUND_2', 'รอบที่ 2', '11:50', '12:40', array[5, 6]::smallint[], 2, true)
on conflict (code) do update set
  name = excluded.name,
  starts_at = excluded.starts_at,
  ends_at = excluded.ends_at,
  allowed_grades = excluded.allowed_grades,
  display_order = excluded.display_order,
  is_active = excluded.is_active;

insert into public.time_slots (
  round_id, code, group_name, starts_at, ends_at, display_order, is_active
)
select r.id, seed.code, seed.group_name, seed.starts_at, seed.ends_at, seed.display_order, true
from (
  values
    ('ROUND_1', 'R1_GROUP_1', 'กลุ่มที่ 1', '11:00'::time, '11:15'::time, 1::smallint),
    ('ROUND_1', 'R1_GROUP_2', 'กลุ่มที่ 2', '11:15'::time, '11:30'::time, 2::smallint),
    ('ROUND_1', 'R1_GROUP_3', 'กลุ่มที่ 3', '11:30'::time, '11:45'::time, 3::smallint),
    ('ROUND_1', 'R1_GROUP_4', 'กลุ่มที่ 4', '11:45'::time, '11:50'::time, 4::smallint),
    ('ROUND_2', 'R2_GROUP_1', 'กลุ่มที่ 1', '11:50'::time, '12:05'::time, 1::smallint),
    ('ROUND_2', 'R2_GROUP_2', 'กลุ่มที่ 2', '12:05'::time, '12:20'::time, 2::smallint),
    ('ROUND_2', 'R2_GROUP_3', 'กลุ่มที่ 3', '12:20'::time, '12:35'::time, 3::smallint),
    ('ROUND_2', 'R2_GROUP_4', 'กลุ่มที่ 4', '12:35'::time, '12:40'::time, 4::smallint)
) as seed(round_code, code, group_name, starts_at, ends_at, display_order)
join public.lunch_rounds r on r.code = seed.round_code
on conflict (code) do update set
  round_id = excluded.round_id,
  group_name = excluded.group_name,
  starts_at = excluded.starts_at,
  ends_at = excluded.ends_at,
  display_order = excluded.display_order,
  is_active = excluded.is_active;

insert into public.cafeteria_tables (
  code, zone, capacity, booking_mode, display_order, is_active
)
select
  seed.code,
  seed.zone,
  seed.capacity,
  seed.booking_mode::public.table_booking_mode,
  seed.display_order,
  true
from (
  values
    ('A01', 'A', 4::smallint, 'whole_table', 1::smallint),
    ('A02', 'A', 4::smallint, 'whole_table', 2::smallint),
    ('A03', 'A', 4::smallint, 'whole_table', 3::smallint),
    ('A04', 'A', 4::smallint, 'whole_table', 4::smallint),
    ('A05', 'A', 4::smallint, 'whole_table', 5::smallint),
    ('A06', 'A', 4::smallint, 'whole_table', 6::smallint),
    ('A07', 'A', 4::smallint, 'whole_table', 7::smallint),
    ('A08', 'A', 4::smallint, 'whole_table', 8::smallint),
    ('B01', 'B', 8::smallint, 'whole_table', 1::smallint),
    ('B02', 'B', 8::smallint, 'whole_table', 2::smallint),
    ('B03', 'B', 8::smallint, 'whole_table', 3::smallint),
    ('B04', 'B', 8::smallint, 'whole_table', 4::smallint),
    ('B05', 'B', 8::smallint, 'whole_table', 5::smallint),
    ('B06', 'B', 8::smallint, 'whole_table', 6::smallint),
    ('C01', 'C', 8::smallint, 'individual_seats', 1::smallint),
    ('C02', 'C', 8::smallint, 'individual_seats', 2::smallint),
    ('C03', 'C', 8::smallint, 'individual_seats', 3::smallint),
    ('C04', 'C', 8::smallint, 'individual_seats', 4::smallint)
) as seed(code, zone, capacity, booking_mode, display_order)
on conflict (code) do update set
  zone = excluded.zone,
  capacity = excluded.capacity,
  booking_mode = excluded.booking_mode,
  display_order = excluded.display_order,
  is_active = excluded.is_active;

insert into public.cafeteria_seats (table_id, seat_number, is_active)
select t.id, seat_number, true
from public.cafeteria_tables t
cross join generate_series(1, 8) as seat_number
where t.zone = 'C'
on conflict (table_id, seat_number) do update set
  is_active = excluded.is_active;

-- Atomic booking RPC. Unique indexes arbitrate concurrent requests, so only
-- one transaction can claim the same table/seat for the same date and slot.
create or replace function public.create_smart_canteen_booking(
  p_student_name text,
  p_grade_level smallint,
  p_room_number smallint,
  p_student_number text,
  p_service_date date,
  p_time_slot_id uuid,
  p_table_id uuid default null,
  p_seat_ids uuid[] default null
)
returns table (booking_id uuid, booking_code text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_student_id uuid;
  v_booking_id uuid := gen_random_uuid();
  v_booking_code text;
  v_allowed_grades smallint[];
  v_table_mode public.table_booking_mode;
  v_selection_type public.table_booking_mode;
  v_requested_seat_count integer := cardinality(coalesce(p_seat_ids, array[]::uuid[]));
  v_valid_seat_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication is required';
  end if;

  if length(trim(p_student_name)) not between 1 and 200
    or p_grade_level not between 4 and 6
    or p_room_number not between 1 and 15
    or p_student_number !~ '^[0-9]{5,12}$'
  then
    raise exception 'Invalid student information';
  end if;

  if p_service_date < (now() at time zone 'Asia/Bangkok')::date then
    raise exception 'The service date cannot be in the past';
  end if;

  select r.allowed_grades
    into v_allowed_grades
  from public.time_slots s
  join public.lunch_rounds r on r.id = s.round_id
  where s.id = p_time_slot_id
    and s.is_active
    and r.is_active;

  if v_allowed_grades is null then
    raise exception 'Time slot does not exist or is inactive';
  end if;

  if not (p_grade_level = any(v_allowed_grades)) then
    raise exception 'This time slot is not available for the student grade';
  end if;

  if p_table_id is not null and v_requested_seat_count = 0 then
    select t.booking_mode
      into v_table_mode
    from public.cafeteria_tables t
    where t.id = p_table_id and t.is_active;

    if v_table_mode is distinct from 'whole_table' then
      raise exception 'The selected table cannot be booked as a whole table';
    end if;
    v_selection_type := 'whole_table';
  elsif p_table_id is null and v_requested_seat_count > 0 then
    select count(distinct s.id)
      into v_valid_seat_count
    from unnest(p_seat_ids) as requested(seat_id)
    join public.cafeteria_seats s on s.id = requested.seat_id and s.is_active
    join public.cafeteria_tables t on t.id = s.table_id
      and t.is_active
      and t.booking_mode = 'individual_seats';

    if v_valid_seat_count <> v_requested_seat_count then
      raise exception 'One or more selected seats are invalid, inactive, or duplicated';
    end if;
    v_selection_type := 'individual_seats';
  else
    raise exception 'Select either one whole table or one or more individual seats';
  end if;

  insert into public.student_profiles (
    user_id, full_name, grade_level, room_number, student_number
  )
  values (
    v_user_id, trim(p_student_name), p_grade_level, p_room_number, p_student_number
  )
  on conflict (user_id) do update set
    full_name = excluded.full_name,
    grade_level = excluded.grade_level,
    room_number = excluded.room_number,
    student_number = excluded.student_number
  returning id into v_student_id;

  v_booking_code :=
    'SC-' || to_char(p_service_date, 'YYYYMMDD') || '-' ||
    upper(substr(replace(v_booking_id::text, '-', ''), 1, 10));

  begin
    insert into public.bookings (
      id,
      booking_code,
      user_id,
      student_id,
      student_name,
      student_grade,
      student_room,
      student_number,
      service_date,
      time_slot_id,
      selection_type
    )
    values (
      v_booking_id,
      v_booking_code,
      v_user_id,
      v_student_id,
      trim(p_student_name),
      p_grade_level,
      p_room_number,
      p_student_number,
      p_service_date,
      p_time_slot_id,
      v_selection_type
    );
  exception
    when unique_violation then
      raise exception 'This student already has a confirmed booking for the selected date';
  end;

  begin
    if v_selection_type = 'whole_table' then
      insert into public.booking_resource_claims (
        booking_id, service_date, time_slot_id, table_id, claim_type
      )
      values (
        v_booking_id, p_service_date, p_time_slot_id, p_table_id, 'whole_table'
      );
    else
      insert into public.booking_resource_claims (
        booking_id, service_date, time_slot_id, table_id, seat_id, claim_type
      )
      select
        v_booking_id,
        p_service_date,
        p_time_slot_id,
        s.table_id,
        s.id,
        'seat'
      from unnest(p_seat_ids) as requested(seat_id)
      join public.cafeteria_seats s on s.id = requested.seat_id;
    end if;
  exception
    when unique_violation then
      raise exception 'One or more selected tables or seats were just booked by another user';
  end;

  return query select v_booking_id, v_booking_code;
end;
$$;

-- Idempotent cancellation RPC. Releasing claims and changing status occur in
-- the same transaction; no other user can observe a half-cancelled booking.
create or replace function public.cancel_smart_canteen_booking(
  p_booking_id uuid,
  p_reason text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_status public.booking_status;
begin
  if v_user_id is null then
    raise exception 'Authentication is required';
  end if;

  select b.status
    into v_status
  from public.bookings b
  where b.id = p_booking_id and b.user_id = v_user_id
  for update;

  if not found then
    raise exception 'Booking was not found';
  end if;

  if v_status = 'cancelled' then
    return false;
  end if;

  if v_status <> 'confirmed' then
    raise exception 'Only a confirmed booking can be cancelled';
  end if;

  update public.booking_resource_claims
  set released_at = now()
  where booking_id = p_booking_id and released_at is null;

  update public.bookings
  set
    status = 'cancelled',
    cancelled_at = now(),
    cancellation_reason = nullif(trim(p_reason), '')
  where id = p_booking_id;

  return true;
end;
$$;

-- Availability exposes resource IDs only, never student or booking details.
create or replace function public.get_smart_canteen_unavailable_resources(
  p_service_date date,
  p_time_slot_id uuid
)
returns table (
  table_id uuid,
  seat_id uuid,
  claim_type public.resource_claim_type
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select c.table_id, c.seat_id, c.claim_type
  from public.booking_resource_claims c
  where c.service_date = p_service_date
    and c.time_slot_id = p_time_slot_id
    and c.released_at is null;
$$;

-- RLS: catalog data is readable, while personal data is owner-only.
alter table public.student_profiles enable row level security;
alter table public.lunch_rounds enable row level security;
alter table public.time_slots enable row level security;
alter table public.cafeteria_tables enable row level security;
alter table public.cafeteria_seats enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_resource_claims enable row level security;

drop policy if exists "Public can read active lunch rounds" on public.lunch_rounds;
create policy "Public can read active lunch rounds"
on public.lunch_rounds for select
to anon, authenticated
using (is_active);

drop policy if exists "Public can read active time slots" on public.time_slots;
create policy "Public can read active time slots"
on public.time_slots for select
to anon, authenticated
using (is_active);

drop policy if exists "Public can read active cafeteria tables" on public.cafeteria_tables;
create policy "Public can read active cafeteria tables"
on public.cafeteria_tables for select
to anon, authenticated
using (is_active);

drop policy if exists "Public can read active cafeteria seats" on public.cafeteria_seats;
create policy "Public can read active cafeteria seats"
on public.cafeteria_seats for select
to anon, authenticated
using (is_active);

drop policy if exists "Users can read their own student profile" on public.student_profiles;
create policy "Users can read their own student profile"
on public.student_profiles for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "Users can read their own bookings" on public.bookings;
create policy "Users can read their own bookings"
on public.bookings for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "Users can read claims for their own bookings" on public.booking_resource_claims;
create policy "Users can read claims for their own bookings"
on public.booking_resource_claims for select
to authenticated
using (
  exists (
    select 1
    from public.bookings b
    where b.id = booking_id and b.user_id = auth.uid()
  )
);

-- No direct INSERT/UPDATE/DELETE grants exist for client roles. Mutations must
-- pass through the validated, atomic RPC functions above.
revoke all on public.student_profiles from anon, authenticated;
revoke all on public.bookings from anon, authenticated;
revoke all on public.booking_resource_claims from anon, authenticated;

grant select on public.student_profiles to authenticated;
grant select on public.bookings to authenticated;
grant select on public.booking_resource_claims to authenticated;

grant select on public.lunch_rounds to anon, authenticated;
grant select on public.time_slots to anon, authenticated;
grant select on public.cafeteria_tables to anon, authenticated;
grant select on public.cafeteria_seats to anon, authenticated;

revoke all on function public.create_smart_canteen_booking(
  text, smallint, smallint, text, date, uuid, uuid, uuid[]
) from public;
revoke all on function public.cancel_smart_canteen_booking(uuid, text) from public;
revoke all on function public.get_smart_canteen_unavailable_resources(date, uuid) from public;

grant execute on function public.create_smart_canteen_booking(
  text, smallint, smallint, text, date, uuid, uuid, uuid[]
) to authenticated;
grant execute on function public.cancel_smart_canteen_booking(uuid, text) to authenticated;
grant execute on function public.get_smart_canteen_unavailable_resources(date, uuid)
to anon, authenticated;

commit;
