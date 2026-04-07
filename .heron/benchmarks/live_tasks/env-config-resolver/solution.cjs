function resolveEnvConfig(input) {
  const {
    service_name,
    region = "us-east-1",
    port = 3000,
    debug = false,
  } = input;

  const normalizedServiceName = typeof service_name === "string" ? service_name.trim() : "";

  if (!normalizedServiceName) {
    throw new Error("service_name is required");
  }

  const normalizedRegion = typeof region === "string" ? region.trim().toLowerCase() : "us-east-1";

  let normalizedPort = port;
  if (typeof port === "string") {
    normalizedPort = parseInt(port, 10);
  }

  if (isNaN(normalizedPort) || normalizedPort < 1 || normalizedPort > 65535) {
    throw new Error("port must be between 1 and 65535");
  }

  let normalizedDebug = debug;
  if (typeof debug === "string") {
    const lowerDebug = debug.trim().toLowerCase();
    if (lowerDebug === "true") {
      normalizedDebug = true;
    } else if (lowerDebug === "false") {
      normalizedDebug = false;
    } else {
      throw new Error("debug must be boolean-like");
    }
  } else if (typeof debug !== "boolean") {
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

