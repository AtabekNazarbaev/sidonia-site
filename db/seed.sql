-- Стартовые данные: категории, услуги, 3 барбера, 5 женских мастеров, графики.
-- Цены и длительность взяты как средние по рынку Узбекистана с поправкой на Нукус.
-- Перед запуском замените имена, телефоны и цены на настоящие (это можно сделать и потом в Supabase → Table Editor).

insert into categories (id, name_ru, name_kaa, sort) values
  ('men',   'Мужской зал',      'Erler zalı',      1),
  ('women', 'Женский зал',      'Hayallar zalı',   2),
  ('nails', 'Ногтевой сервис',  'Tırnaq servisi',  3);

insert into services (id, category_id, name_ru, name_kaa, desc_ru, desc_kaa, duration_min, base_price, sort) values
  -- Мужской зал
  (1,  'men', 'Мужская стрижка',            'Erler shash alıwı',
       'Ножницы и машинка, мытьё головы и укладка',            'Qayshı hám mashinka, bas juwıw hám ukladka',        60,  70000, 1),
  (2,  'men', 'Стрижка машинкой',           'Mashinka menen shash alıw',
       'Одна-две насадки, быстро и аккуратно',                 'Bir-eki nasadka, tez hám uqıplı',                   30,  40000, 2),
  (3,  'men', 'Стрижка + борода',           'Shash alıw + saqal',
       'Стрижка и моделирование бороды',                       'Shash alıw hám saqaldı modellestiriw',              90, 100000, 3),
  (4,  'men', 'Моделирование бороды',       'Saqaldı modellestiriw',
       'Форма, контур, горячее полотенце',                     'Forma, kontur, ıssı súlgi',                         30,  40000, 4),
  (5,  'men', 'Детская стрижка (до 12 лет)', 'Balalar shash alıwı (12 jasqa shekem)',
       '',                                                     '',                                                  45,  50000, 5),
  (6,  'men', 'Бритьё опасной бритвой',     'Ustara menen qırınıw',
       'Распаривание, бритьё, уход после',                     'Bıwlaw, qırınıw, keyingi kútim',                    45,  60000, 6),
  -- Женский зал
  (7,  'women', 'Женская стрижка',          'Hayallar shash alıwı',
       'Стрижка любой длины, мытьё и укладка',                 'Hár qanday uzınlıqta, juwıw hám ukladka',           60,  90000, 1),
  (8,  'women', 'Стрижка кончиков',         'Shash ushların alıw',
       '',                                                     '',                                                  30,  50000, 2),
  (9,  'women', 'Укладка',                  'Ukladka',
       'Брашинг, локоны или прямые волосы',                    'Brashing, buyralar yamasa tegis shash',             45,  70000, 3),
  (10, 'women', 'Окрашивание в один тон',   'Bir reńge boyaw',
       'Краситель салона включён',                             'Salon boyawı bahasına kiredi',                     120, 250000, 4),
  (11, 'women', 'Сложное окрашивание',      'Quramalı boyaw',
       'Балаяж, шатуш, AirTouch. Точная цена зависит от длины', 'Balayaj, shatush, AirTouch. Anıq baha uzınlıqqa baylanıslı', 240, 600000, 5),
  (12, 'women', 'Детская стрижка для девочек', 'Qız balalar shash alıwı',
       '',                                                     '',                                                  45,  50000, 6),
  -- Ногтевой сервис
  (13, 'nails', 'Маникюр без покрытия',     'Manikyur (qaplamasız)',
       '',                                                     '',                                                  60,  60000, 1),
  (14, 'nails', 'Маникюр + гель-лак',       'Manikyur + gel-lak',
       'Однотонное покрытие',                                  'Bir reńli qaplama',                                 90, 100000, 2),
  (15, 'nails', 'Снятие + маникюр + гель-лак', 'Alıw + manikyur + gel-lak',
       'Снятие старого покрытия включено',                     'Eski qaplamanı alıw bahasına kiredi',              120, 120000, 3),
  (16, 'nails', 'Наращивание ногтей',       'Tırnaqtı uzartıw',
       'Гель, любая форма',                                    'Gel, qálegen forma',                               150, 200000, 4),
  (17, 'nails', 'Педикюр + гель-лак',       'Pedikyur + gel-lak',
       '',                                                     '',                                                  90, 130000, 5);
