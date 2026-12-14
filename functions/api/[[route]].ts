// Cloudflare Pages Function: все запросы /api/* обрабатывает Hono-приложение.
import { createApp } from "../../server/app";
import type { Env } from "../../server/env";

const app = createApp();

export const onRequest: PagesFunction<Env> = (ctx) =>
  app.fetch(ctx.request, ctx.env, { waitUntil: ctx.waitUntil.bind(ctx), passThroughOnException: ctx.passThroughOnException.bind(ctx), props: {} } as ExecutionContext);
