// Переводы сайта: русский и каракалпакский (латиница).
// Каракалпакские тексты стоит проверить у носителя языка перед запуском.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "ru" | "kaa";

const dict = {
  ru: {
    langName: "Рус",
    pricesTitle: "Услуги и цены",
    pricesLead: "Цена зависит от мастера. Нажмите на услугу, чтобы выбрать время.",
    teamLead: "Топ-мастера отмечены золотой рамкой.",
    howTitle: "Как записаться",
    how: [["Услуга и мастер", "Цены видны сразу, у каждого мастера своя."], ["Свободное время", "Показываем только реальные окошки, без звонков."], ["Подтверждение в Telegram", "Одно нажатие «Поделиться номером». Напомним за день и за 2 часа."]],
    visitTitle: "Ждём вас",
    address: "Адрес",
    hoursT: "Часы работы",
    phoneT: "Телефон",
    heroLead: "Барбершоп, женский зал и ногтевой сервис в одном месте.",
    heroLead2: "Запись онлайн за минуту.",
    seePrices: "Цены",
    factMasters: "мастеров",
    factHalls: "зала",
    factOpen: "без выходных",
    choose: "Выбрать",
    book: "Записаться",
    heroLine: "Стрижки, окрашивание и маникюр в Нукусе. Выберите мастера и свободное время, подтверждение придёт в Telegram.",
    halls: "Залы",
    from: "от",
    sum: "сум",
    min: "мин",
    masters: "Мастера",
    contacts: "Контакты",
    openMap: "Открыть на карте",
    privacy: "Политика конфиденциальности",
    forStaff: "Вход для мастеров",
    stepService: "Услуга",
    stepMaster: "Мастер",
    stepTime: "Время",
    stepConfirm: "Подтверждение",
    chooseService: "Выберите услугу",
    chooseMaster: "Выберите мастера",
    chooseTime: "Выберите день и время",
    yourName: "Как вас зовут",
    namePlaceholder: "Имя",
    consent: "Я согласен(на) на обработку моих персональных данных (имя, номер телефона, Telegram) для записи и напоминаний, в том числе на их хранение на сервере в Германии, согласно",
    consentLink: "политике конфиденциальности",
    confirmTg: "Подтвердить в Telegram",
    tgHint: "Откроется бот салона. Нажмите «Поделиться номером» — и запись подтвердится. Время держится за вами 10 минут.",
    waiting: "Ждём подтверждения в Telegram",
    waitingHint: "Откройте бота и нажмите «Поделиться номером». Эта страница обновится сама.",
    openTgAgain: "Открыть Telegram",
    timeLeft: "Осталось",
    done: "Вы записаны",
    doneHint: "Подтверждение и напоминания придут в Telegram. Отменить запись можно там же.",
    bookAnother: "Записаться ещё",
    expired: "Время брони истекло",
    expiredHint: "Запись не подтвердили за 10 минут, и время освободилось. Выберите время ещё раз.",
    chooseAgain: "Выбрать время",
    back: "Назад",
    next: "Далее",
    change: "Изменить",
    noSlots: "В этот день нет свободного времени",
    dayOff: "выходной",
    moreDays: "Ещё две недели",
    morning: "Утро",
    afternoon: "День",
    evening: "Вечер",
    total: "Итого",
    errSlotTaken: "Это время только что заняли. Выберите другое.",
    errRate: "Слишком много попыток. Попробуйте через час или позвоните нам.",
    errCaptcha: "Проверка «я не робот» не пройдена. Обновите страницу.",
    errName: "Введите имя от 2 до 60 символов.",
    errConsent: "Нужно согласие на обработку данных, иначе мы не сможем вас записать.",
    errGeneric: "Не получилось записаться. Проверьте интернет и попробуйте ещё раз.",
    loading: "Загрузка…",
    weekdaysShort: ["пн", "вт", "ср", "чт", "пт", "сб", "вс"],
    months: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
    today: "сегодня",
    tomorrow: "завтра",
  },
  kaa: {
    langName: "Qq",
    pricesTitle: "Xızmetler hám bahalar",
    pricesLead: "Baha sheberge baylanıslı. Waqıt tańlaw ushın xızmetti basıń.",
    teamLead: "Top-sheberler altın ramka menen belgilengen.",
    howTitle: "Qalay jazılıw kerek",
    how: [["Xızmet hám sheber", "Bahalar birden kórinedi, hár sheberdiń óz bahası bar."], ["Bos waqıt", "Tek haqıyqıy bos waqıtlardı kórsetemiz, qońırawsız."], ["Telegramda tastıyıqlaw", "«Nomerdi jiberiw» túymesin bir ret basıń. Bir kún hám 2 saat aldın eskertemiz."]],
    visitTitle: "Sizdi kútemiz",
    address: "Mánzil",
    hoursT: "Jumıs waqtı",
    phoneT: "Telefon",
    heroLead: "Barbershop, hayallar zalı hám tırnaq servisi bir jerde.",
    heroLead2: "Bir minutta onlayn jazılıw.",
    seePrices: "Bahalar",
    factMasters: "sheber",
    factHalls: "zal",
    factOpen: "dem alıssız",
    choose: "Tańlaw",
    book: "Jazılıw",
    heroLine: "Nókiste shash alıw, boyaw hám manikyur. Sheberdi hám bos waqıttı tańlań, tastıyıqlaw Telegramǵa keledi.",
    halls: "Zallar",
    from: "",
    sum: "sumnan",
    min: "minut",
    masters: "Sheberler",
    contacts: "Baylanıs",
    openMap: "Kartada ashıw",
    privacy: "Qupıyalılıq siyasatı",
    forStaff: "Sheberler ushın kiriw",
    stepService: "Xızmet",
    stepMaster: "Sheber",
    stepTime: "Waqıt",
    stepConfirm: "Tastıyıqlaw",
    chooseService: "Xızmetti tańlań",
    chooseMaster: "Sheberdi tańlań",
    chooseTime: "Kún hám waqıttı tańlań",
    yourName: "Atıńız kim",
    namePlaceholder: "Atı",
    consent: "Jazılıw hám eskertiwler ushın jeke maǵlıwmatlarımdı (atı, telefon nomeri, Telegram) qayta islewge, sonıń ishinde olardı Germaniyadaǵı serverde saqlawǵa razılıq beremen. Tolıq maǵlıwmat:",
    consentLink: "qupıyalılıq siyasatı",
    confirmTg: "Telegramda tastıyıqlaw",
    tgHint: "Salon boti ashıladı. «Nomerdi jiberiw» túymesin basıń — jazılıw tastıyıqlanadı. Waqıt siz ushın 10 minut saqlanadı.",
    waiting: "Telegramda tastıyıqlawdı kútemiz",
    waitingHint: "Botti ashıp, «Nomerdi jiberiw» túymesin basıń. Bul bet ózi jańalanadı.",
    openTgAgain: "Telegramdı ashıw",
    timeLeft: "Qaldı",
    done: "Siz jazıldıńız",
    doneHint: "Tastıyıqlaw hám eskertiwler Telegramǵa keledi. Jazılıwdı sol jerde biykarlaw múmkin.",
    bookAnother: "Jáne jazılıw",
    expired: "Bron waqtı tawsıldı",
    expiredHint: "Jazılıw 10 minut ishinde tastıyıqlanbadı hám waqıt bosadı. Waqıttı qaytadan tańlań.",
    chooseAgain: "Waqıt tańlaw",
    back: "Artqa",
    next: "Keyingi",
    change: "Ózgertiw",
    noSlots: "Bul kúni bos waqıt joq",
    dayOff: "dem alıs",
    moreDays: "Jáne eki hápte",
    morning: "Azanda",
    afternoon: "Túste",
    evening: "Keshte",
    total: "Jámi",
    errSlotTaken: "Bul waqıt házir ǵana bánt boldı. Basqa waqıt tańlań.",
    errRate: "Urınıwlar júdá kóp. Bir saattan soń qaytalań yamasa bizge qońıraw etiń.",
    errCaptcha: "«Men robot emespen» tekseriwi ótpedi. Betti jańalań.",
    errName: "Atıńızdı 2–60 belgi aralıǵında jazıń.",
    errConsent: "Maǵlıwmatlardı qayta islewge razılıq kerek, onsız sizdi jaza almaymız.",
    errGeneric: "Jazılıw ámelge aspadı. Internetti tekserip, qaytadan urınıń.",
    loading: "Júklenbekte…",
    weekdaysShort: ["dú", "si", "sá", "pi", "ju", "sh", "ek"],
    months: ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentyabr", "oktyabr", "noyabr", "dekabr"],
    today: "búgin",
    tomorrow: "erteń",
  },
} as const;

