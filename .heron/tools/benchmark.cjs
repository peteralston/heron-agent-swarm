#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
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
    label: "Direct single-agent baseline",
    kind: "direct",
    sourceProfileId: "tuned_local_qwen",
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
    sessionMode: "default",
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
    mode: "direct",
    tasks: [],
    profiles: [],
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

async function runMatrixProfile(profile, persona, selectedTasks) {
  if (profile.kind === "direct") {
    const configBackup = readFile(heronConfigPath);
    const activeSprintBackup = fs.existsSync(activeSprintPointerPath) ? readFile(activeSprintPointerPath) : null;
    const results = [];
    try {
      let nextConfig = configBackup;
      nextConfig = replaceScopedField(nextConfig, "task_swarming", "session_mode", "mvp");
      nextConfig = replaceScopedField(nextConfig, "context_planning", "target_active_bots", "1");
      nextConfig = replaceScopedField(nextConfig, "runtime_orchestration", "bot_launch_concurrency", "1");
      nextConfig = replaceScopedField(nextConfig, "runtime_orchestration", "max_parallel_sessions", "1");
      writeFile(heronConfigPath, nextConfig);

      for (const task of selectedTasks) {
        resetTask(task);
        const sprintId = `bench-${profile.id}-${task.id}-${slugify(persona)}`;
        const sprintYamlContent = buildBenchmarkSprintYaml({
          sprintId,
          title: task.title,
          leadPersonas: [persona],
          supportPersonas: [],
          notes: [
            `Target file: ${task.targetFile}`,
            `Verification command: ${task.testCommand.join(" ")}`,
            `Benchmark strategy: ${profile.label}`,
            "Use the benchmark task as the only implementation scope.",
            "Prefer direct code changes over unrelated Heron refactors.",
          ],
        });
        writeFile(path.join(sprintsDir, `${sprintId}.yaml`), sprintYamlContent);
        setActiveSprint(sprintId);
        const startedAt = Date.now();
        const runResult = run("node", [heronCli, "run-pi-bot", persona, sprintId]);
        const runDurationMs = Date.now() - startedAt;
        const kv = parseKeyValueLines(runResult.stdout);
        const testResult = runTest(task);
        results.push({
          taskId: task.id,
          sprintId,
          persona,
          profileId: profile.id,
          matrixProfileId: profile.id,
          benchmarkMode: "matrix",
          strategy: "single-agent",
          modelAlias: kv.model_alias || getPersonaModelAlias(persona),
          provider: kv.provider || "unknown",
          model: kv.model || "",
          endpoint: kv.base_url || kv.models_json || "heron-pi-runtime",
          runPassed: runResult.status === 0,
          runDurationMs,
          runStdout: (runResult.stdout || "").trim(),
          runStderr: (runResult.stderr || "").trim(),
          testPassed: testResult.passed,
          testDurationMs: testResult.durationMs,
          testStdout: testResult.stdout,
          testStderr: testResult.stderr,
          attempts: [],
          swarmPersonas: [persona],
          swarmPersonaCount: 1,
          sessionMode: "mvp",
          winner: persona,
          winnerWeighted: Number.parseFloat(kv.sage_weighted_total || "0"),
          sageStatus: kv.sage_status || "",
          sageWeightedTotal: Number.parseFloat(kv.sage_weighted_total || "0"),
          criticStatus: kv.critic_status || "",
          criticWeightedTotal: Number.parseFloat(kv.critic_weighted_total || "0"),
          criticPolicy: kv.critic_policy || "",
          rounds: 1,
          log: kv.session || "",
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
    };
    current.total += 1;
    current.passed += result.testPassed ? 1 : 0;
    current.runFailures += result.runPassed ? 0 : 1;
    current.runMs += result.runDurationMs;
    current.testMs += result.testDurationMs;
    current.winnerWeighted += Number(result.winnerWeighted || 0);
    current.sageWeighted += Number(result.sageWeightedTotal || 0);
    current.criticWeighted += Number(result.criticWeightedTotal || 0);
    current.rounds += Number(result.rounds || 0);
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
    lines.push(`- Persona: ${result.persona}`);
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
    "| Profile | Passed | Total | Pass Rate | Run Failures | Avg Winner | Avg Sage | Avg Critic | Avg Rounds | Avg Run ms |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...summaries.map(
      (item) =>
        `| ${item.profileId} | ${item.passed} | ${item.total} | ${(item.passRate * 100).toFixed(0)}% | ${item.runFailures} | ${item.avgWinnerWeighted} | ${item.avgSageWeighted} | ${item.avgCriticWeighted} | ${item.avgRounds} | ${item.avgRunMs} |`
    ),
    "",
    "## Run Results",
    "",
  ];
  for (const result of results) {
    lines.push(`### ${result.profileId} / ${result.taskId}`);
    lines.push("");
    lines.push(`- Persona seed: ${result.persona}`);
    lines.push(`- Sprint: ${result.sprintId}`);
    lines.push(`- Strategy: ${result.strategy}`);
    lines.push(`- Session mode: ${result.sessionMode}`);
    lines.push(`- Swarm personas: ${(result.swarmPersonas || []).join(", ") || "n/a"}`);
    lines.push(`- Winner: ${result.winner || "n/a"} (${result.winnerWeighted || 0})`);
    lines.push(`- Sage: ${result.sageStatus || "n/a"} (${result.sageWeightedTotal || 0})`);
    lines.push(`- Critic: ${result.criticStatus || "n/a"} (${result.criticWeightedTotal || 0}) policy=${result.criticPolicy || "n/a"}`);
    lines.push(`- Bot run: ${result.runPassed ? "pass" : "fail"} in ${result.runDurationMs} ms`);
    lines.push(`- Tests: ${result.testPassed ? "pass" : "fail"} in ${result.testDurationMs} ms`);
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
  console.log("  node .heron/tools/benchmark.cjs --matrix [persona] [--task task-id[,task-id]] [--profiles profile-id[,profile-id]]");
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }
  const selectedTasks = selectTasks(options.tasks);
  const allResults = [];
  if (options.mode === "matrix") {
    const activeProfiles = (options.profiles.length > 0 ? matrixProfiles.filter((profile) => options.profiles.includes(profile.id)) : matrixProfiles);
    if (activeProfiles.length === 0) {
      throw new Error(`No matrix benchmark profiles matched: ${options.profiles.join(", ")}`);
    }
    for (const profile of activeProfiles) {
      const results = await runMatrixProfile(profile, options.persona, selectedTasks);
      allResults.push(...results);
    }
  } else {
    const activeProfiles = options.profiles.length > 0 ? profiles.filter((profile) => options.profiles.includes(profile.id)) : profiles;
    if (activeProfiles.length === 0) {
      throw new Error(`No direct benchmark profiles matched: ${options.profiles.join(", ")}`);
    }
    for (const profile of activeProfiles) {
      const results = await runBenchmarkProfile(profile, options.persona, selectedTasks);
      allResults.push(...results);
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
  writeFile(jsonPath, `${JSON.stringify({ persona: options.persona, mode: options.mode, profiles: selectedProfileIds, tasks: selectedTasks.map((task) => task.id), summaries, results: allResults }, null, 2)}\n`);
  writeFile(mdPath, options.mode === "matrix" ? matrixMarkdownReport(allResults, summaries) : markdownReport(allResults, summaries));
  console.log(jsonPath);
  console.log(mdPath);
  for (const summary of summaries) {
    const extras = options.mode === "matrix"
      ? `\tavg_winner=${summary.avgWinnerWeighted}\tavg_sage=${summary.avgSageWeighted}\tavg_critic=${summary.avgCriticWeighted}\tavg_rounds=${summary.avgRounds}`
      : "";
    console.log(`${summary.profileId}\t${summary.passed}/${summary.total}\t${(summary.passRate * 100).toFixed(0)}%\trun_failures=${summary.runFailures}\tavg_run_ms=${summary.avgRunMs}${extras}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exit(1);
});
