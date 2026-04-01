#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");

const rootDir = path.resolve(__dirname, "..", "..");
const heronCli = path.join(rootDir, ".heron", "tools", "heron.js");
const heronConfigPath = path.join(rootDir, ".heron", "heron-config.yaml");
const modelsConfigPath = path.join(rootDir, ".heron", "models.yaml");
const sprintsDir = path.join(rootDir, ".heron", "sprints", "active");
const stateDir = path.join(rootDir, ".heron", "state");
const activeSprintPointerPath = path.join(stateDir, "active-sprint.txt");
const benchmarkRoot = path.join(rootDir, ".heron", "benchmarks", "tasks");
const reportsDir = path.join(rootDir, ".heron", "benchmarks", "reports");
const starterRoster = [
  "The Minimalist",
  "The Architect",
  "The Pragmatist",
  "The Maverick",
  "The Empathetic",
  "The Formalist",
  "The Operator",
];

const tasks = [
  {
    id: "merge-intervals",
    title: "Implement mergeIntervals in .heron/benchmarks/tasks/merge-intervals/solution.cjs so overlapping and touching intervals are merged correctly.",
    targetFile: ".heron/benchmarks/tasks/merge-intervals/solution.cjs",
    starterFile: path.join(benchmarkRoot, "merge-intervals", "starter.cjs"),
    solutionFile: path.join(benchmarkRoot, "merge-intervals", "solution.cjs"),
    testFile: path.join(benchmarkRoot, "merge-intervals", "test.cjs"),
    testCommand: ["node", ".heron/benchmarks/tasks/merge-intervals/test.cjs"],
  },
  {
    id: "lru-cache",
    title: "Implement the LRUCache class in .heron/benchmarks/tasks/lru-cache/solution.cjs with correct eviction semantics and O(1)-style behavior.",
    targetFile: ".heron/benchmarks/tasks/lru-cache/solution.cjs",
    starterFile: path.join(benchmarkRoot, "lru-cache", "starter.cjs"),
    solutionFile: path.join(benchmarkRoot, "lru-cache", "solution.cjs"),
    testFile: path.join(benchmarkRoot, "lru-cache", "test.cjs"),
    testCommand: ["node", ".heron/benchmarks/tasks/lru-cache/test.cjs"],
  },
  {
    id: "grid-shortest-path",
    title: "Implement shortestPathLength in .heron/benchmarks/tasks/grid-shortest-path/solution.cjs using shortest-path search over blocked cells.",
    targetFile: ".heron/benchmarks/tasks/grid-shortest-path/solution.cjs",
    starterFile: path.join(benchmarkRoot, "grid-shortest-path", "starter.cjs"),
    solutionFile: path.join(benchmarkRoot, "grid-shortest-path", "solution.cjs"),
    testFile: path.join(benchmarkRoot, "grid-shortest-path", "test.cjs"),
    testCommand: ["node", ".heron/benchmarks/tasks/grid-shortest-path/test.cjs"],
  },
  {
    id: "workflow-ticket-machine",
    title: "Implement advanceTicket in .heron/benchmarks/tasks/workflow-ticket-machine/solution.cjs so ticket state transitions are valid, explicit, and immutable.",
    targetFile: ".heron/benchmarks/tasks/workflow-ticket-machine/solution.cjs",
    starterFile: path.join(benchmarkRoot, "workflow-ticket-machine", "starter.cjs"),
    solutionFile: path.join(benchmarkRoot, "workflow-ticket-machine", "solution.cjs"),
    testFile: path.join(benchmarkRoot, "workflow-ticket-machine", "test.cjs"),
    testCommand: ["node", ".heron/benchmarks/tasks/workflow-ticket-machine/test.cjs"],
  },
  {
    id: "schedule-spec-parser",
    title: "Implement parseScheduleSpec in .heron/benchmarks/tasks/schedule-spec-parser/solution.cjs so schedule clauses parse into normalized day/time blocks.",
    targetFile: ".heron/benchmarks/tasks/schedule-spec-parser/solution.cjs",
    starterFile: path.join(benchmarkRoot, "schedule-spec-parser", "starter.cjs"),
    solutionFile: path.join(benchmarkRoot, "schedule-spec-parser", "solution.cjs"),
    testFile: path.join(benchmarkRoot, "schedule-spec-parser", "test.cjs"),
    testCommand: ["node", ".heron/benchmarks/tasks/schedule-spec-parser/test.cjs"],
  },
  {
    id: "normalize-user-request",
    title: "Implement normalizeCreateUserRequest in .heron/benchmarks/tasks/normalize-user-request/solution.cjs so inputs are validated, normalized, and not mutated.",
    targetFile: ".heron/benchmarks/tasks/normalize-user-request/solution.cjs",
    starterFile: path.join(benchmarkRoot, "normalize-user-request", "starter.cjs"),
    solutionFile: path.join(benchmarkRoot, "normalize-user-request", "solution.cjs"),
    testFile: path.join(benchmarkRoot, "normalize-user-request", "test.cjs"),
    testCommand: ["node", ".heron/benchmarks/tasks/normalize-user-request/test.cjs"],
  },
];

const profiles = [
  {
    id: "baseline",
    label: "Current Heron config",
    attempts: 1,
    apply() {},
    systemPrompt(personaName, personaContent) {
      return [
        `You are ${personaName}.`,
        personaContent,
        "Return only the completed target file contents with no markdown fences.",
        "Do not explain, narrate, or describe your plan.",
        "Start your response with JavaScript code immediately.",
      ].join("\n\n");
    },
    buildUserPrompt(task) {
      return [
        task.title,
        "",
        `Target file: ${task.targetFile}`,
        "",
        "Starter file:",
        "```js",
        readFile(task.starterFile).trim(),
        "```",
      ].join("\n");
    },
  },
  {
    id: "tuned_local_qwen",
    label: "Single-pass local-Qwen tuned profile",
    attempts: 2,
    maxTokens: 1400,
    apply() {
      runHeron(["set-context-policy", "aggressive"]);
      runHeron(["set-vram-budget", "96"]);
      runHeron(["set-target-active-bots", "2"]);
      runHeron(["set-bot-concurrency", "1"]);
      runHeron(["set-max-parallel-sessions", "2"]);
      runHeron(["set-role-context", "manager", "64000"]);
      runHeron(["set-role-context", "sage", "32768"]);
      runHeron(["set-role-context", "swarm-default", "24576"]);
      runHeron(["set-role-thinking", "manager", "high"]);
      runHeron(["set-role-thinking", "sage", "xhigh"]);
      runHeron(["set-role-thinking", "swarm-default", "high"]);
      runHeron(["set-role-temperature", "manager", "0.1"]);
      runHeron(["set-role-temperature", "sage", "0.0"]);
      runHeron(["set-role-temperature", "swarm-default", "0.2"]);
      runHeron(["set-role-model", "sage", "qwen-judge-local"]);
    },
    systemPrompt(personaName, personaContent) {
      return [
        `You are ${personaName}.`,
        personaContent,
        "Execute the task in a single uninterrupted phase.",
        "Do not ask for feedback, progress confirmation, or staged approval.",
        "Return only the final target file contents with no markdown fences or commentary.",
        "Do not emit analysis, pseudo-code, shell commands, tests, or surrounding explanation.",
        "Start with JavaScript code on the first line.",
      ].join("\n\n");
    },
    buildUserPrompt(task) {
      return [
        task.title,
        "",
        `Target file: ${task.targetFile}`,
        `Verification command: ${task.testCommand.join(" ")}`,
        "",
        "Requirements:",
        "- Preserve the existing module exports.",
        "- Keep the implementation compact and readable.",
        "- Make the tests pass without editing the tests.",
        "- Write the full replacement contents for the target file.",
        "- Do not include markdown fences.",
        "- Do not include any text before or after the code.",
        "",
        "Starter file:",
        "```js",
        readFile(task.starterFile).trim(),
        "```",
        "",
        "Tests to satisfy:",
        "```js",
        readFile(task.testFile).trim(),
        "```",
      ].join("\n");
    },
  },
];

