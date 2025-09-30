import { TelegramClient } from "telegram";
import { apiId, apiHash, SESSION, TARGET, config } from "./config.js";
import { StringSession } from "telegram/sessions/index.js";
import { NewMessage } from "telegram/events/index.js";
import { buildText, matches } from "./matcher.js";
import { markSeen, lastSeen } from "./storage.js";

const client = new TelegramClient(new StringSession(SESSION), apiId, apiHash, { connectionRetries: 9999, timeout: 30000, transport: "tcp-abridged" });

const resolveTarget = async (client, target) => {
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
};

const readLine = () =>
  new Promise((r) => {
    process.stdin.resume();
    process.stdin.once("data", (d) => r(String(d).trim()));
  });

export const startBot = async () => {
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

    if (msg.id <= lastSeen(chatId)) {
      return;
    }

    const text = buildText(msg);

    if (!matches(text, config)) {
      markSeen(chatId, msg.id);
      return;
    }

    if (!config.dryRun && targetPeer) {
      try {
        await client.forwardMessages(targetPeer, { messages: msg.id, fromPeer: chatId });
      } catch {}
    }

    markSeen(chatId, msg.id);
  }, new NewMessage({}));

  console.log("🤖 Monitoring started. Relevant messages will be forwarded to Saved Messages.");
};
