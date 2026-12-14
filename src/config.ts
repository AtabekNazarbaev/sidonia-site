// Данные салона. Замените на настоящие перед запуском.
export const SALON = {
  name: "Sidonia",
  phone: "+998 61 000 00 00",
  phoneHref: "tel:+998610000000",
  address: { ru: "г. Нукус, ул. Аллаяра Досназарова, 28", kaa: "Nókis q., Allayar Dosnazarov kóshesi, 28" },
  hours: { ru: "Каждый день 9:00–20:00", kaa: "Hár kúni 9:00–20:00" },
  mapUrl: "https://yandex.uz/maps/?text=" + encodeURIComponent("Нукус, улица Аллаяра Досназарова, 28"),
  instagram: "https://instagram.com/",
  telegramBot: import.meta.env.VITE_TELEGRAM_BOT_USERNAME ?? "sidonia_salon_bot",
  // Реквизиты для политики конфиденциальности
  legalName: "«Sidonia» MChJ (ООО)",
  legalAddress: "Республика Каракалпакстан, г. Нукус, ул. Аллаяра Досназарова, 28",
  email: "info@sidonia.uz",
};

export const TURNSTILE_SITE_KEY: string | undefined = import.meta.env.VITE_TURNSTILE_SITE_KEY;

/** Демо-режим: сайт работает без сервера, на примерных данных (для показа владельцу) */
export const DEMO = import.meta.env.VITE_DEMO === "1";

/** Фото с Unsplash (бесплатная лицензия Unsplash). Замените на свои фото салона, когда они появятся. */
const U = (id: string, w = 900, h?: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=70&w=${w}${h ? `&h=${h}` : ""}`;

export const PHOTOS = {
  heroMan: U("1754473397061-e18dc1091855", 760, 980),
  heroWoman: U("1758783504873-8e5015efeaca", 760, 980),
  interior: U("1585747860715-2ba37e788b70", 1000, 720),
  chairs: U("1621645582931-d1d3e6564943", 760, 900),
  why: U("1549271568-e87e07c5406b", 700, 860),
  category: {
    men: U("1503951914875-452162b0f3f1", 900, 560),
    women: U("1700760934268-8aa0ef52ce0a", 900, 560),
    nails: U("1604902396830-aca29e19b067", 900, 560),
  } as Record<string, string>,
  service: {
    2: U("1672642150228-3fcd5826ec26", 900, 560),
    3: U("1532710093739-9470acff878f", 900, 560),
    4: U("1532710093739-9470acff878f", 900, 560),
    6: U("1517832606299-7ae9b720a186", 900, 560),
    9: U("1629397685944-7073f5589754", 900, 560),
    10: U("1712213396688-c6f2d536671f", 900, 560),
    11: U("1672788694268-ecc234591d31", 900, 560),
    16: U("1587729927069-ef3b7a5ab9b4", 900, 560),
    17: U("1519014816548-bf5fe059798b", 900, 560),
  } as Record<number, string>,
  styles: [
    U("1647140655214-e4a2d914971f", 520, 640),
    U("1629397685944-7073f5589754", 520, 640),
    U("1532710093739-9470acff878f", 520, 640),
    U("1672788694268-ecc234591d31", 520, 640),
    U("1567894340315-735d7c361db0", 520, 640),
    U("1587729927069-ef3b7a5ab9b4", 520, 640),
    U("1672642150228-3fcd5826ec26", 520, 640),
    U("1712213396688-c6f2d536671f", 520, 640),
  ],
};
