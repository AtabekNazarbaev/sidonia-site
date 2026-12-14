import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useT, priceFrom, priceExact, dayLabel, weekdayIdx, type Dict } from "../i18n";
import { useCatalog } from "../useCatalog";
import { Footer, Icon, Page, Portrait } from "../components/Layout";
import { PHOTOS, SALON } from "../config";
import { api, ApiError, type Catalog, type Day } from "../api";

const dur = (t: Dict, lang: string, m: number) =>
  m < 60 ? `${m} ${t.min}` : `${Math.floor(m / 60)} ${lang === "ru" ? "ч" : "saat"}${m % 60 ? ` ${m % 60} ${t.min}` : ""}`;

/** Горизонтальная лента со стрелками, как в макете */
function Rail({ children, label }: { children: React.ReactNode; label: string }) {
  const { t } = useT();
  const ref = useRef<HTMLDivElement>(null);
  const move = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div className="rail">
      <div className="rail__arrows">
        <button type="button" onClick={() => move(-1)} aria-label={t.prev}>{Icon.arrowL}</button>
        <button type="button" onClick={() => move(1)} aria-label={t.nextSlide}>{Icon.arrowR}</button>
      </div>
      <div className="rail__track" ref={ref} role="list" aria-label={label}
        onKeyDown={(e) => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }} tabIndex={0}>
        {children}
      </div>
    </div>
  );
}

