// Локальный API для разработки: node + та же логика, что и в Cloudflare.
import { serve } from "@hono/node-server";
import { createApp } from "../server/app";
import type { Env } from "../server/env";

const env: Env = {
  DATABASE_URL: process.env.DATABASE_URL ?? "postgres://postgres@localhost:5432/salon",
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN ?? "dev-token",
  TELEGRAM_BOT_USERNAME: process.env.TELEGRAM_BOT_USERNAME ?? "salon_dev_bot",
  TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET ?? "dev-webhook-secret",
  SESSION_SECRET: process.env.SESSION_SECRET ?? "dev-session-secret",
  CRON_SECRET: process.env.CRON_SECRET ?? "dev-cron-secret",
  PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL ?? "http://localhost:5173",
  SALON_NAME: process.env.SALON_NAME ?? "Sidonia",
  TURNSTILE_SECRET: process.env.TURNSTILE_SECRET,
  TELEGRAM_API_BASE: process.env.TELEGRAM_API_BASE,
};

const app = createApp();
const port = Number(process.env.PORT ?? 8787);
serve({ fetch: (req) => app.fetch(req, env), port });
console.log(`API: http://localhost:${port}/api`);
