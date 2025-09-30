import { StringSession } from "telegram/sessions/index.js";
import { NewMessage } from "telegram/events/index.js";
import { TelegramClient } from "telegram";
import http from "http";
import "dotenv/config";
import fs from "fs";

const SESSION = process.env.SESSION || "";
const apiId = Number(process.env.API_ID);
const apiHash = process.env.API_HASH;
const CONFIG_FILE = process.env.CONFIG_FILE || "config.json";
const SEEN_FILE = process.env.SEEN_FILE || "seen.json";
const TARGET = process.env.TARGET || "me";
const PORT = Number(process.env.PORT) || 5000;

const readJSON = (p, d) => {
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return d;
  }
};

const writeJSON = (p, v) => {
  try {
    fs.writeFileSync(p, JSON.stringify(v, null, 2));
  } catch {}
};

const config = readJSON(CONFIG_FILE, { keywords: [], excludes: [], sourceChats: [], dryRun: false });
const seen = readJSON(SEEN_FILE, {});
const client = new TelegramClient(new StringSession(SESSION), apiId, apiHash, { connectionRetries: 9999, timeout: 30000, transport: "tcp-abridged" });

const normalize = (s) => (s || "").toString().toLowerCase();

const buildText = (msg) => normalize([msg.message, msg.caption].filter(Boolean).join(" "));

const matches = (text) => {
  if (!text) {
    return false;
  }

  const inc = (config.keywords || []).some((k) => k && text.includes(k.toLowerCase()));

  if (!inc) {
    return false;
  }

  const exc = (config.excludes || []).some((e) => e && text.includes(e.toLowerCase()));

  return !exc;
};

async function resolveTarget(client, target) {
  if (target === "me") {
    const me = await client.getMe();

    return me.id;
  }

  if (/^-?\d+$/.test(String(target))) {
    return Number(target);
  }

  try {
    const ent = await client.getEntity(target);

    return ent.id;
  } catch {
    return null;
  }
}

function readLine() {
  return new Promise((r) => {
    process.stdin.resume();
    process.stdin.once("data", (d) => r(String(d).trim()));
  });
}

(async () => {
  if (!SESSION) {
    await client.start({
      phoneNumber: async () => {
        process.stdout.write("Enter phone number: ");
        return await readLine();
      },
      phoneCode: async () => {
        process.stdout.write("Enter code from Telegram: ");
        return await readLine();
      },
      password: async () => {
        process.stdout.write("Enter 2FA password (if enabled): ");
        return await readLine();
      },
    });

    console.log("✅ Session string (copy and set as SESSION env variable):");
    console.log(client.session.save());
  } else {
    await client.connect();
  }

  const targetPeer = await resolveTarget(client, TARGET);

  client.addEventHandler(async (ev) => {
    const msg = ev.message;

    if (!msg || msg.out) {
      return;
    }

    let chatId = null;

    try {
      chatId = (await msg.getChat())?.id;
    } catch {}

    if (!chatId && msg.peerId) {
      chatId = msg.peerId.channelId ?? msg.peerId.chatId ?? msg.peerId.userId;
    }

    if (!chatId) {
      return;
    }

    if (Array.isArray(config.sourceChats) && config.sourceChats.length > 0) {
      if (!config.sourceChats.includes(chatId)) {
        return;
      }
    }

    const last = seen[chatId] || 0;

    if (msg.id <= last) {
      return;
    }

    const text = buildText(msg);

    if (!matches(text)) {
      seen[chatId] = msg.id;
      writeJSON(SEEN_FILE, seen);
      return;
    }

    if (!config.dryRun && targetPeer) {
      try {
        await client.forwardMessages(targetPeer, { messages: msg.id, fromPeer: chatId });
      } catch {}
    }

    seen[chatId] = msg.id;

    writeJSON(SEEN_FILE, seen);
  }, new NewMessage({}));

  console.log("🤖 Monitoring started. Relevant messages will be forwarded to Saved Messages.");

  http
    .createServer((req, res) => {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("Bot is running\n");
    })
    .listen(PORT, () => console.log(`🌐 HTTP server listening on port ${PORT}`));
})();