const matrixProfiles = [
  {
    id: "direct_single",
    label: "Direct single-agent local",
    kind: "direct",
    workerModelAlias: "qwen-bot-local",
  },
  {
    id: "shootout_local",
    label: "Single bot persona shootout local",
    kind: "shootout",
    workerModelAlias: "qwen-bot-local",
    shootout: true,
  },
  {
    id: "direct_single_flagship",
    label: "Direct single-agent flagship",
    kind: "direct",
    workerModelAlias: "openai-codex-flagship",
  },
  {
    id: "shootout_flagship",
    label: "Single bot persona shootout flagship",
    kind: "shootout",
    workerModelAlias: "openai-codex-flagship",
    shootout: true,
  },
  {
    id: "polish_pair_local",
    label: "Cross-polish local pair",
    kind: "polish",
    workerModelAlias: "qwen-bot-local",
    shootout: true,
  },
  {
    id: "swarm_single",
    label: "Single-bot live swarm",
    kind: "swarm",
    personaCount: 1,
    sessionMode: "mvp",
    concurrency: 1,
  },
  {
    id: "swarm_duo",
    label: "Two-bot live swarm",
    kind: "swarm",
    personaCount: 2,
    sessionMode: "mvp",
    concurrency: 2,
  },
  {
    id: "swarm_core7",
    label: "Seven-bot core swarm",
    kind: "swarm",
    personaCount: 7,
    sessionMode: "mvp",
    concurrency: 7,
  },
];

function readFile(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function parseArgs(argv) {
  const options = {
    persona: "The Minimalist",
    personas: [],
    polishPersonas: [],
    mode: "direct",
    tasks: [],
    profiles: [],
    shootoutRounds: 4,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--matrix") {
      options.mode = "matrix";
      continue;
    }
    if (arg === "--direct") {
      options.mode = "direct";
      continue;
    }
    if (arg === "--task") {
      options.tasks = String(argv[index + 1] || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      index += 1;
      continue;
    }
    if (arg === "--profiles") {
      options.profiles = String(argv[index + 1] || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      index += 1;
      continue;
    }
    if (arg === "--shootout-rounds") {
      options.shootoutRounds = Math.max(1, Number.parseInt(argv[index + 1] || "4", 10) || 4);
      index += 1;
      continue;
    }
    if (arg === "--personas") {
      options.personas = String(argv[index + 1] || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      index += 1;
      continue;
    }
    if (arg === "--polish-personas") {
      options.polishPersonas = String(argv[index + 1] || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      index += 1;
      continue;
    }
    if (arg === "--help") {
      options.help = true;
      continue;
    }
    if (!arg.startsWith("--") && options.persona === "The Minimalist") {
      options.persona = arg;
    }
  }
  return options;
}

function run(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: rootDir,
    encoding: "utf8",
    stdio: "pipe",
    maxBuffer: 20 * 1024 * 1024,
    ...options,
  });
}

function assertOk(result, label) {
  if (result.status !== 0) {
    throw new Error(`${label} failed\nstdout:\n${result.stdout || ""}\nstderr:\n${result.stderr || ""}`);
  }
}

function runHeron(args) {
  const result = run("node", [heronCli, ...args]);
  assertOk(result, `heron ${args.join(" ")}`);
  return result.stdout.trim();
}

function resetTask(task) {
  writeFile(task.solutionFile, readFile(task.starterFile));
}

function sprintYaml(task, persona, profileId) {
  const sprintId = `bench-${profileId}-${task.id}-${slugify(persona)}`;
  return {
    sprintId,
    content: [
      "---",
      `sprint_id: ${sprintId}`,
      `title: ${task.title}`,
      "status: acceptance",
      "round: 1",
      "budget:",
      "  allocated_tokens: 60000",
      "  spent_tokens: 0",
      "  remaining_tokens: 60000",
      "lead_personas:",
      `  - ${persona}`,
      "support_personas:",
      "sage:",
      "  status: queued",
      "  current_focus: benchmark-acceptance-review",
      `winning_candidate: ${persona}`,
      "checks:",
      "  lint: pending",
      "  typecheck: pending",
      "  playwright: pending",
      "notes:",
      `  - Target file: ${task.targetFile}`,
      `  - Verification command: ${task.testCommand.join(" ")}`,
      "  - Execute all edits in a single pass without stopping for user feedback.",
      "  - Make reasonable assumptions locally and finish with a working solution.",
      "",
    ].join("\n"),
  };
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function setActiveSprint(sprintId) {
  writeFile(activeSprintPointerPath, `${sprintId}\n`);
}

function runTest(task) {
  const startedAt = Date.now();
  const result = run(task.testCommand[0], task.testCommand.slice(1));
  return {
    passed: result.status === 0,
    durationMs: Date.now() - startedAt,
    stdout: (result.stdout || "").trim(),
    stderr: (result.stderr || "").trim(),
  };
}

function parseModelsConfig(content) {
  const lines = content.split("\n");
  const models = [];
  let inModels = false;
  let current = null;
  let inCapabilities = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!inModels) {
      if (trimmed === "models:") {
        inModels = true;
      }
      continue;
    }
    if (/^[^ ]/.test(line) && trimmed !== "models:") {
      break;
    }
    if (trimmed.startsWith("- alias: ")) {
      if (current) {
        models.push(current);
      }
      current = { alias: trimmed.slice(9), capabilities: {} };
      inCapabilities = false;
      continue;
    }
    if (!current) {
      continue;
    }
    if (trimmed === "capabilities:") {
      inCapabilities = true;
      continue;
    }
    if (trimmed.startsWith("provider: ")) {
      current.provider = trimmed.slice(10);
      inCapabilities = false;
      continue;
    }
    if (trimmed.startsWith("model: ")) {
      current.model = trimmed.slice(7);
      inCapabilities = false;
      continue;
    }
    if (trimmed.startsWith("location: ")) {
      current.location = trimmed.slice(10);
      inCapabilities = false;
      continue;
    }
    if (inCapabilities && trimmed.startsWith("max_context_tokens: ")) {
      current.capabilities.maxContextTokens = Number.parseInt(trimmed.slice(20), 10);
      continue;
    }
    if (inCapabilities && trimmed.startsWith("recommended_context_tokens: ")) {
      current.capabilities.recommendedContextTokens = Number.parseInt(trimmed.slice(28), 10);
    }
  }

  if (current) {
    models.push(current);
  }
  return models;
}

function getModelByAlias(alias) {
  const model = parseModelsConfig(readFile(modelsConfigPath)).find((entry) => entry.alias === alias);
  if (!model) {
    throw new Error(`Unknown model alias: ${alias}`);
  }
  return model;
}

function parseSwarmEntries(content) {
  const lines = content.split("\n");
  const entries = [];
  let inSwarm = false;
  let current = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!inSwarm) {
      if (trimmed === "swarm:") {
        inSwarm = true;
      }
      continue;
    }
    if (/^[^ ]/.test(line) && trimmed !== "swarm:") {
      break;
    }
    if (trimmed.startsWith("- name: ")) {
      if (current) {
        entries.push(current);
      }
      current = { name: trimmed.slice(8), path: "", modelAlias: "" };
      continue;
    }
    if (!current) {
      continue;
    }
    if (trimmed.startsWith("path: ")) current.path = trimmed.slice(6);
    if (trimmed.startsWith("model_alias: ")) current.modelAlias = trimmed.slice(13);
  }

  if (current) {
    entries.push(current);
  }
  return entries;
}

function getScopedValue(content, scopeHeader, key) {
  return content.match(new RegExp(`^${scopeHeader}:[\\s\\S]*?^\\s*${key}:\\s*(.+)$`, "m"))?.[1]?.trim() ?? "";
}

function getRoleSetting(role, key) {
  const content = readFile(heronConfigPath);
  if (role === "swarm-default") return getScopedValue(content, "swarm_defaults", key);
  if (role === "manager") return getScopedValue(content, "manager", key);
  if (role === "sage") return getScopedValue(content, "sage", key);
  return "";
}

function findPersonaEntry(personaName) {
  return parseSwarmEntries(readFile(heronConfigPath)).find((entry) => entry.name === personaName);
}

function getPersonaModelAlias(personaName) {
  return findPersonaEntry(personaName)?.modelAlias || getRoleSetting("swarm-default", "model_alias");
}

function getPersonaContent(personaName) {
  const entry = findPersonaEntry(personaName);
  if (!entry?.path) {
    return "";
  }
  return readFile(path.join(rootDir, entry.path));
}

function selectTasks(taskIds) {
  if (!taskIds || taskIds.length === 0) {
    return tasks;
  }
  const selected = tasks.filter((task) => taskIds.includes(task.id));
  if (selected.length === 0) {
    throw new Error(`No benchmark tasks matched: ${taskIds.join(", ")}`);
  }
  return selected;
}

function replaceScopedField(content, scopeHeader, key, value) {
  const pattern = new RegExp(`(^${scopeHeader}:[\\s\\S]*?^\\s*${key}:\\s*)(.+)$`, "m");
  if (!pattern.test(content)) {
    throw new Error(`Could not find ${scopeHeader}.${key}`);
  }
  return content.replace(pattern, `$1${value}`);
}

function replaceTopLevelField(content, key, value) {
  const pattern = new RegExp(`(^${key}:\\s*)(.+)$`, "m");
  if (!pattern.test(content)) {
    throw new Error(`Could not find top-level field ${key}`);
  }
  return content.replace(pattern, `$1${value}`);
}

