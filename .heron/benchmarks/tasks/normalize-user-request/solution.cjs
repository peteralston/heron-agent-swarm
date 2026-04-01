const SUPPORTED_ROLES = ["admin", "editor", "viewer"];

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizedString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeRoles(rawRoles, errors) {
  if (rawRoles === undefined) {
    return ["viewer"];
  }
  if (!Array.isArray(rawRoles)) {
    errors.push("roles must be an array");
    return [];
  }

  const seen = new Set();
  for (const roleValue of rawRoles) {
    const role = normalizedString(roleValue).toLowerCase();
    if (!role) {
      continue;
    }
    if (!SUPPORTED_ROLES.includes(role)) {
      errors.push(`roles contains unsupported role: ${role}`);
      continue;
    }
    if (!seen.has(role)) {
      seen.add(role);
    }
  }

  const roles = SUPPORTED_ROLES.filter((role) => seen.has(role));
  return roles.length > 0 ? roles : ["viewer"];
}

function normalizeProfile(rawProfile, errors) {
  if (rawProfile === undefined) {
    return {
      bio: "",
      marketing_opt_in: false,
    };
  }
  if (!isPlainObject(rawProfile)) {
    errors.push("profile must be an object");
    return {
      bio: "",
      marketing_opt_in: false,
    };
  }
  return {
    bio: normalizedString(rawProfile.bio),
    marketing_opt_in: rawProfile.marketing_opt_in === true,
  };
}

function normalizeCreateUserRequest(input) {
  if (!isPlainObject(input)) {
    return {
      ok: false,
      value: null,
      errors: ["input must be a plain object"],
    };
  }

  const errors = [];
  const email = normalizedString(input.email).toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push("email must be a valid email address");
  }

  const value = {
    email,
    display_name: normalizedString(input.display_name),
    roles: normalizeRoles(input.roles, errors),
    profile: normalizeProfile(input.profile, errors),
  };

  if (errors.length > 0) {
    return {
      ok: false,
      value: null,
      errors,
    };
  }

  return {
    ok: true,
    value,
    errors: [],
  };
}

module.exports = {
  normalizeCreateUserRequest,
};
