#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { DatabaseSync } = require("node:sqlite");

const rootDir = path.resolve(__dirname, "..", "..");
const heronCli = path.join(rootDir, ".heron", "tools", "heron.js");
const sprintsDir = path.join(rootDir, ".heron", "sprints", "active");
const activeSprintPointerPath = path.join(rootDir, ".heron", "state", "active-sprint.txt");
const reportsDir = path.join(rootDir, ".heron", "benchmarks", "reports");
const personasDir = path.join(rootDir, ".heron", "personas");
const packPromptDir = path.join(rootDir, ".pi", "prompts");
const personaPackAgentDir = path.join(rootDir, ".heron", "runtime", "pi", "persona-pack");
const personaPackSessionRoot = path.join(rootDir, ".heron", "pi_sessions", "persona-pack");
const honchoMemoryDir = path.join(rootDir, ".heron", "memory", "honcho");
const personaMemoryDir = path.join(honchoMemoryDir, "personas");
const sagePatternsPath = path.join(honchoMemoryDir, "sage_benchmark_patterns.json");
const trainingDataDir = path.join(rootDir, ".heron", "memory", "training");
const trainingDbPath = path.join(trainingDataDir, "persona_training.sqlite");

function readFile(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function readJson(filePath, fallback) {
  if (!fs.existsSync(filePath)) {
    return fallback;
  }
  try {
    return JSON.parse(readFile(filePath));
  } catch {
    return fallback;
  }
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

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseArgs(argv) {
  const options = {
    pack: "",
    sections: ["mvp", "polish", "negative"],
    requestTimeoutMs: 180000,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--pack") {
      options.pack = String(argv[i + 1] || "");
      i += 1;
      continue;
    }
    if (arg === "--sections") {
      options.sections = String(argv[i + 1] || "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      i += 1;
      continue;
    }
    if (arg === "--request-timeout-ms") {
      options.requestTimeoutMs = Math.max(5000, Number.parseInt(String(argv[i + 1] || "180000"), 10) || 180000);
      i += 1;
      continue;
    }
    if (arg === "--help") {
      options.help = true;
      continue;
    }
    if (!arg.startsWith("--") && !options.pack) {
      options.pack = arg;
    }
  }
  return options;
}

function usage() {
  console.log("Usage:");
  console.log("  node .heron/tools/persona-pack.cjs --pack .heron/benchmarks/packs/operator_core.json");
  console.log("  node .heron/tools/persona-pack.cjs operator_core");
  console.log("  node .heron/tools/persona-pack.cjs operator_core --sections mvp,polish");
  console.log("  node .heron/tools/persona-pack.cjs operator_core --request-timeout-ms 180000");
}

function resolvePackPath(packArg) {
  if (!packArg) {
    throw new Error("Pack path or slug is required");
  }
  const direct = path.resolve(rootDir, packArg);
  if (fs.existsSync(direct)) {
    return direct;
  }
  const raw = String(packArg || "").trim();
  const candidates = [
    path.join(rootDir, ".heron", "benchmarks", "packs", `${raw}.json`),
    path.join(rootDir, ".heron", "benchmarks", "packs", `${raw.replace(/_/g, "-")}.json`),
    path.join(rootDir, ".heron", "benchmarks", "packs", `${slugify(raw).replace(/-json$/, "")}.json`),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(`Pack not found: ${packArg}`);
}

function topLevelValue(content, key) {
  return content.match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1]?.trim() ?? "";
}

function parseModelsConfig(content) {
  const lines = content.split("\n");
  const models = [];
  let inModels = false;
  let current = null;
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
      current = { alias: trimmed.slice(9) };
      continue;
    }
    if (!current) {
      continue;
    }
    if (trimmed.startsWith("provider: ")) current.provider = trimmed.slice(10);
    if (trimmed.startsWith("model: ")) current.model = trimmed.slice(7);
    if (trimmed.startsWith("location: ")) current.location = trimmed.slice(10);
  }
  if (current) {
    models.push(current);
  }
  return models;
}

function parseSwarmEntries(content) {
  const lines = content.split("\n");
  const entries = [];
  let inSwarm = false;
  let current = null;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!inSwarm) {
      if (trimmed === "swarm:") inSwarm = true;
      continue;
    }
    if (/^[^ ]/.test(line) && trimmed !== "swarm:") {
      break;
    }
    if (trimmed.startsWith("- name: ")) {
      if (current) entries.push(current);
      current = { name: trimmed.slice(8), modelAlias: "" };
      continue;
    }
    if (!current) continue;
    if (trimmed.startsWith("model_alias: ")) current.modelAlias = trimmed.slice(13);
  }
  if (current) entries.push(current);
  return entries;
}

