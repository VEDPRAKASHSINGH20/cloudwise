import { TRAFFIC_TEMPLATES } from "../config/trafficTemplates.js";

// BONUS 4: turn a plain-English description into workload form values.
//
// Two ways, tried in this order:
// 1. Hugging Face model (only if HF_TOKEN is set; free token, no card needed).
// 2. Built-in keyword rules (always available, needs no account).
// Whatever the AI returns is CLEANED by sanitizeFields(), so bad output can never break the form.

const NEGATION_BEFORE = /\b(no|not|don't|dont|doesn't|doesnt|without|never)\b[^.]{0,15}$/i;

// True if the pattern appears and is not negated ("we do not need OS control").
function isPositiveMatch(text, pattern) {
  const match = pattern.exec(text);
  if (!match) return false;
  const textBefore = text.slice(Math.max(0, match.index - 25), match.index);
  return !NEGATION_BEFORE.test(textBefore);
}

function toNumber(text) {
  return Number(String(text).replace(/,/g, ""));
}

function findUsers(text) {
  const match = text.match(
    /(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|lakh)?\s*\+?\s*(?:active\s+)?(?:users|students|customers|people|employees|members|staff|visitors)/i
  );
  if (!match) return undefined;
  let count = toNumber(match[1]);
  const unit = (match[2] || "").toLowerCase();
  if (unit === "k" || unit === "thousand") count *= 1000;
  if (unit === "lakh") count *= 100000;
  return Math.round(count);
}

function findPeakRps(text) {
  const match =
    text.match(/(\d[\d,]*(?:\.\d+)?)\s*(?:requests?|reqs?)\s*(?:\/|per\s*)\s*(?:s|sec|second)\b/i) ||
    text.match(/(\d[\d,]*(?:\.\d+)?)\s*rps\b/i);
  return match ? toNumber(match[1]) : undefined;
}

// Finds "100 GB storage" and "50 GB transfer" style phrases.
function findStorageAndTransfer(text) {
  const result = {};
  const sizePattern = /(\d+(?:\.\d+)?)\s*(gb|tb)\b/gi;
  let match;
  while ((match = sizePattern.exec(text)) !== null) {
    const sizeInGb = toNumber(match[1]) * (match[2].toLowerCase() === "tb" ? 1024 : 1);
    const end = match.index + match[0].length;
    // Words right after the number (until a comma, "and" or another number), then words right before it.
    const wordsAfter = text.slice(end).split(/[,.;]|\band\b|\d/)[0].slice(0, 40).toLowerCase();
    const wordsBefore = text.slice(0, match.index).split(/[,.;]|\band\b/).pop().slice(-40).toLowerCase();
    const transferWords = /(transfer|bandwidth|egress|download|data out|goes out|outgoing|traffic out)/;
    const storageWords = /(storage|stored|database|files|disk|data)/;

    if (transferWords.test(wordsAfter) || transferWords.test(wordsBefore)) {
      result.dataOutGb = sizeInGb;
    } else if (storageWords.test(wordsAfter) || storageWords.test(wordsBefore)) {
      result.storageGb = sizeInGb;
    }
  }
  return result;
}

function findTemplate(text) {
  if (/(food|delivery|restaurant|zomato|swiggy)/i.test(text)) return "food-delivery";
  if (/(e-?commerce|online (store|shop)|shopping|retail|flash sale)/i.test(text)) return "e-commerce";
  if (/(erp|college|university|student portal|school)/i.test(text)) return "college-erp";
  return undefined;
}

