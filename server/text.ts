// Тексты бота на русском и каракалпакском + форматирование дат и цен.
import type { Lang } from "./env";
import { localDate, localMinutes, minToHhmm, isoWeekday } from "./time";

const T = {
  ru: {
    askContact: "Чтобы подтвердить запись, нажмите кнопку ниже и поделитесь номером телефона.",
    shareBtn: "📱 Поделиться номером",
    notOwnContact: "Пожалуйста, отправьте свой номер кнопкой ниже.",
    phoneOk: "Номер подтверждён ✅",
    confirmed: "Вы записаны!\n\n{details}\n\nМы напомним о записи за день и за 2 часа.",
    details: "{service}\nМастер: {master}\n{date}, {time}\nЦена: {price} сум",
    expired: "Ссылка устарела: время держится за вами 10 минут. Пожалуйста, запишитесь заново на сайте: {url}",
    alreadyConfirmed: "Эта запись уже подтверждена ✅",
    welcome: "Здравствуйте! Это бот салона {salon}. Записаться можно на сайте: {url}\n\nМастерам салона: нажмите «Поделиться номером», чтобы подключить вход в панель.",
    staffLinked: "Готово, {name}! Теперь коды входа в панель мастера будут приходить сюда.",
    unknownContact: "Номер получен. Чтобы записаться, откройте сайт: {url}",
    cancelBtn: "❌ Отменить запись",
    comeBtn: "✅ Приду",
    cancelled: "Запись отменена. Будем рады видеть вас в другой раз: {url}",
    cannotCancel: "Эту запись уже нельзя отменить.",
    attendOk: "Спасибо! Ждём вас 🙌",
    remind24: "Напоминаем: завтра у вас запись.\n\n{details}",
    remind2: "Через 2 часа у вас запись.\n\n{details}",
    staffCancelled: "К сожалению, мастер отменил вашу запись:\n\n{details}\n\nВыберите другое время на сайте: {url}",
    myNone: "У вас нет предстоящих записей.",
    myList: "Ваши записи:",
    loginCode: "Код входа в панель мастера: {code}\nДействует 5 минут. Никому его не сообщайте.",
    months: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
    weekdays: ["понедельник", "вторник", "среда", "четверг", "пятница", "суббота", "воскресенье"],
  },
  kaa: {
    askContact: "Jazılıwdı tastıyıqlaw ushın tómendegi túymeni basıp, telefon nomerińizdi jiberiń.",
    shareBtn: "📱 Nomerdi jiberiw",
    notOwnContact: "Óz nomerińizdi tómendegi túyme arqalı jiberiń.",
    phoneOk: "Nomer tastıyıqlandı ✅",
    confirmed: "Siz jazıldıńız!\n\n{details}\n\nJazılıw haqqında bir kún hám 2 saat aldın eskertemiz.",
    details: "{service}\nSheber: {master}\n{date}, saat {time}\nBahası: {price} sum",
    expired: "Silteme eskirdi: waqıt siz ushın 10 minut saqlanadı. Iltimas, saytta qaytadan jazılıń: {url}",
    alreadyConfirmed: "Bul jazılıw áldeqashan tastıyıqlanǵan ✅",
    welcome: "Assalawma áleykum! Bul {salon} salonınıń boti. Saytta jazılıwıńız múmkin: {url}\n\nSalon sheberleri ushın: panelge kiriwdi baylanıstırıw ushın «Nomerdi jiberiw» túymesin basıń.",
    staffLinked: "Tayın, {name}! Endi sheber paneline kiriw kodları usı jerge keledi.",
    unknownContact: "Nomer alındı. Jazılıw ushın saytqa kiriń: {url}",
    cancelBtn: "❌ Jazılıwdı biykarlaw",
    comeBtn: "✅ Kelemen",
    cancelled: "Jazılıw biykarlandı. Basqa waqıtta kútip qalamız: {url}",
    cannotCancel: "Bul jazılıwdı endi biykarlaw múmkin emes.",
    attendOk: "Raxmet! Sizdi kútemiz 🙌",
    remind24: "Eskertemiz: erteń sizde jazılıw bar.\n\n{details}",
    remind2: "2 saattan keyin sizde jazılıw bar.\n\n{details}",
    staffCancelled: "Ókinishke oray, sheber jazılıwıńızdı biykarladı:\n\n{details}\n\nSaytta basqa waqıt tańlań: {url}",
    myNone: "Sizde aldaǵı jazılıwlar joq.",
    myList: "Sizdiń jazılıwlarıńız:",
    loginCode: "Sheber paneline kiriw kodı: {code}\n5 minut ámel etedi. Hesh kimge aytpań.",
    months: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentyabr", "oktyabr", "noyabr", "dekabr"],
    weekdays: ["dúysenbi", "siyshembi", "sárshembi", "piyshembi", "juma", "shembi", "ekshembi"],
  },
} as const;

type Key = Exclude<keyof (typeof T)["ru"], "months" | "weekdays">;

export function t(lang: Lang, key: Key, vars: Record<string, string | number> = {}): string {
  return T[lang][key].replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}

export function formatPrice(n: number): string {
  return n.toLocaleString("ru-RU").replace(/ /g, " ");
}

export function formatDate(d: Date, lang: Lang): string {
  const date = localDate(d);
  const [, m, day] = date.split("-").map(Number);
  const wd = T[lang].weekdays[isoWeekday(date) - 1];
  return lang === "ru" ? `${day} ${T.ru.months[m - 1]}, ${wd}` : `${day}-${T.kaa.months[m - 1]}, ${wd}`;
}

export interface ApptView {
  service_ru: string; service_kaa: string; master: string; starts_at: Date; price: number;
}

export function details(a: ApptView, lang: Lang): string {
  return t(lang, "details", {
    service: lang === "ru" ? a.service_ru : a.service_kaa,
    master: a.master,
    date: formatDate(a.starts_at, lang),
    time: minToHhmm(localMinutes(a.starts_at)),
    price: formatPrice(a.price),
  });
}