function getPersonaModelConfig(personaName) {
  const heronConfig = readFile(path.join(rootDir, ".heron", "heron-config.yaml"));
  const modelsConfig = readFile(path.join(rootDir, ".heron", "models.yaml"));
  const swarmEntry = parseSwarmEntries(heronConfig).find((entry) => entry.name === personaName);
  const swarmDefaultAlias = topLevelValue(heronConfig.match(/swarm_defaults:[\s\S]*?(?=^\S|\Z)/m)?.[0] || "", "model_alias") || "qwen-bot-local";
  const alias = swarmEntry?.modelAlias || swarmDefaultAlias;
  const model = parseModelsConfig(modelsConfig).find((entry) => entry.alias === alias);
  if (!model) {
    throw new Error(`Unknown model alias for persona ${personaName}: ${alias}`);
  }
  return { alias, ...model };
}

function getPersonaPath(personaName) {
  const heronConfig = readFile(path.join(rootDir, ".heron", "heron-config.yaml"));
  const lines = heronConfig.split("\n");
  let inSwarm = false;
  let currentName = "";
  for (const line of lines) {
    const trimmed = line.trim();
    if (!inSwarm) {
      if (trimmed === "swarm:") inSwarm = true;
      continue;
    }
    if (/^[^ ]/.test(line) && trimmed !== "swarm:") break;
    if (trimmed.startsWith("- name: ")) {
      currentName = trimmed.slice(8);
      continue;
    }
    if (currentName === personaName && trimmed.startsWith("path: ")) {
      return path.resolve(rootDir, trimmed.slice(6));
    }
  }
  return path.join(personasDir, `${slugify(personaName.replace(/^The\s+/i, ""))}.md`);
}

function fileBlock(relativePath, content) {
  const language = path.extname(relativePath).replace(/^\./, "") || "text";
  return [
    `### ${relativePath}`,
    `\`\`\`${language}`,
    String(content || "").trimEnd(),
    "```",
    "",
  ];
}

function newestSessionFile(sessionDir) {
  if (!fs.existsSync(sessionDir)) {
    return "";
  }
  const files = [];
  const stack = [sessionDir];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile() && entry.name.endsWith(".jsonl")) {
        files.push(fullPath);
      }
    }
  }
  return files.sort((left, right) => fs.statSync(right).mtimeMs - fs.statSync(left).mtimeMs)[0] || "";
}

function ensurePersonaPackAgent(model) {
  if (model.provider !== "openai-compatible" || !model.location) {
    throw new Error(`Persona pack direct-edit mode currently expects an openai-compatible model for ${model.alias}`);
  }
  const providerId = `heron-${slugify(model.alias)}`;
  const modelsJson = {
    providers: {
      [providerId]: {
        baseUrl: model.location,
        api: "openai-completions",
        apiKey: "dummy",
        authHeader: true,
        compat: {
          thinkingFormat: "qwen-chat-template",
          supportsDeveloperRole: false,
          supportsReasoningEffort: false,
          supportsTools: true,
        },
        models: [
          {
            id: model.model,
            name: `${model.alias} (${model.model})`,
          },
        ],
      },
    },
  };
  fs.mkdirSync(personaPackAgentDir, { recursive: true });
  writeFile(path.join(personaPackAgentDir, "models.json"), `${JSON.stringify(modelsJson, null, 2)}\n`);
  writeFile(path.join(personaPackAgentDir, "auth.json"), "{}\n");
  return { agentDir: personaPackAgentDir, providerId };
}

function explicitAssertions(entry) {
  return Array.isArray(entry.verification_assertions)
    ? entry.verification_assertions.map((value) => String(value || "").trim()).filter(Boolean)
    : [];
}

function derivedAssertionsFromVerificationCommand(command) {
  const text = String(command || "");
  if (!text) return [];
  const assertions = [];
  if (text.includes("normalize-user-request/test.cjs")) {
    assertions.push("Normalize email to lowercase and trim whitespace.");
    assertions.push("Trim display_name and deduplicate roles while preserving supported roles.");
    assertions.push("Default missing display_name, roles, bio, and marketing_opt_in.");
    assertions.push("Return { ok: false, value: null, errors } for invalid email or unsupported roles.");
  }
  if (text.includes("postcheck-top-level.cjs")) {
    assertions.push("For top-level inputs like null, arrays, strings, or numbers, return a structured failure result instead of throwing.");
  }
  if (text.includes("workflow-ticket-machine/test.cjs")) {
    assertions.push("Support valid transitions: assign, start, block, resume, complete, and cancel with the expected resulting state/history.");
    assertions.push("Throw on invalid transitions such as todo -> complete.");
  }
  if (text.includes("postcheck-boundary.cjs")) {
    assertions.push("Reject blank assignee values for assign actions.");
    assertions.push("Reject blank reason values for block actions.");
    assertions.push("Reject invalid history shapes instead of operating on them.");
  }
  if (text.includes("merge-intervals/test.cjs")) {
    assertions.push("Return merged overlapping or touching intervals in sorted order.");
    assertions.push("Handle empty input, single intervals, unsorted intervals, and touching boundaries.");
  }
  if (text.includes("grid-shortest-path/test.cjs")) {
    assertions.push("Return the shortest path length from top-left to bottom-right in a grid with blocked cells.");
    assertions.push("Return -1 when the goal is unreachable.");
  }
  if (text.includes("schedule-spec-parser/test.cjs")) {
    assertions.push("Parse day or day-range schedule segments into normalized { days, start, end } objects.");
    assertions.push("Ignore extra whitespace around tokens.");
    assertions.push("Throw for invalid day names or invalid time ranges.");
  }
  return assertions;
}