export type Dict = (typeof dict)["ru"];

const Ctx = createContext<{ lang: Lang; t: Dict; setLang: (l: Lang) => void }>({ lang: "ru", t: dict.ru as Dict, setLang: () => {} });

function readLang(): Lang {
  try { return localStorage.getItem("lang") === "kaa" ? "kaa" : "ru"; } catch { return "ru"; }
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);
  useEffect(() => { document.documentElement.lang = lang === "kaa" ? "kaa" : "ru"; }, [lang]);
  const setLang = (l: Lang) => {
    setLangState(l);
    try { localStorage.setItem("lang", l); } catch { /* приватный режим браузера */ }
  };
  return <Ctx.Provider value={{ lang, t: dict[lang] as Dict, setLang }}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx);

/** 85000 → «85 000» */
export const money = (n: number) => n.toLocaleString("ru-RU").replace(/ /g, " ");

/** Цена «от 40 000 сум» / «40 000 sumnan» */
export function priceFrom(t: Dict, lang: Lang, n: number) {
  return lang === "ru" ? `${t.from} ${money(n)} ${t.sum}` : `${money(n)} ${t.sum}`;
}

export function priceExact(lang: Lang, n: number) {
  return `${money(n)} ${lang === "ru" ? "сум" : "sum"}`;
}

export function dayLabel(t: Dict, lang: Lang, date: string) {
  const [, m, d] = date.split("-").map(Number);
  return lang === "ru" ? `${d} ${t.months[m - 1]}` : `${d}-${t.months[m - 1]}`;
}

export function weekdayIdx(date: string) {
  const w = new Date(date + "T00:00:00Z").getUTCDay();
  return w === 0 ? 6 : w - 1;
}