function findName(text) {
  const match = text.match(/(?:called|named)\s+["“']?([A-Za-z0-9][A-Za-z0-9 \-]{0,40}?)["”']?(?=[,.;]|\s+(?:with|has|for|that|which|and)\b|$)/i);
  return match ? match[1].trim() : undefined;
}

// Rule-based reader: no AI, no network.
export function parseWithRules(text) {
  const fields = {};

  const name = findName(text);
  if (name) fields.name = name;

  const users = findUsers(text);
  if (users !== undefined) fields.users = users;

  const template = findTemplate(text);
  if (template) fields.trafficTemplate = template;

  const peakRps = findPeakRps(text);
  if (peakRps !== undefined) fields.peakRps = peakRps;

  Object.assign(fields, findStorageAndTransfer(text));

  if (isPositiveMatch(text, /(os[- ]level|root access|full control|own operating system|install (?:our|my|custom)|\bssh\b|virtual machines?)/i)) {
    fields.osControlRequired = true;
  }
  if (isPositiveMatch(text, /(on[- ]campus|stay (?:on|in|within) (?:the )?(?:campus|premises)|within (?:the )?campus|campus only)/i)) {
    fields.dataMustStayOnCampus = true;
  }
  if (isPositiveMatch(text, /(ready[- ]made|off[- ]the[- ]shelf|existing software|\bsaas\b|buy (?:a )?(?:software|product)|do(?:n't| not) want to build)/i)) {
    fields.readyMadeSoftware = true;
  }
  if (isPositiveMatch(text, /(other (?:colleges|organi[sz]ations|institutes|universities|schools)|multiple (?:colleges|organi[sz]ations)|shared (?:with|across)|consortium|several (?:colleges|organi[sz]ations))/i)) {
    fields.sharedAcrossOrganisations = true;
  }
  return fields;
}

// Keeps only known fields with the right type and range.
export function sanitizeFields(raw) {
  const clean = {};
  if (raw === null || typeof raw !== "object") return clean;

  if (typeof raw.name === "string" && raw.name.trim() !== "") clean.name = raw.name.trim().slice(0, 80);
  if (Number.isFinite(raw.users) && raw.users >= 1 && raw.users <= 1000000) clean.users = Math.round(raw.users);
  if (typeof raw.trafficTemplate === "string" && TRAFFIC_TEMPLATES[raw.trafficTemplate]) clean.trafficTemplate = raw.trafficTemplate;
  if (Number.isFinite(raw.peakRps) && raw.peakRps > 0 && raw.peakRps <= 1000000) clean.peakRps = raw.peakRps;
  if (Number.isFinite(raw.storageGb) && raw.storageGb >= 0) clean.storageGb = raw.storageGb;
  if (Number.isFinite(raw.dataOutGb) && raw.dataOutGb >= 0) clean.dataOutGb = raw.dataOutGb;
  for (const flag of ["osControlRequired", "dataMustStayOnCampus", "readyMadeSoftware", "sharedAcrossOrganisations"]) {
    if (typeof raw[flag] === "boolean") clean[flag] = raw[flag];
  }
  return clean;
}

// If a template or a peak is known, build the 24-value curve. A peak rescales the template shape.
export function addTrafficCurve(fields) {
  if (!fields.trafficTemplate && fields.peakRps === undefined) return fields;

  const template = TRAFFIC_TEMPLATES[fields.trafficTemplate || "custom"];
  let curve = [...template.curve];
  if (fields.peakRps !== undefined) {
    const scale = fields.peakRps / Math.max(...curve);
    curve = curve.map((value) => Math.round(value * scale * 10) / 10);
  }
  const { peakRps, ...rest } = fields;
  return { ...rest, trafficTemplate: fields.trafficTemplate || "custom", trafficCurve: curve };
}

const SYSTEM_PROMPT = `Extract workload details from the user's text. Reply with ONLY one JSON object using these optional keys:
"name" (string), "users" (integer), "trafficTemplate" (one of "college-erp","food-delivery","e-commerce","custom"),
"peakRps" (number, peak requests per second), "storageGb" (number), "dataOutGb" (number, monthly data transfer out),
"osControlRequired" (boolean), "dataMustStayOnCampus" (boolean), "readyMadeSoftware" (boolean), "sharedAcrossOrganisations" (boolean).
Leave out any key the text does not mention. No explanation.`;

// Asks a Hugging Face model. Returns the parsed JSON, or null on ANY problem (then we use the rules).
async function askHuggingFace(text) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch("https://router.huggingface.co/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.HF_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.HF_MODEL || "Qwen/Qwen2.5-7B-Instruct",
        max_tokens: 300,
        temperature: 0,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: text },
        ],
      }),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content ?? "";
    return JSON.parse(content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Main function used by POST /api/parse-workload.
export async function parseWorkloadDescription(text) {
  const ruleFields = sanitizeFields(parseWithRules(text));
  let source = "rules";
  let fields = ruleFields;

  if (process.env.HF_TOKEN) {
    const aiFields = sanitizeFields(await askHuggingFace(text));
    if (Object.keys(aiFields).length > 0) {
      // AI answer first; rules fill anything the AI missed.
      fields = { ...ruleFields, ...aiFields };
      source = "ai";
    }
  }
  return { source, fields: addTrafficCurve(fields) };
}
