function normalizeCreateUserRequest(input) {
  const errors = [];

  if (input === null || input === undefined || typeof input !== "object" || Array.isArray(input)) {
    return {
      ok: false,
      value: null,
      errors: ["input must be a non-null object"],
    };
  }

  const email = input.email;
  const displayName = input.display_name;
  const roles = input.roles;
  const profile = input.profile;

  // Validate email
  let normalizedEmail = "";
  if (typeof email === "string") {
    normalizedEmail = email.trim().toLowerCase();
    if (!isValidEmail(normalizedEmail)) {
      errors.push("email must be a valid email address");
    }
  } else {
    errors.push("email must be a valid email address");
  }

  // Normalize display_name
  const normalizedDisplayName = (typeof displayName === "string")
    ? displayName.trim()
    : "";

  // Normalize roles
  const supportedRoles = new Set(["viewer", "editor", "admin"]);
  let normalizedRoles = [];
  if (Array.isArray(roles)) {
    const seen = new Set();
    for (const role of roles) {
      if (typeof role === "string") {
        const normalizedRole = role.toLowerCase();
        if (!supportedRoles.has(normalizedRole)) {
          errors.push(`roles contains unsupported role: ${role}`);
        } else if (!seen.has(normalizedRole)) {
          seen.add(normalizedRole);
          normalizedRoles.push(normalizedRole);
        }
      }
    }
  }

  // Apply defaults
  if (normalizedRoles.length === 0) {
    normalizedRoles = ["viewer"];
  }

  // Normalize profile
  let normalizedBio = "";
  let normalizedMarketingOptIn = false;

  if (profile && typeof profile === "object" && !Array.isArray(profile)) {
    normalizedBio = (typeof profile.bio === "string")
      ? profile.bio.trim()
      : "";
    normalizedMarketingOptIn = profile.marketing_opt_in === true;
  }

  if (errors.length > 0) {
    return {
      ok: false,
      value: null,
      errors: errors,
    };
  }

  return {
    ok: true,
    value: {
      email: normalizedEmail,
      display_name: normalizedDisplayName,
      roles: normalizedRoles,
      profile: {
        bio: normalizedBio,
        marketing_opt_in: normalizedMarketingOptIn,
      },
    },
    errors: [],
  };
}

function isValidEmail(email) {
  if (!email || typeof email !== "string") return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

module.exports = {
  normalizeCreateUserRequest,
};
