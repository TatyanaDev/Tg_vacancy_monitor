const normalize = (s) => (s || "").toString().toLowerCase();

export const buildText = (msg) => normalize([msg.message, msg.caption].filter(Boolean).join(" "));

export const matches = (text, config) => {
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
