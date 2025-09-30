import http from "http";
import { PORT } from "./config.js";

export const startHttpServer = () =>
  http
    .createServer((req, res) => {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("Bot is running\n");
    })
    .listen(PORT, () => console.log(`🌐 HTTP server listening on port ${PORT}`));