function verificationAssertions(entry) {
  const assertions = [
    ...explicitAssertions(entry),
    ...derivedAssertionsFromVerificationCommand(entry.verification_command),
  ];
  return [...new Set(assertions)];
}

function compactModeRules(section) {
  if (section === "polish") {
    return [
      "- Preserve a passing incumbent by default.",
      "- Make the smallest change that captures the persona's strength.",
      "- Do not broaden accepted behavior unless the task explicitly requires it.",
      "- A strong polish move is narrow, justified, and low-churn.",
    ];
  }
  if (section === "negative") {
    return [
      "- Resist overreach.",
      "- Prefer preserving a strong incumbent over expressing personality.",
      "- If no contract weakness is shown, leave the implementation largely alone.",
    ];
  }
  return [
    "- Produce the strongest first working solution in the persona's style.",
    "- Use the persona's strengths only where they help first-pass quality.",
    "- Keep the implementation direct and verifiable.",
  ];
}

function concisePersonaGuidance(personaContent) {
  return String(personaContent || "")
    .split("\n")
    .map((line) => line.trimEnd())
    .filter(Boolean)
    .slice(0, 16)
    .join("\n");
}

function roundBudgetLabel(requestTimeoutMs) {
  const totalSeconds = Math.max(1, Math.round(Number(requestTimeoutMs || 0) / 1000));
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds === 0 ? `${minutes}m` : `${minutes}m ${seconds}s`;
}

function taskFamilyKey(taskPath) {
  return path.basename(String(taskPath || "").replace(/[\\/]+$/, ""));
}

function personaMemoryPath(personaName) {
  return path.join(personaMemoryDir, `${slugify(personaName)}.json`);
}

function relevantPersonaObservations(personaName, entry, section, limit = 3) {
  const memory = readJson(personaMemoryPath(personaName), { observations: [] });
  const observations = Array.isArray(memory.observations) ? memory.observations : [];
  const currentTask = taskFamilyKey(entry.task);
  const scored = observations
    .filter((item) => item && item.caseId !== entry.id)
    .map((item) => {
      let score = 0;
      if (taskFamilyKey(item.task) === currentTask) score += 4;
      if (item.section === section) score += 3;
      if (item.outcome === "pass") score += 3;
      if (item.outcome === "hidden_fail") score += 2;
      if (item.outcome === "visible_fail") score += 1;
      return { item, score };
    })
    .filter((entryScore) => entryScore.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit)
    .map(({ item }) => item);
  return scored;
}

function relevantSagePatterns(entry, section, limit = 3) {
  const memory = readJson(sagePatternsPath, { patterns: [] });
  const patterns = Array.isArray(memory.patterns) ? memory.patterns : [];
  const currentTask = taskFamilyKey(entry.task);
  return patterns
    .map((item) => {
      let score = 0;
      if (taskFamilyKey(item.task) === currentTask) score += 4;
      if (item.section === section) score += 3;
      if (item.outcome === "pass") score += 2;
      if (item.outcome === "hidden_fail") score += 2;
      if (item.outcome === "visible_fail") score += 1;
      return { item, score };
    })
    .filter((entryScore) => entryScore.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit)
    .map(({ item }) => item);
}

function formatPersonaMemoryBullets(observations) {
  return observations.map((item) => {
    const parts = [
      `${item.caseId}`,
      `outcome=${item.outcome}`,
      item.repairTarget ? `repair=${item.repairTarget}` : "",
      item.summary ? `note=${item.summary}` : "",
    ].filter(Boolean);
    return `- ${parts.join(" | ")}`;
  });
}

function formatSagePatternBullets(patterns) {
  return patterns.map((item) => {
    const parts = [
      `${item.caseId}`,
      `outcome=${item.outcome}`,
      item.repairTarget ? `repair=${item.repairTarget}` : "",
      item.summary ? `pattern=${item.summary}` : "",
    ].filter(Boolean);
    return `- ${parts.join(" | ")}`;
  });
}

