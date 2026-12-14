// Панель мастера (на русском). Вход по коду, который присылает Telegram-бот салона.
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api, ApiError } from "../api";
import { Page } from "../components/Layout";
import { DEMO, SALON } from "../config";
import { money } from "../i18n";

interface Me { me: { id: number; name: string; title_ru: string; is_owner: boolean }; staff: { id: number; name: string; title_ru: string }[] }

export default function Admin() {
  const { slug } = useParams();
  const [me, setMe] = useState<Me | null>(null);
  const [checked, setChecked] = useState(false);
  const load = () => api.get<Me>("/admin/me").then(setMe).catch(() => setMe(null)).finally(() => setChecked(true));
  useEffect(() => { load(); }, []);

  return (
    <Page>
      <div className="admin">
        {!checked ? <p className="empty">Загрузка…</p> : me ? <Dashboard me={me} onLogout={() => { api.post("/admin/logout", {}).finally(() => setMe(null)); }} /> : slug ? <SlugLogin slug={slug} onDone={load} /> : <Login onDone={load} />}
      </div>
    </Page>
  );
}

interface StaffCard { name: string; title_ru: string; photo_url: string | null; linked: boolean }

/** Вход по личной ссылке /master/<slug>: номер не нужен, только код из Telegram */
function SlugLogin({ slug, onDone }: { slug: string; onDone: () => void }) {
  const [card, setCard] = useState<StaffCard | null | undefined>(undefined);
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get<StaffCard>(`/staff/${encodeURIComponent(slug)}`).then(setCard).catch(() => setCard(null)); }, [slug]);

  async function request() {
    setError(""); setBusy(true);
    try { await api.post("/admin/login/request", { slug }); setSent(true); }
    catch (err) {
      const c = err instanceof ApiError ? err.code : "";
      setError(c === "too_often" ? "Код уже отправлен. Новый можно запросить через минуту." :
        c === "not_linked" ? "Telegram ещё не подключён: сделайте шаги ниже." : "Не удалось отправить код. Попробуйте ещё раз.");
      if (c === "not_linked" && card) setCard({ ...card, linked: false });
    } finally { setBusy(false); }
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try { await api.post("/admin/login/verify", { slug, code }); onDone(); }
    catch { setError("Неверный или устаревший код. Запросите новый."); }
    finally { setBusy(false); }
  }

  if (card === undefined) return <p className="empty">Загрузка…</p>;
  if (card === null) return (
    <div className="login">
      <h1>Ссылка не найдена</h1>
      <p className="hint">Проверьте адрес или попросите у владельца салона свою личную ссылку.</p>
    </div>
  );
  return (
    <div className="login">
      <div className="login__who">
        <div className="avatar avatar--lg" aria-hidden="true">{card.photo_url ? <img src={card.photo_url} alt="" /> : card.name.slice(0, 1)}</div>
        <div><h1>{card.name}</h1><p className="hint" style={{ marginTop: 4 }}>{card.title_ru}</p></div>
      </div>
      {!card.linked ? (
        <div className="login__steps">
          <p><b>Один раз подключите Telegram</b>, чтобы получать коды входа:</p>
          <ol>
            <li>Откройте бота <a href={`https://t.me/${SALON.telegramBot}`} target="_blank" rel="noreferrer">@{SALON.telegramBot}</a> и нажмите «Старт».</li>
            <li>Нажмите «Поделиться номером». Номер должен совпадать с тем, что записан у владельца салона.</li>
            <li>Бот ответит «Готово». Вернитесь на эту страницу и обновите её.</li>
          </ol>
          <button className="btn btn--ghost btn--block" onClick={() => location.reload()}>Я подключил, обновить</button>
        </div>
      ) : !sent ? (
        <>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn--primary btn--block" disabled={busy} onClick={request}>Получить код в Telegram</button>
          <p className="hint">Код придёт от бота @{SALON.telegramBot} и действует 5 минут.</p>
        </>
      ) : (
        <form onSubmit={verify}>
          <div className="field">
            <label htmlFor="code">Код из Telegram</label>
            <input id="code" className="input code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoFocus />
          </div>
          {DEMO && <p className="hint">Демо: код 123456.</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn--primary btn--block" disabled={busy || code.length !== 6}>Войти</button>
          <p className="hint"><button type="button" className="linkbtn" onClick={() => { setSent(false); setCode(""); }}>Отправить код ещё раз</button></p>
        </form>
      )}
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [phone, setPhone] = useState("+998 ");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function request(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try { await api.post("/admin/login/request", { phone }); setSent(true); }
    catch (err) {
      const c = err instanceof ApiError ? err.code : "";
      setError(
        c === "not_found" ? "Этого номера нет среди мастеров салона. Проверьте номер или обратитесь к владельцу." :
        c === "not_linked" ? `Сначала подключите Telegram: откройте бота @${SALON.telegramBot}, нажмите «Старт» и «Поделиться номером».` :
        c === "too_often" ? "Код уже отправлен. Новый можно запросить через минуту." :
        c === "bad_phone" ? "Введите номер в формате +998 90 123 45 67." : "Не удалось отправить код. Попробуйте ещё раз.");
    } finally { setBusy(false); }
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try { await api.post("/admin/login/verify", { phone, code }); onDone(); }
    catch { setError("Неверный или устаревший код. Запросите новый."); }
    finally { setBusy(false); }
  }

  return (
    <div className="login">
      <h1>Вход для мастеров</h1>
      {!sent ? (
        <form onSubmit={request}>
          <div className="field">
            <label htmlFor="phone">Ваш номер телефона</label>
            <input id="phone" className="input" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          {DEMO && <p className="hint">Демо: мастер Азамат +998 90 000 00 01, владелец +998 90 000 00 09.</p>}
          <button className="btn btn--primary btn--block" disabled={busy}>Получить код в Telegram</button>
          <p className="hint">Код придёт от бота @{SALON.telegramBot}. Если вы входите впервые, сначала откройте бота и поделитесь номером.</p>
        </form>
      ) : (
        <form onSubmit={verify}>
          <div className="field">
            <label htmlFor="code">Код из Telegram</label>
            <input id="code" className="input code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoFocus />
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          {DEMO && <p className="hint">Демо: код 123456 (в настоящем сайте он придёт в Telegram).</p>}
          <button className="btn btn--primary btn--block" disabled={busy || code.length !== 6}>Войти</button>
          <p className="hint"><button type="button" className="linkbtn" onClick={() => { setSent(false); setCode(""); }}>Изменить номер</button></p>
        </form>
      )}
    </div>
  );
}

function Dashboard({ me, onLogout }: { me: Me; onLogout: () => void }) {
  const [tab, setTab] = useState<"appts" | "schedule">("appts");
  const [staffId, setStaffId] = useState<number>(me.me.is_owner ? 0 : me.me.id);
  return (
    <>
      <div className="admin__head">
        <div>
          <h1>{me.me.name}</h1>
          <p className="hint" style={{ marginTop: 4 }}>{me.me.title_ru}</p>
        </div>
        <button className="linkbtn" onClick={onLogout}>Выйти</button>
      </div>
      {me.me.is_owner && (
        <div className="field">
          <label htmlFor="who">Мастер</label>
          <select id="who" className="input" value={staffId} onChange={(e) => setStaffId(Number(e.target.value))}>
            <option value={0}>Все мастера</option>
            {me.staff.map((s) => <option key={s.id} value={s.id}>{s.name}, {s.title_ru.toLowerCase()}</option>)}
          </select>
        </div>
      )}
      <div className="tabs" role="tablist">
        <button role="tab" className="tab" aria-selected={tab === "appts"} onClick={() => setTab("appts")}>Записи</button>
        <button role="tab" className="tab" aria-selected={tab === "schedule"} onClick={() => setTab("schedule")}>График</button>
      </div>
      {tab === "appts" ? <Appointments staffId={staffId} showMaster={staffId === 0} />
        : staffId === 0 ? <p className="empty">Выберите мастера, чтобы изменить его график.</p>
        : <Schedule staffId={staffId} />}
    </>
  );
}

const todayLocal = () => new Date(Date.now() + 5 * 3600_000).toISOString().slice(0, 10);
const shift = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 86_400_000).toISOString().slice(0, 10);
const WD = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const human = (d: string) => {
  const [, m, dd] = d.split("-").map(Number);
  const w = new Date(d + "T00:00:00Z").getUTCDay();
  return `${dd} ${MONTHS[m - 1]}, ${WD[(w + 6) % 7].toLowerCase()}`;
};