function listNotes(content) {
  const lines = String(content || "").split("\n");
  const notesIndex = lines.findIndex((line) => line.trim() === "notes:");
  if (notesIndex === -1) {
    return [];
  }
  const notes = [];
  for (let index = notesIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^[^ ]/.test(line)) {
      break;
    }
    const trimmed = line.trim();
    if (trimmed.startsWith("- ")) {
      notes.push(trimmed.slice(2).trim());
    }
  }
  return notes;
}

function upsertNoteByPrefix(content, prefix, note) {
  const normalized = String(note || "").replace(/\s+/g, " ").trim();
  if (!normalized) {
    return content;
  }
  const lines = String(content || "").split("\n");
  const notesIndex = lines.findIndex((line) => line.trim() === "notes:");
  if (notesIndex === -1) {
    return `${content.trimEnd()}\nnotes:\n  - ${normalized}\n`;
  }
  let replaced = false;
  for (let index = notesIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^[^ ]/.test(line)) {
      break;
    }
    const trimmed = line.trim();
    if (trimmed.startsWith("- ") && trimmed.slice(2).startsWith(prefix)) {
      lines[index] = `  - ${normalized}`;
      replaced = true;
      break;
    }
  }
  if (!replaced) {
    lines.splice(notesIndex + 1, 0, `  - ${normalized}`);
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

function removeNotesByPrefixes(content, prefixes) {
  const lines = String(content || "").split("\n");
  const notesIndex = lines.findIndex((line) => line.trim() === "notes:");
  if (notesIndex === -1) {
    return content;
  }
  const nextLines = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (index <= notesIndex) {
      nextLines.push(line);
      continue;
    }
    if (/^[^ ]/.test(line)) {
      nextLines.push(...lines.slice(index));
      break;
    }
    const trimmed = line.trim();
    if (trimmed.startsWith("- ")) {
      const note = trimmed.slice(2).trim();
      if (prefixes.some((prefix) => note.startsWith(prefix))) {
        continue;
      }
    }
    nextLines.push(line);
  }
  return `${nextLines.join("\n").trimEnd()}\n`;
}

function buildBenchmarkSprintYaml({ sprintId, title, leadPersonas, supportPersonas, notes }) {
  const noteLines = notes.map((note) => `  - ${note}`);
  const leadLines = leadPersonas.map((persona) => `  - ${persona}`);
  const supportLines = supportPersonas.map((persona) => `  - ${persona}`);
  return [
    "---",
    `sprint_id: ${sprintId}`,
    `title: ${title}`,
    "status: acceptance",
    "round: 1",
    "budget:",
    "  allocated_tokens: 90000",
    "  spent_tokens: 0",
    "  remaining_tokens: 90000",
    "lead_personas:",
    ...leadLines,
    "support_personas:",
    ...supportLines,
    "sage:",
    "  status: queued",
    "  current_focus: benchmark-acceptance-review",
    "  weighted_total: 0",
    "  summary: pending",
    "critic:",
    "  status: queued",
    "  current_focus: waiting-for-sage",
    "  weighted_total: 0",
    "  blocking: no",
    "  summary: pending",
    "latest_run:",
    "  status: idle",
    "  mode: pending",
    "  winner: pending",
    "  rounds: 0",
    "  winner_weighted: 0",
    "  sage_status: queued",
    "  sage_weighted_total: 0",
    "  critic_status: queued",
    "  critic_weighted_total: 0",
    "  critic_policy: pending",
    "  log: pending",
    "  events:",
    "    - pending",
    `winning_candidate: ${leadPersonas[0] || "pending"}`,
    "checks:",
    "  lint: pending",
    "  typecheck: pending",
    "  playwright: pending",
    "notes:",
    ...noteLines,
    "",
  ].join("\n");
}

function pickMatrixPersonas(primaryPersona, count) {
  const roster = [primaryPersona, ...starterRoster.filter((name) => name !== primaryPersona)];
  return roster.slice(0, Math.max(1, Math.min(count, roster.length)));
}

function parseKeyValueLines(text) {
  const values = {};
  for (const line of String(text || "").split("\n")) {
    const pivot = line.indexOf("=");
    if (pivot <= 0) continue;
    values[line.slice(0, pivot).trim()] = line.slice(pivot + 1).trim();
  }
  return values;
}

function readJsonIfExists(filePath) {
  if (!filePath || !fs.existsSync(filePath)) {
    return null;
  }
  return JSON.parse(readFile(filePath));
}

function emptyUsageTotals() {
  return {
    localInputTokens: 0,
    localOutputTokens: 0,
    localTotalTokens: 0,
    flagshipInputTokens: 0,
    flagshipOutputTokens: 0,
    flagshipTotalTokens: 0,
    otherInputTokens: 0,
    otherOutputTokens: 0,
    otherTotalTokens: 0,
  };
}

function usageBucketForMessage(message) {
  const provider = String(message?.provider || message?.api || "").toLowerCase();
  const model = String(message?.model || "").toLowerCase();
  if (provider.includes("qwen") || provider.includes("local") || model.includes("qwen/")) {
    return "local";
  }
  if (provider.includes("openai") || model.startsWith("gpt-")) {
    return "flagship";
  }
  return "other";
}

function accumulateUsageTotals(target, source) {
  target.localInputTokens += Number(source.localInputTokens || 0);
  target.localOutputTokens += Number(source.localOutputTokens || 0);
  target.localTotalTokens += Number(source.localTotalTokens || 0);
  target.flagshipInputTokens += Number(source.flagshipInputTokens || 0);
  target.flagshipOutputTokens += Number(source.flagshipOutputTokens || 0);
  target.flagshipTotalTokens += Number(source.flagshipTotalTokens || 0);
  target.otherInputTokens += Number(source.otherInputTokens || 0);
  target.otherOutputTokens += Number(source.otherOutputTokens || 0);
  target.otherTotalTokens += Number(source.otherTotalTokens || 0);
  return target;
}

function parsePiSessionUsage(sessionPath) {
  const totals = emptyUsageTotals();
  if (!sessionPath || !fs.existsSync(sessionPath)) {
    return totals;
  }
  const lines = readFile(sessionPath).split("\n").filter(Boolean);
  for (const line of lines) {
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    if (entry?.type !== "message" || entry?.message?.role !== "assistant") {
      continue;
    }
    const usage = entry?.message?.usage;
    if (!usage) {
      continue;
    }
    const bucket = usageBucketForMessage(entry.message);
    const input = Number(usage.input || 0);
    const output = Number(usage.output || 0);
    const total = Number(usage.totalTokens || usage.total || input + output || 0);
    if (bucket === "local") {
      totals.localInputTokens += input;
      totals.localOutputTokens += output;
      totals.localTotalTokens += total;
    } else if (bucket === "flagship") {
      totals.flagshipInputTokens += input;
      totals.flagshipOutputTokens += output;
      totals.flagshipTotalTokens += total;
    } else {
      totals.otherInputTokens += input;
      totals.otherOutputTokens += output;
      totals.otherTotalTokens += total;
    }
  }
  return totals;
}

function resolveRootRelativePath(maybeRelativePath) {
  if (!maybeRelativePath) {
    return "";
  }
  return path.isAbsolute(maybeRelativePath)
    ? maybeRelativePath
    : path.resolve(rootDir, maybeRelativePath);
}

