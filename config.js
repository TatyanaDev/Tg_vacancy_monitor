import "dotenv/config";
import fs from "fs";

export const apiId = Number(process.env.API_ID);
export const apiHash = process.env.API_HASH;
export const SESSION = process.env.SESSION || "";
export const CONFIG_FILE = process.env.CONFIG_FILE || "config.json";
export const SEEN_FILE = process.env.SEEN_FILE || "seen.json";
export const TARGET = process.env.TARGET || "me";
export const PORT = Number(process.env.PORT) || 5000;

const readJSON = (p, d) => {
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return d;
  }
};

export const writeJSON = (p, v) => {
  try {
    fs.writeFileSync(p, JSON.stringify(v, null, 2));
  } catch {}
};

export const config = readJSON(CONFIG_FILE, { keywords: [], excludes: [], sourceChats: [], dryRun: false });
export const seen = readJSON(SEEN_FILE, {});