select setval('services_id_seq', 17);

insert into staff (id, name, category_id, level, title_ru, title_kaa, phone, is_owner, sort, slug) values
  (1, 'Азамат',   'men',   'top',    'Топ-барбер',            'Top-barber',             '+998900000001', false, 1, 'azamat'),
  (2, 'Бахтияр',  'men',   'master', 'Барбер',                'Barber',                 '+998900000002', false, 2, 'bakhtiyar'),
  (3, 'Ерлан',    'men',   'master', 'Барбер',                'Barber',                 '+998900000003', false, 3, 'erlan'),
  (4, 'Гулнара',  'women', 'top',    'Топ-стилист',           'Top-stilist',            '+998900000004', false, 1, 'gulnara'),
  (5, 'Айгерим',  'women', 'master', 'Стилист',               'Stilist',                '+998900000005', false, 2, 'aygerim'),
  (6, 'Дилноза',  'women', 'master', 'Стилист-колорист',      'Stilist-kolorist',       '+998900000006', false, 3, 'dilnoza'),
  (7, 'Мадина',   'nails', 'top',    'Топ-мастер маникюра',   'Top-manikyur sheberi',   '+998900000007', false, 1, 'madina'),
  (8, 'Зарина',   'nails', 'master', 'Мастер маникюра',       'Manikyur sheberi',       '+998900000008', false, 2, 'zarina'),
  (9, 'Владелец', null,    'master', 'Владелец салона',       'Salon iyesi',            '+998900000009', true,  0, 'owner');
select setval('staff_id_seq', 9);

-- Каждый мастер делает все услуги своей категории.
-- Топ-мастер: цена на 20 % выше (округлено до 5 000 сум).
insert into staff_services (staff_id, service_id, price)
select st.id, sv.id,
       case when st.level = 'top' then (round(sv.base_price * 1.2 / 5000.0) * 5000)::int
            else sv.base_price end
from staff st
join services sv on sv.category_id = st.category_id
where not st.is_owner;

-- Стилисту-колористу сложное окрашивание по цене топа: пример персональной цены
update staff_services set price = 700000 where staff_id = 6 and service_id = 11;
-- Айгерим не делает сложное окрашивание: пример услуги, которой у мастера нет
delete from staff_services where staff_id = 5 and service_id = 11;

-- Графики. Салон работает каждый день, у каждого мастера свой выходной.
-- Барберы: 10:00–20:00, перерыв 14:00–15:00
insert into work_hours (staff_id, weekday, start_time, end_time, break_start, break_end)
select s.id, d, '10:00', '20:00', '14:00', '15:00'
from staff s, generate_series(1, 7) d
where s.category_id = 'men'
  and not (s.id = 1 and d = 1)   -- Азамат: выходной в понедельник
  and not (s.id = 2 and d = 2)   -- Бахтияр: вторник
  and not (s.id = 3 and d = 3);  -- Ерлан: среда

-- Женский зал: 09:00–19:00, перерыв 13:00–14:00
insert into work_hours (staff_id, weekday, start_time, end_time, break_start, break_end)
select s.id, d, '09:00', '19:00', '13:00', '14:00'
from staff s, generate_series(1, 7) d
where s.category_id = 'women'
  and not (s.id = 4 and d in (1, 7))  -- Гулнара: понедельник и воскресенье
  and not (s.id = 5 and d = 2)        -- Айгерим: вторник
  and not (s.id = 6 and d = 4);       -- Дилноза: четверг

-- Ногтевой сервис: 10:00–19:00, перерыв 14:00–15:00
insert into work_hours (staff_id, weekday, start_time, end_time, break_start, break_end)
select s.id, d, '10:00', '19:00', '14:00', '15:00'
from staff s, generate_series(1, 7) d
where s.category_id = 'nails'
  and not (s.id = 7 and d = 1)   -- Мадина: понедельник
  and not (s.id = 8 and d = 5);  -- Зарина: пятница
