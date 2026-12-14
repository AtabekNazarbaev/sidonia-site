-- Напоминания по расписанию: каждые 15 минут Supabase сам вызывает адрес сайта.
-- Запускать после того, как сайт опубликован. Замените два значения в <...>.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'salon-reminders',
  '*/15 * * * *',
  $$
  select net.http_post(
    url     := 'https://<ВАШ-САЙТ>.pages.dev/api/cron/reminders',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', '<CRON_SECRET>'),
    body    := '{}'::jsonb
  );
  $$
);

-- Проверить, что задача создана:      select * from cron.job;
-- Посмотреть последние запуски:       select * from cron.job_run_details order by start_time desc limit 5;
-- Удалить задачу:                     select cron.unschedule('salon-reminders');