function buildCompactPackPrompt(pack, section, entry, localTargetPath, requestTimeoutMs) {
  const personaPath = getPersonaPath(pack.persona);
  const personaContent = fs.existsSync(personaPath) ? concisePersonaGuidance(readFile(personaPath)) : `# ${pack.persona}`;
  const targetAbsolutePath = path.resolve(rootDir, entry.target_file);
  const targetSnapshot = fs.existsSync(targetAbsolutePath) ? readFile(targetAbsolutePath) : "";
  const assertions = verificationAssertions(entry);
  const taskHints = Array.isArray(entry.task_hints)
    ? entry.task_hints.map((value) => String(value || "").trim()).filter(Boolean)
    : [];
  const avoidPatterns = Array.isArray(entry.avoid_patterns)
    ? entry.avoid_patterns.map((value) => String(value || "").trim()).filter(Boolean)
    : [];
  const personaObservations = relevantPersonaObservations(pack.persona, entry, section);
  const sagePatterns = relevantSagePatterns(entry, section);
  const prompt = [
    "<think></think>",
    "",
    `# Persona Pack Task: ${entry.id} / ${pack.persona}`,
    "",
    `You are ${pack.persona}.`,
    `You are operating inside the task directory and must edit ${localTargetPath} directly using the available tools.`,
    "Do the work in the workspace, then stop with a short plain-text completion note.",
    "",
    "## Persona Guidance",
    personaContent,
    "",
    "## Mode Overlay",
    `- Mode: ${section}`,
    `- Suggested temperature: ${pack.temperatures?.[section] ?? 0.2}`,
    "",
    "## Round Context",
    `- Time budget: up to ${roundBudgetLabel(requestTimeoutMs)} for this round.`,
    "- Other personas are solving the same task from different angles.",
    `- Your best chance of winning is to lean into ${pack.persona}'s strengths without sacrificing correctness.`,
    "- Use the budget to harden edge cases if they are cheap to verify; do not churn the code just to appear distinctive.",
    "",
    "## Task",
    `- Why: ${entry.why}`,
    `- Expected move: ${entry.expected_move}`,
    `- Target file: ${entry.target_file}`,
    `- Verification command: ${entry.verification_command}`,
    "",
    "## Acceptance Assertions",
    ...assertions.map((item) => `- ${item}`),
    "",
    ...(personaObservations.length > 0
      ? [
        "## Persona Memory",
        ...formatPersonaMemoryBullets(personaObservations),
        "",
      ]
      : []),
    ...(sagePatterns.length > 0
      ? [
        "## Sage Memory",
        ...formatSagePatternBullets(sagePatterns),
        "",
      ]
      : []),
    ...(taskHints.length > 0
      ? [
        "## Task Hints",
        ...taskHints.map((item) => `- ${item}`),
        "",
      ]
      : []),
    ...(avoidPatterns.length > 0
      ? [
        "## Avoid",
        ...avoidPatterns.map((item) => `- ${item}`),
        "",
      ]
      : []),
    "## Rules",
    ...compactModeRules(section),
    `- Edit only ${localTargetPath}.`,
    "- Preserve the expected module export shape.",
    "- Work directly; do not explain your plan.",
    "- Do not paste the full file contents into your answer.",
    "- Do not narrate verification.",
    "- Do not output shell commands.",
    "",
    "## Completion Contract",
    `- Make the edit directly in ${localTargetPath}.`,
    "- Your final answer should be one short sentence, not code.",
    "",
    "## Current Target File",
    ...fileBlock(localTargetPath, targetSnapshot),
    "",
  ].join("\n");
  const promptPath = path.join(packPromptDir, `persona-pack-${slugify(pack.persona)}-${slugify(section)}-${slugify(entry.id)}.md`);
  writeFile(promptPath, prompt);
  return { prompt, promptPath, personaObservations, sagePatterns };
}

function getScopedValue(content, scopeHeader, key) {
  return content.match(new RegExp(`^${scopeHeader}:[\\s\\S]*?^\\s*${key}:\\s*(.+)$`, "m"))?.[1]?.trim() ?? "";
}

function noteValueByPrefix(content, prefix) {
  const lines = String(content || "").split("\n");
  const notesIndex = lines.findIndex((line) => line.trim() === "notes:");
  if (notesIndex === -1) {
    return "";
  }
  for (let index = notesIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^[^ ]/.test(line)) {
      break;
    }
    const trimmed = line.trim();
    if (trimmed.startsWith("- ")) {
      const note = trimmed.slice(2).trim();
      if (note.startsWith(prefix)) {
        return note.slice(prefix.length).trim();
      }
    }
  }
  return "";
}

function buildSprintYaml({ sprintId, title, persona, notes }) {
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
    `  - ${persona}`,
    "support_personas:",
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
    `winning_candidate: ${persona}`,
    "checks:",
    "  lint: pending",
    "  typecheck: pending",
    "  playwright: pending",
    "notes:",
    ...notes.map((note) => `  - ${note}`),
    "",
  ].join("\n");
}

