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
