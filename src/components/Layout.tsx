import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useT } from "../i18n";
import { SALON, DEMO } from "../config";

/** Полоса-орнамент: ступенчатые ромбы по мотивам каракалпакской вышивки */
export function Band({ hero }: { hero?: boolean }) {
  return (
    <svg className={`band${hero ? " band--hero" : ""}`} aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id="orn" width="44" height="22" patternUnits="userSpaceOnUse">
          <rect width="44" height="22" fill="#26347a" />
          <path d="M22 1l2 2v2h2l2 2v2h2l2 2-2 2h-2v2l-2 2h-2v2l-2 2-2-2v-2h-2l-2-2v-2h-2l-2-2 2-2h2V7l2-2h2V3z" fill="#a8323a" />
          <path d="M22 7l4 4-4 4-4-4z" fill="#f2a93b" />
          <path d="M0 11l3-3v6zM44 11l-3-3v6z" fill="#f2a93b" />
        </pattern>
      </defs>
      <rect width="100%" height="22" fill="url(#orn)" />
    </svg>
  );
}

/** Знак салона: ступенчатый ромб */
export function Mark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2l3 3v3h3l3 3v3h3l2 2-2 2h-3v3l-3 3h-3v3l-3 3-3-3v-3h-3l-3-3v-3H4l-2-2 2-2h3v-3l3-3h3V5z" fill="#a8323a" />
      <path d="M16 10l6 6-6 6-6-6z" fill="#f2a93b" />
    </svg>
  );
}

function LangSwitch() {
  const { lang, setLang } = useT();
  const ref = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const b = ref.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
    if (b) setPill({ left: b.offsetLeft, width: b.offsetWidth });
  }, [lang]);
  return (
    <div className="lang" role="group" aria-label="Язык / Til" ref={ref}>
      {pill && <span className="lang__pill" style={pill} aria-hidden="true" />}
      <button type="button" aria-pressed={lang === "ru"} onClick={() => setLang("ru")}>Рус</button>
      <button type="button" aria-pressed={lang === "kaa"} onClick={() => setLang("kaa")} lang="kaa">Qaraqalpaq</button>
    </div>
  );
}

export function Header() {
  return (
    <header className="top">
      <div className="top__in">
        <Link to="/" className="wordmark"><Mark />{SALON.name}</Link>
        <LangSwitch />
      </div>
    </header>
  );
}

export function Footer() {
  const { t, lang } = useT();
  return (
    <footer className="foot">
      <div className="foot__in">
        <span className="foot__mark">{SALON.name}</span>
        <span>{SALON.address[lang]}</span>
        <Link to="/privacy">{t.privacy}</Link>
        <Link to="/admin">{t.forStaff}</Link>
      </div>
    </footer>
  );
}

export function Page({ children, band = true }: { children: ReactNode; band?: boolean }) {
  const { lang } = useT();
  return (
    <>
      {DEMO && <div className="demo-note">{lang === "ru" ? "Демо-версия: мастера, цены и записи примерные, Telegram имитируется." : "Demo versiya: sheberler, bahalar hám jazılıwlar úlgi ushın, Telegram imitaciya etiledi."}</div>}
      <Header />
      {band && <Band />}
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

export function Portrait({ name, photo, top }: { name: string; photo?: string | null; top?: boolean }) {
  return (
    <div className={`portrait${top ? " portrait--top" : ""}`} aria-hidden="true">
      {photo ? <img src={photo} alt="" loading="lazy" /> : name.slice(0, 1)}
    </div>
  );
}

export const Tick = () => (
  <span className="tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" /></svg></span>
);
