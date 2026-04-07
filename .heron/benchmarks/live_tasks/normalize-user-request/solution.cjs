function normalizeCreateUserRequest(input) {
  const result = {
    ok: true,
    value: null,
    errors: []
  };

  // 1. Validate top-level input is an object and not null
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    result.ok = false;
    result.errors.push("Input must be an object");
    return result;
  }

  const normalizedValue = {};
  const supportedRoles = new Set(['viewer', 'editor']);
  
  // 2. Validate and normalize 'email'
  if (typeof input.email !== 'string') {
    result.ok = false;
    result.errors.push("email must be a valid email address");
  } else {
    const email = input.email.trim().toLowerCase();
    if (!email.includes('@')) {
      result.ok = false;
      result.errors.push("email must be a valid email address");
    } else {
      normalizedValue.email = email;
    }
  }

  // 3. Validate and normalize 'display_name'
  if (input.hasOwnProperty('display_name')) {
    if (typeof input.display_name !== 'string') {
      result.ok = false;
      result.errors.push("display_name must be a string");
    } else {
      normalizedValue.display_name = input.display_name.trim();
    }
  } else {
    normalizedValue.display_name = "";
  }

  // 4. Validate and normalize 'profile'
  if (input.hasOwnProperty('profile')) {
    if (typeof input.profile !== 'object' || input.profile === null || Array.isArray(input.profile)) {
      result.ok = false;
      result.errors.push("profile must be an object");
    } else {
      const profile = {};
      if (typeof input.profile.bio !== 'string') {
        profile.bio = "";
      } else {
        profile.bio = input.profile.bio.trim();
      }
      if (typeof input.profile.marketing_opt_in !== 'boolean') {
        profile.marketing_opt_in = false;
      } else {
        profile.marketing_opt_in = input.profile.marketing_opt_in;
      }
      normalizedValue.profile = profile;
    }
  } else {
    normalizedValue.profile = {
      bio: "",
      marketing_opt_in: false,
    };
  }

  // 5. Validate and normalize 'roles'
  if (input.hasOwnProperty('roles')) {
    if (!Array.isArray(input.roles)) {
      result.ok = false;
      result.errors.push("roles must be an array");
    } else {
      const uniqueRoles = new Set();
      for (const role of input.roles) {
        if (typeof role !== 'string') {
          result.ok = false;
          result.errors.push("Each role must be a string");
          break;
        }
        const normalizedRole = role.trim().toLowerCase();
        if (!supportedRoles.has(normalizedRole)) {
          result.ok = false;
          result.errors.push(`roles contains unsupported role: ${role}`);
        } else {
          uniqueRoles.add(normalizedRole);
        }
      }
      if (result.ok) {
        normalizedValue.roles = Array.from(uniqueRoles);
      }
    }
  } else {
    // Default roles if not provided
    normalizedValue.roles = ['viewer'];
  }

  // 6. Finalize result
  if (result.ok) {
    result.value = normalizedValue;
  } else {
    result.value = null;
  }

  return result;
}

module.exports = {
  normalizeCreateUserRequest,
};
