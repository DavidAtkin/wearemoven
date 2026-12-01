export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/contact") {
      if (request.method !== "POST") {
        return new Response("Method Not Allowed", {
          status: 405,
          headers: { Allow: "POST" },
        });
      }
      return handleContact(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LONG_TEXT = new Set(["anything-else-we-should-know", "message"]);
const CONTACT_ANCHORS = {
  "/": "#m-contact",
  "/established-brands": "#e-contact",
  "/fashion": "#s-contact",
};
const LABELS = {
  name: "Name",
  "work-email": "Work email",
  brand: "Brand",
  "how-do-you-ship-today": "How do you ship today?",
  "where-is-it-made": "Where is it made?",
  "where-do-you-sell": "Where do you sell?",
  "anything-else-we-should-know": "Anything else we should know?",
  role: "Role",
  company: "Company",
  "annual-containers": "Annual containers",
};

function esc(s) {
  return s.replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

function clip(value, max, newlines = false) {
  if (typeof value !== "string") return "";
  let s = value.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (newlines) s = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  else s = s.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/[ \t]+/g, " ");
  return s.trim().slice(0, max);
}

function labelFor(key) {
  if (LABELS[key]) return LABELS[key];
  const words = key.replace(/-/g, " ").replace(/[^\x20-\x7E]/g, "").trim();
  if (!words) return "Field";
  return words.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

function sanitiseSubject(value) {
  if (typeof value !== "string") return "New website enquiry (Wearemoven)";
  const s = value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
  return s || "New website enquiry (Wearemoven)";
}

function backUrl(request, ok) {
  const here = new URL(request.url);
  let path = "/";
  const referer = request.headers.get("Referer");
  if (referer) {
    try {
      const ref = new URL(referer);
      if (ref.origin === here.origin && !ref.pathname.startsWith("/api/")) {
        path = ref.pathname || "/";
      }
    } catch {
      // Ignore a malformed Referer and send the visitor home.
    }
  }
  const anchor = contactAnchor(path);
  return new URL(`${path}?sent=${ok ? "1" : "0"}${anchor}`, here);
}

// The live site serves extensionless HTML URLs and redirects /page.html to /page.
// Keep the referring path as-is, and look up the anchor on either form.
function contactAnchor(path) {
  let key = path;
  if (key.length > 1 && key.endsWith("/")) key = key.slice(0, -1);
  if (key.endsWith(".html")) key = key.slice(0, -".html".length);
  if (key === "/index") key = "/";
  return CONTACT_ANCHORS[key] || "";
}

async function handleContact(request, env) {
  const wantsJson = (request.headers.get("Accept") || "").includes("application/json");
  const reply = (ok, status = ok ? 200 : 400) =>
    wantsJson
      ? Response.json({ ok }, { status })
      : Response.redirect(backUrl(request, ok), 303);

  let d;
  try {
    d = await request.formData();
  } catch {
    return reply(false);
  }

  const gotcha = d.get("_gotcha");
  if (typeof gotcha === "string" ? gotcha.trim() : gotcha) return reply(true);

  const name = clip(d.get("name"), 200);
  const email = clip(d.get("work-email"), 200);
  if (!name || !EMAIL_RE.test(email)) return reply(false);

  const fields = [];
  for (const [key, raw] of d.entries()) {
    if (!key || key.startsWith("_") || fields.length >= 40) continue;
    const long = LONG_TEXT.has(key);
    const value = clip(raw, long ? 5000 : 200, long);
    if (!value) continue;
    fields.push([labelFor(String(key).slice(0, 100)), value]);
  }

  const subject = sanitiseSubject(d.get("_subject"));
  const text = fields.map(([label, value]) => `${label}: ${value}`).join("\n");
  const html = `<p>${fields
    .map(([label, value]) => `<b>${esc(label)}:</b> ${esc(value).replace(/\n/g, "<br>")}`)
    .join("<br>")}</p>`;

  try {
    await env.CONTACT_EMAIL.send({
      to: "hello@wearemoven.com",
      from: { email: "website@wearemoven.com", name: "Moven website" },
      replyTo: { email, name },
      subject,
      text,
      html,
    });
    return reply(true);
  } catch (e) {
    console.error("Contact send failed", e.code, e.message);
    return reply(false, 500);
  }
}