interface Appt {
  id: number; master: string; service: string; time: string; end_time: string; price: number; status: string;
  attendance_confirmed: boolean; client_name: string; phone: string | null;
}
const STATUS: Record<string, string> = { confirmed: "Записан", done: "Пришёл", no_show: "Не пришёл", cancelled: "Отменена" };

function Appointments({ staffId, showMaster }: { staffId: number; showMaster: boolean }) {
  const [day, setDay] = useState(todayLocal);
  const [list, setList] = useState<Appt[] | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<number | null>(null);
  const load = () => api.get<{ appointments: Appt[] }>(`/admin/appointments?from=${day}&days=1&staff_id=${staffId}`).then((r) => setList(r.appointments)).catch(() => setList([]));
  useEffect(() => { setList(null); load(); }, [day, staffId]); // eslint-disable-line react-hooks/exhaustive-deps

  const setStatus = async (id: number, status: string) => {
    await api.post(`/admin/appointments/${id}/status`, { status }).catch(() => {});
    setConfirmCancel(null);
    load();
  };
  const active = list?.filter((a) => a.status !== "cancelled") ?? [];
  const total = active.filter((a) => a.status !== "no_show").reduce((s, a) => s + a.price, 0);

  return (
    <section>
      <div className="daynav">
        <button className="btn btn--ghost" onClick={() => setDay(shift(day, -1))} aria-label="Предыдущий день">‹</button>
        <div className="daynav__label">
          <strong>{human(day)}</strong>
          {day !== todayLocal() && <button className="linkbtn" onClick={() => setDay(todayLocal())}>сегодня</button>}
        </div>
        <button className="btn btn--ghost" onClick={() => setDay(shift(day, 1))} aria-label="Следующий день">›</button>
      </div>
      {!list ? <p className="empty">Загрузка…</p> : !list.length ? <p className="empty">На этот день записей нет.</p> : (
        <>
          <p className="hint">Записей: {active.length}. Сумма: {money(total)} сум</p>
          <ul className="appts">
            {list.map((a) => (
              <li key={a.id} className={`appt appt--${a.status}`}>
                <div className="appt__time">{a.time}<span>{a.end_time}</span></div>
                <div className="appt__body">
                  <div className="appt__client">{a.client_name}{a.phone && <> · <a href={`tel:${a.phone}`}>{a.phone}</a></>}</div>
                  <div className="appt__svc">{a.service}{showMaster ? `, ${a.master}` : ""}, {money(a.price)} сум</div>
                  <div className="appt__status">
                    <span className="chip">{STATUS[a.status]}</span>
                    {a.status === "confirmed" && a.attendance_confirmed && <span className="chip chip--ok">Подтвердил, что придёт</span>}
                  </div>
                  {a.status === "confirmed" && (
                    <div className="appt__actions">
                      <button className="btn btn--ghost btn--sm" onClick={() => setStatus(a.id, "done")}>Пришёл</button>
                      <button className="btn btn--ghost btn--sm" onClick={() => setStatus(a.id, "no_show")}>Не пришёл</button>
                      {confirmCancel === a.id
                        ? <button className="btn btn--danger btn--sm" onClick={() => setStatus(a.id, "cancelled")}>Да, отменить и сообщить клиенту</button>
                        : <button className="btn btn--ghost btn--sm" onClick={() => setConfirmCancel(a.id)}>Отменить</button>}
                    </div>
                  )}
                  {(a.status === "done" || a.status === "no_show") && (
                    <div className="appt__actions"><button className="linkbtn" onClick={() => setStatus(a.id, "confirmed")}>Вернуть статус «Записан»</button></div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

interface WeekRow { weekday: number; on: boolean; start: string; end: string; break_start: string; break_end: string }
interface Override { day: string; is_off: boolean; start: string | null; end: string | null }

function Schedule({ staffId }: { staffId: number }) {
  const [week, setWeek] = useState<WeekRow[] | null>(null);
  const [overrides, setOverrides] = useState<Override[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [ov, setOv] = useState({ day: shift(todayLocal(), 1), is_off: true, start: "10:00", end: "16:00" });
  const [conflict, setConflict] = useState(0);

  const load = () => api.get<{ week: any[]; overrides: Override[] }>(`/admin/schedule?staff_id=${staffId}`).then((r) => {
    setWeek([1, 2, 3, 4, 5, 6, 7].map((wd) => {
      const h = r.week.find((x) => x.weekday === wd);
      return { weekday: wd, on: !!h, start: h?.start ?? "10:00", end: h?.end ?? "19:00", break_start: h?.break_start ?? "", break_end: h?.break_end ?? "" };
    }));
    setOverrides(r.overrides);
  });
  useEffect(() => { setWeek(null); load(); }, [staffId]); // eslint-disable-line react-hooks/exhaustive-deps

  const upd = (wd: number, patch: Partial<WeekRow>) => setWeek((w) => w!.map((r) => (r.weekday === wd ? { ...r, ...patch } : r)));

  async function saveWeek() {
    setMsg(""); setErr("");
    try {
      await api.put("/admin/schedule", {
        staff_id: staffId,
        week: week!.filter((r) => r.on).map((r) => ({ weekday: r.weekday, start: r.start, end: r.end, break_start: r.break_start || null, break_end: r.break_end || null })),
      });
      setMsg("График сохранён. Клиенты сразу видят новое время.");
    } catch (e) {
      const wd = e instanceof ApiError ? e.data.weekday : null;
      setErr(wd ? `Проверьте часы: ${WD[wd - 1].toLowerCase()}. Конец дня должен быть позже начала, перерыв — внутри рабочего дня.` : "Не удалось сохранить график.");
    }
  }

  async function saveOverride(force = false) {
    setErr(""); setMsg("");
    try {
      await api.put("/admin/overrides", { staff_id: staffId, ...ov, force });
      setConflict(0); setMsg(force ? "Сохранено. Записи на этот день остались — отмените их во вкладке «Записи», чтобы клиенты получили сообщение." : "Сохранено.");
      load();
    } catch (e) {
      if (e instanceof ApiError && e.code === "has_appointments") setConflict(e.data.conflicts);
      else setErr("Проверьте дату и часы.");
    }
  }

  if (!week) return <p className="empty">Загрузка…</p>;
  return (
    <section>
      <h2 className="admin__h2">Обычная неделя</h2>
      <div className="week">
        {week.map((r) => (
          <div key={r.weekday} className={`week__row${r.on ? "" : " week__row--off"}`}>
            <label className="week__day">
              <input type="checkbox" checked={r.on} onChange={(e) => upd(r.weekday, { on: e.target.checked })} />
              {WD[r.weekday - 1]}
            </label>
            {r.on ? (
              <div className="week__times">
                <span><input type="time" className="input input--time" value={r.start} onChange={(e) => upd(r.weekday, { start: e.target.value })} aria-label="Начало" />–<input type="time" className="input input--time" value={r.end} onChange={(e) => upd(r.weekday, { end: e.target.value })} aria-label="Конец" /></span>
                <span className="week__break">перерыв <input type="time" className="input input--time" value={r.break_start} onChange={(e) => upd(r.weekday, { break_start: e.target.value })} aria-label="Начало перерыва" />–<input type="time" className="input input--time" value={r.break_end} onChange={(e) => upd(r.weekday, { break_end: e.target.value })} aria-label="Конец перерыва" /></span>
              </div>
            ) : <span className="hint" style={{ margin: 0 }}>выходной</span>}
          </div>
        ))}
      </div>
      <button className="btn btn--primary" onClick={saveWeek}>Сохранить график</button>

      <h2 className="admin__h2">Выходной или другие часы на конкретный день</h2>
      <div className="override-form">
        <input type="date" className="input" value={ov.day} min={todayLocal()} onChange={(e) => { setOv({ ...ov, day: e.target.value }); setConflict(0); }} aria-label="Дата" />
        <select className="input" value={ov.is_off ? "off" : "hours"} onChange={(e) => { setOv({ ...ov, is_off: e.target.value === "off" }); setConflict(0); }} aria-label="Тип">
          <option value="off">Выходной</option>
          <option value="hours">Другие часы</option>
        </select>
        {!ov.is_off && (
          <span><input type="time" className="input input--time" value={ov.start} onChange={(e) => setOv({ ...ov, start: e.target.value })} aria-label="Начало" />–<input type="time" className="input input--time" value={ov.end} onChange={(e) => setOv({ ...ov, end: e.target.value })} aria-label="Конец" /></span>
        )}
        <button className="btn btn--ghost" onClick={() => saveOverride(false)}>Добавить</button>
      </div>
      {conflict > 0 && (
        <div className="error" role="alert">
          На этот день есть записи, которые не помещаются в новые часы: {conflict}. Новых записей не будет, а существующие останутся, пока вы их не отмените.
          <div style={{ marginTop: 8 }}><button className="btn btn--danger btn--sm" onClick={() => saveOverride(true)}>Всё равно сохранить</button></div>
        </div>
      )}
      {overrides.length > 0 && (
        <ul className="overrides">
          {overrides.map((o) => (
            <li key={o.day}>
              <span>{human(o.day)}: {o.is_off ? "выходной" : `${o.start}–${o.end}`}</span>
              <button className="linkbtn" onClick={() => api.del(`/admin/overrides?staff_id=${staffId}&day=${o.day}`).then(load)}>Убрать</button>
            </li>
          ))}
        </ul>
      )}
      {msg && <p className="hint" role="status">{msg}</p>}
      {err && <p className="error" role="alert">{err}</p>}
    </section>
  );
}
