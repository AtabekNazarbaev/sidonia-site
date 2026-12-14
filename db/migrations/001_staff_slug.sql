-- Личные ссылки мастеров: sidonia.pages.dev/master/<slug>
alter table staff add column if not exists slug text unique;
update staff set slug = v.slug from (values
  (1, 'azamat'), (2, 'bakhtiyar'), (3, 'erlan'), (4, 'gulnara'), (5, 'aygerim'),
  (6, 'dilnoza'), (7, 'madina'), (8, 'zarina'), (9, 'owner')
) as v(id, slug) where staff.id = v.id and staff.slug is null;
alter table staff add constraint staff_slug_format check (slug is null or slug ~ '^[a-z0-9-]{2,40}$');
