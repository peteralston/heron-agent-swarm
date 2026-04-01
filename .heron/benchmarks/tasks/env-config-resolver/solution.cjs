function normalizedString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function parseBoolean(value, fallback) {
  if (value === undefined) {
    return fallback;
  }
  if (typeof value === "boolean") {
    return value;
  }
  const normalized = normalizedString(value).toLowerCase();
  if (["true", "1", "yes", "on"].includes(normalized)) {
    return true;
  }
  if (["false", "0", "no", "off"].includes(normalized)) {
    return false;
  }
  throw new Error("debug must be boolean-like");
}

function parsePort(value) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error("port must be between 1 and 65535");
  }
  return parsed;
}

function resolveEnvConfig(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("input must be an object");
  }

  const service = normalizedString(input.service_name);
  if (!service) {
    throw new Error("service_name is required");
  }

  const region = normalizedString(input.region || "us-east-1").toLowerCase();
  const port = parsePort(input.port ?? 3000);
  const debug = parseBoolean(input.debug, false);

  return {
    service_name: service,
    region,
    port,
    debug,
  };
}

module.exports = {
  resolveEnvConfig,
};
