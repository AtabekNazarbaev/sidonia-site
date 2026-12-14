-- Схема базы для онлайн-записи салона (PostgreSQL / Supabase).
-- Запускать один раз: Supabase → SQL Editor → вставить файл → Run.
-- Все времена хранятся в timestamptz; салон работает по времени Нукуса (UTC+5, Asia/Tashkent).

create extension if not exists btree_gist;

-- Категории услуг: мужской зал, женский зал, ногтевой сервис
create table categories (
  id        text primary key,            -- 'men' | 'women' | 'nails'
  name_ru   text not null,
  name_kaa  text not null,
  sort      int  not null default 0
);

create table services (
  id            serial primary key,
  category_id   text not null references categories(id),
  name_ru       text not null,
  name_kaa      text not null,
  desc_ru       text not null default '',
  desc_kaa      text not null default '',
  duration_min  int  not null check (duration_min between 10 and 600),
  base_price    int  not null check (base_price >= 0),   -- в сумах
  sort          int  not null default 0,
  is_active     boolean not null default true
);

-- Сотрудники салона. Владелец тоже может быть здесь (is_owner = true).
create table staff (
  id          serial primary key,
  name        text not null,
  category_id text references categories(id),          -- null у владельца, который не принимает клиентов
  level       text not null default 'master' check (level in ('master','top')),
  title_ru    text not null default '',
  title_kaa   text not null default '',
  photo_url   text,
  phone       text not null unique,                    -- формат +998XXXXXXXXX
  slug        text unique check (slug is null or slug ~ '^[a-z0-9-]{2,40}$'),  -- личная ссылка: /master/<slug>
  is_owner    boolean not null default false,
  is_active   boolean not null default true,
  sort        int not null default 0,
  tg_user_id  bigint unique,                           -- привязывается, когда мастер делится номером с ботом
  tg_chat_id  bigint,
  created_at  timestamptz not null default now()
);

-- Какие услуги делает мастер и по какой цене (у топ-мастера своя цена)
create table staff_services (
  staff_id     int not null references staff(id) on delete cascade,
  service_id   int not null references services(id) on delete cascade,
  price        int not null check (price >= 0),
  duration_min int check (duration_min between 10 and 600),  -- null = как у услуги
  primary key (staff_id, service_id)
);

-- Обычная рабочая неделя мастера. Нет строки на день недели = выходной.
create table work_hours (
  staff_id    int  not null references staff(id) on delete cascade,
  weekday     int  not null check (weekday between 1 and 7),   -- 1 = понедельник … 7 = воскресенье
  start_time  time not null,
  end_time    time not null,
  break_start time,
  break_end   time,
  primary key (staff_id, weekday),
  check (end_time > start_time),
  check ((break_start is null) = (break_end is null)),
  check (break_start is null or (break_start >= start_time and break_end <= end_time and break_end > break_start))
);

-- Исключения на конкретную дату: выходной, отпуск или другие часы
create table day_overrides (
  staff_id    int  not null references staff(id) on delete cascade,
  day         date not null,
  is_off      boolean not null default false,
  start_time  time,
  end_time    time,
  primary key (staff_id, day),
  check (is_off or (start_time is not null and end_time is not null and end_time > start_time))
);

create table clients (
  id          serial primary key,
  phone       text not null unique,
  name        text not null,
  tg_user_id  bigint unique,
  tg_chat_id  bigint,
  lang        text not null default 'ru' check (lang in ('ru','kaa')),
  consent_at  timestamptz,
  created_at  timestamptz not null default now()
);

create table appointments (
  id                   bigserial primary key,
  staff_id             int  not null references staff(id),
  service_id           int  not null references services(id),
  client_id            int  references clients(id),
  client_name          text not null,
  starts_at            timestamptz not null,
  ends_at              timestamptz not null,
  price                int  not null,
  status               text not null default 'pending'
                       check (status in ('pending','confirmed','cancelled','expired','done','no_show')),
  token                text unique,                    -- одноразовый код для подтверждения в Telegram
  pending_expires_at   timestamptz,
  tg_chat_id           bigint,
  lang                 text not null default 'ru' check (lang in ('ru','kaa')),
  ip_hash              text,
  consent_at           timestamptz not null,
  created_at           timestamptz not null default now(),
  confirmed_at         timestamptz,
  cancelled_at         timestamptz,
  cancelled_by         text check (cancelled_by in ('client','staff')),
  reminded_24          boolean not null default false,
  reminded_2           boolean not null default false,
  attendance_confirmed boolean not null default false,
  check (ends_at > starts_at),
  -- Главная защита от двойной записи: у одного мастера не может быть двух
  -- активных записей с пересекающимся временем. Проверяет сама база.
  constraint no_double_booking exclude using gist (
    staff_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('pending','confirmed'))
);

create index appointments_staff_time on appointments (staff_id, starts_at);
create index appointments_reminders on appointments (starts_at) where status = 'confirmed';
create index appointments_ip on appointments (ip_hash, created_at);

-- Одноразовые коды входа в панель мастера (код приходит мастеру в Telegram)
create table staff_login_codes (
  staff_id    int primary key references staff(id) on delete cascade,
  code_hash   text not null,
  expires_at  timestamptz not null,
  attempts    int not null default 0
);

-- Доступ к таблицам только с сервера. Публичный API Supabase (anon / authenticated)
-- не видит ни одной строки: политик нет, значит доступ закрыт.
alter table categories        enable row level security;
alter table services          enable row level security;
alter table staff             enable row level security;
alter table staff_services    enable row level security;
alter table work_hours        enable row level security;
alter table day_overrides     enable row level security;
alter table clients           enable row level security;
alter table appointments      enable row level security;
alter table staff_login_codes enable row level security;
