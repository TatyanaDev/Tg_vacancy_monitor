import http from "http";
import { startBot } from "./telegram.js";
import { PORT } from "./config.js";

(async () => {
  await startBot();

  http
    .createServer((req, res) => {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("Bot is running\n");
    })
    .listen(PORT, () => console.log(`🌐 HTTP server listening on port ${PORT}`));
})();
