const assert = require("node:assert/strict");
const { normalizeCreateUserRequest } = require("./solution.cjs");

const valid = normalizeCreateUserRequest({
  email: "  PETE@example.com ",
  display_name: "  Pete  ",
  roles: ["editor", "viewer", "editor"],
  profile: {
    bio: "  builds systems  ",
    marketing_opt_in: true,
  },
});

assert.deepEqual(valid, {
  ok: true,
  value: {
    email: "pete@example.com",
    display_name: "Pete",
    roles: ["editor", "viewer"],
    profile: {
      bio: "builds systems",
      marketing_opt_in: true,
    },
  },
  errors: [],
});

const defaults = normalizeCreateUserRequest({
  email: "sam@example.com",
});

assert.deepEqual(defaults, {
  ok: true,
  value: {
    email: "sam@example.com",
    display_name: "",
    roles: ["viewer"],
    profile: {
      bio: "",
      marketing_opt_in: false,
    },
  },
  errors: [],
});

const invalid = normalizeCreateUserRequest({
  email: "bad-email",
  roles: ["owner"],
});

assert.equal(invalid.ok, false);
assert.equal(invalid.value, null);
assert.deepEqual(invalid.errors, [
  "email must be a valid email address",
  "roles contains unsupported role: owner",
]);

console.log("normalize-user-request: pass");
