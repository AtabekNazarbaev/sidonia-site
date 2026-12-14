import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, ApiError, type Day } from "../api";
import { useCatalog } from "../useCatalog";
import { dayLabel, money, priceExact, priceFrom, useT, weekdayIdx, type Dict } from "../i18n";
import { Avatar, Page, Tick } from "../components/Layout";
import { DEMO, TURNSTILE_SITE_KEY } from "../config";
import { demoConfirm } from "../demo/mock";

type Step = "service" | "master" | "time" | "confirm" | "waiting" | "done" | "expired";
const ORDER: Step[] = ["service", "master", "time", "confirm"];

interface Pending { token: string; telegram_url: string; expires_at: string; summary?: { service: string; master: string; date: string; time: string } }

const store = {
  get: (k: string) => { try { return sessionStorage.getItem(k) ?? localStorage.getItem(k); } catch { return null; } },
  setSession: (k: string, v: string | null) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* */ } },
  setLocal: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* */ } },
};

export default function Book() {
  const { t, lang } = useT();
  const { data } = useCatalog();
  const [params] = useSearchParams();
  const [step, setStep] = useState<Step>("service");
  const [category, setCategory] = useState(params.get("c") ?? "men");
  const [serviceId, setServiceId] = useState<number | null>(() => Number(params.get("s")) || null);
  const [staffId, setStaffId] = useState<number | null>(() => Number(params.get("m")) || null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState(() => store.get("client_name") ?? "");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending | null>(() => {
    const raw = store.get("pending_booking");
    return raw ? JSON.parse(raw) : null;
  });
  const topRef = useRef<HTMLDivElement>(null);
  const [doneSummary, setDoneSummary] = useState<Pending["summary"] | null>(null);

  const nm = (o: { name_ru: string; name_kaa: string }) => (lang === "ru" ? o.name_ru : o.name_kaa);
  const service = data?.services.find((s) => s.id === serviceId);
  const staff = data?.staff.find((s) => s.id === staffId);
  const offer = data?.offers.find((o) => o.staff_id === staffId && o.service_id === serviceId);

  // вернулись на страницу во время ожидания подтверждения
  useEffect(() => { if (pending) setStep("waiting"); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const go = (s: Step) => {
    setError("");
    const all: Step[] = [...ORDER, "waiting", "done", "expired"];
    setDir(all.indexOf(s) >= all.indexOf(step) ? "fwd" : "back");
    setStep(s);
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const canNext =
    (step === "service" && serviceId !== null) ||
    (step === "master" && staffId !== null) ||
    (step === "time" && date !== null && time !== null);

  const next = () => go(ORDER[ORDER.indexOf(step) + 1]);
  const back = () => go(ORDER[ORDER.indexOf(step) - 1]);

  async function submit(turnstileToken: string | null) {
    setError("");
    if (name.trim().length < 2 || name.trim().length > 60) return setError(t.errName);
    if (!consent) return setError(t.errConsent);
    setBusy(true);
    try {
      const r = await api.post<Pending>("/bookings", {
        staff_id: staffId, service_id: serviceId, date, time, name: name.trim(), lang, consent: true,
        turnstile_token: turnstileToken,
      });
      store.setLocal("client_name", name.trim());
      store.setSession("pending_booking", JSON.stringify(r));
      setPending(r);
      if (!DEMO) window.open(r.telegram_url, "_blank", "noopener");
      go("waiting");
    } catch (e) {
      const code = e instanceof ApiError ? e.code : "";
      if (code === "slot_taken" || code === "slot_unavailable") { setTime(null); go("time"); setError(t.errSlotTaken); }
      else setError(code === "rate_limited" ? t.errRate : code === "captcha_failed" ? t.errCaptcha : t.errGeneric);
    } finally {
      setBusy(false);
    }
  }

  const restart = (keepChoice: boolean) => {
    store.setSession("pending_booking", null);
    setPending(null);
    setTime(null);
    if (!keepChoice) { setServiceId(null); setStaffId(null); setDate(null); }
    go(keepChoice ? "time" : "service");
  };

  return (
    <Page>
      <div className="book" ref={topRef}>
        {ORDER.includes(step) && (() => {
          const cur = ORDER.indexOf(step);
          const labels = [t.stepService, t.stepMaster, t.stepTime, t.stepConfirm];
          return (
            <div className="progress" aria-label={`${cur + 1} / 4: ${labels[cur]}`}>
              <div className="progress__track"><div className="progress__fill" style={{ width: `${((cur + 1) / 4) * 100}%` }} /></div>
              <div className="progress__labels" data-count={`${cur + 1} / 4`} aria-hidden="true">
                {labels.map((l, i) => <span key={l} data-state={i < cur ? "done" : i === cur ? "current" : "todo"}>{l}</span>)}
              </div>
            </div>
          );
        })()}

        {!data && <p className="empty">{t.loading}</p>}
        <div className="stage" key={step} data-dir={dir}>

        {data && step === "service" && (
          <>
            <h1>{t.chooseService}</h1>
            <div className="tabs" role="tablist">
              {data.categories.map((c) => (
                <button key={c.id} role="tab" className="tab" aria-selected={category === c.id} onClick={() => setCategory(c.id)}>{nm(c)}</button>
              ))}
            </div>
            <div className="options" role="tabpanel">
              {data.services.filter((s) => s.category_id === category).map((s) => (
                <button key={s.id} className="option" aria-pressed={serviceId === s.id}
                  onClick={() => { setServiceId(s.id); if (staffId && !data.offers.some((o) => o.staff_id === staffId && o.service_id === s.id)) setStaffId(null); setDate(null); setTime(null); }}>
                  <Tick />
                  <span className="option__main">
                    <span className="option__title">{nm(s)}</span>
                    <span className="option__sub">{[duration(t, s.duration_min), lang === "ru" ? s.desc_ru : s.desc_kaa].filter(Boolean).join(". ")}</span>
                  </span>
                  <span className="option__price">{priceFrom(t, lang, s.price_from)}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {data && step === "master" && service && (
          <>
            <h1>{t.chooseMaster}</h1>
            <div className="options">
              {data.offers.filter((o) => o.service_id === service.id).map((o) => {
                const s = data.staff.find((x) => x.id === o.staff_id)!;
                if (!s) return null;
                return (
                  <button key={s.id} className="option" aria-pressed={staffId === s.id} onClick={() => { setStaffId(s.id); setDate(null); setTime(null); }}>
                    <Avatar name={s.name} photo={s.photo_url} top={s.level === "top"} />
                    <span className="option__main">
                      <span className="option__title">{s.name}</span>
                      <span className={s.level === "top" ? "option__sub top-mark" : "option__sub"}>{lang === "ru" ? s.title_ru : s.title_kaa}</span>
                    </span>
                    <span className="option__price">{priceExact(lang, o.price)}<small>{duration(t, o.duration_min)}</small></span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === "time" && staffId && serviceId && (
          <TimePicker staffId={staffId} serviceId={serviceId} date={date} time={time} error={error}
            onDate={(d) => { setDate(d); setTime(null); }} onTime={setTime} />
        )}

        {step === "confirm" && service && staff && offer && date && time && (
          <Confirm t={t} lang={lang} summary={[
            [t.stepService, nm(service)],
            [t.stepMaster, staff.name],
            [t.stepTime, `${dayLabel(t, lang, date)}, ${time}`],
          ]} price={offer.price}
            name={name} setName={setName} consent={consent} setConsent={setConsent}
            error={error} busy={busy} onSubmit={submit} />
        )}

        {step === "waiting" && pending && (
          <Waiting t={t} pending={pending}
            onDone={() => { setDoneSummary(pending.summary ?? null); store.setSession("pending_booking", null); go("done"); }}
            onExpired={() => { store.setSession("pending_booking", null); go("expired"); }} />
        )}

        {step === "done" && (
          <div className="state">
            <div className="done-mark" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg></div>
            <h1>{t.done}</h1>
            {service && staff && date && time ? <p><strong>{nm(service)}</strong>, {staff.name}<br />{dayLabel(t, lang, date)}, {time}</p>
              : doneSummary ? <p><strong>{doneSummary.service}</strong>, {doneSummary.master}<br />{dayLabel(t, lang, doneSummary.date)}, {doneSummary.time}</p> : null}
            <p>{t.doneHint}</p>
            <button className="btn btn--ghost" onClick={() => restart(false)}>{t.bookAnother}</button>
            <Link to="/">{lang === "ru" ? "На главную" : "Bas betke"}</Link>
          </div>
        )}

        {step === "expired" && (
          <div className="state">
            <div className="ring" style={{ "--p": 0 } as React.CSSProperties}><Clock /></div>
            <h1>{t.expired}</h1>
            <p>{t.expiredHint}</p>
            <button className="btn btn--primary" onClick={() => restart(!!staffId)}>{t.chooseAgain}</button>
          </div>
        )}
        </div>
      </div>

      {["service", "master", "time"].includes(step) && (
        <div className="bar">
          <div className="bar__in">
            {step !== "service" && <button className="btn btn--ghost" onClick={back}>{t.back}</button>}
            <div className="bar__text">
              {service ? (
                <>
                  <strong>{nm(service)}{staff ? `, ${staff.name}` : ""}</strong>
                  {offer ? priceExact(lang, offer.price) : priceFrom(t, lang, service.price_from)}
                  {date && time ? `, ${dayLabel(t, lang, date)}, ${time}` : ""}
                </>
              ) : t.chooseService}
            </div>
            <button className="btn btn--primary" disabled={!canNext} onClick={next}>{t.next}</button>
          </div>
        </div>
      )}
    </Page>
  );
}

function duration(t: Dict, m: number) {
  if (m < 60) return `${m} ${t.min}`;
  const h = Math.floor(m / 60), r = m % 60;
  const hs = t.min === "мин" ? "ч" : "saat";
  return r ? `${h} ${hs} ${r} ${t.min}` : `${h} ${hs}`;
}

function TimePicker({ staffId, serviceId, date, time, error, onDate, onTime }: {
  staffId: number; serviceId: number; date: string | null; time: string | null; error: string;
  onDate: (d: string) => void; onTime: (t: string) => void;
}) {
  const { t, lang } = useT();
  const [days, setDays] = useState<Day[] | null>(null);
  const [failed, setFailed] = useState(false);

  async function load(from?: string) {
    try {
      const q = `/availability?staff_id=${staffId}&service_id=${serviceId}&days=14${from ? `&from=${from}` : ""}`;
      const r = await api.get<{ days: Day[] }>(q);
      setDays((prev) => (from && prev ? [...prev, ...r.days] : r.days));
      if (!from && !date) { const first = r.days.find((d) => d.slots.length); if (first) onDate(first.date); }
    } catch { setFailed(true); }
  }
  useEffect(() => { load(); }, [staffId, serviceId]); // eslint-disable-line react-hooks/exhaustive-deps

  const today = days?.[0]?.date;
  const selected = days?.find((d) => d.date === date);
  const groups = useMemo(() => {
    const s = selected?.slots ?? [];
    return [
      [t.morning, s.filter((x) => x < "12:00")],
      [t.afternoon, s.filter((x) => x >= "12:00" && x < "17:00")],
      [t.evening, s.filter((x) => x >= "17:00")],
    ] as const;
  }, [selected, t]);

  const lastDate = days?.at(-1)?.date;
  const nextFrom = lastDate ? new Date(Date.parse(lastDate + "T00:00:00Z") + 86_400_000).toISOString().slice(0, 10) : undefined;

  return (
    <>
      <h1>{t.chooseTime}</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {failed && <p className="error" role="alert">{t.errGeneric}</p>}
      {!days && !failed && <p className="empty">{t.loading}</p>}
      {days && (
        <>
          <div className="days" role="group" aria-label={t.stepTime}>
            {days.map((d) => {
              const [, m, dd] = d.date.split("-").map(Number);
              const rel = d.date === today ? t.today : undefined;
              return (
                <button key={d.date} className="day" disabled={!d.slots.length} aria-pressed={d.date === date}
                  aria-label={`${dayLabel(t, lang, d.date)}${d.slots.length ? "" : ", " + t.dayOff}`} onClick={() => onDate(d.date)}>
                  <span className="day__wd">{rel ?? t.weekdaysShort[weekdayIdx(d.date)]}</span>
                  <span className="day__d">{dd}</span>
                  <span className="day__m">{t.months[m - 1].slice(0, 3)}</span>
                </button>
              );
            })}
            {days.length < 31 && nextFrom && (
              <button className="day" style={{ width: 96 }} onClick={() => load(nextFrom)}>
                <span className="day__wd">+14</span><span className="day__m" style={{ fontSize: 12 }}>{t.moreDays}</span>
              </button>
            )}
          </div>
          {selected && !selected.slots.length && <p className="empty">{t.noSlots}</p>}
          <div className="slots-wrap" key={date ?? ""} data-anim="">
          {groups.map(([label, list]) => list.length > 0 && (
            <div className="slot-group" key={label}>
              <h3>{label}</h3>
              <div className="slots">
                {list.map((s, i) => (
                  <button key={s} className="slot" style={{ "--i": i } as React.CSSProperties} aria-pressed={time === s} onClick={() => onTime(s)}>{s}</button>
                ))}
              </div>
            </div>
          ))}
          </div>
        </>
      )}
    </>
  );
}

function Confirm({ t, lang, summary, price, name, setName, consent, setConsent, error, busy, onSubmit }: {
  t: Dict; lang: string; summary: [string, string][]; price: number;
  name: string; setName: (v: string) => void; consent: boolean; setConsent: (v: boolean) => void;
  error: string; busy: boolean; onSubmit: (turnstile: string | null) => void;
}) {
  const ts = useTurnstile();
  return (
    <>
      <h1>{t.stepConfirm}</h1>
      <div className="summary">
        {summary.map(([k, v]) => <div className="summary__row" key={k}><span>{k}</span><span>{v}</span></div>)}
        <div className="summary__row summary__total"><span>{t.total}</span><span>{money(price)} {lang === "ru" ? "сум" : "sum"}</span></div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(ts.token); }} noValidate>
        <div className="field">
          <label htmlFor="name">{t.yourName}</label>
          <input id="name" className="input" autoComplete="given-name" placeholder={t.namePlaceholder}
            value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
        </div>
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
          <span>{t.consent} <Link to="/privacy" target={DEMO ? undefined : "_blank"}>{t.consentLink}</Link>.</span>
        </label>
        <div ref={ts.ref} />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn--primary btn--block" type="submit" disabled={busy || (!!TURNSTILE_SITE_KEY && !ts.token)}>
          {busy ? t.loading : t.confirmTg}
        </button>
        <p className="hint">{t.tgHint}</p>
      </form>
    </>
  );
}

function Waiting({ t, pending, onDone, onExpired }: { t: Dict; pending: Pending; onDone: () => void; onExpired: () => void }) {
  const [left, setLeft] = useState(() => Date.parse(pending.expires_at) - Date.now());
  useEffect(() => {
    let stop = false;
    const tick = setInterval(() => setLeft(Date.parse(pending.expires_at) - Date.now()), 1000);
    const poll = async () => {
      while (!stop) {
        try {
          const r = await api.get<{ status: string }>(`/bookings/${pending.token}`);
          if (r.status === "confirmed") return onDone();
          if (r.status === "expired" || r.status === "cancelled") return onExpired();
        } catch { /* сеть пропала — попробуем ещё раз */ }
        await new Promise((res) => setTimeout(res, 2500));
      }
    };
    poll();
    return () => { stop = true; clearInterval(tick); };
  }, [pending.token]); // eslint-disable-line react-hooks/exhaustive-deps

  const s = Math.max(0, Math.floor(left / 1000));
  const total = 10 * 60;
  return (
    <div className="state" aria-live="polite">
      <div className="ring" style={{ "--p": Math.min(1, s / total) } as React.CSSProperties}>
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.4 3.6 2.9 10.7c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.1.8.7.8.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.2-14.9c.3-1.3-.5-1.9-1.5-1.6ZM8.5 13.4l9.6-6.1c.5-.3.9-.1.5.2l-8 7.2-.3 3.3-1.8-4.6Z"/></svg>
      </div>
      <h1>{t.waiting}</h1>
      <p>{t.waitingHint}</p>
      <div><span className="hint">{t.timeLeft} </span><span className="timer">{Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</span></div>
      {DEMO ? (
        <div className="demo-confirm">
          <span>{t.min === "мин" ? "В демо Telegram не открывается. Нажмите, чтобы сделать то, что сделает клиент в боте:" : "Demo versiyada Telegram ashılmaydı. Klient botta isleytuǵın háreketti islew ushın basıń:"}</span>
          <button className="btn btn--primary" onClick={() => demoConfirm(pending.token)}>{t.min === "мин" ? "📱 Поделиться номером" : "📱 Nomerdi jiberiw"}</button>
        </div>
      ) : (
        <a className="btn btn--primary" href={pending.telegram_url} target="_blank" rel="noreferrer">{t.openTgAgain}</a>
      )}
    </div>
  );
}

const Clock = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);

declare global { interface Window { turnstile?: any } }

/** Капча Cloudflare Turnstile (бесплатная). Работает, только если задан VITE_TURNSTILE_SITE_KEY. */
function useTurnstile() {
  const ref = useRef<HTMLDivElement>(null);
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !ref.current) return;
    const render = () => window.turnstile?.render(ref.current, {
      sitekey: TURNSTILE_SITE_KEY, callback: setToken, "expired-callback": () => setToken(null),
    });
    if (window.turnstile) { render(); return; }
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = render;
    document.head.appendChild(s);
  }, []);
  return { ref, token };
}
