function resolveEnvConfig(input) {
  if (!input || typeof input !== "object") {
    throw new Error("input must be an object");
  }

  const { service_name, region, port, debug } = input;

  // Validate service_name is required and non-empty
  if (service_name == null || (typeof service_name === "string" && service_name.trim() === "")) {
    throw new Error("service_name is required");
  }

  // Normalize service_name: trim whitespace
  const normalizedServiceName = service_name.toString().trim();

  // Normalize region: lowercase, default to us-east-1
  const normalizedRegion = (region != null ? region.toString().toLowerCase() : "us-east-1");

  // Validate and coerce port
  let normalizedPort;
  if (port == null) {
    normalizedPort = 3000;
  } else {
    normalizedPort = Number(port);
    if (Number.isNaN(normalizedPort) || normalizedPort < 1 || normalizedPort > 65535) {
      throw new Error("port must be between 1 and 65535");
    }
  }

  // Validate and coerce debug
  let normalizedDebug;
  if (debug == null) {
    normalizedDebug = false;
  } else if (typeof debug === "boolean") {
    normalizedDebug = debug;
  } else if (typeof debug === "string") {
    const lower = debug.toLowerCase();
    if (lower === "true" || lower === "1" || lower === "yes") {
      normalizedDebug = true;
    } else if (lower === "false" || lower === "0" || lower === "no") {
      normalizedDebug = false;
    } else {
      throw new Error("debug must be boolean-like");
    }
  } else {
    throw new Error("debug must be boolean-like");
  }

  return {
    service_name: normalizedServiceName,
    region: normalizedRegion,
    port: normalizedPort,
    debug: normalizedDebug,
  };
}

module.exports = {
  resolveEnvConfig,
};
