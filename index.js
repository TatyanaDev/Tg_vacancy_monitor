import { startHttpServer } from "./server.js";
import { startBot } from "./telegram.js";

(async () => {
  await startBot();
  startHttpServer();
})();
