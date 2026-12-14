// Поддельный Telegram API для локальной проверки: печатает сообщения бота вместо отправки.
import { createServer } from "node:http";
import { appendFileSync } from "node:fs";
createServer((req, res) => {
  let b = ""; req.on("data", (c) => (b += c));
  req.on("end", () => {
    appendFileSync("/tmp/tg.log", JSON.stringify({ method: req.url.split("/").pop(), body: JSON.parse(b || "{}") }) + "\n");
    res.setHeader("content-type", "application/json"); res.end('{"ok":true,"result":{}}');
  });
}).listen(8790, () => console.log("mock telegram :8790"));
