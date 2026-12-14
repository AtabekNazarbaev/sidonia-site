import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useT } from "../i18n";
import { SALON, DEMO } from "../config";

/* ---------- иконки (простые линейные, медного цвета) ---------- */
export const Icon = {
  phone: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>,
  pin: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>,
  clock: <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
  chair: <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 8h20v12H14zM10 20h28v6H10zM16 26v6h16v-6M24 32v8M14 40h20M38 22h4M6 22h4" /></svg>,
  telegram: <svg viewBox="0 0 24 24" aria-hidden="true" className="ic-fill"><path d="M21.4 3.6 2.9 10.7c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.1.8.7.8.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.2-14.9c.3-1.3-.5-1.9-1.5-1.6ZM8.5 13.4l9.6-6.1c.5-.3.9-.1.5.2l-8 7.2-.3 3.3-1.8-4.6Z" /></svg>,
  arrowL: <svg viewBox="0 0 48 12" aria-hidden="true"><path d="M47 6H2M7 1 2 6l5 5" /></svg>,
  arrowR: <svg viewBox="0 0 48 12" aria-hidden="true"><path d="M1 6h45M41 1l5 5-5 5" /></svg>,
  burger: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>,
  close: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>,
};

/** Переход к разделу главной страницы с любой страницы */
export function useGoToSection() {
  const loc = useLocation();
  const nav = useNavigate();
  return (id: string) => {
    if (loc.pathname === "/") document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    else nav("/", { state: { scrollTo: id } });
  };
}

function LangSwitch() {
  const { lang, setLang } = useT();
  return (
    <div className="lang" role="group" aria-label="Язык / Til">
      <button type="button" aria-pressed={lang === "ru"} onClick={() => setLang("ru")}>RU</button>
      <button type="button" aria-pressed={lang === "kaa"} onClick={() => setLang("kaa")} lang="kaa">QQ</button>
    </div>
  );
}

export function Logo() {
  return <Link to="/" className="logo">Sidoni<span>a</span></Link>;
}

export function Header() {
  const { t, lang } = useT();
  const go = useGoToSection();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  const items: [string, string][] = [["top", t.navHome], ["about", t.navAbout], ["services", t.navServices], ["masters", t.navMasters], ["contacts", t.navContacts]];
  return (
    <header className="hdr">
      <div className="hdr__in">
        <Logo />
        <nav className={`nav${open ? " nav--open" : ""}`} aria-label={t.menu}>
          {items.map(([id, label]) => (
            <a key={id} href={`/#${id}`} className={id === "top" && loc.pathname === "/" ? "is-active" : undefined}
              onClick={(e) => { e.preventDefault(); setOpen(false); go(id); }}>{label}</a>
          ))}
        </nav>
        <div className="hdr__contact">
          <a href={SALON.phoneHref} className="hdr__phone">{Icon.phone}<span>{SALON.phone}<small>{SALON.hours[lang]}</small></span></a>
          <LangSwitch />
          <button className="burger" aria-expanded={open} aria-label={t.menu} onClick={() => setOpen(!open)}>{open ? Icon.close : Icon.burger}</button>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  const { t, lang } = useT();
  const go = useGoToSection();
  return (
    <footer className="ftr" id="contacts">
      <div className="ftr__in">
        <div className="ftr__brand">
          <Logo />
          <p>{t.heroText}</p>
        </div>
        <nav className="ftr__nav" aria-label={t.menu}>
          {([["about", t.navAbout], ["services", t.navServices], ["masters", t.navMasters]] as const).map(([id, l]) => (
            <a key={id} href={`/#${id}`} onClick={(e) => { e.preventDefault(); go(id); }}>{l}</a>
          ))}
          <Link to="/book">{t.book}</Link>
        </nav>
        <ul className="ftr__contacts">
          <li>{Icon.pin}<span>{SALON.address[lang]}<br /><a href={SALON.mapUrl} target="_blank" rel="noreferrer">{t.openMap}</a></span></li>
          <li>{Icon.phone}<a href={SALON.phoneHref}>{SALON.phone}</a></li>
          <li>{Icon.clock}<span>{SALON.hours[lang]}</span></li>
          <li>{Icon.telegram}<a href={`https://t.me/${SALON.telegramBot}`} target="_blank" rel="noreferrer">@{SALON.telegramBot}</a></li>
        </ul>
      </div>
      <div className="ftr__bottom">
        <span>© {new Date().getFullYear()} Sidonia</span>
        <Link to="/privacy">{t.privacy}</Link>
        <span>{t.photoCredit}</span>
      </div>
    </footer>
  );
}

export function Page({ children }: { children: ReactNode }) {
  const { lang } = useT();
  return (
    <>
      {DEMO && <div className="demo-note">{lang === "ru" ? "Демо-версия: данные примерные, Telegram имитируется." : "Demo versiya: maǵlıwmatlar úlgi ushın, Telegram imitaciya etiledi."}</div>}
      <Header />
      <main>{children}</main>
    </>
  );
}

export function Avatar({ name, photo, top }: { name: string; photo?: string | null; top?: boolean }) {
  return (
    <div className={`avatar${top ? " avatar--top" : ""}`} aria-hidden="true">
      {photo ? <img src={photo} alt="" loading="lazy" /> : name.slice(0, 1)}
    </div>
  );
}

/** Карточка-портрет мастера: фото или монограмма */
export function Portrait({ name, photo, top }: { name: string; photo?: string | null; top?: boolean }) {
  return (
    <div className={`portrait${top ? " portrait--top" : ""}`} aria-hidden="true">
      {photo ? <img src={photo} alt="" loading="lazy" /> : <span>{name.slice(0, 1)}</span>}
    </div>
  );
}

export const Tick = () => (
  <span className="tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" /></svg></span>
);
