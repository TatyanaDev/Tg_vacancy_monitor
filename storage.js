import { writeJSON, seen, SEEN_FILE } from "./config.js";

export const markSeen = (chatId, msgId) => {
  seen[chatId] = msgId;
  writeJSON(SEEN_FILE, seen);
};

export const lastSeen = (chatId) => seen[chatId] || 0;