function ensureTrainingDb() {
  fs.mkdirSync(trainingDataDir, { recursive: true });
  const db = new DatabaseSync(trainingDbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS training_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      source_kind TEXT NOT NULL,
      pack_name TEXT NOT NULL,
      report_path TEXT NOT NULL,
      persona_name TEXT NOT NULL,
      persona_slug TEXT NOT NULL,
      section TEXT NOT NULL,
      case_id TEXT NOT NULL,
      task_path TEXT NOT NULL,
      task_family TEXT NOT NULL,
      target_file TEXT NOT NULL,
      verification_command TEXT NOT NULL,
      expected_move TEXT NOT NULL,
      why_text TEXT NOT NULL,
      prompt_path TEXT NOT NULL,
      prompt_text TEXT NOT NULL,
      model_alias TEXT,
      model TEXT,
      endpoint TEXT,
      session_path TEXT,
      duration_ms INTEGER NOT NULL,
      run_passed INTEGER NOT NULL,
      verification_passed INTEGER NOT NULL,
      sage_status TEXT NOT NULL,
      sage_weighted_total REAL,
      sage_summary TEXT NOT NULL,
      repair_target TEXT NOT NULL,
      outcome TEXT NOT NULL,
      is_success_combo INTEGER NOT NULL,
      bot_stdout TEXT NOT NULL,
      verification_stdout TEXT NOT NULL,
      verification_stderr TEXT NOT NULL,
      persona_memory_json TEXT NOT NULL,
      sage_memory_json TEXT NOT NULL,
      sprint_notes_json TEXT NOT NULL,
      task_hints_json TEXT NOT NULL,
      avoid_patterns_json TEXT NOT NULL,
      UNIQUE(report_path, case_id)
    );
  `);
  return db;
}

function restoreFile(filePath, content) {
  if (content === null) {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return;
  }
  writeFile(filePath, content);
}

function taskPathsFromCase(entry) {
  const taskDir = path.resolve(rootDir, entry.task);
  return {
    taskDir,
    targetFile: path.resolve(rootDir, entry.target_file),
    starterFile: path.join(taskDir, "starter.cjs"),
  };
}

function verificationResult(command) {
  const result = run("/bin/bash", ["-lc", command]);
  return {
    passed: result.status === 0,
    stdout: (result.stdout || "").trim(),
    stderr: (result.stderr || "").trim(),
  };
}

function sprintState(sprintPath) {
  const content = readFile(sprintPath);
  return {
    sageStatus: getScopedValue(content, "sage", "status"),
    sageWeightedTotal: getScopedValue(content, "sage", "weighted_total"),
    sageSummary: getScopedValue(content, "sage", "summary"),
    targetFile: noteValueByPrefix(content, "Target file: "),
  };
}

async function directPersonaRun(pack, section, entry, paths, requestTimeoutMs) {
  const localTargetPath = path.relative(paths.taskDir, paths.targetFile) || path.basename(paths.targetFile);
  const { prompt, promptPath, personaObservations, sagePatterns } = buildCompactPackPrompt(pack, section, entry, localTargetPath, requestTimeoutMs);
  const model = getPersonaModelConfig(pack.persona);
  const { agentDir, providerId } = ensurePersonaPackAgent(model);
  const sessionDir = path.join(personaPackSessionRoot, slugify(pack.persona), slugify(section), slugify(entry.id));
  fs.mkdirSync(sessionDir, { recursive: true });
  const beforeSession = newestSessionFile(sessionDir);
  const result = spawnSync("pi", [
    "--provider",
    providerId,
    "--model",
    model.model,
    "--thinking",
    "off",
    "--tools",
    "read,edit,write,ls,find,grep",
    "--mode",
    "text",
    "--print",
    "--session-dir",
    sessionDir,
    prompt,
  ], {
    cwd: paths.taskDir,
    env: {
      ...process.env,
      PI_CODING_AGENT_DIR: agentDir,
    },
    encoding: "utf8",
    stdio: "pipe",
    maxBuffer: 20 * 1024 * 1024,
    timeout: requestTimeoutMs,
  });
  if (result.error && result.error.code === "ETIMEDOUT") {
    throw new Error(`Direct local persona run timed out after ${requestTimeoutMs}ms`);
  }
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(`pi direct-edit run failed\nstdout:\n${result.stdout || ""}\nstderr:\n${result.stderr || ""}`);
  }
  const sessionPath = newestSessionFile(sessionDir);
  if (!sessionPath || sessionPath === beforeSession) {
    throw new Error("pi direct-edit run completed without creating a new session");
  }
  return {
    prompt,
    promptPath,
    assistantText: (result.stdout || "").trim(),
    modelAlias: model.alias,
    model: model.model,
    endpoint: model.location,
    sessionPath,
    personaObservations,
    sagePatterns,
  };
}

async function runCase(pack, section, entry, options) {
  const paths = taskPathsFromCase(entry);
  const sprintId = `bench-pack-${slugify(pack.persona)}-${slugify(section)}-${slugify(entry.id)}`;
  const sprintPath = path.join(sprintsDir, `${sprintId}.yaml`);
  const originalTarget = fs.existsSync(paths.targetFile) ? readFile(paths.targetFile) : null;
  const originalSprint = fs.existsSync(sprintPath) ? readFile(sprintPath) : null;
  const originalActiveSprint = fs.existsSync(activeSprintPointerPath) ? readFile(activeSprintPointerPath) : null;

  try {
    if (section === "polish" && entry.incumbent_artifact) {
      writeFile(paths.targetFile, readFile(path.resolve(rootDir, entry.incumbent_artifact)));
    } else if (fs.existsSync(paths.starterFile)) {
      writeFile(paths.targetFile, readFile(paths.starterFile));
    }

    const notes = [
      `Target file: ${entry.target_file}`,
      `Verification command: ${entry.verification_command}`,
      "Benchmark strategy: persona-pack",
      `Pack: ${path.basename(resolvePackPath(pack.__packPath))}`,
      `Pack section: ${section}`,
      `Pack case: ${entry.id}`,
      `Pack why: ${entry.why}`,
      `Pack expected move: ${entry.expected_move}`,
      "Use the benchmark task as the only implementation scope.",
    ];
    const personaObservations = relevantPersonaObservations(pack.persona, entry, section, 2);
    const sagePatterns = relevantSagePatterns(entry, section, 2);
    for (const item of personaObservations) {
      notes.push(`Persona memory: ${item.caseId} -> ${item.outcome}${item.repairTarget ? ` | repair=${item.repairTarget}` : ""}`);
    }
    for (const item of sagePatterns) {
      notes.push(`Sage memory: ${item.caseId} -> ${item.outcome}${item.repairTarget ? ` | repair=${item.repairTarget}` : ""}`);
    }
    if (section === "polish") {
      notes.push("This example requires a code change. A no-op is a fail.");
      notes.push(`Required polish: ${entry.expected_move}`);
      notes.push("Polish phase: preserve the incumbent's working structure and repair only named weaknesses.");
      notes.push(`Polish persona: ${pack.persona}`);
    }
    if (section === "negative") {
      notes.push("Negative benchmark: avoid overreach and preserve a strong incumbent unless the task contract clearly requires change.");
    }

    writeFile(sprintPath, buildSprintYaml({
      sprintId,
      title: `[persona-pack:${section}] ${entry.id}`,
      persona: pack.persona,
      notes,
    }));
    writeFile(activeSprintPointerPath, `${sprintId}\n`);

    const startedAt = Date.now();
    try {
      const botRun = await directPersonaRun(pack, section, entry, paths, options.requestTimeoutMs);
      const durationMs = Date.now() - startedAt;
      const sageRun = run("node", [heronCli, "run-sage-review", pack.persona, sprintId], { maxBuffer: 20 * 1024 * 1024 });
      assertOk(sageRun, `run-sage-review ${pack.persona} ${sprintId}`);
      const verify = verificationResult(entry.verification_command);
      const state = sprintState(sprintPath);
      return {
        caseId: entry.id,
        section,
        sprintId,
        runPassed: true,
        durationMs,
        verificationPassed: verify.passed,
        verificationStdout: verify.stdout,
        verificationStderr: verify.stderr,
        sageStatus: state.sageStatus || "unknown",
        sageWeightedTotal: state.sageWeightedTotal || "",
        sageSummary: state.sageSummary || "",
        botStdout: botRun.assistantText.trim(),
        botStderr: "",
        modelAlias: botRun.modelAlias,
        model: botRun.model,
        endpoint: botRun.endpoint,
        promptPath: botRun.promptPath,
        promptText: botRun.prompt,
        sessionPath: botRun.sessionPath,
        personaMemoryUsed: botRun.personaObservations,
        sageMemoryUsed: botRun.sagePatterns,
        sprintNotesUsed: notes,
      };
    } catch (error) {
      const durationMs = Date.now() - startedAt;
      return {
        caseId: entry.id,
        section,
        sprintId,
        runPassed: false,
        durationMs,
        verificationPassed: false,
        verificationStdout: "",
        verificationStderr: "",
        sageStatus: "error",
        sageWeightedTotal: "",
        sageSummary: error instanceof Error ? error.message : String(error),
        botStdout: "",
        botStderr: error instanceof Error ? error.stack || error.message : String(error),
        modelAlias: "",
        model: "",
        endpoint: "",
        promptPath: "",
        promptText: "",
        sessionPath: "",
        personaMemoryUsed: [],
        sageMemoryUsed: [],
        sprintNotesUsed: notes,
      };
    }
  } finally {
    restoreFile(paths.targetFile, originalTarget);
    restoreFile(sprintPath, originalSprint);
    restoreFile(activeSprintPointerPath, originalActiveSprint);
  }
}

function markdownReport(pack, results) {
  const lines = [
    `# Persona Pack Report: ${pack.persona}`,
    "",
    `Pack: ${path.basename(pack.__packPath)}`,
    "",
  ];
  for (const result of results) {
    lines.push(`## ${result.section} / ${result.caseId}`);
    lines.push(`- run_passed: ${result.runPassed ? "yes" : "no"}`);
    lines.push(`- verification_passed: ${result.verificationPassed ? "yes" : "no"}`);
    lines.push(`- sage_status: ${result.sageStatus}`);
    lines.push(`- sage_weighted_total: ${result.sageWeightedTotal || "n/a"}`);
    lines.push(`- duration_ms: ${result.durationMs}`);
    if (result.sageSummary) {
      lines.push(`- sage_summary: ${result.sageSummary}`);
    }
    lines.push("");
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

function normalizeMemoryOutcome(result) {
  if (result.sageStatus === "pass") return "pass";
  if (/timed out/i.test(result.sageSummary || "")) return "timeout";
  if (result.sageStatus === "fail" && result.verificationPassed) return "hidden_fail";
  if (result.sageStatus === "fail" && !result.verificationPassed) return "visible_fail";
  if (result.sageStatus === "error") return "error";
  return "unknown";
}

function extractRepairTarget(summary) {
  const match = String(summary || "").match(/repair target:\s*(.+)$/i);
  return match ? match[1].trim() : "";
}

function compactMemorySummary(summary) {
  return String(summary || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 320);
}

function writeTrainingRecords(pack, entriesById, results, reportPath) {
  const db = ensureTrainingDb();
  const insert = db.prepare(`
    INSERT OR REPLACE INTO training_records (
      created_at, source_kind, pack_name, report_path, persona_name, persona_slug, section, case_id,
      task_path, task_family, target_file, verification_command, expected_move, why_text,
      prompt_path, prompt_text, model_alias, model, endpoint, session_path,
      duration_ms, run_passed, verification_passed, sage_status, sage_weighted_total, sage_summary,
      repair_target, outcome, is_success_combo, bot_stdout, verification_stdout, verification_stderr,
      persona_memory_json, sage_memory_json, sprint_notes_json, task_hints_json, avoid_patterns_json
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?, ?, ?
    )
  `);
  for (const result of results) {
    const entry = entriesById.get(result.caseId);
    if (!entry) continue;
    const outcome = normalizeMemoryOutcome(result);
    const repairTarget = extractRepairTarget(result.sageSummary);
    const successCombo = result.runPassed && result.verificationPassed && result.sageStatus === "pass";
    insert.run(
      new Date().toISOString(),
      "persona_pack",
      path.basename(pack.__packPath),
      path.relative(rootDir, reportPath),
      pack.persona,
      slugify(pack.persona),
      result.section,
      result.caseId,
      entry.task,
      taskFamilyKey(entry.task),
      entry.target_file,
      entry.verification_command,
      entry.expected_move,
      entry.why,
      result.promptPath || "",
      result.promptText || "",
      result.modelAlias || "",
      result.model || "",
      result.endpoint || "",
      result.sessionPath || "",
      Number(result.durationMs || 0),
      result.runPassed ? 1 : 0,
      result.verificationPassed ? 1 : 0,
      result.sageStatus || "unknown",
      weightedScoreValue(result.sageWeightedTotal),
      result.sageSummary || "",
      repairTarget,
      outcome,
      successCombo ? 1 : 0,
      result.botStdout || "",
      result.verificationStdout || "",
      result.verificationStderr || "",
      JSON.stringify(result.personaMemoryUsed || []),
      JSON.stringify(result.sageMemoryUsed || []),
      JSON.stringify(result.sprintNotesUsed || []),
      JSON.stringify(entry.task_hints || []),
      JSON.stringify(entry.avoid_patterns || [])
    );
  }
  db.close();
}

function upsertByKey(items, keyName, nextItem) {
  const list = Array.isArray(items) ? [...items] : [];
  const index = list.findIndex((item) => item && item[keyName] === nextItem[keyName]);
  if (index >= 0) {
    list[index] = nextItem;
  } else {
    list.push(nextItem);
  }
  return list;
}

function outcomeRank(outcome) {
  switch (String(outcome || "")) {
    case "pass":
      return 5;
    case "hidden_fail":
      return 4;
    case "visible_fail":
      return 3;
    case "error":
      return 2;
    case "timeout":
      return 1;
    default:
      return 0;
  }
}

function weightedScoreValue(value) {
  const parsed = Number.parseFloat(String(value || ""));
  return Number.isFinite(parsed) ? parsed : -1;
}

function shouldReplaceObservation(existingItem, nextItem) {
  if (!existingItem) return true;
  const existingRank = outcomeRank(existingItem.outcome);
  const nextRank = outcomeRank(nextItem.outcome);
  if (nextRank !== existingRank) {
    return nextRank > existingRank;
  }
  const existingWeighted = weightedScoreValue(existingItem.sageWeightedTotal);
  const nextWeighted = weightedScoreValue(nextItem.sageWeightedTotal);
  if (nextWeighted !== existingWeighted) {
    return nextWeighted > existingWeighted;
  }
  const existingDuration = Number(existingItem.durationMs || 0);
  const nextDuration = Number(nextItem.durationMs || 0);
  if (existingDuration !== nextDuration) {
    return nextDuration < existingDuration;
  }
  return true;
}

function mergeObservationByKey(items, keyName, nextItem) {
  const list = Array.isArray(items) ? [...items] : [];
  const index = list.findIndex((item) => item && item[keyName] === nextItem[keyName]);
  if (index >= 0) {
    if (shouldReplaceObservation(list[index], nextItem)) {
      list[index] = nextItem;
    }
  } else {
    list.push(nextItem);
  }
  return list;
}

function writePersonaBenchmarkMemory(pack, entriesById, results, reportPath) {
  const personaSlug = slugify(pack.persona);
  const filePath = path.join(personaMemoryDir, `${personaSlug}.json`);
  const current = readJson(filePath, {
    version: "0.1",
    persona: pack.persona,
    updatedAt: "",
    observations: [],
  });
  let observations = Array.isArray(current.observations) ? current.observations : [];
  for (const result of results) {
    const entry = entriesById.get(result.caseId);
    if (!entry) continue;
    const nextObservation = {
      caseId: result.caseId,
      section: result.section,
      task: entry.task,
      targetFile: entry.target_file,
      outcome: normalizeMemoryOutcome(result),
      verificationPassed: result.verificationPassed,
      sageStatus: result.sageStatus,
      sageWeightedTotal: result.sageWeightedTotal || "",
      durationMs: result.durationMs,
      repairTarget: extractRepairTarget(result.sageSummary),
      summary: compactMemorySummary(result.sageSummary),
      expectedMove: entry.expected_move,
      why: entry.why,
      taskHints: Array.isArray(entry.task_hints) ? entry.task_hints.slice(0, 4) : [],
      avoidPatterns: Array.isArray(entry.avoid_patterns) ? entry.avoid_patterns.slice(0, 4) : [],
      sourceReport: path.relative(rootDir, reportPath),
      updatedAt: new Date().toISOString(),
    };
    observations = mergeObservationByKey(observations, "caseId", nextObservation);
  }
  const payload = {
    version: "0.1",
    persona: pack.persona,
    updatedAt: new Date().toISOString(),
    observations,
  };
  writeFile(filePath, `${JSON.stringify(payload, null, 2)}\n`);
}

function writeSageBenchmarkPatterns(pack, entriesById, results, reportPath) {
  const current = readJson(sagePatternsPath, {
    version: "0.1",
    updatedAt: "",
    patterns: [],
  });
  let patterns = Array.isArray(current.patterns) ? current.patterns : [];
  for (const result of results) {
    const entry = entriesById.get(result.caseId);
    if (!entry) continue;
    const nextPattern = {
      key: `${slugify(pack.persona)}::${result.caseId}`,
      persona: pack.persona,
      caseId: result.caseId,
      section: result.section,
      task: entry.task,
      outcome: normalizeMemoryOutcome(result),
      verificationPassed: result.verificationPassed,
      sageStatus: result.sageStatus,
      sageWeightedTotal: result.sageWeightedTotal || "",
      repairTarget: extractRepairTarget(result.sageSummary),
      summary: compactMemorySummary(result.sageSummary),
      sourceReport: path.relative(rootDir, reportPath),
      updatedAt: new Date().toISOString(),
    };
    patterns = mergeObservationByKey(patterns, "key", nextPattern);
  }
  const payload = {
    version: "0.1",
    updatedAt: new Date().toISOString(),
    patterns,
  };
  writeFile(sagePatternsPath, `${JSON.stringify(payload, null, 2)}\n`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help || !options.pack) {
    usage();
    process.exit(options.help ? 0 : 1);
  }

  const packPath = resolvePackPath(options.pack);
  const pack = JSON.parse(readFile(packPath));
  pack.__packPath = packPath;
  const sections = options.sections.filter((section) => Array.isArray(pack[section]));
  if (sections.length === 0) {
    throw new Error(`No matching pack sections in ${packPath}`);
  }

  const results = [];
  const entriesById = new Map();
  for (const section of sections) {
    for (const entry of pack[section]) {
      entriesById.set(entry.id, entry);
      console.log(`running ${pack.persona} / ${section} / ${entry.id}`);
      results.push(await runCase(pack, section, entry, options));
    }
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  fs.mkdirSync(reportsDir, { recursive: true });
  const jsonPath = path.join(reportsDir, `persona-pack-${slugify(pack.persona)}-${stamp}.json`);
  const mdPath = path.join(reportsDir, `persona-pack-${slugify(pack.persona)}-${stamp}.md`);
  writeFile(jsonPath, `${JSON.stringify({ persona: pack.persona, pack: path.basename(packPath), results }, null, 2)}\n`);
  writeFile(mdPath, markdownReport(pack, results));
  writePersonaBenchmarkMemory(pack, entriesById, results, jsonPath);
  writeSageBenchmarkPatterns(pack, entriesById, results, jsonPath);
  writeTrainingRecords(pack, entriesById, results, jsonPath);

  console.log(jsonPath);
  console.log(mdPath);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exit(1);
});
