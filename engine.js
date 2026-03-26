/**
 * Narrative engine: JSON load, conditional routing (including all/any compounds), stats.
 */

const STAT_KEYS = ["attraction", "control", "compassion", "confidence"];

/** Editable copy — generic placeholders per DevelopmentPlan thresholds */
export const STAT_LABELS = {
  attraction: { low: "Low attraction (edit)", high: "High attraction (edit)" },
  control: { low: "Low control (edit)", high: "High control (edit)" },
  compassion: { low: "Stone Cold", high: "Literal Angel" },
  confidence: { low: "Low confidence (edit)", high: "High confidence (edit)" },
};

export function createInitialStats() {
  return {
    attraction: 0,
    control: 0,
    compassion: 0,
    confidence: 0,
  };
}

export function applyStatChanges(stats, changes) {
  if (!changes) return;
  for (const key of STAT_KEYS) {
    if (typeof changes[key] === "number") {
      stats[key] += changes[key];
    }
  }
}

function matchesOperator(value, op, threshold) {
  switch (op) {
    case "gte":
      return value >= threshold;
    case "lte":
      return value <= threshold;
    case "gt":
      return value > threshold;
    case "lt":
      return value < threshold;
    case "eq":
      return value === threshold;
    default:
      return false;
  }
}

function matchesStatClause(stats, statName, rules) {
  const v = stats[statName] ?? 0;
  return Object.entries(rules).every(([op, threshold]) =>
    matchesOperator(v, op, threshold)
  );
}

/**
 * @param {object} cond - { all: [...] } | { any: [...] } | { statName: { gte: n } } (implicit AND across keys)
 */
export function matchesCondition(cond, stats) {
  if (!cond || typeof cond !== "object") return false;
  if (Array.isArray(cond.all)) {
    return cond.all.every((c) => matchesCondition(c, stats));
  }
  if (Array.isArray(cond.any)) {
    return cond.any.some((c) => matchesCondition(c, stats));
  }
  const keys = Object.keys(cond).filter((k) => k !== "all" && k !== "any");
  if (keys.length === 0) return false;
  return keys.every((statName) => matchesStatClause(stats, statName, cond[statName]));
}

export function pickConditionalNext(node, stats) {
  const list = node.conditions;
  if (!Array.isArray(list)) return null;
  for (const rule of list) {
    if (rule.if !== undefined && matchesCondition(rule.if, stats)) {
      return rule.next;
    }
  }
  for (const rule of list) {
    if (Object.prototype.hasOwnProperty.call(rule, "else")) {
      return rule.else;
    }
  }
  return null;
}

export async function loadEpisode(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  return res.json();
}

export function getStatAdjectives(stats) {
  const out = {};
  for (const key of STAT_KEYS) {
    const v = stats[key];
    if (v <= -4) out[key] = STAT_LABELS[key].low;
    else if (v >= 5) out[key] = STAT_LABELS[key].high;
  }
  return out;
}

const STORAGE_KEY = "riskyText_v2_discovered_endings";

export function recordEndingDiscovered(endingId) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return;
    if (!list.includes(endingId)) {
      list.push(endingId);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }
  } catch {
    /* ignore */
  }
}

export function getDiscoveredEndingCount() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.length : 0;
  } catch {
    return 0;
  }
}