function analyzeCodeShape(filePath) {
  const code = readFile(filePath);
  const lines = code.split("\n");
  const nonEmptyLines = lines.filter((line) => line.trim().length > 0);
  const functionCount = (code.match(/\bfunction\b|=>/g) || []).length;
  const branchCount = (code.match(/\bif\b|\bswitch\b|\bcase\b|\bfor\b|\bwhile\b|\bcatch\b/g) || []).length;
  const helperCount = Math.max(0, functionCount - 1);
  const mutationSignals = (code.match(/\.push\(|\.set\(|\.splice\(|\.sort\(|\+\+|--|=\s*Math\.max\(/g) || []).length;
  const copySignals = (code.match(/slice\(\)|Array\.from|\[\s*\.\.\.|structuredClone|new Set\(|new Map\(/g) || []).length;
  const hash = crypto.createHash("sha1").update(code).digest("hex").slice(0, 12);
  return {
    hash,
    lineCount: lines.length,
    nonEmptyLineCount: nonEmptyLines.length,
    functionCount,
    helperCount,
    branchCount,
    mutationSignals,
    copySignals,
  };
}

function changedLineCount(beforeCode, afterCode) {
  const beforeLines = String(beforeCode || "").split("\n");
  const afterLines = String(afterCode || "").split("\n");
  const limit = Math.max(beforeLines.length, afterLines.length);
  let changed = 0;
  for (let index = 0; index < limit; index += 1) {
    if ((beforeLines[index] || "") !== (afterLines[index] || "")) {
      changed += 1;
    }
  }
  return changed;
}

function shootoutCandidateRank(candidate) {
  return {
    testPassed: candidate.testPassed ? 1 : 0,
    sagePassed: candidate.sageStatus === "pass" ? 1 : 0,
    sageWeighted: Number(candidate.sageWeightedTotal || 0),
    runPassed: candidate.runPassed ? 1 : 0,
    churnPenalty: Number(candidate.changedLines || 0),
  };
}

function shouldPromoteShootoutCandidate(incumbent, candidate) {
  if (!incumbent) {
    return true;
  }
  const current = shootoutCandidateRank(incumbent);
  const next = shootoutCandidateRank(candidate);
  if (next.testPassed !== current.testPassed) {
    return next.testPassed > current.testPassed;
  }
  if (next.sagePassed !== current.sagePassed) {
    return next.sagePassed > current.sagePassed;
  }
  if (next.sageWeighted !== current.sageWeighted) {
    return next.sageWeighted > current.sageWeighted;
  }
  if (next.runPassed !== current.runPassed) {
    return next.runPassed > current.runPassed;
  }
  if (next.churnPenalty !== current.churnPenalty) {
    return next.churnPenalty < current.churnPenalty;
  }
  return false;
}

function isStrictlyBetterCandidate(incumbent, candidate) {
  if (!incumbent) {
    return true;
  }
  const current = shootoutCandidateRank(incumbent);
  const next = shootoutCandidateRank(candidate);
  if (next.testPassed !== current.testPassed) {
    return next.testPassed > current.testPassed;
  }
  if (next.sagePassed !== current.sagePassed) {
    return next.sagePassed > current.sagePassed;
  }
  if (next.sageWeighted !== current.sageWeighted) {
    return next.sageWeighted > current.sageWeighted;
  }
  if (next.runPassed !== current.runPassed) {
    return next.runPassed > current.runPassed;
  }
  return false;
}

function defaultPolishPersonas(seedPersona) {
  return ["The Formalist", "The Pragmatist"].filter((name) => name !== seedPersona);
}

function quoteForNote(value, limit = 240) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, limit);
}

function sprintSageState(sprintPath) {
  const content = readFile(sprintPath);
  return {
    content,
    status: getScopedValue(content, "sage", "status"),
    weightedTotal: getScopedValue(content, "sage", "weighted_total"),
    summary: getScopedValue(content, "sage", "summary"),
    notes: listNotes(content),
  };
}

function sprintSessionNoteValue(sprintPath, prefix) {
  const content = readFile(sprintPath);
  return listNotes(content).find((note) => note.startsWith(prefix))?.slice(prefix.length).trim() || "";
}

function benchmarkAdviceFromRun({ sprintPath, kv, testResult, roundIndex, maxRounds }) {
  const sprint = sprintSageState(sprintPath);
  const failureOutput = quoteForNote([testResult.stdout, testResult.stderr].filter(Boolean).join(" | "), 260);
  const sageSummary = quoteForNote(sprint.summary || kv.sage_summary || "", 260);
  const repairTarget = quoteForNote(kv.repair_target || "", 220);
  const weighted = quoteForNote(kv.sage_weighted_total || sprint.weightedTotal || "0", 32);
  const adviceParts = [];
  if (repairTarget && repairTarget !== "none") {
    adviceParts.push(repairTarget);
  }
  if (sageSummary) {
    adviceParts.push(sageSummary);
  }
  if (failureOutput) {
    adviceParts.push(`Verification signal: ${failureOutput}`);
  }
  if (adviceParts.length === 0) {
    adviceParts.push("Repair the concrete failing behavior without replacing working structure unnecessarily.");
  }
  return {
    sageStatus: sprint.status || kv.sage_status || "fail",
    sageWeightedTotal: weighted,
    sageSummary,
    failureOutput,
    roundAdvice: `Sage advice round ${roundIndex}/${maxRounds}: ${adviceParts.join(" | ")}`,
    incumbentStatus: "",
  };
}

function polishGuardNotes(incumbent) {
  const notes = [
    "Polish phase: preserve the incumbent's working structure and repair only named weaknesses.",
    "Do not re-architect or restyle unless a concrete failing behavior requires it.",
    "If your proposal is weaker than the incumbent, it will be discarded.",
    "If the incumbent already passes public verification, prefer no code change over speculative cleanup.",
    "Do not broaden valid state/action domains unless the repair target explicitly says a valid case is missing.",
    "If a repair target says to reject unsupported states or inputs, make the acceptance set narrower, not broader.",
  ];
  if (incumbent?.accepted) {
    notes.unshift("Incumbent currently passes verification and Sage; any change must be clearly safer than leaving it alone.");
  } else if (incumbent?.testPassed) {
    notes.unshift("Incumbent passes public verification but not Sage hidden acceptance; make the smallest targeted fix only.");
  }
  return notes;
}

function resetSprintForShootoutRound(sprintPath, roundNumber, advice) {
  let content = readFile(sprintPath);
  content = replaceTopLevelField(content, "status", "acceptance");
  content = replaceTopLevelField(content, "round", String(roundNumber));
  content = replaceScopedField(content, "sage", "status", "queued");
  content = replaceScopedField(content, "sage", "current_focus", "benchmark-acceptance-review");
  content = replaceScopedField(content, "sage", "weighted_total", "0");
  content = replaceScopedField(content, "sage", "summary", "pending");
  content = removeNotesByPrefixes(content, [
    "Imported Pi session:",
    "Pi assistant summary:",
    "Sage advice round ",
    "Latest verification signal:",
    "Latest Sage summary:",
    "Latest Sage score:",
    "Incumbent status:",
  ]);
  content = upsertNoteByPrefix(content, "Sage advice round ", advice.roundAdvice);
  if (advice.failureOutput) {
    content = upsertNoteByPrefix(content, "Latest verification signal:", `Latest verification signal: ${advice.failureOutput}`);
  }
  if (advice.sageSummary) {
    content = upsertNoteByPrefix(content, "Latest Sage summary:", `Latest Sage summary: ${advice.sageSummary}`);
  }
  content = upsertNoteByPrefix(content, "Latest Sage score:", `Latest Sage score: status=${advice.sageStatus} weighted=${advice.sageWeightedTotal}`);
  if (advice.incumbentStatus) {
    content = upsertNoteByPrefix(content, "Incumbent status:", `Incumbent status: ${advice.incumbentStatus}`);
  }
  writeFile(sprintPath, content);
}

function cloneCandidate(candidate) {
  return candidate
    ? {
        ...candidate,
        code: candidate.code,
        testStdout: candidate.testStdout,
        testStderr: candidate.testStderr,
      }
    : null;
}

function finalizeIncumbentArtifacts(task, incumbent, finalRunResult, finalKv, finalTestResult) {
  if (incumbent?.code) {
    writeFile(task.solutionFile, incumbent.code.endsWith("\n") ? incumbent.code : `${incumbent.code}\n`);
  }
  if (!incumbent) {
    return {
      finalRunResult,
      finalKv,
      finalTestResult,
    };
  }
  const incumbentSessionPath = resolveRootRelativePath(incumbent.session);
  const incumbentRunStdout = incumbentSessionPath && fs.existsSync(incumbentSessionPath)
    ? `incumbent_session=${incumbent.session}`
    : (finalRunResult?.stdout || "");
  return {
    finalRunResult: {
      status: incumbent.runPassed ? 0 : 1,
      stdout: incumbentRunStdout,
      stderr: finalRunResult?.stderr || "",
    },
    finalKv: {
      ...finalKv,
      sage_status: incumbent.sageStatus,
      sage_weighted_total: String(incumbent.sageWeightedTotal || 0),
      session: incumbent.session || finalKv.session || "",
    },
    finalTestResult: {
      passed: incumbent.testPassed,
      durationMs: finalTestResult?.durationMs || 0,
      stdout: incumbent.testStdout || "",
      stderr: incumbent.testStderr || "",
    },
  };
}

function usageFromRunArtifacts({ sessionPath, swarmLogPath }) {
  const totals = emptyUsageTotals();
  if (sessionPath) {
    return accumulateUsageTotals(totals, parsePiSessionUsage(resolveRootRelativePath(sessionPath)));
  }
  if (!swarmLogPath) {
    return totals;
  }
  const log = readJsonIfExists(resolveRootRelativePath(swarmLogPath));
  if (!log?.phases) {
    return totals;
  }
  const seen = new Set();
  for (const phase of log.phases) {
    for (const success of phase.successes || []) {
      const resolved = resolveRootRelativePath(success.session);
      if (!resolved || seen.has(resolved)) {
        continue;
      }
      seen.add(resolved);
      accumulateUsageTotals(totals, parsePiSessionUsage(resolved));
    }
  }
  return totals;
}

function extractCode(text) {
  const withoutThink = String(text || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const blockMatch = withoutThink.match(/```(?:\w+)?\n([\s\S]*?)```/);
  const raw = (blockMatch?.[1] || withoutThink).trim();
  const jsStart = raw.search(/(?:^|\n)(function\s+\w+\s*\(|class\s+\w+|const\s+\w+\s*=|let\s+\w+\s*=|var\s+\w+\s*=|module\.exports\s*=)/);
  const normalized = jsStart >= 0 ? raw.slice(jsStart).trim() : raw;
  const exportIndex = normalized.lastIndexOf("module.exports");
  if (exportIndex >= 0) {
    const trailingFence = normalized.indexOf("```", exportIndex);
    if (trailingFence >= 0) {
      return normalized.slice(0, trailingFence).trim();
    }
  }
  return normalized;
}

async function invokeLocalModel({ model, temperature, maxTokens, messages }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);
  const requestBody = {
    model: model.model,
    temperature,
    max_tokens: maxTokens,
    stream: false,
    messages,
  };
  if (/^Qwen\/Qwen3\.5-/i.test(model.model)) {
    requestBody.chat_template_kwargs = {
      enable_thinking: false,
    };
  }
  let response;
  try {
    response = await fetch(`${model.location.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new Error(`Local model request failed: ${response.status} ${response.statusText}\n${await response.text()}`);
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content === "string") {
    return content;
  }
  if (Array.isArray(content)) {
    return content.map((part) => (typeof part?.text === "string" ? part.text : "")).join("\n").trim();
  }
  throw new Error(`Unexpected local model response shape: ${JSON.stringify(payload).slice(0, 800)}`);
}

async function runDirectTaskAttempt({ profile, task, persona, personaContent, model, attemptIndex, previousCode, previousFailure }) {
  const temperature = Number.parseFloat(getRoleSetting("swarm-default", "temperature") || "0.2");
  const repairPrompt = attemptIndex === 0
    ? ""
    : [
        "",
        "Repair request:",
        "The previous attempt did not pass the tests. Return a corrected full replacement for the target file only.",
        "",
        "Previous file contents:",
        "```js",
        previousCode.trim(),
        "```",
        "",
        "Failure output:",
        "```text",
        previousFailure.trim(),
        "```",
      ].join("\n");
  const messages = [
    { role: "system", content: profile.systemPrompt(persona, personaContent) },
    { role: "user", content: `${profile.buildUserPrompt(task)}${repairPrompt}` },
  ];
  const startedAt = Date.now();
  const raw = await invokeLocalModel({
    model,
    temperature,
    maxTokens: profile.maxTokens || 1800,
    messages,
  });
  const code = extractCode(raw);
  writeFile(task.solutionFile, `${code.trimEnd()}\n`);
  const testResult = runTest(task);
  return {
    attempt: attemptIndex + 1,
    durationMs: Date.now() - startedAt,
    temperature,
    outputChars: raw.length,
    testPassed: testResult.passed,
    testDurationMs: testResult.durationMs,
    testStdout: testResult.stdout,
    testStderr: testResult.stderr,
    code,
  };
}

async function runBenchmarkProfile(profile, persona, selectedTasks = tasks) {
  const configBackup = readFile(heronConfigPath);
  const results = [];
  try {
    profile.apply();
    const personaContent = getPersonaContent(persona);
    const modelAlias = getPersonaModelAlias(persona);
    const model = getModelByAlias(modelAlias);
    for (const task of selectedTasks) {
      resetTask(task);
      const sprint = sprintYaml(task, persona, profile.id);
      writeFile(path.join(sprintsDir, `${sprint.sprintId}.yaml`), sprint.content);
      setActiveSprint(sprint.sprintId);
      const attempts = [];
      let lastCode = readFile(task.solutionFile);
      let lastFailure = "";
      let testPassed = false;
      for (let attemptIndex = 0; attemptIndex < profile.attempts; attemptIndex += 1) {
        const attempt = await runDirectTaskAttempt({
          profile,
          task,
          persona,
          personaContent,
          model,
          attemptIndex,
          previousCode: lastCode,
          previousFailure: lastFailure,
        });
        attempts.push(attempt);
        lastCode = attempt.code;
        lastFailure = [attempt.testStdout, attempt.testStderr].filter(Boolean).join("\n");
        if (attempt.testPassed) {
          testPassed = true;
          break;
        }
      }
      const finalAttempt = attempts[attempts.length - 1];
      results.push({
        taskId: task.id,
        sprintId: sprint.sprintId,
        persona,
        profileId: profile.id,
        modelAlias,
        provider: model.provider,
        model: model.model,
        endpoint: model.location,
        runPassed: true,
        runDurationMs: attempts.reduce((sum, item) => sum + item.durationMs, 0),
        runStdout: `direct_openai_compatible attempts=${attempts.length}`,
        runStderr: "",
        testPassed,
        testDurationMs: attempts.reduce((sum, item) => sum + item.testDurationMs, 0),
        testStdout: finalAttempt.testStdout,
        testStderr: finalAttempt.testStderr,
        attempts: attempts.map((attempt) => ({
          attempt: attempt.attempt,
          durationMs: attempt.durationMs,
          temperature: attempt.temperature,
          outputChars: attempt.outputChars,
          testPassed: attempt.testPassed,
        })),
      });
    }
  } finally {
    writeFile(heronConfigPath, configBackup);
  }
  return results;
}

async function runMatrixProfile(profile, persona, selectedTasks, options = {}) {
  if (profile.kind === "direct" || profile.kind === "shootout" || profile.kind === "polish") {
    const configBackup = readFile(heronConfigPath);
    const activeSprintBackup = fs.existsSync(activeSprintPointerPath) ? readFile(activeSprintPointerPath) : null;
    const results = [];
    try {
      let nextConfig = configBackup;
      nextConfig = replaceScopedField(nextConfig, "task_swarming", "session_mode", "mvp");
      nextConfig = replaceScopedField(nextConfig, "context_planning", "target_active_bots", "1");
      nextConfig = replaceScopedField(nextConfig, "runtime_orchestration", "bot_launch_concurrency", "1");
      nextConfig = replaceScopedField(nextConfig, "runtime_orchestration", "max_parallel_sessions", "1");
      if (profile.workerModelAlias) {
        nextConfig = nextConfig.replace(
          new RegExp(`(- name: ${persona.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?^\\s*model_alias:\\s*)(.+)$`, "m"),
          `$1${profile.workerModelAlias}`
        );
      }
      writeFile(heronConfigPath, nextConfig);

      for (const task of selectedTasks) {
        resetTask(task);
        const sprintId = `bench-${profile.id}-${task.id}-${slugify(persona)}`;
        const benchmarkNotes = [
          `Target file: ${task.targetFile}`,
          `Verification command: ${task.testCommand.join(" ")}`,
          `Benchmark strategy: ${profile.label}`,
          "Use the benchmark task as the only implementation scope.",
          "Prefer direct code changes over unrelated Heron refactors.",
          ...(profile.kind === "shootout" || profile.kind === "polish"
            ? [
                "Shootout phase: refine only this bot persona's own incumbent solution.",
                "Preserve existing passing behavior and repair only the named failure.",
                "Do not replace a stronger incumbent with a weaker rewrite.",
              ]
            : []),
        ];
        const sprintYamlContent = buildBenchmarkSprintYaml({
          sprintId,
          title: task.title,
          leadPersonas: [persona],
          supportPersonas: [],
          notes: benchmarkNotes,
        });
        const sprintPath = path.join(sprintsDir, `${sprintId}.yaml`);
        writeFile(sprintPath, sprintYamlContent);
        setActiveSprint(sprintId);
        const usage = emptyUsageTotals();
        const runRounds = [];
        let finalRunResult = null;
        let finalKv = {};
        let finalTestResult = null;
        let incumbent = null;
        let incumbentCode = readFile(task.solutionFile);
        let baseIncumbent = null;
        let roundsWithoutImprovement = 0;
        const maxRounds = (profile.kind === "shootout" || profile.kind === "polish")
          ? Math.max(1, options.shootoutRounds || 4)
          : 1;
        const startedAt = Date.now();
        for (let roundIndex = 1; roundIndex <= maxRounds; roundIndex += 1) {
          const baseCode = readFile(task.solutionFile);
          const runResult = run("node", [heronCli, "run-pi-bot", persona, sprintId]);
          const kv = parseKeyValueLines(runResult.stdout);
          const testResult = runTest(task);
          const candidateCode = readFile(task.solutionFile);
          accumulateUsageTotals(usage, usageFromRunArtifacts({ sessionPath: kv.session || "" }));
          const candidate = {
            round: roundIndex,
            runPassed: runResult.status === 0,
            sageStatus: kv.sage_status || "queued",
            sageWeightedTotal: Number.parseFloat(kv.sage_weighted_total || "0"),
            testPassed: testResult.passed,
            accepted: runResult.status === 0 && testResult.passed && (kv.sage_status || "") === "pass",
            session: kv.session || "",
            testStdout: testResult.stdout,
            testStderr: testResult.stderr,
            code: candidateCode,
            changedLines: changedLineCount(incumbentCode || baseCode, candidateCode),
          };
          const promoted = (profile.kind === "shootout" || profile.kind === "polish")
            ? shouldPromoteShootoutCandidate(incumbent, candidate)
            : true;
          if (promoted) {
            incumbent = candidate;
            incumbentCode = candidateCode;
            roundsWithoutImprovement = 0;
          } else {
            roundsWithoutImprovement += 1;
            writeFile(task.solutionFile, incumbentCode.endsWith("\n") ? incumbentCode : `${incumbentCode}\n`);
          }
          const advice = benchmarkAdviceFromRun({ sprintPath, kv, testResult, roundIndex, maxRounds });
          advice.incumbentStatus = incumbent
            ? `best_round=${incumbent.round} test=${incumbent.testPassed ? "pass" : "fail"} sage=${incumbent.sageStatus}/${incumbent.sageWeightedTotal} promoted_this_round=${promoted ? "yes" : "no"}`
            : `best_round=none promoted_this_round=${promoted ? "yes" : "no"}`;
          runRounds.push({
            round: roundIndex,
            runPassed: runResult.status === 0,
            sageStatus: kv.sage_status || advice.sageStatus,
            sageWeightedTotal: Number.parseFloat(kv.sage_weighted_total || advice.sageWeightedTotal || "0"),
            testPassed: testResult.passed,
            accepted: candidate.accepted,
            advice: advice.roundAdvice,
            session: kv.session || "",
            testStdout: testResult.stdout,
            testStderr: testResult.stderr,
            promoted,
            changedLines: candidate.changedLines,
            incumbentRound: incumbent?.round || 0,
          });
          finalRunResult = promoted && runResult.status === 0 ? runResult : (finalRunResult || runResult);
          finalKv = promoted ? kv : finalKv;
          finalTestResult = promoted ? testResult : finalTestResult;
          if ((incumbent && incumbent.accepted) || roundIndex >= maxRounds || ((profile.kind === "shootout" || profile.kind === "polish") && roundsWithoutImprovement >= 2)) {
            break;
          }
          resetSprintForShootoutRound(sprintPath, roundIndex + 1, advice);
        }
        let polishRounds = [];
        let selectedPolishWinner = null;
        if (profile.kind === "polish" && incumbent) {
          const incumbentSnapshot = cloneCandidate(incumbent);
          baseIncumbent = cloneCandidate(incumbent);
          const incumbentSprintContent = readFile(sprintPath);
          const incumbentNotes = listNotes(incumbentSprintContent).filter((note) => {
            return ![
              "Imported Pi session:",
              "Pi assistant summary:",
              "Sage advice round ",
              "Latest verification signal:",
              "Latest Sage summary:",
              "Latest Sage score:",
              "Incumbent status:",
            ].some((prefix) => note.startsWith(prefix));
          });
          const polishPersonas = (options.polishPersonas && options.polishPersonas.length > 0
            ? options.polishPersonas
            : defaultPolishPersonas(persona)).filter((name) => name && name !== persona);
          for (const polisher of polishPersonas) {
            const polishSprintId = `${sprintId}-polish-${slugify(polisher)}`;
            const polishNotes = [
              ...incumbentNotes,
              `Polish incumbent from: ${persona}`,
              `Polish persona: ${polisher}`,
              ...polishGuardNotes(incumbentSnapshot),
            ];
            const polishYaml = buildBenchmarkSprintYaml({
              sprintId: polishSprintId,
              title: `${task.title} [polish by ${polisher}]`,
              leadPersonas: [polisher],
              supportPersonas: [],
              notes: polishNotes,
            });
            const polishPath = path.join(sprintsDir, `${polishSprintId}.yaml`);
            writeFile(polishPath, polishYaml);
            writeFile(task.solutionFile, incumbentSnapshot.code.endsWith("\n") ? incumbentSnapshot.code : `${incumbentSnapshot.code}\n`);
            setActiveSprint(polishSprintId);
            const polishRun = run("node", [heronCli, "run-pi-bot", polisher, polishSprintId]);
            const polishKv = parseKeyValueLines(polishRun.stdout);
            const polishSage = sprintSageState(polishPath);
            const importedSession = sprintSessionNoteValue(polishPath, "Imported Pi session: ");
            const polishTest = runTest(task);
            const polishSessionPath = polishKv.session || importedSession;
            accumulateUsageTotals(usage, usageFromRunArtifacts({ sessionPath: polishSessionPath }));
            const polishedCode = readFile(task.solutionFile);
            const polishCandidate = {
              round: 1,
              runPassed: polishRun.status === 0,
              sageStatus: polishKv.sage_status || polishSage.status || "queued",
              sageWeightedTotal: Number.parseFloat(polishKv.sage_weighted_total || polishSage.weightedTotal || "0"),
              testPassed: polishTest.passed,
              accepted: polishRun.status === 0 && polishTest.passed && ((polishKv.sage_status || polishSage.status || "") === "pass"),
              session: polishSessionPath || "",
              testStdout: polishTest.stdout,
              testStderr: polishTest.stderr,
              code: polishedCode,
              changedLines: changedLineCount(incumbentSnapshot.code, polishedCode),
              persona: polisher,
            };
            const strictlyBetterThanIncumbent = isStrictlyBetterCandidate(incumbentSnapshot, polishCandidate);
            const acceptableAlternative =
              polishCandidate.runPassed
              && polishCandidate.testPassed
              && polishCandidate.sageStatus === "pass";
            polishRounds.push({
              persona: polisher,
              acceptableAlternative,
              strictlyBetterThanIncumbent,
              chosen: false,
              sageStatus: polishCandidate.sageStatus,
              sageWeightedTotal: polishCandidate.sageWeightedTotal,
              testPassed: polishCandidate.testPassed,
              changedLines: polishCandidate.changedLines,
              session: polishCandidate.session,
            });
            if (shouldPromoteShootoutCandidate(selectedPolishWinner, polishCandidate)) {
              selectedPolishWinner = polishCandidate;
            }
          }
          if (selectedPolishWinner) {
            polishRounds = polishRounds.map((round) => ({
              ...round,
              chosen: round.persona === selectedPolishWinner.persona,
            }));
          }
          incumbent = selectedPolishWinner || incumbentSnapshot;
          incumbentCode = incumbent.code;
          finalKv = {
            ...finalKv,
            sage_status: incumbent.sageStatus,
            sage_weighted_total: String(incumbent.sageWeightedTotal || 0),
            session: incumbent.session || finalKv.session || "",
          };
        }
        const runDurationMs = Date.now() - startedAt;
        const finalized = finalizeIncumbentArtifacts(task, incumbent, finalRunResult, finalKv, finalTestResult);
        finalRunResult = finalized.finalRunResult;
        finalKv = finalized.finalKv;
        finalTestResult = finalized.finalTestResult;
        const accepted = Boolean(finalRunResult && finalTestResult && finalRunResult.status === 0 && finalTestResult.passed && (finalKv.sage_status || "") === "pass");
        results.push({
          taskId: task.id,
          sprintId,
          persona,
          profileId: profile.id,
          matrixProfileId: profile.id,
          benchmarkMode: "matrix",
          strategy: profile.kind === "shootout" ? "shootout" : profile.kind === "polish" ? "polish" : "single-agent",
          modelAlias: finalKv.model_alias || getPersonaModelAlias(persona),
          provider: finalKv.provider || "unknown",
          model: finalKv.model || "",
          endpoint: finalKv.base_url || finalKv.models_json || "heron-pi-runtime",
          runPassed: finalRunResult ? finalRunResult.status === 0 : false,
          runDurationMs,
          runStdout: (finalRunResult?.stdout || "").trim(),
          runStderr: (finalRunResult?.stderr || "").trim(),
          testPassed: finalTestResult ? finalTestResult.passed : false,
          accepted,
          testDurationMs: finalTestResult ? finalTestResult.durationMs : 0,
          testStdout: finalTestResult?.stdout || "",
          testStderr: finalTestResult?.stderr || "",
          attempts: [],
          runRounds,
          polishRounds,
          swarmPersonas: [persona],
          swarmPersonaCount: 1,
          sessionMode: "mvp",
          winner: persona,
          winnerWeighted: Number.parseFloat(finalKv.sage_weighted_total || "0"),
          sageStatus: finalKv.sage_status || "",
          sageWeightedTotal: Number.parseFloat(finalKv.sage_weighted_total || "0"),
          criticStatus: finalKv.critic_status || "",
          criticWeightedTotal: Number.parseFloat(finalKv.critic_weighted_total || "0"),
          criticPolicy: finalKv.critic_policy || "",
          rounds: runRounds.length,
          log: finalKv.session || "",
          codeShape: analyzeCodeShape(task.solutionFile),
          ...usage,
        });
      }
    } finally {
      writeFile(heronConfigPath, configBackup);
      if (activeSprintBackup == null) {
        if (fs.existsSync(activeSprintPointerPath)) {
          fs.unlinkSync(activeSprintPointerPath);
        }
      } else {
        writeFile(activeSprintPointerPath, activeSprintBackup);
      }
    }
    return results;
  }

  const configBackup = readFile(heronConfigPath);
  const activeSprintBackup = fs.existsSync(activeSprintPointerPath) ? readFile(activeSprintPointerPath) : null;
  const results = [];
  try {
    let nextConfig = configBackup;
    nextConfig = replaceScopedField(nextConfig, "task_swarming", "session_mode", profile.sessionMode);
    nextConfig = replaceScopedField(nextConfig, "context_planning", "target_active_bots", String(profile.personaCount));
    nextConfig = replaceScopedField(nextConfig, "runtime_orchestration", "bot_launch_concurrency", String(profile.concurrency));
    nextConfig = replaceScopedField(nextConfig, "runtime_orchestration", "max_parallel_sessions", String(profile.concurrency));
    writeFile(heronConfigPath, nextConfig);

    for (const task of selectedTasks) {
      resetTask(task);
      const personas = pickMatrixPersonas(persona, profile.personaCount);
      const sprintId = `bench-${profile.id}-${task.id}-${slugify(persona)}`;
      const sprintYamlContent = buildBenchmarkSprintYaml({
        sprintId,
        title: task.title,
        leadPersonas: personas.slice(0, Math.min(2, personas.length)),
        supportPersonas: personas.slice(2),
        notes: [
          `Target file: ${task.targetFile}`,
          `Verification command: ${task.testCommand.join(" ")}`,
          `Benchmark strategy: ${profile.label}`,
          "Use the benchmark task as the only implementation scope.",
          "Prefer direct code changes over unrelated Heron refactors.",
        ],
      });
      const sprintPath = path.join(sprintsDir, `${sprintId}.yaml`);
      writeFile(sprintPath, sprintYamlContent);
      setActiveSprint(sprintId);
      const startedAt = Date.now();
      const runResult = run("node", [heronCli, "run-swarm", sprintId]);
      const runDurationMs = Date.now() - startedAt;
      const kv = parseKeyValueLines(runResult.stdout);
      const testResult = runTest(task);
      const usage = usageFromRunArtifacts({ swarmLogPath: kv.log || "" });
      const accepted = testResult.passed && (kv.sage_status || "") === "pass";
      results.push({
        taskId: task.id,
        sprintId,
        persona,
        profileId: profile.id,
        matrixProfileId: profile.id,
        benchmarkMode: "matrix",
        strategy: "swarm",
        modelAlias: getPersonaModelAlias(persona),
        provider: "mixed",
        model: kv.winner ? "live-swarm" : "",
        endpoint: "local-heron-runtime",
        runPassed: runResult.status === 0,
        runDurationMs,
        runStdout: (runResult.stdout || "").trim(),
        runStderr: (runResult.stderr || "").trim(),
        testPassed: testResult.passed,
        accepted,
        testDurationMs: testResult.durationMs,
        testStdout: testResult.stdout,
        testStderr: testResult.stderr,
        attempts: [],
        swarmPersonas: String(kv.personas || personas.join(","))
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
        swarmPersonaCount: Number.parseInt(kv.personas ? kv.personas.split(",").length : personas.length, 10),
        sessionMode: kv.mode || profile.sessionMode,
        winner: kv.winner || "",
        winnerWeighted: Number.parseFloat(kv.winner_weighted || "0"),
        sageStatus: kv.sage_status || "",
        sageWeightedTotal: Number.parseFloat(kv.sage_weighted_total || "0"),
        criticStatus: kv.critic_status || "",
        criticWeightedTotal: Number.parseFloat(kv.critic_weighted_total || "0"),
        criticPolicy: kv.critic_policy || "",
        rounds: Number.parseInt(kv.rounds || "0", 10),
        log: kv.log || "",
        codeShape: analyzeCodeShape(task.solutionFile),
        ...usage,
      });
    }
  } finally {
    writeFile(heronConfigPath, configBackup);
    if (activeSprintBackup == null) {
      if (fs.existsSync(activeSprintPointerPath)) {
        fs.unlinkSync(activeSprintPointerPath);
      }
    } else {
      writeFile(activeSprintPointerPath, activeSprintBackup);
    }
  }
  return results;
}

function summarize(results) {
  const grouped = new Map();
  for (const result of results) {
    const current = grouped.get(result.profileId) || { total: 0, passed: 0, runFailures: 0, runMs: 0, testMs: 0 };
    current.total += 1;
    current.passed += result.testPassed ? 1 : 0;
    current.runFailures += result.runPassed ? 0 : 1;
    current.runMs += result.runDurationMs;
    current.testMs += result.testDurationMs;
    grouped.set(result.profileId, current);
  }
  return Array.from(grouped.entries()).map(([profileId, summary]) => ({
    profileId,
    total: summary.total,
    passed: summary.passed,
    passRate: summary.total === 0 ? 0 : summary.passed / summary.total,
    runFailures: summary.runFailures,
    avgRunMs: Math.round(summary.runMs / Math.max(summary.total, 1)),
    avgTestMs: Math.round(summary.testMs / Math.max(summary.total, 1)),
  }));
}

function summarizeMatrix(results) {
  const grouped = new Map();
  for (const result of results) {
    const current = grouped.get(result.profileId) || {
      total: 0,
      passed: 0,
      runFailures: 0,
      runMs: 0,
      testMs: 0,
      winnerWeighted: 0,
      sageWeighted: 0,
      criticWeighted: 0,
      rounds: 0,
      localTotalTokens: 0,
      flagshipTotalTokens: 0,
    };
    current.total += 1;
    current.passed += result.accepted ? 1 : 0;
    current.runFailures += result.runPassed ? 0 : 1;
    current.runMs += result.runDurationMs;
    current.testMs += result.testDurationMs;
    current.winnerWeighted += Number(result.winnerWeighted || 0);
    current.sageWeighted += Number(result.sageWeightedTotal || 0);
    current.criticWeighted += Number(result.criticWeightedTotal || 0);
    current.rounds += Number(result.rounds || 0);
    current.localTotalTokens += Number(result.localTotalTokens || 0);
    current.flagshipTotalTokens += Number(result.flagshipTotalTokens || 0);
    grouped.set(result.profileId, current);
  }
  return Array.from(grouped.entries()).map(([profileId, summary]) => ({
    profileId,
    total: summary.total,
    passed: summary.passed,
    passRate: summary.total === 0 ? 0 : summary.passed / summary.total,
    runFailures: summary.runFailures,
    avgRunMs: Math.round(summary.runMs / Math.max(summary.total, 1)),
    avgTestMs: Math.round(summary.testMs / Math.max(summary.total, 1)),
    avgWinnerWeighted: Number((summary.winnerWeighted / Math.max(summary.total, 1)).toFixed(1)),
    avgSageWeighted: Number((summary.sageWeighted / Math.max(summary.total, 1)).toFixed(1)),
    avgCriticWeighted: Number((summary.criticWeighted / Math.max(summary.total, 1)).toFixed(1)),
    avgRounds: Number((summary.rounds / Math.max(summary.total, 1)).toFixed(1)),
    avgLocalTotalTokens: Math.round(summary.localTotalTokens / Math.max(summary.total, 1)),
    avgFlagshipTotalTokens: Math.round(summary.flagshipTotalTokens / Math.max(summary.total, 1)),
  }));
}

function markdownReport(results, summaries) {
  const lines = [
    "# Heron Benchmark Report",
    "",
    `Generated: ${new Date().toISOString()}`,
    "",
    "## Summary",
    "",
    "| Profile | Passed | Total | Pass Rate | Run Failures | Avg Run ms | Avg Test ms |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...summaries.map((item) => `| ${item.profileId} | ${item.passed} | ${item.total} | ${(item.passRate * 100).toFixed(0)}% | ${item.runFailures} | ${item.avgRunMs} | ${item.avgTestMs} |`),
    "",
    "## Task Results",
    "",
  ];
  for (const result of results) {
    lines.push(`### ${result.profileId} / ${result.taskId}`);
    lines.push("");
    lines.push(`- Bot persona: ${result.persona}`);
    lines.push(`- Sprint: ${result.sprintId}`);
    lines.push(`- Runtime: ${result.modelAlias} -> ${result.provider} / ${result.model}`);
    lines.push(`- Endpoint: ${result.endpoint}`);
    lines.push(`- Bot run: ${result.runPassed ? "pass" : "fail"} in ${result.runDurationMs} ms`);
    lines.push(`- Tests: ${result.testPassed ? "pass" : "fail"} in ${result.testDurationMs} ms`);
    lines.push(`- Attempts: ${(result.attempts || []).map((attempt) => `${attempt.attempt}:${attempt.testPassed ? "pass" : "fail"}/${attempt.durationMs}ms`).join(", ")}`);
    if (result.testStdout) lines.push(`- Test stdout: ${result.testStdout}`);
    if (result.testStderr) lines.push(`- Test stderr: ${result.testStderr}`);
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}

function matrixMarkdownReport(results, summaries) {
  const lines = [
    "# Heron Swarm Benchmark Matrix",
    "",
    `Generated: ${new Date().toISOString()}`,
    "",
    "## Summary",
    "",
    "| Profile | Passed | Total | Pass Rate | Run Failures | Avg Winner | Avg Sage | Avg Critic | Avg Rounds | Avg Run ms | Avg Local Tok | Avg Flagship Tok |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...summaries.map(
      (item) =>
        `| ${item.profileId} | ${item.passed} | ${item.total} | ${(item.passRate * 100).toFixed(0)}% | ${item.runFailures} | ${item.avgWinnerWeighted} | ${item.avgSageWeighted} | ${item.avgCriticWeighted} | ${item.avgRounds} | ${item.avgRunMs} | ${item.avgLocalTotalTokens} | ${item.avgFlagshipTotalTokens} |`
    ),
    "",
    "## Run Results",
    "",
  ];
  for (const result of results) {
    lines.push(`### ${result.profileId} / ${result.taskId}`);
    lines.push("");
    lines.push(`- Bot persona seed: ${result.persona}`);
    lines.push(`- Sprint: ${result.sprintId}`);
    lines.push(`- Strategy: ${result.strategy}`);
    lines.push(`- Session mode: ${result.sessionMode}`);
    lines.push(`- Swarm bot personas: ${(result.swarmPersonas || []).join(", ") || "n/a"}`);
    lines.push(`- Winner: ${result.winner || "n/a"} (${result.winnerWeighted || 0})`);
    lines.push(`- Sage: ${result.sageStatus || "n/a"} (${result.sageWeightedTotal || 0})`);
    lines.push(`- Critic: ${result.criticStatus || "n/a"} (${result.criticWeightedTotal || 0}) policy=${result.criticPolicy || "n/a"}`);
    lines.push(`- Acceptance: ${result.accepted ? "pass" : "fail"}`);
    lines.push(`- Bot run: ${result.runPassed ? "pass" : "fail"} in ${result.runDurationMs} ms`);
    lines.push(`- Tests: ${result.testPassed ? "pass" : "fail"} in ${result.testDurationMs} ms`);
    if ((result.runRounds || []).length > 0) {
      lines.push(`- Shootout rounds: ${result.runRounds.map((round) => `${round.round}:${round.accepted ? "accepted" : `${round.sageStatus || "fail"}/${round.testPassed ? "test-pass" : "test-fail"}`}${round.promoted === false ? "/discarded" : round.promoted === true ? "/promoted" : ""}`).join(", ")}`);
      const lastAdvice = result.runRounds[result.runRounds.length - 1]?.advice || "";
      if (lastAdvice) {
        lines.push(`- Last Sage advice: ${lastAdvice}`);
      }
    }
    if ((result.polishRounds || []).length > 0) {
      lines.push(`- Polish passes: ${result.polishRounds.map((round) => `${round.persona}:${round.sageStatus || "fail"}/${round.testPassed ? "test-pass" : "test-fail"}${round.acceptableAlternative ? "/valid" : "/invalid"}${round.strictlyBetterThanIncumbent ? "/better" : "/not-better"}${round.chosen ? "/chosen" : ""} chg=${round.changedLines}`).join(", ")}`);
    }
    lines.push(`- Local tokens: in=${result.localInputTokens || 0} out=${result.localOutputTokens || 0} total=${result.localTotalTokens || 0}`);
    lines.push(`- Flagship tokens: in=${result.flagshipInputTokens || 0} out=${result.flagshipOutputTokens || 0} total=${result.flagshipTotalTokens || 0}`);
    if (result.codeShape) {
      lines.push(`- Code shape: hash=${result.codeShape.hash} lines=${result.codeShape.nonEmptyLineCount} functions=${result.codeShape.functionCount} helpers=${result.codeShape.helperCount} branches=${result.codeShape.branchCount} mutation_signals=${result.codeShape.mutationSignals} copy_signals=${result.codeShape.copySignals}`);
    }
    if (result.log) lines.push(`- Log: ${result.log}`);
    if (result.testStdout) lines.push(`- Test stdout: ${result.testStdout}`);
    if (result.testStderr) lines.push(`- Test stderr: ${result.testStderr}`);
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}

function printHelp() {
  console.log("Usage:");
  console.log("  node .heron/tools/benchmark.cjs [persona]");
  console.log("  node .heron/tools/benchmark.cjs --matrix [persona] [--personas name[,name]] [--polish-personas name[,name]] [--task task-id[,task-id]] [--profiles profile-id[,profile-id]] [--shootout-rounds N]");
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }
  const selectedTasks = selectTasks(options.tasks);
  const selectedPersonas = options.personas.length > 0 ? options.personas : [options.persona];
  const allResults = [];
  if (options.mode === "matrix") {
    const activeProfiles = (options.profiles.length > 0 ? matrixProfiles.filter((profile) => options.profiles.includes(profile.id)) : matrixProfiles);
    if (activeProfiles.length === 0) {
      throw new Error(`No matrix benchmark profiles matched: ${options.profiles.join(", ")}`);
    }
    for (const personaName of selectedPersonas) {
      for (const profile of activeProfiles) {
        const results = await runMatrixProfile(profile, personaName, selectedTasks, options);
        allResults.push(...results);
      }
    }
  } else {
    const activeProfiles = options.profiles.length > 0 ? profiles.filter((profile) => options.profiles.includes(profile.id)) : profiles;
    if (activeProfiles.length === 0) {
      throw new Error(`No direct benchmark profiles matched: ${options.profiles.join(", ")}`);
    }
    for (const personaName of selectedPersonas) {
      for (const profile of activeProfiles) {
        const results = await runBenchmarkProfile(profile, personaName, selectedTasks);
        allResults.push(...results);
      }
    }
  }
  const summaries = options.mode === "matrix" ? summarizeMatrix(allResults) : summarize(allResults);
  fs.mkdirSync(reportsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const prefix = options.mode === "matrix" ? "benchmark-matrix" : "benchmark";
  const selectedProfileIds = options.mode === "matrix"
    ? (options.profiles.length > 0 ? options.profiles : matrixProfiles.map((profile) => profile.id))
    : (options.profiles.length > 0 ? options.profiles : profiles.map((profile) => profile.id));
  const jsonPath = path.join(reportsDir, `${prefix}-${stamp}.json`);
  const mdPath = path.join(reportsDir, `${prefix}-${stamp}.md`);
  writeFile(jsonPath, `${JSON.stringify({ persona: options.persona, personas: selectedPersonas, mode: options.mode, profiles: selectedProfileIds, tasks: selectedTasks.map((task) => task.id), summaries, results: allResults }, null, 2)}\n`);
  writeFile(mdPath, options.mode === "matrix" ? matrixMarkdownReport(allResults, summaries) : markdownReport(allResults, summaries));
  console.log(jsonPath);
  console.log(mdPath);
  for (const summary of summaries) {
    const extras = options.mode === "matrix"
      ? `\tavg_winner=${summary.avgWinnerWeighted}\tavg_sage=${summary.avgSageWeighted}\tavg_critic=${summary.avgCriticWeighted}\tavg_rounds=${summary.avgRounds}`
      + `\tavg_local_tokens=${summary.avgLocalTotalTokens}\tavg_flagship_tokens=${summary.avgFlagshipTotalTokens}`
      : "";
    console.log(`${summary.profileId}\t${summary.passed}/${summary.total}\t${(summary.passRate * 100).toFixed(0)}%\trun_failures=${summary.runFailures}\tavg_run_ms=${summary.avgRunMs}${extras}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exit(1);
});
