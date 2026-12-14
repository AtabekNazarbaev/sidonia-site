import type postgres from "postgres";

/** Переменные окружения (в Cloudflare: Settings → Variables and Secrets) */
export interface Env {
  DATABASE_URL: string;              // строка подключения Supabase (Transaction pooler, порт 6543)
  TELEGRAM_BOT_TOKEN: string;        // от @BotFather
  TELEGRAM_BOT_USERNAME: string;     // имя бота без @, например salon_nukus_bot
  TELEGRAM_WEBHOOK_SECRET: string;   // любая длинная случайная строка
  SESSION_SECRET: string;            // любая длинная случайная строка
  CRON_SECRET: string;               // любая длинная случайная строка
  PUBLIC_SITE_URL: string;           // https://salon.pages.dev
  SALON_NAME?: string;
  TURNSTILE_SECRET?: string;         // если пусто, капча не проверяется (удобно при разработке)
  TELEGRAM_API_BASE?: string;        // для тестов; по умолчанию https://api.telegram.org
}

export type Sql = postgres.Sql;

export type Lang = "ru" | "kaa";
export const asLang = (v: unknown): Lang => (v === "kaa" ? "kaa" : "ru");

export type AppVars = { sql: Sql; staff?: { id: number; isOwner: boolean } };