export default function Home() {
  const { t, lang } = useT();
  const { data } = useCatalog();
  const loc = useLocation();
  const nm = (o: { name_ru: string; name_kaa: string }) => (lang === "ru" ? o.name_ru : o.name_kaa);

  useEffect(() => {
    const id = (loc.state as { scrollTo?: string } | null)?.scrollTo;
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 60);
  }, [loc.state]);

  // ---- услуги и цены
  const [svcId, setSvcId] = useState<number | null>(null);
  const svc = data?.services.find((s) => s.id === svcId) ?? data?.services[0];
  const [svcAnim, setSvcAnim] = useState(0);

  // ---- мастера
  const [hall, setHall] = useState<string>("all");
  const staff = data?.staff.filter((s) => hall === "all" || s.category_id === hall) ?? [];

  return (
    <Page>
      {/* ---------- первый экран ---------- */}
      <section className="hero" id="top">
        <div className="hero__in">
          <div className="hero__text">
            <h1>{t.heroTitle}</h1>
            <p>{t.heroText}</p>
            <Link to="/book" className="btn btn--primary">{t.bookUpper}</Link>
            <p className="hero__addr">{Icon.pin}{SALON.address[lang]}</p>
          </div>
          <div className="hero__pics" aria-hidden="true">
            <img className="hero__pic hero__pic--m" src={PHOTOS.heroMan} alt="" fetchPriority="high" />
            <img className="hero__pic hero__pic--w" src={PHOTOS.heroWoman} alt="" fetchPriority="high" />
          </div>
        </div>
      </section>

      {/* ---------- о нас ---------- */}
      <section className="sec sec--alt" id="about">
        <div className="wrap">
          <header className="sec__head">
            <h2>{t.aboutTitle}</h2>
            <span className="sec__icon">{Icon.chair}</span>
            <p><b className="brand">Sidonia</b> {t.aboutIntro}</p>
          </header>
          <div className="about">
            <img className="about__pic" src={PHOTOS.interior} alt="" loading="lazy" />
            <div className="about__text">
              <h3>{t.aboutHead}</h3>
              <p>{t.aboutP1}</p>
              <p>{t.aboutP2}</p>
              {data && (
                <div className="about__halls">
                  <span>{t.aboutHalls}</span>
                  <ul>{data.categories.map((c) => <li key={c.id}>{nm(c)}</li>)}</ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- почему мы ---------- */}
      <section className="sec">
        <div className="wrap">
          <header className="sec__head">
            <h2>{t.whyTitle}</h2>
            <p>{t.whyText}</p>
          </header>
          <div className="why">
            {t.why.map(([h, p], i) => (
              <div key={h} className={`why__item why__item--${i}`}>
                <span className="why__num">{String(i + 1).padStart(2, "0")}</span>
                <h3>{h}</h3>
                <p>{p}</p>
              </div>
            ))}
            <img className="why__pic" src={PHOTOS.why} alt="" loading="lazy" />
          </div>
        </div>
      </section>

      {/* ---------- услуги и цены ---------- */}
      <section className="sec sec--alt" id="services">
        <div className="wrap">
          <header className="sec__head">
            <h2>{t.servicesTitle}</h2>
            <p>{t.servicesText}</p>
          </header>
          {data && svc && (
            <div className="svc">
              <div className="svc__list">
                {data.categories.map((c) => (
                  <div key={c.id} className="svc__group">
                    <h3>{nm(c)}</h3>
                    <ul>
                      {data.services.filter((s) => s.category_id === c.id).map((s) => (
                        <li key={s.id}>
                          <button type="button" aria-pressed={s.id === svc.id}
                            onClick={() => { setSvcId(s.id); setSvcAnim((k) => k + 1); }}>{nm(s)}</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <article className="svc__card" key={svcAnim} data-anim={svcAnim ? "" : undefined}>
                <img src={PHOTOS.service[svc.id] ?? PHOTOS.category[svc.category_id]} alt="" loading="lazy" />
                <h3>{nm(svc)}</h3>
                {(lang === "ru" ? svc.desc_ru : svc.desc_kaa) && <p>{lang === "ru" ? svc.desc_ru : svc.desc_kaa}</p>}
                <p className="svc__dur">{Icon.clock}{t.duration}: {dur(t, lang, svc.duration_min)}</p>
                <div className="svc__foot">
                  <span className="svc__price">{priceFrom(t, lang, svc.price_from)}</span>
                  <Link className="btn btn--primary" to={`/book?c=${svc.category_id}&s=${svc.id}`}>{t.bookUpper}</Link>
                </div>
              </article>
            </div>
          )}
          {!data && <p className="empty">{t.loading}</p>}
        </div>
      </section>

      {/* ---------- мастера ---------- */}
      <section className="sec" id="masters">
        <div className="wrap">
          <header className="sec__head">
            <h2>{t.mastersTitle}</h2>
            <p>{t.mastersText}</p>
          </header>
          {data && (
            <>
              <div className="chips" role="tablist">
                {[{ id: "all", name_ru: t.all, name_kaa: t.all }, ...data.categories].map((c) => (
                  <button key={c.id} role="tab" aria-selected={hall === c.id} onClick={() => setHall(c.id)}>{nm(c)}</button>
                ))}
              </div>
              <Rail label={t.mastersTitle}>
                {staff.map((s) => (
                  <div key={s.id} className="master" role="listitem">
                    <Portrait name={s.name} photo={s.photo_url} top={s.level === "top"} />
                    <h3>{s.name}</h3>
                    <p>{lang === "ru" ? s.title_ru : s.title_kaa}</p>
                    <Link className="btn btn--primary btn--sm" to={`/book?c=${s.category_id}&m=${s.id}`}>{t.bookUpper}</Link>
                  </div>
                ))}
              </Rail>
            </>
          )}
        </div>
      </section>

      {/* ---------- стили ---------- */}
      <section className="sec sec--alt">
        <div className="wrap">
          <header className="sec__head">
            <h2>{t.stylesTitle}</h2>
            <p>{t.stylesText}</p>
          </header>
          <Rail label={t.stylesTitle}>
            {PHOTOS.styles.map((src) => (
              <div key={src} className="shot" role="listitem"><img src={src} alt="" loading="lazy" /></div>
            ))}
          </Rail>
        </div>
      </section>

      {/* ---------- быстрая запись ---------- */}
      <section className="sec" id="book">
        <div className="wrap">
          <header className="sec__head">
            <h2>{t.formTitle} <span className="brand">Sidonia</span></h2>
          </header>
        </div>
        <div className="quick">
          <div className="quick__in">
            <img className="quick__pic" src={PHOTOS.chairs} alt="" loading="lazy" />
            {data ? <QuickBook data={data} /> : <p className="empty">{t.loading}</p>}
          </div>
        </div>
      </section>

      <Footer />
    </Page>
  );
}

/** Форма мгновенной записи: услуга → мастер → дата → время → имя → Telegram */
function QuickBook({ data }: { data: Catalog }) {
  const { t, lang } = useT();
  const navigate = useNavigate();
  const nm = (o: { name_ru: string; name_kaa: string }) => (lang === "ru" ? o.name_ru : o.name_kaa);
  const [name, setName] = useState(() => { try { return localStorage.getItem("client_name") ?? ""; } catch { return ""; } });
  const [serviceId, setServiceId] = useState(0);
  const [staffId, setStaffId] = useState(0);
  const [days, setDays] = useState<Day[] | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const offers = useMemo(() => data.offers.filter((o) => o.service_id === serviceId), [data, serviceId]);

  useEffect(() => {
    setDays(null); setDate(""); setTime("");
    if (!serviceId || !staffId) return;
    api.get<{ days: Day[] }>(`/availability?staff_id=${staffId}&service_id=${serviceId}&days=14`)
      .then((r) => { const open = r.days.filter((d) => d.slots.length); setDays(open); if (open[0]) setDate(open[0].date); })
      .catch(() => setDays([]));
  }, [serviceId, staffId]);

  const slots = days?.find((d) => d.date === date)?.slots ?? [];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (name.trim().length < 2) return setError(t.errName);
    if (!serviceId || !staffId || !date || !time) return setError(t.fTime);
    if (!consent) return setError(t.errConsent);
    setBusy(true);
    try {
      const r = await api.post<{ token: string; telegram_url: string; expires_at: string }>("/bookings", {
        staff_id: staffId, service_id: serviceId, date, time, name: name.trim(), lang, consent: true,
      });
      const svc = data.services.find((s) => s.id === serviceId)!;
      const st = data.staff.find((s) => s.id === staffId)!;
      try {
        localStorage.setItem("client_name", name.trim());
        sessionStorage.setItem("pending_booking", JSON.stringify({ ...r, summary: { service: nm(svc), master: st.name, date, time } }));
      } catch { /* приватный режим браузера */ }
      window.open(r.telegram_url, "_blank", "noopener");
      navigate("/book");
    } catch (err) {
      const c = err instanceof ApiError ? err.code : "";
      setError(c === "slot_taken" || c === "slot_unavailable" ? t.errSlotTaken : c === "rate_limited" ? t.errRate : t.errGeneric);
    } finally { setBusy(false); }
  }

  return (
    <form className="quick__form" onSubmit={submit} noValidate>
      <p className="quick__lead">{t.formLead}</p>
      <div className="quick__grid">
        <input className="input" placeholder={t.fName} aria-label={t.fName} autoComplete="given-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        <select className="input" aria-label={t.fService} value={serviceId} onChange={(e) => { setServiceId(Number(e.target.value)); setStaffId(0); }}>
          <option value={0}>{t.fService}</option>
          {data.categories.map((c) => (
            <optgroup key={c.id} label={nm(c)}>
              {data.services.filter((s) => s.category_id === c.id).map((s) => <option key={s.id} value={s.id}>{nm(s)}</option>)}
            </optgroup>
          ))}
        </select>
        <select className="input" aria-label={t.fMaster} value={staffId} disabled={!serviceId} onChange={(e) => setStaffId(Number(e.target.value))}>
          <option value={0}>{t.fMaster}</option>
          {offers.map((o) => {
            const s = data.staff.find((x) => x.id === o.staff_id);
            return s ? <option key={s.id} value={s.id}>{s.name}, {priceExact(lang, o.price)}</option> : null;
          })}
        </select>
        <select className="input" aria-label={t.fDate} value={date} disabled={!days?.length} onChange={(e) => { setDate(e.target.value); setTime(""); }}>
          {!days?.length && <option value="">{days && staffId ? t.fNoSlots : t.fDate}</option>}
          {days?.map((d) => <option key={d.date} value={d.date}>{dayLabel(t, lang, d.date)}, {t.weekdaysShort[weekdayIdx(d.date)]}</option>)}
        </select>
        <select className="input" aria-label={t.fTime} value={time} disabled={!slots.length} onChange={(e) => setTime(e.target.value)}>
          <option value="">{t.fTime}</option>
          {slots.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <label className="check">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>{t.consent} <Link to="/privacy">{t.consentLink}</Link>.</span>
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="quick__actions">
        <button className="btn btn--primary" disabled={busy}>{busy ? t.loading : t.bookUpper}</button>
        <span className="hint">{t.tgHint}</span>
      </div>
    </form>
  );
}
