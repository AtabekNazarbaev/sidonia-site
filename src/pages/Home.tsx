import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useT, priceFrom } from "../i18n";
import { useCatalog } from "../useCatalog";
import { Band, Footer, Page, Portrait } from "../components/Layout";
import Medallion from "../components/Medallion";
import { SALON } from "../config";

export default function Home() {
  const { t, lang } = useT();
  const { data } = useCatalog();
  const nm = (o: { name_ru: string; name_kaa: string }) => (lang === "ru" ? o.name_ru : o.name_kaa);
  const [hall, setHall] = useState("men");
  const [animKey, setAnimKey] = useState(0);

  // подчёркивание активного зала переезжает под выбранную вкладку
  const tabsRef = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (el) { const cs = getComputedStyle(el); const pl = parseFloat(cs.paddingLeft), pr = parseFloat(cs.paddingRight); setBar({ left: el.offsetLeft + pl, width: el.offsetWidth - pl - pr }); }
  }, [hall, data, lang]);

  const fmtDur = (m: number) => (m < 60 ? `${m} ${t.min}` : `${Math.floor(m / 60)} ${lang === "ru" ? "ч" : "saat"}${m % 60 ? ` ${m % 60} ${t.min}` : ""}`);
  const services = data?.services.filter((s) => s.category_id === hall) ?? [];

  return (
    <Page band={false}>
      <section className="hero">
        <div className="hero__in">
          <Medallion className="hero__medal" />
          <p className="hero__where">{SALON.address[lang]}</p>
          <h1 className="hero__name" aria-label={SALON.name}>
            {[...SALON.name].map((ch, i) => <span key={i} style={{ "--i": i } as React.CSSProperties} aria-hidden="true">{ch}</span>)}
          </h1>
          <p className="hero__lead">{t.heroLead} <strong>{t.heroLead2}</strong></p>
          <div className="hero__actions">
            <Link to="/book" className="btn btn--primary">{t.book}</Link>
            <a href="#prices" className="btn btn--line-light" onClick={(e) => { e.preventDefault(); document.getElementById("prices")?.scrollIntoView({ behavior: "smooth" }); }}>{t.seePrices}</a>
          </div>
          {data && (
            <p className="hero__facts">
              <span><b>{data.staff.length}</b> {t.factMasters}</span>
              <span><b>{data.categories.length}</b> {t.factHalls}</span>
              <span><b>{SALON.hours[lang].replace(/^[^\d]+/, "")}</b> {t.factOpen}</span>
            </p>
          )}
        </div>
      </section>
      <Band hero />

      <section className="section wrap" id="prices" aria-labelledby="prices-h">
        <div className="section__head">
          <h2 id="prices-h">{t.pricesTitle}</h2>
          <p>{t.pricesLead}</p>
        </div>
        <div className="hall-tabs" role="tablist" ref={tabsRef}>
          {data?.categories.map((c) => (
            <button key={c.id} role="tab" className="hall-tab" aria-selected={hall === c.id}
              onClick={() => { setHall(c.id); setAnimKey((k) => k + 1); }}>{nm(c)}</button>
          ))}
          {bar && <span className="hall-tabs__bar" style={bar} aria-hidden="true" />}
        </div>
        <ul className="prices" role="tabpanel" key={animKey} data-anim={animKey > 0 ? "" : undefined}>
          {services.map((s, i) => (
            <li key={s.id} className="price-row" style={{ "--i": i } as React.CSSProperties}>
              <Link to={`/book?c=${s.category_id}&s=${s.id}`}>
                <span className="price-row__name">{nm(s)}</span>
                <span className="price-row__price">{priceFrom(t, lang, s.price_from)}</span>
                <span className="price-row__meta">
                  {[fmtDur(s.duration_min), lang === "ru" ? s.desc_ru : s.desc_kaa].filter(Boolean).join(". ")}
                  <span className="price-row__go"> &nbsp;{t.choose}</span>
                </span>
              </Link>
            </li>
          ))}
          {!data && <li className="empty">{t.loading}</li>}
        </ul>
      </section>

      <section className="section wrap" aria-labelledby="team-h">
        <div className="section__head">
          <h2 id="team-h">{t.masters}</h2>
          <p>{t.teamLead}</p>
        </div>
        <div className="team">
          {data?.categories.map((c) => (
            <div className="team__group" key={c.id}>
              <h3>{nm(c)}</h3>
              <div className="team__row" style={{ "--n": data.staff.filter((s) => s.category_id === c.id).length } as React.CSSProperties}>
                {data.staff.filter((s) => s.category_id === c.id).map((s) => (
                  <Link key={s.id} to={`/book?c=${c.id}`} className="person">
                    <Portrait name={s.name} photo={s.photo_url} top={s.level === "top"} />
                    <span>
                      <span className="person__name">{s.name}</span><br />
                      <span className={s.level === "top" ? "person__title person__top" : "person__title"}>{lang === "ru" ? s.title_ru : s.title_kaa}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section wrap" aria-labelledby="how-h">
        <div className="section__head"><h2 id="how-h">{t.howTitle}</h2></div>
        <ol className="how">
          {t.how.map(([b, s]) => <li key={b}><b>{b}</b><span>{s}</span></li>)}
        </ol>
      </section>

      <section className="visit" aria-labelledby="visit-h">
        <div className="visit__in">
          <div>
            <h2 id="visit-h">{t.visitTitle}</h2>
            <p style={{ marginTop: "1.25rem" }}><Link to="/book" className="btn btn--primary">{t.book}</Link></p>
          </div>
          <dl>
            <div><dt>{t.address}</dt><dd>{SALON.address[lang]}<br /><a href={SALON.mapUrl} target="_blank" rel="noreferrer">{t.openMap}</a></dd></div>
            <div><dt>{t.hoursT}</dt><dd>{SALON.hours[lang]}</dd></div>
            <div><dt>{t.phoneT}</dt><dd><a href={SALON.phoneHref}>{SALON.phone}</a></dd></div>
          </dl>
        </div>
      </section>
      <Footer />
    </Page>
  );
}
