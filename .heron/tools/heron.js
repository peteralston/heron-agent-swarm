#!/usr/bin/env node

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process";

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const briefTemplatePath = path.join(rootDir, "specs", "templates", "project-interview.md");
const contractTemplatePath = path.join(rootDir, "specs", "templates", "sprint-contract.md");
const briefsDir = path.join(rootDir, "specs", "briefs");
const contractsDir = path.join(rootDir, "specs", "contracts");
const taskPacketsDir = path.join(rootDir, "tasks", "packets");
const generatedTaskPacketsDir = path.join(taskPacketsDir, "generated");
const taskTemplatePath = path.join(rootDir, "specs", "templates", "task-packet.json");
const benchmarkProjectsDir = path.join(rootDir, "benchmarks", "projects");
const benchmarkPacksDir = path.join(rootDir, "benchmarks", "packs");
const activeSprintsDir = path.join(rootDir, "sprints", "active");
const retrospectivesDir = path.join(rootDir, "retrospectives", "memos");
const honchoMemoryDir = path.join(rootDir, "memory", "honcho");
const honchoLessonsPath = path.join(rootDir, "memory", "honcho", "lessons_learned_retrospectives.md");
const personaMemoryDir = path.join(honchoMemoryDir, "personas");
const piPromptsDir = path.join(rootDir, "..", ".pi", "prompts");
const piModelsConfigPath = path.join(rootDir, "..", ".pi", "models.json");
const piSessionsDir = path.join(rootDir, "pi_sessions");
const piRuntimeDir = path.join(rootDir, "runtime", "pi");
const piProjectAuthDir = path.join(piRuntimeDir, "project-auth");
const candidateRuntimeRoot = path.join(os.tmpdir(), "heron-candidates");
const stateDir = path.join(rootDir, "state");
const projectSessionsDir = path.join(stateDir, "projects");
const projectQaDir = path.join(rootDir, "qa", "projects");
const modelRuntimeStatePath = path.join(stateDir, "model-runtime.json");
const activeSprintPointerPath = path.join(stateDir, "active-sprint.txt");
const heronConfigPath = path.join(rootDir, "heron-config.yaml");
const modelsConfigPath = path.join(rootDir, "models.yaml");
const modelManagerStatusUrl = process.env.HERON_MODEL_MANAGER_STATUS_URL || "http://127.0.0.1:8011/status";
const modelManagerRecipesUrl = process.env.HERON_MODEL_MANAGER_RECIPES_URL || "http://127.0.0.1:8011/recipes";
const personaBehaviorCatalogPath = path.join(rootDir, "benchmarks", "persona_behavior_catalog.json");
const rosterToolPath = path.join(rootDir, "tools", "roster.js");
const sageServerPrefixPath = path.join(rootDir, "..", "playwright_mcp_server");

function usage() {
  console.log(`Heron CLI

Usage:
  heron help
  heron help <models|context|reasoning|concurrency|auth|knowledge|sprint|run|task|roster>
  heron /status
  heron /run-swarm [sprint-slug]
  heron auth status
  heron auth use-hermes
  heron auth use-openclaw
  heron auth use-api-key
  heron run manager [sprint-slug]
  heron knowledge status
  heron models list
  heron context status
  heron sprint show
  heron run swarm
  heron shell-snippet
  node .heron/tools/heron.js status
  node .heron/tools/heron.js doctor
  node .heron/tools/heron.js list-models
  node .heron/tools/heron.js show-model <alias>
  node .heron/tools/heron.js role-models
  node .heron/tools/heron.js set-role-model <manager|sage|critic|swarm-default|agent:NAME> <alias>
  node .heron/tools/heron.js context-status
  node .heron/tools/heron.js set-role-context <manager|sage|critic|swarm-default|agent:NAME> <tokens|auto>
  node .heron/tools/heron.js set-context-policy <balanced|aggressive|conservative>
  node .heron/tools/heron.js set-vram-budget <gigabytes>
  node .heron/tools/heron.js set-target-active-bots <count>
  node .heron/tools/heron.js reasoning-status
  node .heron/tools/heron.js set-role-thinking <manager|sage|critic|swarm-default|agent:NAME> <off|minimal|low|medium|high|xhigh>
  node .heron/tools/heron.js set-role-temperature <manager|sage|critic|swarm-default|agent:NAME> <0.0-2.0>
  node .heron/tools/heron.js concurrency-status
  node .heron/tools/heron.js set-bot-concurrency <count>
  node .heron/tools/heron.js set-max-parallel-sessions <count>
  node .heron/tools/heron.js run-swarm [sprint-slug]
  node .heron/tools/heron.js auth-status
  node .heron/tools/heron.js auth-use-hermes
  node .heron/tools/heron.js auth-use-openclaw
  node .heron/tools/heron.js auth-use-api-key
  node .heron/tools/heron.js manager-runtime
  node .heron/tools/heron.js knowledge-status
  node .heron/tools/heron.js knowledge-probe
  node .heron/tools/heron.js knowledge-list-tools
  node .heron/tools/heron.js knowledge-explore "<query>"
  node .heron/tools/heron.js set-knowledge-default <alias>
  node .heron/tools/heron.js set-role-knowledge <manager|sage|critic|swarm> <alias>
  node .heron/tools/heron.js shell-snippet
  node .heron/tools/heron.js sage-runtime
  node .heron/tools/heron.js critic-runtime
  node .heron/tools/heron.js run-sage
  node .heron/tools/heron.js run-critic
  node .heron/tools/heron.js run-sage-review [persona-name] [sprint-slug]
  node .heron/tools/heron.js run-critic-review [persona-name] [sprint-slug]
  node .heron/tools/heron.js run-manager [sprint-slug]
  node .heron/tools/heron.js new-task-packet <slug>
  node .heron/tools/heron.js list-task-packets
  node .heron/tools/heron.js show-task-packet <slug|path>
  node .heron/tools/heron.js attach-task-packet <slug|path> [sprint-slug]
  node .heron/tools/heron.js bootstrap-benchmark-project <slug|path>
  node .heron/tools/heron.js show-benchmark-project <slug|path>
  node .heron/tools/heron.js reset-benchmark-project <slug|path>
  node .heron/tools/heron.js run-benchmark-project <slug|path>
  node .heron/tools/heron.js run-project-qa <slug|path>
  node .heron/tools/heron.js new-brief <slug>
  node .heron/tools/heron.js new-contract <slug>
  node .heron/tools/heron.js emit-contract [sprint-slug]
  node .heron/tools/heron.js emit-pi-handoff <persona-name> [sprint-slug]
  node .heron/tools/heron.js import-pi-session <session-jsonl> [persona-name] [sprint-slug]
  node .heron/tools/heron.js run-pi-bot <persona-name> [sprint-slug]
  node .heron/tools/heron.js handoff-summary [sprint-slug]
  node .heron/tools/heron.js bootstrap-sprint <brief-path> [sprint-slug]
  node .heron/tools/heron.js list-sprints
  node .heron/tools/heron.js show-sprint [sprint-slug]
  node .heron/tools/heron.js activate-sprint <sprint-slug>
  node .heron/tools/heron.js set-sprint-status <status> [sprint-slug]
  node .heron/tools/heron.js set-sprint-round <round> [sprint-slug]
  node .heron/tools/heron.js set-sprint-check <lint|typecheck|playwright> <status> [sprint-slug]
  node .heron/tools/heron.js set-sprint-winner <persona> [sprint-slug]
  node .heron/tools/heron.js set-sprint-budget <allocated|spent|remaining> <value> [sprint-slug]
  node .heron/tools/heron.js close-sprint [sprint-slug]
  node .heron/tools/heron.js handoff-sprint <new-sprint-slug> [source-sprint-slug]
  node .heron/tools/heron.js roster <list|start|bench|create> [...]
`);
}

function topicUsage(topic) {
  const topics = {
    models: `Heron models

Usage:
  heron models list
  heron models show <alias>
  heron models roles
  heron models set-role <manager|sage|critic|swarm-default|agent:NAME> <alias>`,
    context: `Heron context

Usage:
  heron context status
  heron context set-role <manager|sage|critic|swarm-default|agent:NAME> <tokens|auto>
  heron context set-policy <balanced|aggressive|conservative>
  heron context set-vram <gigabytes>
  heron context set-target-bots <count>`,
    reasoning: `Heron reasoning

Usage:
  heron reasoning status
  heron reasoning set-thinking <manager|sage|critic|swarm-default|agent:NAME> <off|minimal|low|medium|high|xhigh>
  heron reasoning set-temperature <manager|sage|critic|swarm-default|agent:NAME> <0.0-2.0>`,
    concurrency: `Heron concurrency

Usage:
  heron concurrency status
  heron concurrency set-bots <count>
  heron concurrency set-max-sessions <count>`,
    auth: `Heron auth

Usage:
  heron auth status
  heron auth use-hermes
  heron auth use-openclaw
  heron auth use-api-key`,
    knowledge: `Heron knowledge

Usage:
  heron knowledge status
  heron knowledge set-default <alias>
  heron knowledge set-role <manager|sage|critic|swarm> <alias>`,
    sprint: `Heron sprint

Usage:
  heron sprint list
  heron sprint show [sprint-slug]
  heron sprint activate <sprint-slug>
  heron sprint set-status <status> [sprint-slug]
  heron sprint set-round <round> [sprint-slug]
  heron sprint set-check <lint|typecheck|playwright> <status> [sprint-slug]
  heron sprint set-winner <persona> [sprint-slug]
  heron sprint set-budget <allocated|spent|remaining> <value> [sprint-slug]
  heron sprint close [sprint-slug]
  heron sprint handoff <new-sprint-slug> [source-sprint-slug]
  heron sprint summary [sprint-slug]`,
    run: `Heron run

Usage:
  heron run manager [sprint-slug]
  heron run bot <persona-name> [sprint-slug]
  heron run swarm [sprint-slug]
  heron run sage
  heron run critic`,
    task: `Heron task

Usage:
  heron task new <slug>
  heron task list
  heron task show <slug|path>
  heron task attach <slug|path> [sprint-slug]
  heron task benchmark-project <slug|path>
  heron task show-project <slug|path>
  heron task run-project <slug|path>`,
    roster: `Heron roster

Usage:
  heron roster list
  heron roster start <name>
  heron roster bench <name>
  heron roster create <name> <slug> <color> <starter|bench> <focus>`,
  };

  console.log(topics[topic] ?? `Unknown help topic: ${topic}`);
}

function normalizeCommand(rawCommand, args) {
  const command = rawCommand?.replace(/^\//, "") ?? "";
  if (!command) {
    return { command, args };
  }
  if (command === "help" && args[0]) {
    return { command: "help-topic", args };
  }

  const groups = {
    models: {
      list: "list-models",
      show: "show-model",
      roles: "role-models",
      "set-role": "set-role-model",
    },
    context: {
      status: "context-status",
      "set-role": "set-role-context",
      "set-policy": "set-context-policy",
      "set-vram": "set-vram-budget",
      "set-target-bots": "set-target-active-bots",
    },
    reasoning: {
      status: "reasoning-status",
      "set-thinking": "set-role-thinking",
      "set-temperature": "set-role-temperature",
    },
    concurrency: {
      status: "concurrency-status",
      "set-bots": "set-bot-concurrency",
      "set-max-sessions": "set-max-parallel-sessions",
    },
    auth: {
      status: "auth-status",
      "use-hermes": "auth-use-hermes",
      "use-openclaw": "auth-use-openclaw",
      "use-api-key": "auth-use-api-key",
    },
    knowledge: {
      status: "knowledge-status",
      "set-default": "set-knowledge-default",
      "set-role": "set-role-knowledge",
    },
    sprint: {
      list: "list-sprints",
      show: "show-sprint",
      activate: "activate-sprint",
      "set-status": "set-sprint-status",
      "set-round": "set-sprint-round",
      "set-check": "set-sprint-check",
      "set-winner": "set-sprint-winner",
      "set-budget": "set-sprint-budget",
      close: "close-sprint",
      handoff: "handoff-sprint",
      summary: "handoff-summary",
    },
    run: {
      manager: "run-manager",
      bot: "run-pi-bot",
      swarm: "run-swarm",
      sage: "run-sage",
      critic: "run-critic",
    },
    task: {
      new: "new-task-packet",
      list: "list-task-packets",
      show: "show-task-packet",
      attach: "attach-task-packet",
      "benchmark-project": "bootstrap-benchmark-project",
      "show-project": "show-benchmark-project",
      "run-project": "run-benchmark-project",
    },
  };

  if (groups[command] && args[0] && groups[command][args[0]]) {
    return { command: groups[command][args[0]], args: args.slice(1) };
  }

  return { command, args };
}

function shellSnippet() {
  const workspaceRoot = path.join(rootDir, "..");
  const launcherPath = path.join(workspaceRoot, "heron");
  console.log(`# Add this to ~/.bashrc`);
  console.log(`export HERON_HOME="${workspaceRoot}"`);
  console.log(`# Flagship + knowledge env vars`);
  console.log(`# Heron can also reuse local OpenAI OAuth tokens from ~/.hermes/auth.json or ~/.openclaw/openclaw.json`);
  console.log(`# export OPENAI_API_KEY="sk-..."`);
  console.log(`# export HERON_KNOWLEDGE_POSTGRES_URL="postgresql://readonly_user:readonly_password@localhost:5432/heron_knowledge"`);
  console.log(`# export PAPERLANTERN_API_KEY="..."  # optional early-access provider`);
  console.log(`heron() {`);
  console.log(`  "$HERON_HOME/heron" "$@"`);
  console.log(`}`);
  console.log(`# Examples: heron help | heron /status | heron /run-swarm`);
  console.log(`# Launcher path: ${launcherPath}`);
}

function readFile(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function writeJsonFile(filePath, value) {
  writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

function sprintFilePath(sprintSlug) {
  return path.join(activeSprintsDir, `${sprintSlug}.yaml`);
}

function setActiveSprint(sprintSlug) {
  const targetPath = sprintFilePath(sprintSlug);
  if (!fs.existsSync(targetPath)) {
    throw new Error(`Sprint does not exist: ${sprintSlug}`);
  }
  writeFile(activeSprintPointerPath, `${sprintSlug}\n`);
}

function getActiveSprintSlug() {
  try {
    return readFile(activeSprintPointerPath).trim();
  } catch {
    return "";
  }
}

function parseHeronConfig(content) {
  const lines = content.split("\n");
  const config = {
    systemName: "Heron",
    objective: "",
    maxRounds: "",
    concurrencyLimit: "",
    contextTokens: "",
    starters: [],
    bench: [],
  };

  let inSwarm = false;
  let current = null;
  let currentSection = "";

  for (const line of lines) {
    const trimmed = line.trim();

    if (/^[a-z_]+:$/.test(trimmed)) {
      currentSection = trimmed.slice(0, -1);
    }

    if (currentSection === "system" && trimmed.startsWith("name: ")) {
      config.systemName = trimmed.slice(6);
    }
    if (trimmed.startsWith("objective: ")) {
      config.objective = trimmed.slice(11);
    }
    if (trimmed.startsWith("max_rounds: ")) {
      config.maxRounds = trimmed.slice(12);
    }
    if (trimmed.startsWith("concurrency_limit: ")) {
      config.concurrencyLimit = trimmed.slice(19);
    }
    if (trimmed.startsWith("max_context_tokens: ")) {
      config.contextTokens = trimmed.slice(20);
    }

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
        (current.rosterStatus === "starter" ? config.starters : config.bench).push(current);
      }
      current = { name: trimmed.slice(8), focus: "", rosterStatus: "starter" };
      continue;
    }

    if (!current) {
      continue;
    }

    if (trimmed.startsWith("focus: ")) {
      current.focus = trimmed.slice(7);
    }

    if (trimmed.startsWith("roster_status: ")) {
      current.rosterStatus = trimmed.slice(15);
    }
  }

  if (current) {
    (current.rosterStatus === "starter" ? config.starters : config.bench).push(current);
  }

  return config;
}

function parseSwarmEntries(content) {
  const lines = content.split("\n");
  const entries = [];
  let inSwarm = false;
  let current = null;
  let activeListKey = "";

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
      current = {
        name: trimmed.slice(8),
        path: "",
        focus: "",
        rosterStatus: "starter",
        benchmarkFit: "unknown",
        preferredModes: [],
        benchmarkPriority: "later",
        operatorNote: "",
      };
      activeListKey = "";
      continue;
    }
    if (!current) {
      continue;
    }
    if (activeListKey && trimmed.startsWith("- ")) {
      if (activeListKey === "preferred_modes") {
        current.preferredModes.push(trimmed.slice(2));
        continue;
      }
    }
    if (activeListKey && !trimmed.startsWith("- ")) {
      activeListKey = "";
    }
    if (trimmed.startsWith("focus: ")) {
      current.focus = trimmed.slice(7);
    }
    if (trimmed.startsWith("path: ")) {
      current.path = trimmed.slice(6);
    }
    if (trimmed.startsWith("roster_status: ")) {
      current.rosterStatus = trimmed.slice(15);
    }
    if (trimmed.startsWith("model_alias: ")) {
      current.modelAlias = trimmed.slice(13);
    }
    if (trimmed.startsWith("context_tokens: ")) {
      current.contextTokens = trimmed.slice(16);
    }
    if (trimmed.startsWith("thinking: ")) {
      current.thinking = trimmed.slice(10);
    }
    if (trimmed.startsWith("temperature: ")) {
      current.temperature = trimmed.slice(13);
    }
    if (trimmed.startsWith("benchmark_fit: ")) {
      current.benchmarkFit = trimmed.slice(15);
    }
    if (trimmed === "preferred_modes:") {
      current.preferredModes = [];
      activeListKey = "preferred_modes";
      continue;
    }
    if (trimmed.startsWith("benchmark_priority: ")) {
      current.benchmarkPriority = trimmed.slice(20);
    }
    if (trimmed.startsWith("operator_note: ")) {
      current.operatorNote = trimmed.slice(15);
    }
  }

  if (current) {
    entries.push(current);
  }

  return entries;
}

function findPersonaEntry(personaName) {
  const config = readFile(heronConfigPath);
  return parseSwarmEntries(config).find((entry) => entry.name === personaName);
}

function parseModelsConfig(content) {
  const lines = content.split("\n");
  const models = [];
  let inModels = false;
  let current = null;
  let inCredentials = false;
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
      current = { alias: trimmed.slice(9) };
      inCredentials = false;
      inCapabilities = false;
      continue;
    }
    if (!current) {
      continue;
    }
    if (trimmed === "credentials:") {
      current.credentials = {};
      inCredentials = true;
      inCapabilities = false;
      continue;
    }
    if (trimmed === "capabilities:") {
      current.capabilities = {};
      inCapabilities = true;
      inCredentials = false;
      continue;
    }
    if (inCredentials && trimmed.startsWith("type: ")) {
      current.credentials.type = trimmed.slice(6);
      continue;
    }
    if (inCredentials && trimmed.startsWith("env_var: ")) {
      current.credentials.envVar = trimmed.slice(9);
      continue;
    }
    if (inCredentials && trimmed.startsWith("value: ")) {
      current.credentials.value = trimmed.slice(7);
      continue;
    }
    if (trimmed.startsWith("provider: ")) {
      current.provider = trimmed.slice(10);
      inCredentials = false;
      inCapabilities = false;
      continue;
    }
    if (trimmed.startsWith("model: ")) {
      current.model = trimmed.slice(7);
      inCredentials = false;
      inCapabilities = false;
      continue;
    }
    if (trimmed.startsWith("location: ")) {
      current.location = trimmed.slice(10);
      inCredentials = false;
      inCapabilities = false;
      continue;
    }
    if (inCapabilities && trimmed.startsWith("max_context_tokens: ")) {
      current.capabilities.maxContextTokens = trimmed.slice(20);
      continue;
    }
    if (inCapabilities && trimmed.startsWith("recommended_context_tokens: ")) {
      current.capabilities.recommendedContextTokens = trimmed.slice(28);
      continue;
    }
    if (inCapabilities && trimmed.startsWith("runtime_class: ")) {
      current.capabilities.runtimeClass = trimmed.slice(15);
      continue;
    }
    if (inCapabilities && trimmed.startsWith("estimated_vram_gb: ")) {
      current.capabilities.estimatedVramGb = trimmed.slice(19);
      continue;
    }
    if (trimmed.startsWith("notes: ")) {
      current.notes = trimmed.slice(7);
      inCredentials = false;
      inCapabilities = false;
    }
  }

  if (current) {
    models.push(current);
  }

  return models;
}

function getModels() {
  return parseModelsConfig(readFile(modelsConfigPath));
}

function ensureModelAliasExists(alias) {
  if (!getModels().some((entry) => entry.alias === alias)) {
    throw new Error(`Unknown model alias: ${alias}`);
  }
}

function getModelByAlias(alias) {
  const model = getModels().find((entry) => entry.alias === alias);
  if (!model) {
    throw new Error(`Unknown model alias: ${alias}`);
  }
  return model;
}

function readModelRuntimeState() {
  return readJsonFile(modelRuntimeStatePath, {
    source: "fallback",
    syncedAt: "",
    validSwarm: false,
    pauseReason: "",
    roles: {},
    recipes: [],
    activeRuntimes: [],
  });
}

function runtimeRoleOverride(role) {
  const state = readModelRuntimeState();
  return state?.roles?.[role] || "";
}

async function fetchJsonWithTimeout(url, timeoutMs = 1200) {
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  return response.json();
}

async function probeModelEndpoint(url, timeoutMs = 1200) {
  try {
    const payload = await fetchJsonWithTimeout(url, timeoutMs);
    const models = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.models)
        ? payload.models
        : [];
    const first = models[0];
    const modelId = first?.id || first?.model || first?.name || "";
    return {
      ready: Boolean(modelId),
      modelId,
    };
  } catch (_error) {
    return {
      ready: false,
      modelId: "",
    };
  }
}

function runtimeAliasForRecipe(recipeId, roleTag) {
  const mapping = {
    "qwen3.5-27b-fp8.yaml": {
      swarm: "qwen-bot-local",
      sage: "qwen-judge-local",
    },
    "qwen3.5-35b-a3b-fp8.yaml": {
      sage: "qwen-35b-judge-local",
    },
    "gemma-4-31b-it.yaml": {
      swarm: "gemma-bot-local",
    },
    "gemma-4-26b-a4b-it.yaml": {
      swarm: "gemma-bot-local",
      sage: "gemma-judge-local",
    },
    "nemotron-3-super-nvfp4.yaml": {
      sage: "nemotron-judge-local",
      heron: "nemotron-manager-local",
    },
  };
  return mapping[recipeId]?.[roleTag] || "";
}

function inferredExternalRecipesFromStatus(statusPayload, existingRecipes = []) {
  const existingById = new Map(existingRecipes.map((entry) => [entry.id, entry]));
  const activeByPort = new Map(
    (Array.isArray(statusPayload?.active_runtimes) ? statusPayload.active_runtimes : []).map((entry) => [Number(entry.port), entry])
  );
  const inferred = [];
  const candidates = [
    {
      id: "qwen3.5-27b-fp8.yaml",
      name: "Qwen3.5-27B-FP8",
      model: "Qwen/Qwen3.5-27B-FP8",
      port: 8888,
      defaultTags: ["swarm"],
    },
    {
      id: "gemma-4-26b-a4b-it.yaml",
      name: "Gemma-4-26B-A4B-it-NVFP4",
      model: "gemma-4-26B-A4B-it-Q4_K_M.gguf",
      port: 8008,
      defaultTags: ["sage", "swarm"],
    },
    {
      id: "nemotron-3-super-nvfp4.yaml",
      name: "Nemotron-3-Super-NVFP4-Marlin-Optimized",
      model: "nvidia/NVIDIA-Nemotron-3-Super-120B-A12B-NVFP4",
      port: 8000,
      defaultTags: ["sage", "heron"],
    },
  ];
  for (const candidate of candidates) {
    const existing = existingById.get(candidate.id);
    if (existing?.is_ready) {
      continue;
    }
    const runtime = activeByPort.get(candidate.port);
    if (!runtime) {
      continue;
    }
    inferred.push({
      id: candidate.id,
      name: candidate.name,
      model: candidate.model,
      tags: candidate.defaultTags,
      is_local: true,
      is_running: Boolean(runtime.ready) || true,
      is_ready: Boolean(runtime.ready),
      container_name: `external_${candidate.port}`,
    });
  }
  return inferred;
}

function chooseTaggedRecipe(recipes, tag) {
  return recipes.find((entry) =>
    entry?.is_ready
    && Array.isArray(entry.tags)
    && entry.tags.map((value) => String(value).toLowerCase()).includes(tag)
  ) || null;
}

async function syncModelRuntimeState() {
  let statusPayload = {};
  let recipesPayload = [];
  try {
    [statusPayload, recipesPayload] = await Promise.all([
      fetchJsonWithTimeout(modelManagerStatusUrl),
      fetchJsonWithTimeout(modelManagerRecipesUrl),
    ]);
  } catch (error) {
    const fallbackState = {
      source: "model-manager",
      syncedAt: new Date().toISOString(),
      validSwarm: false,
      pauseReason: "Invalid model state for Swarm",
      roles: {
        manager: "openai-swarm-lite",
        sage: "openai-swarm-lite",
        critic: "openai-critic-lite",
        "swarm-default": "",
      },
      recipes: [],
      activeRuntimes: [],
      error: error instanceof Error ? error.message : String(error),
    };
    writeFile(modelRuntimeStatePath, `${JSON.stringify(fallbackState, null, 2)}\n`);
    return fallbackState;
  }

  const recipes = [
    ...(Array.isArray(recipesPayload) ? recipesPayload : []),
    ...inferredExternalRecipesFromStatus(statusPayload, Array.isArray(recipesPayload) ? recipesPayload : []),
  ];
  const llamaGemmaProbe = await probeModelEndpoint("http://localhost:8008/v1/models", 800);
  if (llamaGemmaProbe.ready) {
    const existingIndex = recipes.findIndex((entry) => entry?.id === "gemma-4-26b-a4b-it.yaml");
    const llamaGemmaRecipe = {
      id: "gemma-4-26b-a4b-it.yaml",
      name: "Gemma-4-26B-A4B-it-NVFP4",
      model: llamaGemmaProbe.modelId || "gemma-4-26B-A4B-it-Q4_K_M.gguf",
      tags: ["sage", "swarm"],
      is_local: true,
      is_running: true,
      is_ready: true,
      container_name: "external_8008",
    };
    if (existingIndex >= 0) {
      recipes[existingIndex] = {
        ...recipes[existingIndex],
        ...llamaGemmaRecipe,
        tags: Array.from(new Set([...(recipes[existingIndex].tags || []), "sage", "swarm"])),
      };
    } else {
      recipes.push(llamaGemmaRecipe);
    }
  }
  const qwenRecipe = chooseTaggedRecipe(recipes, "swarm");
  const heronRecipe = chooseTaggedRecipe(recipes, "heron");
  const sageRecipe = chooseTaggedRecipe(recipes, "sage");
  const validSwarm = Boolean(qwenRecipe && runtimeAliasForRecipe(qwenRecipe.id, "swarm"));
  const managerAlias = heronRecipe
    ? runtimeAliasForRecipe(heronRecipe.id, "heron") || "openai-swarm-lite"
    : "openai-swarm-lite";
  const sageAlias = sageRecipe
    ? runtimeAliasForRecipe(sageRecipe.id, "sage") || "openai-swarm-lite"
    : "openai-swarm-lite";
  const state = {
    source: "model-manager",
    syncedAt: new Date().toISOString(),
    validSwarm,
    pauseReason: validSwarm ? "" : "Invalid model state for Swarm",
    roles: {
      manager: managerAlias,
      sage: sageAlias,
      critic: "openai-critic-lite",
      "swarm-default": validSwarm ? runtimeAliasForRecipe(qwenRecipe.id, "swarm") : "",
    },
    recipes,
    activeRuntimes: Array.isArray(statusPayload?.active_runtimes) ? statusPayload.active_runtimes : [],
  };
  writeFile(modelRuntimeStatePath, `${JSON.stringify(state, null, 2)}\n`);
  return state;
}

function printModelRuntimeState(state) {
  console.log(`synced_at=${state.syncedAt || "unknown"}`);
  console.log(`valid_swarm=${state.validSwarm ? "yes" : "no"}`);
  if (state.pauseReason) {
    console.log(`pause_reason=${state.pauseReason}`);
  }
  for (const role of ["manager", "sage", "critic", "swarm-default"]) {
    if (state.roles?.[role]) {
      console.log(`${role}=${state.roles[role]}`);
    }
  }
  const activeRuntimes = Array.isArray(state.activeRuntimes) ? state.activeRuntimes : [];
  console.log(`active_runtimes=${activeRuntimes.map((entry) => `${entry.name || "runtime"}:${entry.ready ? "ready" : "starting"}`).join(",") || "none"}`);
}

async function syncModelRuntimeCommand() {
  const state = await syncModelRuntimeState();
  printModelRuntimeState(state);
}

async function monitorModelRuntime(intervalArg) {
  const intervalMs = Math.max(1000, Number.parseInt(intervalArg || "", 10) || 5000);
  while (true) {
    const state = await syncModelRuntimeState();
    printModelRuntimeState(state);
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

function getRoleHarness(role) {
  const content = readFile(heronConfigPath);
  if (role === "manager") {
    return getScopedValue(content, "manager", "harness");
  }
  if (role === "sage") {
    return getScopedValue(content, "sage", "harness");
  }
  if (role === "critic") {
    return getScopedValue(content, "critic", "harness");
  }
  if (role === "swarm-default") {
    return getScopedValue(content, "swarm_defaults", "harness");
  }
  if (role.startsWith("agent:")) {
    const persona = findPersonaEntry(role.slice("agent:".length));
    return persona?.harness ?? getRoleHarness("swarm-default");
  }
  return "";
}

function getRoleModelAlias(role) {
  const override = runtimeRoleOverride(role);
  if (override) {
    return override;
  }
  const content = readFile(heronConfigPath);
  if (role === "manager") {
    return content.match(/^manager:[\s\S]*?^\s*model_alias:\s*(.+)$/m)?.[1]?.trim() ?? "";
  }
  if (role === "sage") {
    return content.match(/^sage:[\s\S]*?^\s*model_alias:\s*(.+)$/m)?.[1]?.trim() ?? "";
  }
  if (role === "critic") {
    return content.match(/^critic:[\s\S]*?^\s*model_alias:\s*(.+)$/m)?.[1]?.trim() ?? "";
  }
  if (role === "swarm-default") {
    return content.match(/^swarm_defaults:[\s\S]*?^\s*model_alias:\s*(.+)$/m)?.[1]?.trim() ?? "";
  }
  if (role.startsWith("agent:")) {
    const persona = findPersonaEntry(role.slice("agent:".length));
    return persona?.modelAlias ?? getRoleModelAlias("swarm-default");
  }
  throw new Error(`Unknown role: ${role}`);
}

function getScopedValue(content, scopeHeader, key) {
  return content.match(new RegExp(`^${scopeHeader}:[\\s\\S]*?^\\s*${key}:\\s*(.+)$`, "m"))?.[1]?.trim() ?? "";
}

function getContextPlanningValue(key) {
  return getScopedValue(readFile(heronConfigPath), "context_planning", key);
}

function getRuntimeOrchestrationValue(key) {
  return getScopedValue(readFile(heronConfigPath), "runtime_orchestration", key);
}

function localHeavySharedEndpointCap() {
  return Math.max(1, numericValue(getRuntimeOrchestrationValue("local_heavy_shared_endpoint_cap"), 4));
}

function getTaskSwarmingValue(key) {
  return getScopedValue(readFile(heronConfigPath), "task_swarming", key);
}

function getAuthValue(key) {
  const content = readFile(heronConfigPath);
  return content.match(new RegExp(`^auth:[\\s\\S]*?^\\s*flagship:[\\s\\S]*?^\\s*${key}:\\s*(.+)$`, "m"))?.[1]?.trim() ?? "";
}

function expandHomePath(targetPath) {
  if (!targetPath) {
    return "";
  }
  if (targetPath.startsWith("~/")) {
    return path.join(process.env.HOME || "", targetPath.slice(2));
  }
  return targetPath;
}

function referencedLocalFilesFromVerificationCommand(command) {
  const text = String(command || "");
  if (!text) {
    return [];
  }
  const matches = [...text.matchAll(/(?:^|[\s"'`])((?:\.\/|\.\.\/|\.heron\/)[^\s"'`;&|)]+)/g)];
  return uniquePaths(matches.map((entry) => String(entry[1] || "").trim().replace(/^\.\//, "")))
    .filter((relativePath) => relativePath && fs.existsSync(path.join(process.cwd(), relativePath)));
}

function resolveFlagshipAuth() {
  const provider = getAuthValue("provider") || "openai-codex";
  const authMode = getAuthValue("auth_mode") || "api_key";
  const envVar = getAuthValue("env_var") || "OPENAI_API_KEY";
  const guidance = getAuthValue("guidance") || "";
  const tokenStorePath = expandHomePath(getAuthValue("token_store_path"));
  const tokenProvider = getAuthValue("token_provider") || provider;
  const tokenOrigin = getAuthValue("token_origin") || "";
  const profilePath = expandHomePath(getAuthValue("profile_path"));
  const profileName = getAuthValue("profile_name") || "";

  if (authMode !== "oauth_token_store") {
    return {
      provider,
      authMode,
      envVar,
      guidance,
      present: Boolean(process.env[envVar]),
      source: `env:${envVar}`,
    };
  }

  const tokenStoreExists = tokenStorePath ? fs.existsSync(tokenStorePath) : false;
  const tokenStore = tokenStoreExists ? readJsonFile(tokenStorePath, null) : null;
  const providerEntry = tokenStore?.providers?.[tokenProvider] ?? null;
  const accessToken = providerEntry?.tokens?.access_token || "";
  const refreshToken = providerEntry?.tokens?.refresh_token || "";
  const providerAuthMode = providerEntry?.auth_mode || "";
  const lastRefresh = providerEntry?.last_refresh || "";

  const profileExists = profilePath ? fs.existsSync(profilePath) : false;
  const profileConfig = profileExists ? readJsonFile(profilePath, null) : null;
  const profileEntry = profileName ? profileConfig?.auth?.profiles?.[profileName] ?? null : null;

  return {
    provider,
    authMode,
    envVar,
    guidance,
    present: Boolean(accessToken),
    source: tokenStorePath || "token-store-unset",
    tokenStorePath,
    tokenStoreExists,
    tokenProvider,
    tokenOrigin,
    accessTokenPresent: Boolean(accessToken),
    refreshTokenPresent: Boolean(refreshToken),
    providerAuthMode,
    lastRefresh,
    profilePath,
    profileExists,
    profileName,
    profileProvider: profileEntry?.provider || "",
    profileMode: profileEntry?.mode || "",
  };
}

function getKnowledgeValue(scope, key) {
  const content = readFile(heronConfigPath);
  if (scope === "knowledge") {
    return getScopedValue(content, "knowledge", key);
  }
  if (scope === "knowledge_role_access") {
    return content.match(new RegExp(`^knowledge:[\\s\\S]*?^\\s*role_access:[\\s\\S]*?^\\s*${key}:\\s*(.+)$`, "m"))?.[1]?.trim() ?? "";
  }
  return "";
}

function numericValue(value, fallback = 0) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function getRoleContextSetting(role) {
  const content = readFile(heronConfigPath);
  if (role === "manager") {
    return getScopedValue(content, "manager", "context_tokens");
  }
  if (role === "sage") {
    return getScopedValue(content, "sage", "context_tokens");
  }
  if (role === "critic") {
    return getScopedValue(content, "critic", "context_tokens");
  }
  if (role === "swarm-default") {
    return getScopedValue(content, "swarm_defaults", "context_tokens");
  }
  if (role.startsWith("agent:")) {
    const persona = findPersonaEntry(role.slice("agent:".length));
    return persona?.contextTokens ?? getRoleContextSetting("swarm-default");
  }
  throw new Error(`Unknown role: ${role}`);
}

function getRoleThinkingSetting(role) {
  const content = readFile(heronConfigPath);
  if (role === "manager") {
    return getScopedValue(content, "manager", "thinking");
  }
  if (role === "sage") {
    return getScopedValue(content, "sage", "thinking");
  }
  if (role === "critic") {
    return getScopedValue(content, "critic", "thinking");
  }
  if (role === "swarm-default") {
    return getScopedValue(content, "swarm_defaults", "thinking");
  }
  if (role.startsWith("agent:")) {
    const persona = findPersonaEntry(role.slice("agent:".length));
    return persona?.thinking ?? getRoleThinkingSetting("swarm-default");
  }
  throw new Error(`Unknown role: ${role}`);
}

function getRoleTemperatureSetting(role) {
  const content = readFile(heronConfigPath);
  if (role === "manager") {
    return getScopedValue(content, "manager", "temperature");
  }
  if (role === "sage") {
    return getScopedValue(content, "sage", "temperature");
  }
  if (role === "critic") {
    return getScopedValue(content, "critic", "temperature");
  }
  if (role === "swarm-default") {
    return getScopedValue(content, "swarm_defaults", "temperature");
  }
  if (role.startsWith("agent:")) {
    const persona = findPersonaEntry(role.slice("agent:".length));
    return persona?.temperature ?? getRoleTemperatureSetting("swarm-default");
  }
  throw new Error(`Unknown role: ${role}`);
}

function recommendedContextFromModel(model) {
  return numericValue(model.capabilities?.recommendedContextTokens, 8192);
}

function maxContextFromModel(model) {
  return numericValue(model.capabilities?.maxContextTokens, recommendedContextFromModel(model));
}

function estimatedVramFromModel(model) {
  return numericValue(model.capabilities?.estimatedVramGb, 0);
}

function runtimeClassFromModel(model) {
  return model.capabilities?.runtimeClass || "unknown";
}

function starterEntries() {
  return parseSwarmEntries(readFile(heronConfigPath)).filter((entry) => entry.rosterStatus !== "bench");
}

function benchmarkFitRank(fit) {
  return {
    demoted: 0,
    unknown: 1,
    provisional: 2,
    emerging: 3,
    specialist: 4,
    strong: 5,
  }[String(fit || "unknown").toLowerCase()] ?? 1;
}

function benchmarkPriorityRank(priority) {
  return {
    later: 0,
    next: 1,
    active: 2,
  }[String(priority || "later").toLowerCase()] ?? 0;
}

function personaKeywordAffinity(entry, descriptor, phaseName) {
  const text = descriptor.toLowerCase();
  const name = String(entry.name || "").toLowerCase();
  let score = 0;

  if (name.includes("pragmatist")) {
    if (/(workflow|reliable|robust|validation|normalize|failure|error|guard|delivery|runtime|predictable)/.test(text)) score += 5;
    if (phaseName === "mvp") score += 2;
  }
  if (name.includes("operator")) {
    if (/(runtime|failure|observability|error|malformed|invalid|retry|boundary|cancel|top-level|validation)/.test(text)) score += 6;
    if (phaseName === "polish") score += 2;
  }
  if (name.includes("minimalist")) {
    if (/(compact|small|simple|minimal|preserve|incumbent|no-op|sweep)/.test(text)) score += 5;
    if (phaseName === "polish") score += 3;
  }
  if (name.includes("architect")) {
    if (/(parser|parse|module|integration|interface|structure|seam|contract|schedule|boundary)/.test(text)) score += 12;
    if (phaseName === "mvp") score += 2;
  }
  if (name.includes("maverick")) {
    if (/(cache|lru|reframe|alternative|leverage|local maximum|exploratory|non-linear)/.test(text)) score += 5;
  }
  if (name.includes("empathetic")) {
    if (/(clarity|caller|api|ergonomic|user|message|error shape|readable)/.test(text)) score += 5;
    if (phaseName === "polish") score += 2;
  }
  if (name.includes("formalist")) {
    if (/(boundary|invariant|proof|type|correctness|validation)/.test(text)) score += 3;
  }
  return score;
}

function taskPacketDescriptor(taskPacket, sprintContent = "") {
  if (!taskPacket) {
    const notes = listSectionValues(sprintContent, "notes");
    return notes.join(" ");
  }
  const parts = [
    taskPacket.id,
    taskPacket.title,
    taskPacket.module,
    taskPacket.feature,
    taskPacket.goal,
    taskPacket.notes,
    ...(Array.isArray(taskPacket.acceptance_checks) ? taskPacket.acceptance_checks : []),
    ...(Array.isArray(taskPacket.integration_contracts) ? taskPacket.integration_contracts : []),
    ...(Array.isArray(taskPacket.reference_files) ? taskPacket.reference_files : []),
    ...(Array.isArray(taskPacket.verification_commands) ? taskPacket.verification_commands : []),
    ...(Array.isArray(taskPacket.task_tags) ? taskPacket.task_tags : []),
  ];
  return parts.filter(Boolean).join(" ");
}

function explicitPersonaListsForSprint(sprintContent) {
  return {
    leads: listSectionValues(sprintContent, "lead_personas"),
    supports: listSectionValues(sprintContent, "support_personas"),
  };
}

function explicitPersonaCountForSprint(sprintContent) {
  const { leads, supports } = explicitPersonaListsForSprint(sprintContent);
  return [...leads, ...supports].filter(Boolean).filter((name, index, array) => array.indexOf(name) === index).length;
}

function explicitPhasePersonasForSprint(sprintContent, phaseName) {
  const { leads, supports } = explicitPersonaListsForSprint(sprintContent);
  const ordered = [...leads, ...supports]
    .filter(Boolean)
    .filter((name, index, array) => array.indexOf(name) === index)
    .filter((name) => {
      const entry = findPersonaEntry(name);
      return entry && entry.rosterStatus !== "bench" && (entry.preferredModes.length === 0 || entry.preferredModes.includes(phaseName));
    });
  return ordered;
}

function scoredPersonasForTask(taskPacket, sprintContent, phaseName) {
  const descriptor = taskPacketDescriptor(taskPacket, sprintContent);
  const { leads, supports } = explicitPersonaListsForSprint(sprintContent);
  const explicitOrder = [...leads, ...supports];
  return starterEntries()
    .filter((entry) => entry.rosterStatus !== "bench")
    .filter((entry) => entry.preferredModes.length === 0 || entry.preferredModes.includes(phaseName))
    .map((entry) => {
      let score = benchmarkFitRank(entry.benchmarkFit) * 10;
      score += benchmarkPriorityRank(entry.benchmarkPriority) * 3;
      score += personaKeywordAffinity(entry, descriptor, phaseName);
      const explicitIndex = explicitOrder.indexOf(entry.name);
      if (explicitIndex >= 0) {
        score += 20 - explicitIndex;
      }
      return { entry, score };
    })
    .sort((left, right) => right.score - left.score || left.entry.name.localeCompare(right.entry.name));
}

function selectedPersonasForTask(taskPacket, sprintContent, phaseName, limit, requiredPersonas = []) {
  const chosen = [];
  const seen = new Set();
  for (const name of requiredPersonas) {
    if (name && !seen.has(name)) {
      const entry = findPersonaEntry(name);
      if (entry && entry.rosterStatus !== "bench") {
        chosen.push(name);
        seen.add(name);
      }
    }
  }
  for (const item of scoredPersonasForTask(taskPacket, sprintContent, phaseName)) {
    if (!seen.has(item.entry.name)) {
      chosen.push(item.entry.name);
      seen.add(item.entry.name);
    }
    if (chosen.length >= Math.max(1, limit)) {
      break;
    }
  }
  return chosen;
}

function resolveRoleContext(role) {
  const modelAlias = getRoleModelAlias(role);
  const model = getModelByAlias(modelAlias);
  const setting = getRoleContextSetting(role) || "auto";
  const requested = setting === "auto" ? recommendedContextFromModel(model) : numericValue(setting, recommendedContextFromModel(model));
  const modelMax = maxContextFromModel(model);
  const optimizationMode = getContextPlanningValue("optimization_mode") || "balanced";
  const vramBudgetGb = numericValue(getContextPlanningValue("local_vram_budget_gb"), 48);
  const targetActiveBots = numericValue(getContextPlanningValue("target_active_bots"), 3);
  const backoffPerExtraBot = numericValue(getContextPlanningValue("context_backoff_per_extra_bot"), 2048);
  const anxietyThresholdRatio = Number.parseFloat(getContextPlanningValue("anxiety_threshold_ratio") || "0.72");
  const starters = starterEntries().length;
  const plannedWorkers = Math.max(1, Math.min(starters, targetActiveBots));
  const roleWorkers = role === "manager" || role === "sage" || role === "critic" ? 1 : plannedWorkers;
  const estimatedVramGb = estimatedVramFromModel(model);
  const affordableWorkers = estimatedVramGb > 0 ? Math.max(1, Math.floor(vramBudgetGb / Math.max(1, estimatedVramGb))) : roleWorkers;
  const workerPressure = Math.max(0, roleWorkers - affordableWorkers);
  const swarmPressure = role === "manager" ? 0 : Math.floor(Math.max(0, starters - targetActiveBots) / 2);
  const pressureUnits = workerPressure + swarmPressure;
  const modeMultiplier = optimizationMode === "aggressive"
    ? 0.5
    : optimizationMode === "conservative"
      ? 1.5
      : 1;
  const backoff = Math.floor(pressureUnits * backoffPerExtraBot * modeMultiplier);
  const effective = Math.max(2048, Math.min(modelMax, requested - backoff));
  const pressure = backoff === 0
    ? "low"
    : effective / Math.max(requested, 1) < 0.75
      ? "high"
      : "medium";
  const anxiety = requested / Math.max(modelMax, 1) >= anxietyThresholdRatio || effective / Math.max(requested, 1) < 0.8;

  return {
    role,
    modelAlias,
    setting,
    requested,
    effective,
    modelMax,
    runtimeClass: runtimeClassFromModel(model),
    estimatedVramGb,
    vramBudgetGb,
    targetActiveBots,
    starters,
    pressure,
    anxiety,
    optimizationMode,
    backoff,
  };
}

function runtimeCredentialSource(model) {
  if (model.credentials?.type === "env" && model.credentials.envVar) {
    return `env:${model.credentials.envVar}`;
  }
  if (model.credentials?.type === "literal" && model.credentials.envVar) {
    return `env:${model.credentials.envVar}`;
  }
  if (model.credentials?.type === "literal" && model.credentials.value) {
    return "inline-literal";
  }
  return model.credentials?.type ?? "unknown";
}

function readJsonFile(filePath, fallback) {
  try {
    return JSON.parse(readFile(filePath));
  } catch {
    return fallback;
  }
}

function personaMemoryPath(personaName) {
  return path.join(personaMemoryDir, `${slugify(personaName)}.json`);
}

function seedPersonaPrinciples(personaName) {
  const personaEntry = findPersonaEntry(personaName);
  const focus = String(personaEntry?.focus || "").trim();
  if (!focus) {
    return [];
  }
  return [{
    key: "core-focus",
    principle: focus,
    source: "persona-definition",
    confidence: personaEntry?.rosterStatus === "starter" ? "high" : "medium",
    updatedAt: new Date().toISOString(),
  }];
}

function readPersonaMemoryDocument(personaName) {
  const seededPrinciples = seedPersonaPrinciples(personaName);
  const fallback = {
    version: "0.2",
    persona: personaName,
    updatedAt: "",
    observations: [],
    principles: seededPrinciples,
  };
  const current = readJsonFile(personaMemoryPath(personaName), fallback);
  return {
    version: current?.version || "0.2",
    persona: current?.persona || personaName,
    updatedAt: current?.updatedAt || "",
    observations: Array.isArray(current?.observations) ? current.observations : [],
    principles: Array.isArray(current?.principles) && current.principles.length > 0
      ? current.principles
      : seededPrinciples,
  };
}

function writePersonaMemoryDocument(personaName, document) {
  writeFile(
    personaMemoryPath(personaName),
    `${JSON.stringify({
      version: "0.2",
      persona: personaName,
      updatedAt: new Date().toISOString(),
      observations: Array.isArray(document?.observations) ? document.observations : [],
      principles: sanitizePersonaPrinciples(Array.isArray(document?.principles) ? document.principles : seedPersonaPrinciples(personaName)),
    }, null, 2)}\n`
  );
}

function compactMemorySummary(summary) {
  return String(summary || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 320);
}

function extractRepairTarget(summary) {
  const match = String(summary || "").match(/repair target:\s*(.+)$/i);
  return match ? match[1].trim() : "";
}

function memoryOutcomeRank(outcome) {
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

function memoryWeightedScoreValue(value) {
  const parsed = Number.parseFloat(String(value || ""));
  return Number.isFinite(parsed) ? parsed : -1;
}

function shouldReplacePersonaObservation(existingItem, nextItem) {
  if (!existingItem) return true;
  const existingRank = memoryOutcomeRank(existingItem.outcome);
  const nextRank = memoryOutcomeRank(nextItem.outcome);
  if (nextRank !== existingRank) {
    return nextRank > existingRank;
  }
  const existingWeighted = memoryWeightedScoreValue(existingItem.sageWeightedTotal);
  const nextWeighted = memoryWeightedScoreValue(nextItem.sageWeightedTotal);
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
    if (shouldReplacePersonaObservation(list[index], nextItem)) {
      list[index] = nextItem;
    }
  } else {
    list.push(nextItem);
  }
  return list;
}

function mergePrincipleByKey(items, nextItem) {
  const list = Array.isArray(items) ? [...items] : [];
  const index = list.findIndex((item) => item && (
    item.key === nextItem.key
    || (
      item.source === nextItem.source
      && item.evidenceCaseId
      && nextItem.evidenceCaseId
      && item.evidenceCaseId === nextItem.evidenceCaseId
    )
  ));
  if (index >= 0) {
    list[index] = {
      ...list[index],
      ...nextItem,
      updatedAt: nextItem.updatedAt || new Date().toISOString(),
    };
  } else {
    list.push(nextItem);
  }
  const core = list.filter((item) => item?.source === "persona-definition");
  const learned = list
    .filter((item) => item?.source !== "persona-definition")
    .sort((left, right) => String(right?.updatedAt || "").localeCompare(String(left?.updatedAt || "")))
    .filter((item, index, all) => {
      if (!item?.evidenceCaseId) {
        return true;
      }
      return all.findIndex((candidate) => candidate?.source === item.source && candidate?.evidenceCaseId === item.evidenceCaseId) === index;
    })
    .slice(0, 5);
  return [...core, ...learned];
}

function normalizePrincipleClause(text) {
  return String(text || "")
    .replace(/`[^`]+`/g, "")
    .replace(/\.heron\/[^\s]+/g, "")
    .replace(/\{[^}]+\}/g, "the documented shape")
    .replace(/\[[^\]]+\]/g, "")
    .replace(/^a good winner should\s+/i, "")
    .replace(/^this task (rewards|tests|checks|lets)\s+/i, "")
    .replace(/^this is\s+/i, "")
    .replace(/^implement\s+/i, "")
    .replace(/^build\s+/i, "")
    .replace(/^use\s+/i, "")
    .replace(/^deliver\s+/i, "")
    .replace(/^produce\s+/i, "")
    .replace(/^make\s+/i, "")
    .replace(/^stay\s+/i, "")
    .replace(/^keep\s+/i, "")
    .replace(/\bthe documented shape\b\s+\bthe documented shape\b/gi, "the documented shape")
    .replace(/\bshape\b\s+\bshape\b/gi, "shape")
    .replace(/\s+/g, " ")
    .replace(/^[A-Z][^:]*:\s*/, "")
    .trim()
    .replace(/\.$/, "")
    .slice(0, 110);
}

function lowerFirst(value) {
  return value ? value.charAt(0).toLowerCase() + value.slice(1) : value;
}

function distilledPrincipleFromObservation(personaName, observation) {
  const personaEntry = findPersonaEntry(personaName);
  const focus = normalizePrincipleClause(personaEntry?.focus || "");
  if (!focus) {
    return null;
  }
  let clause = "";
  let kind = "";
  if (observation.outcome === "pass" && Number(observation.sageWeightedTotal || 0) >= 95) {
    clause = normalizePrincipleClause(observation.why || observation.expectedMove || observation.summary);
    kind = "pass";
  } else if ((observation.outcome === "hidden_fail" || observation.outcome === "visible_fail") && observation.repairTarget) {
    clause = normalizePrincipleClause(observation.repairTarget);
    kind = "repair";
  } else if (observation.outcome === "timeout" || observation.outcome === "error") {
    clause = "keep the path direct and verification-friendly under time pressure";
    kind = "reliability";
  }
  if (!clause) {
    return null;
  }
  const principle = kind === "repair"
    ? `${focus}: guard against ${lowerFirst(clause)}.`
    : /^be\s+/i.test(clause)
      ? `${focus}: ${lowerFirst(clause)}.`
      : `${focus}: prefer ${lowerFirst(clause)}.`;
  const normalizedPrinciple = principle.replace(/: prefer be /i, ": be ");
  return {
    key: slugify(`${kind}-${observation.caseId}`),
    principle: normalizedPrinciple.slice(0, 220),
    source: "sage-distilled",
    confidence: observation.outcome === "pass" ? "high" : "medium",
    evidenceCaseId: observation.caseId,
    updatedAt: new Date().toISOString(),
  };
}

function relevantPersonaPrinciples(personaName, limit = 3) {
  const memory = readPersonaMemoryDocument(personaName);
  return (Array.isArray(memory.principles) ? memory.principles : [])
    .filter((item) => item && item.principle)
    .sort((left, right) => {
      const leftDef = left.source === "persona-definition" ? 1 : 0;
      const rightDef = right.source === "persona-definition" ? 1 : 0;
      if (leftDef !== rightDef) {
        return rightDef - leftDef;
      }
      return String(right.updatedAt || "").localeCompare(String(left.updatedAt || ""));
    })
    .slice(0, limit);
}

function formatPersonaPrincipleBullets(principles) {
  return principles.map((item) => {
    const suffix = item.source === "persona-definition"
      ? "core"
      : item.confidence
        ? item.confidence
        : "learned";
    return `- ${item.principle} (${suffix})`;
  });
}

function sanitizePersonaPrinciples(principles) {
  const core = [];
  const learned = [];
  for (const item of Array.isArray(principles) ? principles : []) {
    if (!item?.principle) {
      continue;
    }
    if (item.source === "persona-definition") {
      if (!core.find((entry) => entry.key === item.key)) {
        core.push(item);
      }
      continue;
    }
    const duplicateIndex = learned.findIndex((entry) =>
      (entry.evidenceCaseId && item.evidenceCaseId && entry.evidenceCaseId === item.evidenceCaseId)
      || entry.principle === item.principle
    );
    if (duplicateIndex >= 0) {
      if (String(item.updatedAt || "").localeCompare(String(learned[duplicateIndex].updatedAt || "")) > 0) {
        learned[duplicateIndex] = item;
      }
    } else {
      learned.push(item);
    }
  }
  learned.sort((left, right) => String(right.updatedAt || "").localeCompare(String(left.updatedAt || "")));
  return [...core, ...learned.slice(0, 5)];
}

function taskReferenceForPacket(taskPacket, sprintSlug) {
  return String(
    taskPacket?.task
    || taskPacket?.task_path
    || taskPacket?.source_task
    || taskPacket?.target_file
    || taskPacket?.id
    || sprintSlug
  ).trim();
}

function normalizeSwarmMemoryOutcome(candidateOrFailure) {
  const reviewStatus = String(candidateOrFailure?.review?.status || candidateOrFailure?.sageStatus || "").trim();
  const summary = [
    candidateOrFailure?.review?.summary,
    candidateOrFailure?.summary,
    candidateOrFailure?.message,
  ].filter(Boolean).join(" | ");
  if (reviewStatus === "pass") return "pass";
  if (/timed out|never created a session file|stalled without completing/i.test(summary)) return "timeout";
  if (reviewStatus === "error" || /connection error|environment error|syntax error/i.test(summary)) return "error";
  if (reviewStatus === "fail" && /todo still present|verification|test\.cjs|contract/i.test(summary)) return "visible_fail";
  if (reviewStatus === "fail") return "hidden_fail";
  return "unknown";
}

function writeSwarmPersonaMemory(taskPacket, sprintSlug, sessionMode, phaseLogs, sourceReportPath = "") {
  const taskRef = taskReferenceForPacket(taskPacket, sprintSlug);
  const targetFile = String(taskPacket?.target_file || "").trim();
  const expectedMove = String(taskPacket?.expected_move || taskPacket?.goal || "").trim();
  const why = String(taskPacket?.why || taskPacket?.notes || taskPacket?.goal || "").trim();
  const taskHints = Array.isArray(taskPacket?.task_hints) ? taskPacket.task_hints.slice(0, 4) : [];
  const avoidPatterns = Array.isArray(taskPacket?.avoid_patterns) ? taskPacket.avoid_patterns.slice(0, 4) : [];
  const sourceReport = sourceReportPath ? path.relative(rootDir, sourceReportPath) : "";

  for (const phaseLog of Array.isArray(phaseLogs) ? phaseLogs : []) {
    for (const candidate of Array.isArray(phaseLog.successes) ? phaseLog.successes : []) {
      const personaName = String(candidate?.personaName || "").trim();
      if (!personaName) {
        continue;
      }
      const filePath = personaMemoryPath(personaName);
      const current = readPersonaMemoryDocument(personaName);
      const nextObservation = {
        caseId: sprintSlug,
        section: phaseLog.phaseName || sessionMode,
        task: taskRef,
        targetFile,
        outcome: normalizeSwarmMemoryOutcome(candidate),
        verificationPassed: candidate?.review?.status === "pass",
        sageStatus: candidate?.review?.status || "unknown",
        sageWeightedTotal: candidate?.review?.weightedTotal || "",
        durationMs: Number(candidate?.durationMs || 0),
        repairTarget: extractRepairTarget(candidate?.review?.summary || candidate?.summary || ""),
        summary: compactMemorySummary(candidate?.review?.summary || candidate?.summary || ""),
        expectedMove,
        why,
        taskHints,
        avoidPatterns,
        sourceReport,
        updatedAt: new Date().toISOString(),
      };
      const observations = mergeObservationByKey(Array.isArray(current.observations) ? current.observations : [], "caseId", nextObservation);
      const nextPrinciple = distilledPrincipleFromObservation(personaName, nextObservation);
      const principles = nextPrinciple
        ? mergePrincipleByKey(current.principles, nextPrinciple)
        : current.principles;
      writePersonaMemoryDocument(personaName, { observations, principles });
    }

    for (const failure of Array.isArray(phaseLog.failures) ? phaseLog.failures : []) {
      const personaName = String(failure?.personaName || "").trim();
      if (!personaName) {
        continue;
      }
      const current = readPersonaMemoryDocument(personaName);
      const nextObservation = {
        caseId: sprintSlug,
        section: phaseLog.phaseName || sessionMode,
        task: taskRef,
        targetFile,
        outcome: normalizeSwarmMemoryOutcome(failure),
        verificationPassed: false,
        sageStatus: "error",
        sageWeightedTotal: "0",
        durationMs: 0,
        repairTarget: extractRepairTarget(failure?.message || ""),
        summary: compactMemorySummary(failure?.message || ""),
        expectedMove,
        why,
        taskHints,
        avoidPatterns,
        sourceReport,
        updatedAt: new Date().toISOString(),
      };
      const observations = mergeObservationByKey(Array.isArray(current.observations) ? current.observations : [], "caseId", nextObservation);
      const nextPrinciple = distilledPrincipleFromObservation(personaName, nextObservation);
      const principles = nextPrinciple
        ? mergePrincipleByKey(current.principles, nextPrinciple)
        : current.principles;
      writePersonaMemoryDocument(personaName, { observations, principles });
    }
  }
}

function getPersonaBehaviorCatalog() {
  return readJsonFile(personaBehaviorCatalogPath, { version: "0", personas: [] });
}

function getPersonaBehaviorProfile(personaName) {
  const catalog = getPersonaBehaviorCatalog();
  return Array.isArray(catalog?.personas)
    ? catalog.personas.find((entry) => entry?.persona === personaName) || null
    : null;
}

function inferPersonaExecutionMode(sprintContent, sprintSlug, explicitPhaseName = "") {
  if (explicitPhaseName === "mvp" || explicitPhaseName === "polish") {
    return explicitPhaseName;
  }
  const notes = listSectionValues(sprintContent, "notes");
  if (
    notes.some((note) => /^Polish phase:/i.test(note) || /^Polish persona:/i.test(note) || /^Required polish:/i.test(note))
    || /\bpolish\b/i.test(sprintSlug)
    || /^Polish\b/i.test(topLevelValue(sprintContent, "title") || "")
  ) {
    return "polish";
  }
  return "mvp";
}

function compactBenchmarkModeRules(section) {
  if (section === "polish") {
    return [
      "- Preserve a passing incumbent by default.",
      "- Make the smallest change that captures the persona's strength.",
      "- Do not broaden accepted behavior unless the task explicitly requires it.",
      "- A strong polish move is narrow, justified, and low-churn.",
    ];
  }
  return [
    "- Produce the strongest first working solution in the persona's style.",
    "- Use the persona's strengths only where they help first-pass quality.",
    "- Keep the implementation direct and verifiable.",
  ];
}

function benchmarkPackPathForPersona(personaName) {
  const slug = slugify(String(personaName || "").replace(/^the[-\s]+/i, ""));
  return slug ? path.join(benchmarkPacksDir, `${slug}_core.json`) : "";
}

function taskStemFromPath(targetFile = "") {
  const normalized = String(targetFile || "").replace(/\\/g, "/");
  const parts = normalized.split("/").filter(Boolean);
  if (parts.length >= 2) {
    return parts[parts.length - 2];
  }
  return path.basename(normalized, path.extname(normalized));
}

function benchmarkPackEntryForTask(personaName, mode, targetFile) {
  const packPath = benchmarkPackPathForPersona(personaName);
  if (!packPath || !fs.existsSync(packPath)) {
    return null;
  }
  const pack = readJsonFile(packPath, {});
  const entries = Array.isArray(pack?.[mode]) ? pack[mode] : [];
  const taskStem = taskStemFromPath(targetFile);
  return entries.find((entry) => taskStemFromPath(entry?.target_file || entry?.task || "") === taskStem) || null;
}

function promptRoundBudgetLabel(taskPacket) {
  const complexity = String(taskPacket?.complexity || "").toLowerCase();
  if (complexity === "high") {
    return "5m";
  }
  if (complexity === "medium") {
    return "5m";
  }
  return "3m";
}

function benchmarkExamplesForMode(profile, mode) {
  if (!profile || !Array.isArray(profile[mode])) {
    return [];
  }
  return profile[mode].slice(0, 2).map((entry) => {
    const parts = [
      `${entry.id}: ${entry.task_shape}`,
      `expected=${entry.expected_persona_move}`,
      entry.repair_axis ? `axis=${entry.repair_axis}` : "",
      Array.isArray(entry.avoid) && entry.avoid.length > 0 ? `avoid=${entry.avoid.join(", ")}` : "",
    ].filter(Boolean);
    return `- ${parts.join(" | ")}`;
  });
}

function personaModeOverlayLines(personaName, mode) {
  const profile = getPersonaBehaviorProfile(personaName);
  if (!profile) {
    return [];
  }
  const modeTemperature = profile?.temperature?.[mode];
  const modeLabel = mode === "polish" ? "Polish Overlay" : "MVP Overlay";
  const modeRules = mode === "polish"
    ? [
        "Preserve a passing incumbent by default.",
        "Make the smallest change that captures this persona's strength.",
        "Do not rewrite the file to express personality if the repair target is narrow.",
        "A strong polish move is philosophy-specific and low-churn.",
      ]
    : [
        "Search for the strongest first working solution in this persona's style.",
        "Use this persona's strengths when they improve first-pass quality, not as decoration.",
        "Avoid introducing structure this persona cannot justify through correctness or leverage.",
        "A strong MVP move is both distinctive and immediately verifiable.",
      ];
  const lines = [
    "## Mode Overlay",
    `- Mode: ${mode}`,
    ...(modeTemperature !== undefined ? [`- Suggested persona temperature: ${modeTemperature}`] : []),
    ...(Array.isArray(profile.strengths) && profile.strengths.length > 0
      ? [`- Strengths to lean on: ${profile.strengths.join(", ")}`]
      : []),
    ...(Array.isArray(profile.allowed_moves) && profile.allowed_moves.length > 0
      ? [`- Allowed moves: ${profile.allowed_moves.join(", ")}`]
      : []),
    ...(Array.isArray(profile.overreach_risks) && profile.overreach_risks.length > 0
      ? [`- Overreach risks: ${profile.overreach_risks.join(", ")}`]
      : []),
    "",
    `## ${modeLabel}`,
    ...modeRules.map((line) => `- ${line}`),
    ...(benchmarkExamplesForMode(profile, mode).length > 0
      ? ["", "## Behavioral Examples", ...benchmarkExamplesForMode(profile, mode)]
      : []),
  ];
  return lines;
}

function resolvePersonaModeTemperature(personaName, mode, fallbackTemperature) {
  const profile = getPersonaBehaviorProfile(personaName);
  const modeTemperature = profile?.temperature?.[mode];
  if (modeTemperature !== undefined && modeTemperature !== null && modeTemperature !== "") {
    return String(modeTemperature);
  }
  return fallbackTemperature;
}

function modelsJsonApiKey(model) {
  if (model.credentials?.type === "env" && model.credentials.envVar) {
    return `env:${model.credentials.envVar}`;
  }
  if (model.credentials?.type === "literal" && model.credentials.envVar) {
    return `env:${model.credentials.envVar}`;
  }
  if (model.credentials?.type === "literal" && model.credentials.value) {
    return model.credentials.value;
  }
  return "";
}

function buildChildEnvForModel(model) {
  const childEnv = { ...process.env };
  if (model.credentials?.type === "literal" && model.credentials.envVar && model.credentials.value) {
    childEnv[model.credentials.envVar] = model.credentials.value;
  }
  return childEnv;
}

function decodeJwtPayload(token) {
  const parts = String(token || "").split(".");
  if (parts.length < 2 || !parts[1]) {
    return null;
  }
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    return JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
  } catch {
    return null;
  }
}

function oauthExpiryFromAccessToken(token) {
  const payload = decodeJwtPayload(token);
  const exp = Number.parseInt(String(payload?.exp ?? ""), 10);
  if (!Number.isFinite(exp) || exp <= 0) {
    return Date.now() + 30 * 60 * 1000;
  }
  return exp * 1000;
}

function ensurePiRoleAgentDir(role) {
  const roleSlug = slugify(role || "role");
  const agentDir = path.join(piRuntimeDir, roleSlug);
  fs.mkdirSync(agentDir, { recursive: true });
  return agentDir;
}

function writePiRoleAuth(agentDir, runtime) {
  if (!runtime.authMaterialization) {
    return "";
  }
  const authPath = path.join(agentDir, "auth.json");
  writeFile(authPath, `${JSON.stringify(runtime.authMaterialization, null, 2)}\n`);
  return authPath;
}

function writePiRoleModels(agentDir) {
  const targetPath = path.join(agentDir, "models.json");
  const source = fs.existsSync(piModelsConfigPath)
    ? readJsonFile(piModelsConfigPath, { providers: {} })
    : { providers: {} };
  if (!source.providers || typeof source.providers !== "object" || Array.isArray(source.providers)) {
    source.providers = {};
  }
  for (const providerConfig of Object.values(source.providers)) {
    if (!providerConfig || typeof providerConfig !== "object") {
      continue;
    }
    if ((providerConfig.api === "openai-completions" || providerConfig.api === "openai-responses")
      && !providerConfig.apiKey) {
      providerConfig.apiKey = "dummy";
    }
    if (providerConfig.api === "openai-completions") {
      providerConfig.authHeader = true;
      providerConfig.compat = {
        thinkingFormat: "qwen-chat-template",
        supportsDeveloperRole: false,
        supportsReasoningEffort: false,
        ...(providerConfig.compat || {}),
        supportsTools: true,
      };
    }
  }
  writeFile(targetPath, `${JSON.stringify(source, null, 2)}\n`);
  return targetPath;
}

function ensurePiProviderOverride(modelAlias) {
  const model = getModelByAlias(modelAlias);
  const providerId = `heron-${slugify(modelAlias)}`;
  const modelsJson = readJsonFile(piModelsConfigPath, { providers: {} });
  if (!modelsJson.providers || typeof modelsJson.providers !== "object" || Array.isArray(modelsJson.providers)) {
    modelsJson.providers = {};
  }

  const maxContextTokens = Number.parseInt(String(model.capabilities?.maxContextTokens || ""), 10);
  const recommendedContextTokens = Number.parseInt(String(model.capabilities?.recommendedContextTokens || ""), 10);
  const safeMaxTokens = Number.isFinite(recommendedContextTokens) && recommendedContextTokens > 0
    ? Math.max(512, Math.min(2048, Math.floor(recommendedContextTokens / 4)))
    : Number.isFinite(maxContextTokens) && maxContextTokens > 0
      ? Math.max(512, Math.min(2048, Math.floor(maxContextTokens / 6)))
      : 2048;

  const providerConfig = {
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
        contextWindow: Number.isFinite(maxContextTokens) && maxContextTokens > 0 ? maxContextTokens : 16384,
        maxTokens: safeMaxTokens,
      },
    ],
  };

  modelsJson.providers[providerId] = providerConfig;
  writeFile(piModelsConfigPath, `${JSON.stringify(modelsJson, null, 2)}\n`);
  return {
    provider: providerId,
    model: model.model,
    baseUrl: model.location || "",
    providerMode: "project-models-json",
    modelsJsonPath: piModelsConfigPath,
  };
}

function refreshWorkspacePiModels(workspaceDir) {
  const rootModels = fs.existsSync(piModelsConfigPath)
    ? readFile(piModelsConfigPath)
    : JSON.stringify({ providers: {} }, null, 2);
  const workspacePiModels = path.join(workspaceDir, ".pi", "models.json");
  const workspaceProjectAuthModels = path.join(workspaceDir, ".heron", "runtime", "pi", "project-auth", "models.json");
  writeFile(workspacePiModels, rootModels.endsWith("\n") ? rootModels : `${rootModels}\n`);
  writeFile(workspaceProjectAuthModels, rootModels.endsWith("\n") ? rootModels : `${rootModels}\n`);
}

function resolveManagerRuntime(modelAlias) {
  const model = getModelByAlias(modelAlias);
  const auth = resolveFlagshipAuth();
  if (auth.authMode !== "oauth_token_store") {
    return {
      ...resolvePiRuntime(modelAlias),
      managerAuthMode: auth.authMode,
      authSource: auth.source,
    };
  }

  const accessToken = auth.accessTokenPresent && auth.tokenStorePath
    ? readJsonFile(auth.tokenStorePath, null)?.providers?.[auth.tokenProvider]?.tokens?.access_token || ""
    : "";
  const refreshToken = auth.refreshTokenPresent && auth.tokenStorePath
    ? readJsonFile(auth.tokenStorePath, null)?.providers?.[auth.tokenProvider]?.tokens?.refresh_token || ""
    : "";
  const oauthModel = getAuthValue("oauth_model") || "gpt-5.4";

  return {
    provider: "openai-codex",
    model: oauthModel,
    baseUrl: "",
    providerMode: "pi-oauth-agent-dir",
    modelsJsonPath: "",
    modelConfig: model,
    managerAuthMode: auth.authMode,
    authSource: auth.source,
    authMaterialization: {
      "openai-codex": {
        type: "oauth",
        access_token: accessToken,
        refresh_token: refreshToken,
        expires: oauthExpiryFromAccessToken(accessToken),
        token_url: "https://auth.openai.com/oauth/token",
        client_id: "app_EMoamEEZ73f0CkXaXp7hrann",
      },
    },
  };
}

function resolvePiRuntime(modelAlias, role = "") {
  const harness = getRoleHarness(role);
  if (role === "manager") {
    return { ...resolveManagerRuntime(modelAlias), harness };
  }
  const model = getModelByAlias(modelAlias);
  if (model.provider === "openai-compatible") {
    return {
      ...ensurePiProviderOverride(modelAlias),
      modelConfig: model,
      harness,
    };
  }

  return {
    provider: model.provider,
    model: model.model,
    baseUrl: model.location || "",
    providerMode: "direct-cli",
    modelsJsonPath: "",
    modelConfig: model,
    harness,
  };
}

function piCliProviderForRuntime(runtime) {
  return runtime.provider;
}

function buildPiCliEnv(runtime, baseEnv = {}) {
  const env = { ...baseEnv };
  const harness = runtime.harness || "pi";
  if (harness.includes("claw")) {
    if (runtime.modelConfig?.provider === "openai-compatible" || runtime.modelConfig?.provider === "openai") {
      // For claw, we use ANTHROPIC_BASE_URL as an override for local OpenAI-compatible endpoints
      // Note: This requires claw to be patched or compatible with the message structure
      // We strip /v1 because claw appends it
      env.ANTHROPIC_BASE_URL = (runtime.baseUrl || "http://localhost:8000").replace(/\/v1\/?$/, "");
      env.ANTHROPIC_API_KEY = "dummy-heron-manager";
    }
  }
  return env;
}

function effectivePiBotThinking(runtime, configuredThinking) {
  const requested = configuredThinking || "medium";
  if (runtime?.modelConfig?.provider === "openai-compatible"
    && /^Qwen\/Qwen3\.5-/i.test(runtime?.model || runtime?.modelConfig?.model || "")) {
    return "off";
  }
  return requested;
}

async function runPiCliPrompt({
  promptContent,
  runtime,
  childEnv,
  thinking,
  temperature,
  maxTokens = 360,
  sessionDir,
  cwd = process.cwd(),
  tools = "",
  disableTools = false,
  preferDirectOpenAICompatible = false,
}) {
  fs.mkdirSync(sessionDir, { recursive: true });
  const finalPromptContent = runtime?.modelConfig?.provider === "openai-compatible"
    && /^Qwen\/Qwen3\.5-/i.test(runtime?.model || runtime?.modelConfig?.model || "")
    && !String(promptContent).startsWith("<think></think>")
    ? `<think></think>\n\n${promptContent}`
    : promptContent;

  if (
    preferDirectOpenAICompatible
    && runtime?.modelConfig?.provider === "openai-compatible"
    && runtime?.baseUrl
  ) {
    return runDirectOpenAICompatiblePrompt({
      promptContent: finalPromptContent,
      runtime,
      sessionDir,
      temperature,
      thinking,
      maxTokens,
    });
  }

  const beforeSession = newestSessionFile(sessionDir);
  const targetPromptFingerprint = promptFingerprint(finalPromptContent);

  const harness = runtime.harness || "pi";
  const isClaw = harness.includes("claw");

  let command = harness;
  let args = [];

  if (isClaw) {
    args = [
      "--model",
      runtime.model,
      "--output-format",
      "text",
      "--dangerously-skip-permissions",
    ];
    if (tools) {
      args.push("--allowedTools", tools);
    }
    args.push("prompt", finalPromptContent);
  } else {
    args = [
      "--mode",
      "text",
      "--session-dir",
      sessionDir,
      "--provider",
      piCliProviderForRuntime(runtime),
      "--model",
      runtime.model,
      "--thinking",
      thinking,
    ];
    if (disableTools) {
      args.push("--no-tools");
    } else if (tools) {
      args.push("--tools", tools);
    }
    args.push("--print", finalPromptContent);
  }

  const child = spawn(command, args, {
    cwd,
    env: buildPiCliEnv(runtime, childEnv),
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stdout = "";
  let stderr = "";
  let exitCode = null;
  let spawnError = null;
  let progressFailure = "";
  child.stdout.on("data", (chunk) => {
    stdout += chunk.toString();
    lastProgressAt = Date.now();
  });
  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
    lastProgressAt = Date.now();
  });
  child.on("error", (error) => {
    spawnError = error;
  });
  child.on("close", (code) => {
    exitCode = code;
  });

  let completed = null;
  const startedAt = Date.now();
  let lastProgressAt = startedAt;
  let latestSessionPath = "";
  let latestSessionMtime = 0;
  let sawMatchingSession = false;
  let sawAnyNewSession = false;
  const salvageIdleMs = 15000;
  const noSessionIdleMs = 30000;
  const noProgressIdleMs = 45000;
  while (Date.now() - startedAt < 180000) {
    if (isClaw) {
      if (exitCode === 0) {
        // For claw, we synthesize a completed object from the stdout
        const sessionPath = syntheticSessionPath(sessionDir);
        const timestamp = new Date().toISOString();
        // Strip ANSI escape codes
        const cleanStdout = stdout.replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, "");
        const sessionEntry = JSON.stringify({
          type: "message",
          role: "assistant",
          content: [{ type: "text", text: cleanStdout.trim() }],
          model: runtime.model,
          timestamp,
        });
        fs.writeFileSync(sessionPath, sessionEntry + "\n");

        completed = {
          complete: true,
          success: true,
          message: cleanStdout.trim(),
          sessionPath,
          stdout,
          stderr,
        };
        break;
      }
    } else {
      const current = newestSessionFile(sessionDir);
      if (current && current !== beforeSession && fs.existsSync(current)) {
        sawAnyNewSession = true;
        const mtimeMs = fs.statSync(current).mtimeMs;
        if (current !== latestSessionPath || mtimeMs > latestSessionMtime) {
          latestSessionPath = current;
          latestSessionMtime = mtimeMs;
          lastProgressAt = Date.now();
        }
      }
      if (
        current
        && current !== beforeSession
        && sessionPromptFingerprint(current) === targetPromptFingerprint
      ) {
        sawMatchingSession = true;
        const state = sessionCompletionState(current);
        if (state.complete) {
          completed = { sessionPath: current, ...state };
          break;
        }
        if (state.canSalvage) {
          const mtimeMs = fs.statSync(current).mtimeMs;
          if (Date.now() - mtimeMs >= salvageIdleMs) {
            completed = {
              sessionPath: current,
              ...state,
              complete: true,
              success: true,
              stopReason: "stalled_tool_result",
            };
            break;
          }
        }
      }
    }
    if (!completed && exitCode === 0 && latestSessionPath) {
      const state = sessionCompletionState(latestSessionPath);
      if (state.complete || state.canSalvage) {
        completed = {
          sessionPath: latestSessionPath,
          ...state,
          complete: true,
          success: state.success || state.canSalvage,
          stopReason: state.stopReason || (state.canSalvage ? "stalled_tool_result" : "session_created_exit"),
        };
        break;
      }
      progressFailure = `pi CLI exited before completing session output in ${sessionDir}`;
      break;
    }
    if (!completed && exitCode === 0 && !sawMatchingSession) {
      progressFailure = `pi CLI exited without creating a matching session in ${sessionDir}`;
      break;
    }
    if (!completed && Date.now() - lastProgressAt >= (latestSessionPath ? noProgressIdleMs : noSessionIdleMs)) {
      progressFailure = latestSessionPath
        ? `pi CLI stalled without completing session output in ${sessionDir}`
        : `pi CLI never created a session file in ${sessionDir}`;
      break;
    }
    if (exitCode !== null && exitCode !== 0) {
      break;
    }
    if (spawnError) {
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  if (child.exitCode === null && child.pid) {
    child.kill(completed ? "SIGKILL" : "SIGTERM");
    await new Promise((resolve) => setTimeout(resolve, completed ? 50 : 500));
    if (child.exitCode === null) {
      child.kill("SIGKILL");
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
  child.stdout.destroy();
  child.stderr.destroy();
  child.removeAllListeners();

  if (!completed) {
    if (spawnError) {
      throw new Error(`pi CLI spawn failed: ${spawnError.message}\nstdout:\n${stdout}\nstderr:\n${stderr}`);
    }
    if (exitCode !== null && exitCode !== 0) {
      throw new Error(`pi CLI run failed before creating a completed session\nstdout:\n${stdout}\nstderr:\n${stderr}`);
    }
    if (progressFailure) {
      throw new Error(`${progressFailure}\nstdout:\n${stdout}\nstderr:\n${stderr}`);
    }
    throw new Error(`Timed out waiting for a completed pi session in ${sessionDir}\nstdout:\n${stdout}\nstderr:\n${stderr}`);
  }

  if (exitCode !== null && exitCode !== 0) {
    throw new Error(`pi CLI run failed with exit code ${exitCode}\n${stderr}`);
  }

  if (!completed.success) {
    throw new Error(
      `pi session completed with an error\nstop_reason=${completed.stopReason || "unknown"}\nerror=${completed.errorMessage || "unknown"}\nstdout:\n${stdout}\nstderr:\n${stderr}`
    );
  }

  return {
    sessionPath: completed.sessionPath,
    stdout,
    stderr,
    createdNewSession: beforeSession !== completed.sessionPath,
  };
}

function syntheticSessionPath(sessionDir) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  return path.join(sessionDir, `${timestamp}_${crypto.randomUUID()}.jsonl`);
}

function promptFingerprint(promptContent) {
  return crypto.createHash("sha1").update(String(promptContent || "")).digest("hex");
}

function sessionPromptFingerprint(sessionPath) {
  if (!sessionPath || !fs.existsSync(sessionPath)) {
    return "";
  }
  const lines = readFile(sessionPath).split("\n").filter(Boolean);
  for (const line of lines) {
    try {
      const entry = JSON.parse(line);
      if (entry?.type === "message" && entry?.message?.role === "user") {
        const content = entry.message.content?.[0]?.text || "";
        return promptFingerprint(content);
      }
    } catch {
      continue;
    }
  }
  return "";
}

function writeSyntheticSession(sessionPath, { cwd, provider, model, promptContent, assistantContent, usage, stopReason, errorMessage }) {
  const baseTimestamp = new Date().toISOString();
  const sessionId = crypto.randomUUID();
  const lines = [
    JSON.stringify({
      type: "session",
      version: 3,
      id: sessionId,
      timestamp: baseTimestamp,
      cwd,
    }),
    JSON.stringify({
      type: "model_change",
      id: crypto.randomUUID().slice(0, 8),
      parentId: null,
      timestamp: baseTimestamp,
      provider,
      modelId: model,
    }),
    JSON.stringify({
      type: "message",
      id: crypto.randomUUID().slice(0, 8),
      parentId: null,
      timestamp: baseTimestamp,
      message: {
        role: "user",
        content: [{ type: "text", text: promptContent }],
        timestamp: Date.now(),
      },
    }),
    JSON.stringify({
      type: "message",
      id: crypto.randomUUID().slice(0, 8),
      parentId: null,
      timestamp: new Date().toISOString(),
      message: {
        role: "assistant",
        content: assistantContent
          ? [{ type: "text", text: assistantContent }]
          : [],
        api: "openai-completions",
        provider,
        model,
        usage: usage || {
          input: 0,
          output: 0,
          cacheRead: 0,
          cacheWrite: 0,
          totalTokens: 0,
          cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
        },
        stopReason: stopReason || "endTurn",
        timestamp: Date.now(),
        ...(errorMessage ? { errorMessage } : {}),
      },
    }),
  ];
  writeFile(sessionPath, `${lines.join("\n")}\n`);
}

async function runDirectOpenAICompatiblePrompt({
  promptContent,
  runtime,
  sessionDir,
  temperature,
  thinking,
  maxTokens = 360,
  cwd = process.cwd(),
}) {
  const sessionPath = syntheticSessionPath(sessionDir);
  const body = {
    model: runtime.model,
    messages: [{ role: "user", content: promptContent }],
    stream: false,
    max_tokens: maxTokens,
    temperature: Number.isFinite(Number.parseFloat(String(temperature || "")))
      ? Number.parseFloat(String(temperature))
      : 0.2,
    presence_penalty: /^Qwen\/Qwen3\.5-/i.test(runtime.model || runtime.modelConfig?.model || "") ? 1.5 : 0,
    chat_template_kwargs: {
      enable_thinking: thinking === "off" ? false : undefined,
    },
  };
  if (body.chat_template_kwargs.enable_thinking === undefined) {
    delete body.chat_template_kwargs;
  }

  const baseUrl = runtime.baseUrl.replace(/\/$/, "");
  const endpoint = /\/v1$/i.test(baseUrl)
    ? `${baseUrl}/chat/completions`
    : `${baseUrl}/v1/chat/completions`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer dummy",
    },
    body: JSON.stringify(body),
  }).catch((error) => {
    throw new Error(`Direct local model request failed: ${error.message}`);
  });

  const payloadText = await response.text();
  let payload = null;
  try {
    payload = payloadText ? JSON.parse(payloadText) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorMessage = payload?.error?.message || payload?.message || payloadText || `HTTP ${response.status}`;
    writeSyntheticSession(sessionPath, {
      cwd,
      provider: runtime.provider,
      model: runtime.model,
      promptContent,
      assistantContent: "",
      usage: null,
      stopReason: "error",
      errorMessage,
    });
    throw new Error(`Direct local model request failed: ${errorMessage}`);
  }

  const assistantContent = payload?.choices?.[0]?.message?.content || "";
  const usage = {
    input: payload?.usage?.prompt_tokens || 0,
    output: payload?.usage?.completion_tokens || 0,
    cacheRead: 0,
    cacheWrite: 0,
    totalTokens: payload?.usage?.total_tokens || ((payload?.usage?.prompt_tokens || 0) + (payload?.usage?.completion_tokens || 0)),
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
  };
  writeSyntheticSession(sessionPath, {
    cwd,
    provider: runtime.provider,
    model: runtime.model,
    promptContent,
    assistantContent,
    usage,
    stopReason: payload?.choices?.[0]?.finish_reason === "length" ? "maxTokens" : "endTurn",
  });

  return {
    sessionPath,
    stdout: "",
    stderr: "",
    createdNewSession: true,
  };
}

function printResolvedRuntime(role) {
  const modelAlias = getRoleModelAlias(role);
  if (!modelAlias) {
    throw new Error(`No model alias configured for role: ${role}`);
  }
  const runtime = resolvePiRuntime(modelAlias, role);
  const context = resolveRoleContext(role);
  const thinking = getRoleThinkingSetting(role) || "medium";
  const temperature = getRoleTemperatureSetting(role) || "";
  console.log(`role: ${role}`);
  console.log(`alias: ${modelAlias}`);
  console.log(`registry_provider: ${runtime.modelConfig.provider}`);
  console.log(`registry_model: ${runtime.modelConfig.model}`);
  console.log(`runtime_provider: ${runtime.provider}`);
  console.log(`runtime_model: ${runtime.model}`);
  console.log(`location: ${runtime.modelConfig.location || ""}`);
  console.log(`credential_source: ${runtime.authSource || runtimeCredentialSource(runtime.modelConfig)}`);
  console.log(`thinking: ${thinking}`);
  console.log(`temperature: ${temperature}`);
  console.log(`context_setting: ${context.setting}`);
  console.log(`context_requested: ${context.requested}`);
  console.log(`context_effective: ${context.effective}`);
  console.log(`context_pressure: ${context.pressure}`);
  console.log(`context_anxiety: ${context.anxiety ? "yes" : "no"}`);
  console.log(`runtime_mode: ${runtime.providerMode}`);
  if (runtime.authSource) {
    console.log(`auth_source: ${runtime.authSource}`);
  }
  if (runtime.managerAuthMode) {
    console.log(`manager_auth_mode: ${runtime.managerAuthMode}`);
  }
  if (runtime.modelsJsonPath) {
    console.log(`models_json: ${path.relative(process.cwd(), runtime.modelsJsonPath)}`);
  }
  if (runtime.baseUrl) {
    console.log(`base_url: ${runtime.baseUrl}`);
  }
}

function reviewEnvPrefix(role) {
  return role === "critic" ? "HERON_CRITIC" : "HERON_SAGE";
}

function reviewRoleLabel(role) {
  return role === "critic" ? "Critic" : "Sage";
}

function runReviewRuntime(role) {
  const modelAlias = getRoleModelAlias(role);
  if (!modelAlias) {
    throw new Error(`No model alias configured for ${role}`);
  }

  const runtime = resolvePiRuntime(modelAlias);
  const context = resolveRoleContext(role);
  const thinking = getRoleThinkingSetting(role) || "medium";
  const temperature = getRoleTemperatureSetting(role) || "";
  const childEnv = buildChildEnvForModel(runtime.modelConfig);
  const envPrefix = reviewEnvPrefix(role);
  childEnv.HERON_REVIEW_ROLE = role;
  childEnv[`${envPrefix}_MODEL_ALIAS`] = modelAlias;
  childEnv[`${envPrefix}_REGISTRY_PROVIDER`] = runtime.modelConfig.provider;
  childEnv[`${envPrefix}_REGISTRY_MODEL`] = runtime.modelConfig.model;
  childEnv[`${envPrefix}_RUNTIME_PROVIDER`] = runtime.provider;
  childEnv[`${envPrefix}_RUNTIME_MODEL`] = runtime.model;
  childEnv[`${envPrefix}_LOCATION`] = runtime.modelConfig.location || "";
  childEnv[`${envPrefix}_CREDENTIAL_SOURCE`] = runtimeCredentialSource(runtime.modelConfig);
  childEnv[`${envPrefix}_RUNTIME_MODE`] = runtime.providerMode;
  childEnv[`${envPrefix}_CONTEXT_SETTING`] = context.setting;
  childEnv[`${envPrefix}_CONTEXT_REQUESTED`] = String(context.requested);
  childEnv[`${envPrefix}_CONTEXT_EFFECTIVE`] = String(context.effective);
  childEnv[`${envPrefix}_CONTEXT_PRESSURE`] = context.pressure;
  childEnv[`${envPrefix}_CONTEXT_ANXIETY`] = context.anxiety ? "yes" : "no";
  childEnv[`${envPrefix}_THINKING`] = thinking;
  childEnv[`${envPrefix}_TEMPERATURE`] = temperature;
  if (runtime.modelsJsonPath) {
    childEnv[`${envPrefix}_MODELS_JSON`] = runtime.modelsJsonPath;
  }
  if (runtime.baseUrl) {
    childEnv[`${envPrefix}_BASE_URL`] = runtime.baseUrl;
  }

  console.error(`Heron ${reviewRoleLabel(role)} runtime: alias=${modelAlias} provider=${runtime.provider} model=${runtime.model} thinking=${thinking} context=${context.effective}`);
  if (runtime.modelsJsonPath) {
    console.error(`Heron ${reviewRoleLabel(role)} models_json: ${path.relative(process.cwd(), runtime.modelsJsonPath)}`);
  } else if (runtime.baseUrl) {
    console.error(`Heron ${reviewRoleLabel(role)} base_url: ${runtime.baseUrl}`);
  }

  const child = spawn("npm", ["run", "start", "--prefix", "playwright_mcp_server"], {
    cwd: process.cwd(),
    env: childEnv,
    stdio: "inherit",
  });

  child.on("exit", (code, signal) => {
    if (signal) {
      process.kill(process.pid, signal);
      return;
    }
    process.exitCode = code ?? 0;
  });
}

function runSage() {
  runReviewRuntime("sage");
}

function runCritic() {
  runReviewRuntime("critic");
}

function listModels() {
  for (const model of getModels()) {
    const credential = runtimeCredentialSource(model);
    console.log(`${model.alias}\t${model.provider}\t${model.model}\t${credential}`);
  }
}

function showModel(alias) {
  const model = getModels().find((entry) => entry.alias === alias);
  if (!model) {
    throw new Error(`Unknown model alias: ${alias}`);
  }
  console.log(`alias: ${model.alias}`);
  console.log(`provider: ${model.provider}`);
  console.log(`model: ${model.model}`);
  console.log(`location: ${model.location}`);
  console.log(`credentials: ${runtimeCredentialSource(model)}`);
  console.log(`max_context_tokens: ${model.capabilities?.maxContextTokens ?? ""}`);
  console.log(`recommended_context_tokens: ${model.capabilities?.recommendedContextTokens ?? ""}`);
  console.log(`runtime_class: ${model.capabilities?.runtimeClass ?? ""}`);
  console.log(`estimated_vram_gb: ${model.capabilities?.estimatedVramGb ?? ""}`);
  console.log(`notes: ${model.notes ?? ""}`);
}

function roleModels() {
  const content = readFile(heronConfigPath);
  const manager = getRoleModelAlias("manager") || "unset";
  const sage = getRoleModelAlias("sage") || "unset";
  const critic = getRoleModelAlias("critic") || "unset";
  const swarmDefault = getRoleModelAlias("swarm-default") || "unset";
  console.log(`manager\t${manager}`);
  console.log(`sage\t${sage}`);
  console.log(`critic\t${critic}`);
  console.log(`swarm-default\t${swarmDefault}`);
  for (const entry of parseSwarmEntries(content)) {
    console.log(`agent:${entry.name}\t${getRoleModelAlias(`agent:${entry.name}`) || swarmDefault}`);
  }
}

function replaceScopedAlias(content, scopeHeader, key, alias) {
  const lines = content.split("\n");
  let inScope = false;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (/^[a-z_]+:$/.test(trimmed)) {
      inScope = trimmed === `${scopeHeader}:`;
    }
    if (inScope && trimmed.startsWith(`${key}: `)) {
      const indent = line.match(/^\s*/)?.[0] ?? "";
      lines[index] = `${indent}${key}: ${alias}`;
      return `${lines.join("\n").trimEnd()}\n`;
    }
  }
  throw new Error(`Could not find ${key} in ${scopeHeader}`);
}

function replaceAgentAlias(content, agentName, alias) {
  const lines = content.split("\n");
  let currentAgent = "";
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (trimmed.startsWith("- name: ")) {
      currentAgent = trimmed.slice(8);
      continue;
    }
    if (currentAgent === agentName && trimmed.startsWith("model_alias: ")) {
      const indent = line.match(/^\s*/)?.[0] ?? "";
      lines[index] = `${indent}model_alias: ${alias}`;
      return `${lines.join("\n").trimEnd()}\n`;
    }
  }
  throw new Error(`Could not find model_alias for agent ${agentName}`);
}

function setRoleModel(role, alias) {
  if (!role || !alias) {
    throw new Error("set-role-model requires a role and alias");
  }
  ensureModelAliasExists(alias);
  const content = readFile(heronConfigPath);

  let nextContent = content;
  if (role === "manager") {
    nextContent = replaceScopedAlias(content, "manager", "model_alias", alias);
  } else if (role === "sage") {
    nextContent = replaceScopedAlias(content, "sage", "model_alias", alias);
  } else if (role === "critic") {
    nextContent = replaceScopedAlias(content, "critic", "model_alias", alias);
  } else if (role === "swarm-default") {
    nextContent = replaceScopedAlias(content, "swarm_defaults", "model_alias", alias);
  } else if (role.startsWith("agent:")) {
    nextContent = replaceAgentAlias(content, role.slice("agent:".length), alias);
  } else {
    throw new Error("role must be one of: manager, sage, critic, swarm-default, agent:NAME");
  }

  writeFile(heronConfigPath, nextContent);
  console.log(`${role} -> ${alias}`);
}

function replaceAgentContext(content, agentName, value) {
  const lines = content.split("\n");
  let currentAgent = "";
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (trimmed.startsWith("- name: ")) {
      currentAgent = trimmed.slice(8);
      continue;
    }
    if (currentAgent === agentName && trimmed.startsWith("context_tokens: ")) {
      const indent = line.match(/^\s*/)?.[0] ?? "";
      lines[index] = `${indent}context_tokens: ${value}`;
      return `${lines.join("\n").trimEnd()}\n`;
    }
    if (currentAgent === agentName && trimmed.startsWith("model_alias: ")) {
      const indent = line.match(/^\s*/)?.[0] ?? "";
      lines.splice(index + 1, 0, `${indent}context_tokens: ${value}`);
      return `${lines.join("\n").trimEnd()}\n`;
    }
  }
  throw new Error(`Could not find context_tokens slot for agent ${agentName}`);
}

function replaceAgentField(content, agentName, key, value, anchorKey = "model_alias") {
  const lines = content.split("\n");
  let currentAgent = "";
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (trimmed.startsWith("- name: ")) {
      currentAgent = trimmed.slice(8);
      continue;
    }
    if (currentAgent === agentName && trimmed.startsWith(`${key}: `)) {
      const indent = line.match(/^\s*/)?.[0] ?? "";
      lines[index] = `${indent}${key}: ${value}`;
      return `${lines.join("\n").trimEnd()}\n`;
    }
    if (currentAgent === agentName && trimmed.startsWith(`${anchorKey}: `)) {
      const indent = line.match(/^\s*/)?.[0] ?? "";
      lines.splice(index + 1, 0, `${indent}${key}: ${value}`);
      return `${lines.join("\n").trimEnd()}\n`;
    }
  }
  throw new Error(`Could not find ${key} slot for agent ${agentName}`);
}

function setRoleContext(role, value) {
  if (!role || !value) {
    throw new Error("set-role-context requires a role and value");
  }
  if (value !== "auto") {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed < 2048) {
      throw new Error("context value must be `auto` or an integer >= 2048");
    }
  }
  const content = readFile(heronConfigPath);
  let nextContent = content;
  if (role === "manager") {
    nextContent = replaceScopedAlias(content, "manager", "context_tokens", value);
  } else if (role === "sage") {
    nextContent = replaceScopedAlias(content, "sage", "context_tokens", value);
  } else if (role === "critic") {
    nextContent = replaceScopedAlias(content, "critic", "context_tokens", value);
  } else if (role === "swarm-default") {
    nextContent = replaceScopedAlias(content, "swarm_defaults", "context_tokens", value);
  } else if (role.startsWith("agent:")) {
    nextContent = replaceAgentContext(content, role.slice("agent:".length), value);
  } else {
    throw new Error("role must be one of: manager, sage, critic, swarm-default, agent:NAME");
  }
  writeFile(heronConfigPath, nextContent);
  console.log(`${role} context -> ${value}`);
}

function setRoleThinking(role, value) {
  const allowed = new Set(["off", "minimal", "low", "medium", "high", "xhigh"]);
  if (!role || !allowed.has(value)) {
    throw new Error("set-role-thinking requires a role and one of: off, minimal, low, medium, high, xhigh");
  }
  const content = readFile(heronConfigPath);
  let nextContent = content;
  if (role === "manager") {
    nextContent = replaceScopedAlias(content, "manager", "thinking", value);
  } else if (role === "sage") {
    nextContent = replaceScopedAlias(content, "sage", "thinking", value);
  } else if (role === "critic") {
    nextContent = replaceScopedAlias(content, "critic", "thinking", value);
  } else if (role === "swarm-default") {
    nextContent = replaceScopedAlias(content, "swarm_defaults", "thinking", value);
  } else if (role.startsWith("agent:")) {
    nextContent = replaceAgentField(content, role.slice("agent:".length), "thinking", value);
  } else {
    throw new Error("role must be one of: manager, sage, critic, swarm-default, agent:NAME");
  }
  writeFile(heronConfigPath, nextContent);
  console.log(`${role} thinking -> ${value}`);
}

function setRoleTemperature(role, value) {
  const parsed = Number.parseFloat(value ?? "");
  if (!role || !Number.isFinite(parsed) || parsed < 0 || parsed > 2) {
    throw new Error("set-role-temperature requires a role and a numeric value between 0.0 and 2.0");
  }
  const normalized = parsed.toFixed(1).replace(/\.0$/, ".0");
  const content = readFile(heronConfigPath);
  let nextContent = content;
  if (role === "manager") {
    nextContent = replaceScopedAlias(content, "manager", "temperature", normalized);
  } else if (role === "sage") {
    nextContent = replaceScopedAlias(content, "sage", "temperature", normalized);
  } else if (role === "critic") {
    nextContent = replaceScopedAlias(content, "critic", "temperature", normalized);
  } else if (role === "swarm-default") {
    nextContent = replaceScopedAlias(content, "swarm_defaults", "temperature", normalized);
  } else if (role.startsWith("agent:")) {
    nextContent = replaceAgentField(content, role.slice("agent:".length), "temperature", normalized);
  } else {
    throw new Error("role must be one of: manager, sage, critic, swarm-default, agent:NAME");
  }
  writeFile(heronConfigPath, nextContent);
  console.log(`${role} temperature -> ${normalized}`);
}

function setContextPlanningValue(key, value) {
  if (!value) {
    throw new Error(`${key} requires a value`);
  }
  const content = readFile(heronConfigPath);
  const nextContent = replaceScopedAlias(content, "context_planning", key, value);
  writeFile(heronConfigPath, nextContent);
  console.log(`${key} -> ${value}`);
}

function setRuntimeOrchestrationValue(key, value) {
  if (!value) {
    throw new Error(`${key} requires a value`);
  }
  const content = readFile(heronConfigPath);
  const nextContent = replaceScopedAlias(content, "runtime_orchestration", key, value);
  writeFile(heronConfigPath, nextContent);
  console.log(`${key} -> ${value}`);
}

function reasoningStatus() {
  for (const role of ["manager", "sage", "critic", "swarm-default"]) {
    console.log(`${role}\tthinking=${getRoleThinkingSetting(role)}\ttemperature=${getRoleTemperatureSetting(role)}`);
  }
  for (const entry of starterEntries()) {
    const role = `agent:${entry.name}`;
    console.log(`${role}\tthinking=${getRoleThinkingSetting(role)}\ttemperature=${getRoleTemperatureSetting(role)}`);
  }
}

function concurrencyStatus() {
  console.log(`bot_launch_concurrency\t${getRuntimeOrchestrationValue("bot_launch_concurrency") || "unset"}`);
  console.log(`manager_concurrency\t${getRuntimeOrchestrationValue("manager_concurrency") || "unset"}`);
  console.log(`sage_concurrency\t${getRuntimeOrchestrationValue("sage_concurrency") || "unset"}`);
  console.log(`max_parallel_sessions\t${getRuntimeOrchestrationValue("max_parallel_sessions") || "unset"}`);
  console.log(`target_active_bots\t${getContextPlanningValue("target_active_bots") || "unset"}`);
}

function authStatus() {
  const auth = resolveFlagshipAuth();
  console.log(`flagship_provider\t${auth.provider}`);
  console.log(`auth_mode\t${auth.authMode}`);
  console.log(`present\t${auth.present ? "yes" : "no"}`);
  if (auth.authMode === "oauth_token_store") {
    console.log(`token_origin\t${auth.tokenOrigin || "unset"}`);
    console.log(`token_store_path\t${auth.tokenStorePath || "unset"}`);
    console.log(`token_store_exists\t${auth.tokenStoreExists ? "yes" : "no"}`);
    console.log(`token_provider\t${auth.tokenProvider || "unset"}`);
    console.log(`access_token\t${auth.accessTokenPresent ? "yes" : "no"}`);
    console.log(`refresh_token\t${auth.refreshTokenPresent ? "yes" : "no"}`);
    console.log(`provider_auth_mode\t${auth.providerAuthMode || "unknown"}`);
    if (auth.lastRefresh) {
      console.log(`last_refresh\t${auth.lastRefresh}`);
    }
    if (auth.profilePath) {
      console.log(`profile_path\t${auth.profilePath}`);
      console.log(`profile_exists\t${auth.profileExists ? "yes" : "no"}`);
    }
    if (auth.profileName) {
      console.log(`profile_name\t${auth.profileName}`);
    }
    if (auth.profileProvider) {
      console.log(`profile_provider\t${auth.profileProvider}`);
    }
    if (auth.profileMode) {
      console.log(`profile_mode\t${auth.profileMode}`);
    }
  } else {
    console.log(`env_var\t${auth.envVar}`);
  }
  if (auth.guidance) {
    console.log(`guidance\t${auth.guidance}`);
  }
}

function configureFlagshipAuth(nextValues) {
  let content = readFile(heronConfigPath);
  for (const [key, value] of Object.entries(nextValues)) {
    content = replaceScopedAlias(content, "flagship", key, value);
  }
  writeFile(heronConfigPath, content);
}

function useHermesAuth() {
  configureFlagshipAuth({
    provider: "openai-codex",
    auth_mode: "oauth_token_store",
    token_store_path: "~/.hermes/auth.json",
    token_provider: "openai-codex",
    token_origin: "hermes",
    profile_path: "~/.openclaw/openclaw.json",
    profile_name: "openai-codex:default",
    guidance: "Reuse the local Hermes OpenAI OAuth token store for flagship ChatGPT-style auth, or switch back to OPENAI_API_KEY if needed.",
  });
  console.log("flagship auth -> hermes oauth token store");
}

function useOpenClawAuth() {
  configureFlagshipAuth({
    provider: "openai-codex",
    auth_mode: "oauth_token_store",
    token_store_path: "~/.hermes/auth.json",
    token_provider: "openai-codex",
    token_origin: "openclaw",
    profile_path: "~/.openclaw/openclaw.json",
    profile_name: "openai-codex:default",
    guidance: "Reuse the OpenClaw OAuth profile with the local OpenAI token store for flagship ChatGPT-style auth, or switch back to OPENAI_API_KEY if needed.",
  });
  console.log("flagship auth -> openclaw oauth profile");
}

function useApiKeyAuth() {
  configureFlagshipAuth({
    provider: "openai",
    auth_mode: "api_key",
    token_store_path: "~/.hermes/auth.json",
    token_provider: "openai-codex",
    token_origin: "api-key",
    profile_path: "~/.openclaw/openclaw.json",
    profile_name: "openai-codex:default",
    guidance: "Use OPENAI_API_KEY for the Heron flagship manager, or switch back to Hermes/OpenClaw OAuth token-store auth if preferred.",
  });
  console.log("flagship auth -> api key");
}

function listKnowledgeProviders(content) {
  const lines = content.split("\n");
  const providers = [];
  let inKnowledge = false;
  let inProviders = false;
  let current = null;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!inKnowledge) {
      if (trimmed === "knowledge:") {
        inKnowledge = true;
      }
      continue;
    }
    if (/^[^ ]/.test(line) && trimmed !== "knowledge:") {
      break;
    }
    if (!inProviders) {
      if (trimmed === "providers:") {
        inProviders = true;
      }
      continue;
    }
    if (/^\s{2}[a-z_]+:/.test(line) && trimmed !== "providers:") {
      if (current) {
        providers.push(current);
      }
      break;
    }
    if (trimmed.startsWith("- alias: ")) {
      if (current) {
        providers.push(current);
      }
      current = { alias: trimmed.slice(9) };
      continue;
    }
    if (!current) {
      continue;
    }
    if (trimmed.startsWith("type: ")) current.type = trimmed.slice(6);
    if (trimmed.startsWith("enabled: ")) current.enabled = trimmed.slice(9);
    if (trimmed.startsWith("endpoint: ")) current.endpoint = trimmed.slice(10);
    if (trimmed.startsWith("auth_env_var: ")) current.authEnvVar = trimmed.slice(14);
    if (trimmed.startsWith("connection_env_var: ")) current.connectionEnvVar = trimmed.slice(20);
    if (trimmed.startsWith("config_path: ")) current.configPath = trimmed.slice(13);
    if (trimmed.startsWith("notes: ")) current.notes = trimmed.slice(7);
  }
  if (current) {
    providers.push(current);
  }
  const seen = new Set();
  return providers.filter((provider) => {
    if (!provider?.alias || seen.has(provider.alias)) {
      return false;
    }
    seen.add(provider.alias);
    return true;
  });
}

function replaceKnowledgeValue(content, key, value) {
  const pattern = new RegExp(`(^knowledge:[\\s\\S]*?^\\s*${key}:\\s*).+$`, "m");
  if (!pattern.test(content)) {
    throw new Error(`Could not find knowledge field: ${key}`);
  }
  return content.replace(pattern, `$1${value}`);
}

function replaceKnowledgeRoleValue(content, role, value) {
  const pattern = new RegExp(`(^knowledge:[\\s\\S]*?^\\s*role_access:[\\s\\S]*?^\\s*${role}:\\s*).+$`, "m");
  if (!pattern.test(content)) {
    throw new Error(`Could not find knowledge role field: ${role}`);
  }
  return content.replace(pattern, `$1${value}`);
}

function knowledgeStatus() {
  const content = readFile(heronConfigPath);
  const localEnv = readLocalKeyValueFile(path.join(rootDir, "mcp", "paperlantern.env"));
  const defaultProvider = getKnowledgeValue("knowledge", "default_provider") || "unset";
  console.log(`default_provider\t${defaultProvider}`);
  console.log(`manager\t${getKnowledgeValue("knowledge_role_access", "manager") || defaultProvider}`);
  console.log(`sage\t${getKnowledgeValue("knowledge_role_access", "sage") || defaultProvider}`);
  console.log(`critic\t${getKnowledgeValue("knowledge_role_access", "critic") || defaultProvider}`);
  console.log(`swarm\t${getKnowledgeValue("knowledge_role_access", "swarm") || defaultProvider}`);
  for (const provider of listKnowledgeProviders(content)) {
    const authStatusText = provider.authEnvVar
      ? `${provider.authEnvVar}:${process.env[provider.authEnvVar] || localEnv[provider.authEnvVar] ? "present" : "missing"}`
      : provider.connectionEnvVar
        ? `${provider.connectionEnvVar}:${process.env[provider.connectionEnvVar] ? "present" : "missing"}`
        : "n/a";
    console.log(`provider:${provider.alias}\ttype=${provider.type ?? "unknown"}\tenabled=${provider.enabled ?? "unknown"}\tauth=${authStatusText}`);
  }
}

function readLocalKeyValueFile(filePath) {
  if (!filePath || !fs.existsSync(filePath)) {
    return {};
  }
  const values = {};
  for (const rawLine of readFile(filePath).split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const separator = line.indexOf("=");
    if (separator <= 0) {
      continue;
    }
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    values[key] = value;
  }
  return values;
}

function defaultKnowledgeProvider() {
  const content = readFile(heronConfigPath);
  const providers = listKnowledgeProviders(content);
  return providers.find((provider) => provider.alias === (getKnowledgeValue("knowledge", "default_provider") || "")) || providers[0] || null;
}

function paperLanternApiKey() {
  const localEnv = readLocalKeyValueFile(path.join(rootDir, "mcp", "paperlantern.env"));
  return process.env.PAPERLANTERN_API_KEY || localEnv.PAPERLANTERN_API_KEY || "";
}

function parseMcpResponseBody(response, body) {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(body);
    } catch {
      return null;
    }
  }
  if (contentType.includes("text/event-stream")) {
    const dataLines = body
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .filter((line) => line && line !== "[DONE]");
    for (let index = dataLines.length - 1; index >= 0; index -= 1) {
      try {
        return JSON.parse(dataLines[index]);
      } catch {
        continue;
      }
    }
  }
  return null;
}

function unwrapPaperLanternText(text) {
  const raw = String(text || "").trim();
  if (!raw) {
    return "";
  }
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed?.markdown === "string" && parsed.markdown.trim()) {
      return parsed.markdown.trim();
    }
    if (typeof parsed?.result === "string" && parsed.result.trim()) {
      return parsed.result.trim();
    }
  } catch {
    // keep raw text when the provider already returns plain text
  }
  return raw;
}

function paperLanternEndpoint(provider, apiKey) {
  const endpointBase = provider?.endpoint || "https://mcp.paperlantern.ai/chat/mcp";
  const probeUrl = new URL(endpointBase);
  probeUrl.searchParams.set("key", apiKey);
  return probeUrl;
}

async function paperLanternRpc(method, params = {}, timeoutMs = 12000) {
  const defaultProvider = defaultKnowledgeProvider();
  if (!defaultProvider) {
    throw new Error("No knowledge provider configured");
  }
  if (defaultProvider.alias !== "paperlantern-code") {
    throw new Error(`Default knowledge provider is ${defaultProvider.alias}, not paperlantern-code`);
  }
  const apiKey = paperLanternApiKey();
  if (!apiKey) {
    throw new Error("missing PAPERLANTERN_API_KEY");
  }
  const probeUrl = paperLanternEndpoint(defaultProvider, apiKey);
  const payload = { jsonrpc: "2.0", id: 1, method, params };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const response = await fetch(probeUrl, {
    method: "POST",
    redirect: "follow",
    headers: {
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
    },
    signal: controller.signal,
    body: JSON.stringify(payload),
  });
  clearTimeout(timeout);
  const body = await response.text();
  const parsed = parseMcpResponseBody(response, body);
  return {
    response,
    body,
    parsed,
    provider: defaultProvider,
    url: probeUrl.toString(),
  };
}

async function knowledgeProbe() {
  let rpc;
  try {
    rpc = await paperLanternRpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "heron-probe", version: "0.1.0" },
    });
  } catch (error) {
    console.log("provider=paperlantern-code");
    console.log("probe=failed");
    console.log(`reason=${error instanceof Error ? error.message : String(error)}`);
    return;
  }
  console.log("provider=paperlantern-code");
  console.log(`probe_status=${rpc.response.status}`);
  console.log(`final_url=${rpc.response.url}`);
  console.log(`content_type=${rpc.response.headers.get("content-type") || ""}`);
  console.log(`body_preview=${truncateInline(rpc.body.replace(/\s+/g, " "), 180)}`);
}

async function knowledgeListTools() {
  try {
    await paperLanternRpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "heron-tools", version: "0.1.0" },
    });
    const rpc = await paperLanternRpc("tools/list", {});
    console.log(`provider=paperlantern-code`);
    console.log(`status=${rpc.response.status}`);
    console.log(`final_url=${rpc.response.url}`);
    console.log(JSON.stringify(rpc.parsed || {}, null, 2));
  } catch (error) {
    console.log("provider=paperlantern-code");
    console.log("tools=failed");
    console.log(`reason=${error instanceof Error ? error.message : String(error)}`);
  }
}

async function knowledgeExplore(query) {
  if (!query || !query.trim()) {
    throw new Error("knowledge-explore requires a query");
  }
  try {
    await paperLanternRpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "heron-explore", version: "0.1.0" },
    });
    const rpc = await paperLanternRpc("tools/call", {
      name: "explore_approaches",
      arguments: {
        query: query.trim(),
        constraints: "Prefer practical implementation guidance for coding agents and benchmark tasks.",
      },
    });
    console.log(`provider=paperlantern-code`);
    console.log(`status=${rpc.response.status}`);
    console.log(`final_url=${rpc.response.url}`);
    console.log(JSON.stringify(rpc.parsed || {}, null, 2));
  } catch (error) {
    console.log("provider=paperlantern-code");
    console.log("explore=failed");
    console.log(`reason=${error instanceof Error ? error.message : String(error)}`);
  }
}

function knowledgeProviderForRole(role) {
  return getKnowledgeValue("knowledge_role_access", role) || getKnowledgeValue("knowledge", "default_provider") || "";
}

async function paperLanternExploreText(query, constraints = "") {
  if (knowledgeProviderForRole("manager") !== "paperlantern-code" && knowledgeProviderForRole("sage") !== "paperlantern-code") {
    return "";
  }
  const init = await paperLanternRpc("initialize", {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "heron-runtime", version: "0.1.0" },
  });
  if (!init.response.ok) {
    return "";
  }
  const rpc = await paperLanternRpc("tools/call", {
    name: "explore_approaches",
    arguments: {
      query: query.trim(),
      constraints: constraints.trim(),
    },
  });
  const items = rpc.parsed?.result?.content;
  if (!Array.isArray(items)) {
    return "";
  }
  const textItem = items.find((item) => item?.type === "text" && item?.text);
  return unwrapPaperLanternText(textItem?.text || "");
}

function setKnowledgeDefault(alias) {
  const content = readFile(heronConfigPath);
  const providers = listKnowledgeProviders(content).map((provider) => provider.alias);
  if (!providers.includes(alias)) {
    throw new Error(`Unknown knowledge provider alias: ${alias}`);
  }
  writeFile(heronConfigPath, replaceKnowledgeValue(content, "default_provider", alias));
  console.log(`knowledge default -> ${alias}`);
}

function setRoleKnowledge(role, alias) {
  if (!["manager", "sage", "critic", "swarm"].includes(role)) {
    throw new Error("set-role-knowledge requires one of: manager, sage, critic, swarm");
  }
  const content = readFile(heronConfigPath);
  const providers = listKnowledgeProviders(content).map((provider) => provider.alias);
  if (!providers.includes(alias)) {
    throw new Error(`Unknown knowledge provider alias: ${alias}`);
  }
  writeFile(heronConfigPath, replaceKnowledgeRoleValue(content, role, alias));
  console.log(`${role} knowledge -> ${alias}`);
}

function contextStatus() {
  const mode = getContextPlanningValue("optimization_mode") || "balanced";
  const vram = getContextPlanningValue("local_vram_budget_gb") || "48";
  const targetBots = getContextPlanningValue("target_active_bots") || "3";
  const backoff = getContextPlanningValue("context_backoff_per_extra_bot") || "2048";
  console.log(`context_planning\tmode=${mode}\tvram_gb=${vram}\ttarget_active_bots=${targetBots}\tbackoff=${backoff}`);
  for (const role of ["manager", "sage", "critic", "swarm-default"]) {
    const resolved = resolveRoleContext(role);
    console.log(
      `${role}\talias=${resolved.modelAlias}\tsetting=${resolved.setting}\trequested=${resolved.requested}\teffective=${resolved.effective}\tmax=${resolved.modelMax}\tpressure=${resolved.pressure}\tanxiety=${resolved.anxiety ? "yes" : "no"}`
    );
  }
  for (const entry of starterEntries()) {
    const resolved = resolveRoleContext(`agent:${entry.name}`);
    console.log(
      `agent:${entry.name}\talias=${resolved.modelAlias}\tsetting=${resolved.setting}\trequested=${resolved.requested}\teffective=${resolved.effective}\tmax=${resolved.modelMax}\tpressure=${resolved.pressure}\tanxiety=${resolved.anxiety ? "yes" : "no"}`
    );
  }
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function stamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

function createFromTemplate(templatePath, directory, slug, titlePrefix) {
  const safeSlug = slugify(slug);
  if (!safeSlug) {
    throw new Error("Slug must contain at least one letter or number");
  }
  const targetPath = path.join(directory, `${safeSlug}-${stamp()}.md`);
  const header = `<!-- ${titlePrefix}: ${safeSlug} -->\n\n`;
  writeFile(targetPath, header + readFile(templatePath));
  console.log(targetPath);
}

function taskPacketPathForArg(packetArg) {
  if (!packetArg) {
    throw new Error("Task packet path or slug is required");
  }
  const directPath = path.resolve(packetArg);
  if (fs.existsSync(directPath)) {
    return directPath;
  }
  const slug = slugify(packetArg);
  const candidate = path.join(taskPacketsDir, `${slug}.json`);
  if (fs.existsSync(candidate)) {
    return candidate;
  }
  throw new Error(`Task packet not found: ${packetArg}`);
}

function defaultTaskPacket(slug) {
  return {
    id: slug.toUpperCase().replace(/-/g, "_"),
    title: "Describe the isolated coding task",
    module: "APP",
    feature: "Feature",
    priority: 1,
    status: "pending",
    complexity: "medium",
    functional_retries: 2,
    polish_passes: 1,
    sprint_iterations: 20,
    depends_on: [],
    workspace_mode: "vacuum",
    goal: "State the exact change this task must accomplish without referring to the whole project.",
    target_file: "src/example.ts",
    edit_scope: ["src/example.ts"],
    reference_files: ["README.md"],
    workspace_seed_files: ["package.json"],
    acceptance_checks: [
      "Target file behavior matches the task contract.",
      "Verification command exits successfully.",
    ],
    verification_commands: ["npm test -- --runInBand"],
    integration_contracts: [
      "Specify the interfaces this task must preserve or satisfy for downstream tasks.",
    ],
    notes: "Keep the task narrow, verifiable, and composable with neighboring task bricks.",
  };
}

function createTaskPacket(slugArg) {
  const slug = slugify(slugArg || "");
  if (!slug) {
    throw new Error("new-task-packet requires a slug");
  }
  const templateExists = fs.existsSync(taskTemplatePath);
  const packet = templateExists ? readJsonFile(taskTemplatePath, defaultTaskPacket(slug)) : defaultTaskPacket(slug);
  const outputPath = path.join(taskPacketsDir, `${slug}.json`);
  fs.mkdirSync(taskPacketsDir, { recursive: true });
  writeFile(outputPath, `${JSON.stringify({ ...packet, id: packet.id || slug.toUpperCase() }, null, 2)}\n`);
  console.log(outputPath);
}

function listTaskPackets() {
  fs.mkdirSync(taskPacketsDir, { recursive: true });
  const files = fs.readdirSync(taskPacketsDir).filter((entry) => entry.endsWith(".json")).sort();
  for (const file of files) {
    console.log(path.join(taskPacketsDir, file));
  }
}

function showTaskPacket(packetArg) {
  const packetPath = taskPacketPathForArg(packetArg);
  console.log(readFile(packetPath));
}

function attachTaskPacket(packetArg, optionalSprintSlug) {
  const packetPath = taskPacketPathForArg(packetArg);
  const packet = readTaskPacket(packetPath);
  if (!packet) {
    throw new Error(`Unable to read task packet: ${packetPath}`);
  }
  const verificationCommand = Array.isArray(packet.verification_commands) && packet.verification_commands[0]
    ? packet.verification_commands[0]
    : "";
  updateSprintFile(optionalSprintSlug, (content) => {
    let next = upsertSprintNoteByPrefix(content, "Task packet:", `Task packet: ${path.relative(process.cwd(), packetPath)}`);
    next = upsertSprintNoteByPrefix(next, "Task workspace mode:", `Task workspace mode: ${packet.workspace_mode || "vacuum"}`);
    if (packet.target_file) {
      next = upsertSprintNoteByPrefix(next, "Target file:", `Target file: ${packet.target_file}`);
    }
    if (verificationCommand) {
      next = upsertSprintNoteByPrefix(next, "Verification command:", `Verification command: ${verificationCommand}`);
    }
    if (Array.isArray(packet.integration_contracts) && packet.integration_contracts[0]) {
      next = upsertSprintNoteByPrefix(next, "Integration contract:", `Integration contract: ${packet.integration_contracts[0]}`);
    }
    return next;
  });
}

function benchmarkProjectPathForArg(projectArg) {
  if (!projectArg) {
    throw new Error("Benchmark project path or slug is required");
  }
  const directPath = path.resolve(projectArg);
  if (fs.existsSync(directPath)) {
    return directPath;
  }
  const slug = slugify(projectArg);
  const candidate = path.join(benchmarkProjectsDir, `${slug}.json`);
  if (fs.existsSync(candidate)) {
    return candidate;
  }
  throw new Error(`Benchmark project not found: ${projectArg}`);
}

function readBenchmarkProject(projectArg) {
  const projectPath = benchmarkProjectPathForArg(projectArg);
  const project = readJsonFile(projectPath, null);
  if (!project || !Array.isArray(project.tasks) || project.tasks.length === 0) {
    throw new Error(`Unable to read benchmark project: ${projectPath}`);
  }
  return { projectPath, project };
}

function benchmarkTaskPacketFromProject(project, task) {
  return {
    id: `${slugify(project.id || project.title || "project").toUpperCase().replace(/-/g, "_")}__${slugify(task.slug || task.title || "task").toUpperCase().replace(/-/g, "_")}`,
    title: task.title || task.slug,
    module: task.module || project.module || "BENCH",
    feature: task.feature || slugify(task.slug || task.title || "task"),
    priority: Number(task.priority || 1),
    status: "active",
    complexity: task.complexity || project.complexity || "medium",
    functional_retries: Number(task.functional_retries || project.functional_retries || 2),
    polish_passes: Number(task.polish_passes || project.polish_passes || 1),
    sprint_iterations: Number(task.sprint_iterations || project.sprint_iterations || 24),
    depends_on: Array.isArray(task.depends_on) ? task.depends_on : [],
    workspace_mode: task.workspace_mode || project.workspace_mode || "vacuum",
    goal: task.goal || "",
    target_file: task.target_file || "",
    edit_scope: Array.isArray(task.edit_scope) ? task.edit_scope : [task.target_file].filter(Boolean),
    reference_files: Array.isArray(task.reference_files) ? task.reference_files : [],
    workspace_seed_files: Array.isArray(task.workspace_seed_files) ? task.workspace_seed_files : ["package.json"],
    acceptance_checks: Array.isArray(task.acceptance_checks) ? task.acceptance_checks : [],
    verification_commands: Array.isArray(task.verification_commands) ? task.verification_commands : [],
    integration_contracts: Array.isArray(task.integration_contracts) ? task.integration_contracts : [],
    notes: task.notes || project.notes || "Medium benchmark task brick.",
    task_tags: Array.isArray(task.task_tags) ? task.task_tags : [],
  };
}

function projectSprintPersonas(taskPacket, task = {}) {
  const explicitLead = Array.isArray(task.lead_personas) ? task.lead_personas.filter(Boolean) : [];
  const explicitSupport = Array.isArray(task.support_personas) ? task.support_personas.filter(Boolean) : [];
  if (explicitLead.length > 0 || explicitSupport.length > 0) {
    return {
      leadPersonas: explicitLead.slice(0, 2),
      supportPersonas: explicitSupport.filter((name, index, array) => array.indexOf(name) === index).slice(0, 2),
    };
  }
  const syntheticSprint = buildSprintYaml({
    sprintId: "synthetic",
    title: taskPacket.title,
    leadPersonas: [],
    supportPersonas: [],
    notes: [],
  });
  const mvpCandidates = selectedPersonasForTask(taskPacket, syntheticSprint, "mvp", 3);
  const leadCandidates = mvpCandidates.slice(0, 2);
  const leadPersonas = leadCandidates.slice(0, 1);
  const supportPersonas = [...leadCandidates.slice(1), ...mvpCandidates.slice(2)]
    .filter((name) => !leadPersonas.includes(name))
    .filter((name, index, array) => array.indexOf(name) === index)
    .slice(0, 2);
  return { leadPersonas, supportPersonas };
}

function showBenchmarkProject(projectArg) {
  const { projectPath, project } = readBenchmarkProject(projectArg);
  console.log(`project=${project.slug || project.id || slugify(path.basename(projectPath, ".json"))}`);
  console.log(`title=${project.title || "Untitled benchmark project"}`);
  console.log(`tasks=${project.tasks.length}`);
  for (const task of project.tasks) {
    const taskPacket = benchmarkTaskPacketFromProject(project, task);
    const personas = projectSprintPersonas(taskPacket, task);
    console.log(`task=${task.slug}`);
    console.log(`  target=${taskPacket.target_file}`);
    console.log(`  verify=${(taskPacket.verification_commands || [])[0] || "unset"}`);
    console.log(`  lead=${personas.leadPersonas.join(",") || "unset"}`);
    console.log(`  support=${personas.supportPersonas.join(",") || "unset"}`);
  }
}

function bootstrapBenchmarkProject(projectArg) {
  const { projectPath, project } = readBenchmarkProject(projectArg);
  const projectSlug = slugify(project.slug || project.id || path.basename(projectPath, ".json"));
  const generated = [];
  fs.mkdirSync(generatedTaskPacketsDir, { recursive: true });
  fs.mkdirSync(activeSprintsDir, { recursive: true });

  for (const task of project.tasks) {
    const taskSlug = slugify(task.slug || task.title || "task");
    const taskPacket = benchmarkTaskPacketFromProject(project, task);
    const packetPath = path.join(generatedTaskPacketsDir, `${projectSlug}--${taskSlug}.json`);
    writeFile(packetPath, `${JSON.stringify(taskPacket, null, 2)}\n`);
    const personas = projectSprintPersonas(taskPacket, task);
    const sprintSlug = `${projectSlug}--${taskSlug}`;
    const notes = [
      `Project benchmark: ${projectSlug}`,
      `Task slug: ${taskSlug}`,
      ...(Array.isArray(taskPacket.task_tags) && taskPacket.task_tags.length > 0 ? [`Task tags: ${taskPacket.task_tags.join(", ")}`] : []),
      `Task packet: ${path.relative(process.cwd(), packetPath)}`,
      `Task workspace mode: ${taskPacket.workspace_mode || "vacuum"}`,
      ...(taskPacket.target_file ? [`Target file: ${taskPacket.target_file}`] : []),
      ...((taskPacket.verification_commands || [])[0] ? [`Verification command: ${taskPacket.verification_commands[0]}`] : []),
      ...((taskPacket.integration_contracts || [])[0] ? [`Integration contract: ${taskPacket.integration_contracts[0]}`] : []),
      ...(taskPacket.depends_on.length > 0 ? [`Depends on: ${taskPacket.depends_on.join(", ")}`] : []),
      `Medium benchmark objective: ${taskPacket.goal || taskPacket.title}`,
    ];
    const sprintYaml = buildSprintYaml({
      sprintId: sprintSlug,
      title: taskPacket.title,
      leadPersonas: personas.leadPersonas,
      supportPersonas: personas.supportPersonas,
      notes,
    });
    const sprintPath = sprintFilePath(sprintSlug);
    writeFile(sprintPath, sprintYaml);
    generated.push({ sprintSlug, sprintPath, packetPath, leadPersonas: personas.leadPersonas, supportPersonas: personas.supportPersonas });
  }

  if (generated[0]) {
    setActiveSprint(generated[0].sprintSlug);
  }

  for (const item of generated) {
    console.log(`${item.sprintSlug}\tlead=${item.leadPersonas.join(",") || "unset"}\tsupport=${item.supportPersonas.join(",") || "unset"}\tpacket=${path.relative(process.cwd(), item.packetPath)}`);
  }
}

function restoreBenchmarkTaskTarget(taskPacket) {
  const targetFile = taskPacket?.target_file ? path.resolve(process.cwd(), taskPacket.target_file) : "";
  if (!targetFile) {
    return;
  }
  const referenceFiles = Array.isArray(taskPacket.reference_files) ? taskPacket.reference_files : [];
  const starterPath = referenceFiles
    .map((entry) => path.resolve(process.cwd(), entry))
    .find((entry) => path.basename(entry).toLowerCase() === "starter.cjs" && fs.existsSync(entry));
  if (!starterPath || !fs.existsSync(targetFile)) {
    return;
  }
  fs.copyFileSync(starterPath, targetFile);
}

function removePathIfExists(targetPath) {
  if (!targetPath || !fs.existsSync(targetPath)) {
    return;
  }
  fs.rmSync(targetPath, { recursive: true, force: true });
}

function resetBenchmarkProject(projectArg) {
  const { projectPath, project } = readBenchmarkProject(projectArg);
  const projectSlug = slugify(project.slug || project.id || path.basename(projectPath, ".json"));

  for (const task of project.tasks) {
    const taskSlug = slugify(task.slug || task.title || "task");
    const taskPacket = benchmarkTaskPacketFromProject(project, task);
    restoreBenchmarkTaskTarget(taskPacket);
    removePathIfExists(sprintFilePath(`${projectSlug}--${taskSlug}`));
    removePathIfExists(path.join(generatedTaskPacketsDir, `${projectSlug}--${taskSlug}.json`));
    removePathIfExists(path.join(candidateRuntimeRoot, `${projectSlug}-${taskSlug}`));
  }

  removePathIfExists(projectSessionPath(projectSlug));
  bootstrapBenchmarkProject(projectArg);
}

function benchmarkProjectSlug(projectArg) {
  const { projectPath, project } = readBenchmarkProject(projectArg);
  return {
    projectPath,
    project,
    projectSlug: slugify(project.slug || project.id || path.basename(projectPath, ".json")),
  };
}

function projectSessionPath(projectSlug) {
  return path.join(projectSessionsDir, `${projectSlug}.json`);
}

function readProjectSession(projectSlug) {
  const filePath = projectSessionPath(projectSlug);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return readJsonFile(filePath, null);
}

function writeProjectSession(projectSlug, session) {
  writeJsonFile(projectSessionPath(projectSlug), session);
}

function projectQaPath(projectSlug) {
  return path.join(projectQaDir, `${projectSlug}.json`);
}

function writeProjectQa(projectSlug, qa) {
  writeJsonFile(projectQaPath(projectSlug), qa);
}

function likelyPathsFromDiagnostics(...values) {
  const matches = new Set();
  const pattern = /(?:^|\s)(\.?\/?[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)+\.(?:ts|tsx|js|cjs|mjs|json|yaml|yml|md|sh))(?:\s|:|$)/g;
  for (const value of values) {
    for (const match of String(value || "").matchAll(pattern)) {
      const normalized = String(match[1] || "").replace(/^\.\//, "");
      if (normalized && !normalized.startsWith("node_modules/")) {
        matches.add(normalized);
      }
    }
  }
  return Array.from(matches);
}

function parseDoctorWarnings(stdout) {
  return String(stdout || "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("warn\t"))
    .map((line) => {
      const [, scope = "", detail = ""] = line.split("\t");
      return { scope, detail };
    });
}

function benignProjectDoctorWarning(warning) {
  const scope = String(warning?.scope || "");
  return [
    "sage-model",
    "critic-model",
    "manager-model",
    "swarm-default-model",
  ].includes(scope);
}

function workspaceFunctionHealthyForProject(workspace) {
  const doctorWarnings = parseDoctorWarnings(workspace?.doctorStdout || "");
  const functionalDoctorWarnings = doctorWarnings.filter((warning) => !benignProjectDoctorWarning(warning));
  return workspace?.typecheckStatus === "pass"
    && functionalDoctorWarnings.length === 0;
}

function criticBlockedOnlyByProjectInfrastructure(critic, workspace) {
  const summary = String(critic?.summary || "").toLowerCase();
  if (!summary) {
    return false;
  }
  const mentionsOnlyInfra = /doctor=fail|contract=missing/.test(summary)
    && !/typecheck=fail|syntax|exception|crash|failing test|regression|broken/.test(summary);
  return mentionsOnlyInfra && workspaceFunctionHealthyForProject(workspace);
}

function runProjectWorkspaceGrade(projectSlug) {
  const result = spawnSync("npm", ["run", "start", "--prefix", sageServerPrefixPath, "--", "grade-workspace", "--sprint", projectSlug, "--persona", "Project"], {
    cwd: path.join(rootDir, ".."),
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
    env: {
      ...process.env,
      HERON_WORKSPACE_ROOT: path.join(rootDir, ".."),
    },
  });
  const parsed = parseKeyValueOutput(result.stdout || "");
  return {
    ok: result.status === 0,
    status: parsed.status || (result.status === 0 ? "pass" : "fail"),
    weightedTotal: Number.parseFloat(parsed.weighted_total || "0") || 0,
    doctorStatus: parsed.doctor_status || "",
    typecheckStatus: parsed.typecheck_status || "",
    contractStatus: parsed.contract_status || "",
    summary: parsed.summary || truncateInline(result.stderr || result.stdout || "Project workspace grading failed"),
    doctorStdout: parsed.doctor_stdout || "",
    doctorStderr: parsed.doctor_stderr || "",
    typecheckStdout: parsed.typecheck_stdout || "",
    typecheckStderr: parsed.typecheck_stderr || "",
  };
}

function runProjectCriticTaste(projectSlug) {
  const result = spawnSync("npm", ["run", "start", "--prefix", sageServerPrefixPath, "--", "taste-workspace", "--sprint", projectSlug, "--persona", "Project", "--mode", "afterpolish"], {
    cwd: path.join(rootDir, ".."),
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
    env: {
      ...process.env,
      HERON_REVIEW_ROLE: "critic",
      HERON_WORKSPACE_ROOT: path.join(rootDir, ".."),
    },
  });
  const parsed = parseKeyValueOutput(result.stdout || "");
  return {
    ok: result.status === 0,
    status: parsed.status || (result.status === 0 ? "pass" : "failed"),
    blocking: parsed.blocking || "yes",
    weightedTotal: Number.parseFloat(parsed.weighted_total || "0") || 0,
    summary: parsed.summary || truncateInline(result.stderr || result.stdout || "Project critic review failed"),
  };
}

function createProjectQaFollowUpTask(projectSlug, project, qa) {
  const slug = `${projectSlug}--integration-qa-followup`;
  const packetPath = path.join(generatedTaskPacketsDir, `${slug}.json`);
  const likelyPaths = likelyPathsFromDiagnostics(
    qa?.workspace?.doctorStdout,
    qa?.workspace?.doctorStderr,
    qa?.workspace?.typecheckStdout,
    qa?.workspace?.typecheckStderr,
    qa?.workspace?.summary,
    qa?.critic?.summary
  );
  const targetFile = likelyPaths[0] || ".heron/tools/heron.js";
  const packet = {
    ...defaultTaskPacket(slug),
    id: slug.toUpperCase().replace(/-/g, "_"),
    title: `Resolve integration QA findings for ${project.title || projectSlug}`,
    module: "SYSTEM",
    feature: "Integration QA",
    priority: 999,
    complexity: "high",
    functional_retries: 3,
    polish_passes: 1,
    sprint_iterations: 24,
    goal: "Fix the project-level integration and workspace-quality failures found by Heron's function-first QA sweep so the assembled system passes health checks and Critic review together.",
    target_file: targetFile,
    edit_scope: likelyPaths.length > 0 ? likelyPaths : [targetFile],
    reference_files: [
      projectQaPath(projectSlug).replace(`${rootDir}/`, ".heron/"),
      ...((project.tasks || []).map((task) => `.heron/sprints/active/${projectSlug}--${slugify(task.slug || task.title || "task")}.yaml`)).slice(-3),
    ],
    workspace_seed_files: ["package.json", ".heron/tools/heron.js", "tui/index.tsx", "tui/heronData.ts"],
    acceptance_checks: [
      "Project workspace health passes doctor.",
      "Project workspace passes typecheck.",
      "Critic no longer marks the assembled project as blocking.",
      "Follow-up fix preserves the completed task contracts already landed in the project.",
    ],
    verification_commands: ["npm run heron:doctor", "npm run heron:typecheck"],
    integration_contracts: [
      "Keep the completed project behavior working together as one system; do not regress previously completed task contracts while fixing integration issues.",
    ],
    notes: `Workspace summary: ${truncateInline(qa?.workspace?.summary || "none", 220)} | Critic summary: ${truncateInline(qa?.critic?.summary || "none", 220)}`,
  };
  fs.mkdirSync(generatedTaskPacketsDir, { recursive: true });
  writeJsonFile(packetPath, packet);
  return {
    slug,
    packetPath,
  };
}

function runProjectIntegrationQa(projectSlug, project) {
  const workspace = runProjectWorkspaceGrade(projectSlug);
  const critic = runProjectCriticTaste(projectSlug);
  const functionHealthy = workspaceFunctionHealthyForProject(workspace);
  const criticHealthy = (critic.status === "pass" && critic.blocking !== "yes")
    || criticBlockedOnlyByProjectInfrastructure(critic, workspace);
  const passed = functionHealthy && criticHealthy;
  const qa = {
    projectSlug,
    checkedAt: new Date().toISOString(),
    functionHealthy,
    criticHealthy,
    passed,
    workspace,
    critic,
    followUpTask: null,
  };
  if (!passed) {
    qa.followUpTask = createProjectQaFollowUpTask(projectSlug, project, qa);
  }
  writeProjectQa(projectSlug, qa);
  return qa;
}

function currentProjectSession(projectSlug, project, tasks) {
  const existing = readProjectSession(projectSlug);
  return existing || {
      projectSlug,
      title: project.title || projectSlug,
      source: "benchmark-project",
      startedAt: new Date().toISOString(),
      completedAt: "",
      updatedAt: new Date().toISOString(),
      status: "idle",
      currentTask: "",
      completedTasks: [],
    issueTasks: [],
    blockedTasks: [],
    followUpTasks: [],
    qa: null,
    totalTasks: tasks.length,
    lastError: "",
  };
}

function ensureBenchmarkProjectBootstrapped(projectArg) {
  const { project, projectSlug } = benchmarkProjectSlug(projectArg);
  const missingSprint = (project.tasks || []).some((task) => {
    const taskSlug = slugify(task.slug || task.title || "task");
    return !fs.existsSync(sprintFilePath(`${projectSlug}--${taskSlug}`));
  });
  if (missingSprint) {
    bootstrapBenchmarkProject(projectArg);
  }
  return { project, projectSlug };
}

function projectTaskDependencies(tasks) {
  return tasks.map((task, index) => ({
    slug: slugify(task.slug || task.title || "task"),
    deps: Array.isArray(task.depends_on) && task.depends_on.length > 0
      ? task.depends_on.map((value) => slugify(value)).filter(Boolean)
      : (index > 0 ? [slugify(tasks[index - 1]?.slug || tasks[index - 1]?.title || "")] : []).filter(Boolean),
  }));
}

function benchmarkProjectTaskState(projectSlug, taskSlug) {
  const sprintPath = sprintFilePath(`${projectSlug}--${taskSlug}`);
  if (!fs.existsSync(sprintPath)) {
    return {
      exists: false,
      sprintSlug: `${projectSlug}--${taskSlug}`,
      topStatus: "missing",
      latestRunStatus: "missing",
      sageStatus: "missing",
      winner: "",
      weighted: "0",
      roundsUsed: 0,
      issue: false,
      complete: false,
    };
  }
  const content = readFile(sprintPath);
  const sageStatus = getScopedValue(content, "sage", "status") || "queued";
  const latestRunStatus = getScopedValue(content, "latest_run", "status") || "queued";
  const weighted = getScopedValue(content, "sage", "weighted_total")
    || getScopedValue(content, "latest_run", "winner_weighted")
    || "0";
  const winner = topLevelValue(content, "winning_candidate") || getScopedValue(content, "latest_run", "winner") || "";
  const topStatus = topLevelValue(content, "status") || "acceptance";
  const roundsUsed = Math.max(
    numericValue(getScopedValue(content, "latest_run", "rounds"), 0),
    numericValue(topLevelValue(content, "round"), 0)
  );
  const complete = sageStatus === "pass" || latestRunStatus === "completed";
  const issue = ["failed", "interrupted", "stale"].includes(latestRunStatus) || sageStatus === "fail";
  return {
    exists: true,
    sprintSlug: `${projectSlug}--${taskSlug}`,
    topStatus,
    latestRunStatus,
    sageStatus,
    winner,
    weighted,
    roundsUsed,
    issue,
    complete,
  };
}

function benchmarkTaskRoundBudget(task) {
  const taskPacket = benchmarkTaskPacketFromProject({ id: "project", title: "project" }, task);
  const phasePlan = deriveSwarmPhasePlan(taskPacket, swarmSessionMode());
  return Math.max(1, phasePlan.mvpRounds * Math.max(1, phasePlan.maxMvpPhases));
}

function nextRunnableBenchmarkTask(projectSlug, tasks) {
  const dependencyMap = new Map(projectTaskDependencies(tasks).map((entry) => [entry.slug, entry.deps]));
  const stateMap = new Map(tasks.map((task) => {
    const taskSlug = slugify(task.slug || task.title || "task");
    return [taskSlug, { state: benchmarkProjectTaskState(projectSlug, taskSlug), maxRounds: benchmarkTaskRoundBudget(task), task }];
  }));
  for (const task of tasks) {
    const taskSlug = slugify(task.slug || task.title || "task");
    const entry = stateMap.get(taskSlug);
    const state = entry?.state;
    const maxRounds = entry?.maxRounds || 1;
    const exhausted = Boolean(state?.issue && state.roundsUsed >= maxRounds);
    if (!state || state.complete || exhausted) {
      continue;
    }
    const deps = dependencyMap.get(taskSlug) || [];
    const blocked = deps.some((dep) => !(stateMap.get(dep)?.state.complete));
    if (!blocked) {
      return { task, taskSlug, state };
    }
  }
  return null;
}

function benchmarkProjectProgress(projectSlug, tasks) {
  const dependencyMap = new Map(projectTaskDependencies(tasks).map((entry) => [entry.slug, entry.deps]));
  const states = tasks.map((task) => {
    const taskSlug = slugify(task.slug || task.title || "task");
    return {
      taskSlug,
      sprintSlug: `${projectSlug}--${taskSlug}`,
      maxRounds: benchmarkTaskRoundBudget(task),
      state: benchmarkProjectTaskState(projectSlug, taskSlug),
    };
  });
  const completedTasks = states.filter((entry) => entry.state.complete).map((entry) => entry.sprintSlug);
  const issueTasks = states
    .filter((entry) => entry.state.issue && entry.state.roundsUsed >= entry.maxRounds)
    .map((entry) => entry.sprintSlug);
  const blockedTasks = states
    .filter((entry) => !entry.state.complete && !(entry.state.issue && entry.state.roundsUsed >= entry.maxRounds))
    .filter((entry) => {
      const deps = dependencyMap.get(entry.taskSlug) || [];
      return deps.some((dep) => !(states.find((candidate) => candidate.taskSlug === dep)?.state.complete));
    })
    .map((entry) => entry.sprintSlug);
  const runnableTasks = states
    .filter((entry) => !entry.state.complete && !(entry.state.issue && entry.state.roundsUsed >= entry.maxRounds))
    .filter((entry) => !blockedTasks.includes(entry.sprintSlug))
    .map((entry) => entry.sprintSlug);
  return { completedTasks, issueTasks, blockedTasks, runnableTasks, remainingTasks: states.filter((entry) => !entry.state.complete).map((entry) => entry.sprintSlug) };
}

function markSprintRunIssue(sprintSlug, errorMessage, runStatus = "failed") {
  const targetPath = sprintFilePath(sprintSlug);
  if (!fs.existsSync(targetPath)) {
    return;
  }
  let content = readFile(targetPath);
  content = upsertScopedField(content, "latest_run", "status", runStatus);
  content = upsertScopedField(content, "latest_run", "winner", topLevelValue(content, "winning_candidate") || "Pending");
  content = upsertScopedField(content, "latest_run", "sage_status", getScopedValue(content, "sage", "status") || "queued");
  content = upsertScopedField(content, "latest_run", "log", errorMessage);
  content = replaceScopedList(content, "latest_run", "events", [
    `Task run issue: ${errorMessage}`,
    `Awaiting manual retry or alternate unblocked task scheduling.`,
  ]);
  writeFile(targetPath, content);
}

function markSprintPausedForModelState(sprintSlug, message) {
  const targetPath = sprintFilePath(sprintSlug);
  if (!fs.existsSync(targetPath)) {
    return;
  }
  let content = readFile(targetPath);
  content = upsertScopedField(content, "latest_run", "status", "paused");
  content = upsertScopedField(content, "latest_run", "winner", topLevelValue(content, "winning_candidate") || "Pending");
  content = upsertScopedField(content, "latest_run", "sage_status", getScopedValue(content, "sage", "status") || "queued");
  content = upsertScopedField(content, "latest_run", "log", message);
  content = replaceScopedList(content, "latest_run", "events", [
    message,
    "Awaiting a valid local swarm model runtime before resuming.",
  ]);
  writeFile(targetPath, content);
}

async function runBenchmarkProject(projectArg) {
  const { project, projectSlug } = ensureBenchmarkProjectBootstrapped(projectArg);
  const tasks = [...project.tasks]
    .filter((task) => task && (task.slug || task.title))
    .sort((left, right) => Number(left.priority || 999) - Number(right.priority || 999));
  const session = currentProjectSession(projectSlug, project, tasks);
  const runtimeState = await syncModelRuntimeState();
  let progress = benchmarkProjectProgress(projectSlug, tasks);
  session.completedTasks = progress.completedTasks;
  session.issueTasks = progress.issueTasks;
  session.blockedTasks = progress.blockedTasks;
  let issues = progress.issueTasks.length;

  if (!runtimeState.validSwarm) {
    const nextTask = nextRunnableBenchmarkTask(projectSlug, tasks);
    const pauseMessage = runtimeState.pauseReason || "Invalid model state for Swarm";
    session.status = "paused";
    session.currentTask = nextTask ? `${projectSlug}--${nextTask.taskSlug}` : "";
    session.lastError = pauseMessage;
    session.updatedAt = new Date().toISOString();
    writeProjectSession(projectSlug, session);
    if (nextTask) {
      const sprintSlug = `${projectSlug}--${nextTask.taskSlug}`;
      setActiveSprint(sprintSlug);
      markSprintPausedForModelState(sprintSlug, pauseMessage);
    }
    console.log(`project=${projectSlug}`);
    console.log(`project_status=paused`);
    console.log(`reason=${pauseMessage}`);
    return;
  }

  while (true) {
    const loopRuntimeState = await syncModelRuntimeState();
    if (!loopRuntimeState.validSwarm) {
      const pauseMessage = loopRuntimeState.pauseReason || "Invalid model state for Swarm";
      session.status = "paused";
      session.lastError = pauseMessage;
      session.updatedAt = new Date().toISOString();
      writeProjectSession(projectSlug, session);
      if (session.currentTask) {
        markSprintPausedForModelState(session.currentTask, pauseMessage);
      }
      console.log(`project=${projectSlug}`);
      console.log(`project_status=paused`);
      console.log(`reason=${pauseMessage}`);
      return;
    }
    const nextTask = nextRunnableBenchmarkTask(projectSlug, tasks);
    if (!nextTask) {
      break;
    }
    const sprintSlug = `${projectSlug}--${nextTask.taskSlug}`;
    session.status = "running";
    session.currentTask = sprintSlug;
    session.updatedAt = new Date().toISOString();
    writeProjectSession(projectSlug, session);
    setActiveSprint(sprintSlug);
    console.log(`project=${projectSlug}`);
    console.log(`task=${nextTask.taskSlug}`);
    console.log(`sprint=${sprintSlug}`);
    try {
      await runSwarm(sprintSlug);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      markSprintRunIssue(sprintSlug, message, "failed");
      if (!session.issueTasks.includes(sprintSlug)) {
        session.issueTasks.push(sprintSlug);
      }
      session.lastError = message;
      session.updatedAt = new Date().toISOString();
      writeProjectSession(projectSlug, session);
      console.log(`task_status=failed`);
      console.log(`sage_status=queued`);
      console.log(`winner=pending`);
      console.log(`weighted=0`);
      issues += 1;
      progress = benchmarkProjectProgress(projectSlug, tasks);
      session.completedTasks = progress.completedTasks;
      session.issueTasks = progress.issueTasks;
      session.blockedTasks = progress.blockedTasks;
      continue;
    }
    const finalState = benchmarkProjectTaskState(projectSlug, nextTask.taskSlug);
    console.log(`task_status=${finalState.latestRunStatus}`);
    console.log(`sage_status=${finalState.sageStatus}`);
    console.log(`winner=${finalState.winner || "pending"}`);
    console.log(`weighted=${finalState.weighted}`);
    if (!finalState.complete) {
      markSprintRunIssue(sprintSlug, `Project task did not complete cleanly; latest_run=${finalState.latestRunStatus} sage=${finalState.sageStatus}`, "interrupted");
      if (!session.issueTasks.includes(sprintSlug)) {
        session.issueTasks.push(sprintSlug);
      }
      session.lastError = `Task ${sprintSlug} did not complete cleanly`;
      session.updatedAt = new Date().toISOString();
      writeProjectSession(projectSlug, session);
      issues += 1;
      progress = benchmarkProjectProgress(projectSlug, tasks);
      session.completedTasks = progress.completedTasks;
      session.issueTasks = progress.issueTasks;
      session.blockedTasks = progress.blockedTasks;
      continue;
    }
    progress = benchmarkProjectProgress(projectSlug, tasks);
    session.completedTasks = progress.completedTasks;
    session.issueTasks = progress.issueTasks;
    session.blockedTasks = progress.blockedTasks;
    session.lastError = "";
    session.updatedAt = new Date().toISOString();
    writeProjectSession(projectSlug, session);
  }

  const total = tasks.length;
  progress = benchmarkProjectProgress(projectSlug, tasks);
  const incomplete = progress.remainingTasks;
  let qa = null;
  if (incomplete.length === 0) {
    qa = runProjectIntegrationQa(projectSlug, project);
  }
  session.currentTask = "";
  session.updatedAt = new Date().toISOString();
  session.status = incomplete.length === 0
    ? (qa?.passed === false ? "follow_up_needed" : "completed")
    : issues > 0 ? "partial" : "idle";
  session.completedTasks = progress.completedTasks;
  session.issueTasks = progress.issueTasks;
  session.blockedTasks = progress.blockedTasks;
  session.followUpTasks = qa?.followUpTask ? [qa.followUpTask.slug] : [];
  session.qa = qa;
  session.completedAt = new Date().toISOString();
  writeProjectSession(projectSlug, session);
  console.log(`project=${projectSlug}`);
  console.log(`completed_tasks=${progress.completedTasks.length}/${total}`);
  console.log(`remaining_tasks=${incomplete.length}`);
  console.log(`issue_tasks=${progress.issueTasks.length}`);
  if (qa) {
    console.log(`project_qa_status=${qa.passed ? "pass" : "fail"}`);
    console.log(`project_qa_function=${qa.functionHealthy ? "pass" : "fail"}`);
    console.log(`project_qa_critic=${qa.criticHealthy ? "pass" : "fail"}`);
    if (qa.followUpTask) {
      console.log(`project_qa_followup=${qa.followUpTask.slug}`);
      console.log(`project_qa_packet=${path.relative(process.cwd(), qa.followUpTask.packetPath)}`);
    }
  }
}

function runProjectQaCommand(projectArg) {
  const { project, projectSlug } = benchmarkProjectSlug(projectArg);
  const qa = runProjectIntegrationQa(projectSlug, project);
  console.log(`project=${projectSlug}`);
  console.log(`project_qa_status=${qa.passed ? "pass" : "fail"}`);
  console.log(`project_qa_function=${qa.functionHealthy ? "pass" : "fail"}`);
  console.log(`project_qa_critic=${qa.criticHealthy ? "pass" : "fail"}`);
  console.log(`workspace_status=${qa.workspace.status}`);
  console.log(`doctor_status=${qa.workspace.doctorStatus || "unknown"}`);
  console.log(`typecheck_status=${qa.workspace.typecheckStatus || "unknown"}`);
  console.log(`critic_status=${qa.critic.status}`);
  console.log(`critic_blocking=${qa.critic.blocking}`);
  if (qa.followUpTask) {
    console.log(`project_qa_followup=${qa.followUpTask.slug}`);
    console.log(`project_qa_packet=${path.relative(process.cwd(), qa.followUpTask.packetPath)}`);
  }
}

function sectionValue(content, heading) {
  const pattern = new RegExp(`## ${heading}\\n([\\s\\S]*?)(?=\\n## |$)`);
  const match = content.match(pattern);
  return match?.[1]?.trim() ?? "";
}

function compactValue(value, fallback) {
  const cleaned = value
    .replace(/\s+/g, " ")
    .replace(/^[-*]\s*/g, "")
    .trim();
  return cleaned || fallback;
}

function compactSectionList(value, fallback) {
  const lines = value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^[-*]\s*/, ""));
  return lines.length > 0 ? lines.join(" | ") : fallback;
}

function selectLeadPersonas(config, briefContent) {
  const weighting = sectionValue(briefContent, "Philosophical Weighting").toLowerCase();
  const starters = config.starters.map((starter) => starter.name);
  const explicitMatches = starters.filter((name) => weighting.includes(name.toLowerCase()));
  if (explicitMatches.length >= 2) {
    return explicitMatches.slice(0, 2);
  }
  if (explicitMatches.length === 1) {
    const backup = starters.find((name) => name !== explicitMatches[0]);
    return backup ? [explicitMatches[0], backup] : explicitMatches;
  }
  return starters.slice(0, Math.min(2, starters.length));
}

function buildSprintYaml({ sprintId, title, leadPersonas, supportPersonas, notes }) {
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
    "  allocated_tokens: 120000",
    "  spent_tokens: 0",
    "  remaining_tokens: 120000",
    "lead_personas:",
    ...leadLines,
    "support_personas:",
    ...supportLines,
    "sage:",
    "  status: queued",
    "  current_focus: initial-acceptance-review",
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
    "winning_candidate: Pending",
    "checks:",
    "  lint: pending",
    "  typecheck: pending",
    "  playwright: pending",
    "notes:",
    ...noteLines,
    "",
  ].join("\n");
}

function emitContract(optionalSprintSlug) {
  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const sprint = readFile(targetPath);
  const title = topLevelValue(sprint, "title") || sprintSlug;
  const leadPersonas = listSectionValues(sprint, "lead_personas");
  const supportPersonas = listSectionValues(sprint, "support_personas");
  const notes = filteredCarryForwardNotes(listSectionValues(sprint, "notes"));
  const status = topLevelValue(sprint, "status") || "acceptance";
  const round = topLevelValue(sprint, "round") || "1";
  const allocated = anyLevelValue(sprint, "allocated_tokens") || "120000";
  const remaining = anyLevelValue(sprint, "remaining_tokens") || allocated;
  const context = resolveRoleContext("swarm-default");
  const hookNotes = retrospectiveHookNotes(notes);
  const isBenchmarkSprint = sprintSlug.startsWith("bench-");
  const targetFile = noteValueByPrefix(notes, "Target file: ");
  const verificationCommand = noteValueByPrefix(notes, "Verification command: ");
  if (isBenchmarkSprint) {
    const benchmarkNotes = notes.filter((note) => !note.startsWith("Pi assistant summary:"));
    const contract = [
      `# Sprint Contract: ${sprintSlug}`,
      "",
      "## Objective",
      title,
      "",
      "## Task Scope",
      `- Target file: ${targetFile || "not recorded"}`,
      `- Verification command: ${verificationCommand || "not recorded"}`,
      `- Stage: ${status} round ${round}`,
      `- Active personas: ${leadPersonas.concat(supportPersonas).join(", ") || "none recorded"}`,
      "",
      "## Requirements",
      "- Replace only the target file unless the sprint notes explicitly widen scope.",
      "- Infer required behavior from the embedded test file or verification command.",
      "- Produce runnable code, not plans, shell commands, or prose about future work.",
      "- Preserve the module export shape expected by the tests.",
      "",
      "## Success Condition",
      `- ${verificationCommand || "Verification command must exit successfully."}`,
      "- Sage should see no TODO markers, placeholder throws, or missing implementation paths.",
      "",
      "## Constraints",
      `- Context budget: requested ${context.requested}, effective ${context.effective}, model max ${context.modelMax}.`,
      `- Remaining sprint budget: ${remaining} / ${allocated} tokens.`,
      "- Ignore unrelated Heron subsystems. This benchmark evaluates only the target task.",
      "",
      "## Carry Forward Notes",
      ...(benchmarkNotes.length > 0 ? benchmarkNotes.map((note) => `- ${note}`) : ["- No carry-forward notes recorded."]),
      "",
    ].join("\n");

    const targetContractPath = path.join(contractsDir, `${sprintSlug}.md`);
    writeFile(targetContractPath, contract);
    console.log(targetContractPath);
    return;
  }
  const contract = [
    `# Sprint Contract: ${sprintSlug}`,
    "",
    "## Objective",
    title,
    "",
    "## Technical Contract",
    `- Inputs: active sprint state from \`.heron/sprints/active/${sprintSlug}.yaml\`.`,
    `- Outputs: an implementation that satisfies the sprint objective and survives Sage review.`,
    `- Interfaces: preserve existing Heron CLI, TUI, and local file contracts unless the sprint notes say otherwise.`,
    `- Performance bounds: stay within the local-first scaffold and avoid unnecessary complexity.`,
    `- Context budget: requested ${context.requested}, effective ${context.effective}, model max ${context.modelMax}; ${remaining} / ${allocated} tokens remaining for the sprint budget.`,
    `- Non-goals: do not rewrite unrelated Heron subsystems while executing this unit.`,
    "",
    "## Acceptance Criteria",
    `- Move the sprint from \`${status}\` round ${round} toward a verifiable completion state.`,
    `- Preserve compatibility with the current starter roster: ${leadPersonas.concat(supportPersonas).join(", ") || "none recorded"}.`,
    `- Respect carried-forward notes and references from the prior sprint chain.`,
    "",
    "## Sage Grading Weights",
    "- Quality: 0.35",
    "- Originality: 0.15",
    "- Craft: 0.25",
    "- Functionality: 0.25",
    "",
    "## Reference Guidelines",
    `- Persona: lead with ${leadPersonas.join(", ") || "the configured starter roster"}.`,
    "- Domain docs: .heron/personas/, .heron/ROSTER.md, Heron_Design_Documentation.md",
    `- Existing code: .heron/tools/heron.js, tui/, playwright_mcp_server/`,
    "",
    "## Verification Plan",
    "- Type checker: `npm run heron:typecheck`",
    "- Linter: not configured; rely on typecheck and targeted review",
    "- Runtime checks: `npm run heron:doctor`",
    "- Playwright MCP checks: use the Sage server where browser validation is relevant",
    "",
    "## Retrospective Hooks",
    `- What should be captured if this sprint wins: ${hookNotes[0] ?? "Record the key implementation decision and why it won."}`,
    `- What failure modes should be remembered if it loses: ${hookNotes[1] ?? "Record the concrete regression or unmet contract."}`,
    "",
    "## Carry Forward Notes",
    ...(notes.length > 0 ? notes.map((note) => `- ${note}`) : ["- No carry-forward notes recorded."]),
    "",
  ].join("\n");

  const targetContractPath = path.join(contractsDir, `${sprintSlug}.md`);
  writeFile(targetContractPath, contract);
  console.log(targetContractPath);
}

function emitPiHandoff(personaName, optionalSprintSlug, options = {}) {
  if (!personaName) {
    throw new Error("emit-pi-handoff requires a persona name");
  }

  const personaEntry = findPersonaEntry(personaName);
  if (!personaEntry) {
    throw new Error(`Unknown persona: ${personaName}`);
  }

  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const executionRoot = path.resolve(options.workspaceDir || process.cwd());
  const workspaceSprintPath = path.join(executionRoot, ".heron", "sprints", "active", `${sprintSlug}.yaml`);
  const sprint = fs.existsSync(workspaceSprintPath) ? readFile(workspaceSprintPath) : readFile(targetPath);
  const contractPath = path.join(contractsDir, `${sprintSlug}.md`);
  if (!fs.existsSync(contractPath)) {
    throw new Error(`Sprint contract missing: ${contractPath}. Run emit-contract first.`);
  }

  const personaPath = path.join(rootDir, personaEntry.path.startsWith(".heron/") ? personaEntry.path.slice(".heron/".length) : personaEntry.path.replace(/^\.\//, ""));
  const personaContent = readFile(personaPath);
  const contractContent = readFile(contractPath);
  const modelAlias = getRoleModelAlias(`agent:${personaName}`);
  const runtime = resolvePiRuntime(modelAlias);
  const modelConfig = runtime.modelConfig;
  const title = topLevelValue(sprint, "title") || sprintSlug;
  const executionMode = inferPersonaExecutionMode(sprint, sprintSlug, options.phaseName || "");
  const context = resolveRoleContext("swarm-default");
  const configuredThinking = getRoleThinkingSetting(`agent:${personaName}`) || getRoleThinkingSetting("swarm-default") || "medium";
  const thinking = effectivePiBotThinking(runtime, configuredThinking);
  const configuredTemperature = getRoleTemperatureSetting(`agent:${personaName}`) || getRoleTemperatureSetting("swarm-default") || "";
  const temperature = resolvePersonaModeTemperature(personaName, executionMode, configuredTemperature);
  const modeOverlayLines = personaModeOverlayLines(personaName, executionMode);
  const checks = [
    `lint=${anyLevelValue(sprint, "lint") || "pending"}`,
    `typecheck=${anyLevelValue(sprint, "typecheck") || "pending"}`,
    `playwright=${anyLevelValue(sprint, "playwright") || "pending"}`,
  ].join(", ");
  const promptSlug = slugify(`${sprintSlug}-${personaName}`);
  const promptPath = path.join(piPromptsDir, `${promptSlug}.md`);
  const taskPacket = sprintTaskPacketForWorkspace(executionRoot, sprintSlug);
  const scope = structuredOutputScopeForSprint(sprint, taskPacket);
  const verificationCommand = noteValueByPrefix(listSectionValues(sprint, "notes"), "Verification command: ") || "";
  const verificationContextFiles = referencedLocalFilesFromVerificationCommand(verificationCommand);
  const snapshotScope = {
    ...scope,
    contextFiles: uniquePaths([...(scope.contextFiles || []), ...verificationContextFiles]),
  };
  const workspaceSnapshot = structuredOutputWorkspaceSnapshot(snapshotScope, executionRoot);
  const qwenThinkTagGuard = runtime.modelConfig.provider === "openai-compatible"
    && /^Qwen\/Qwen3\.5-/i.test(runtime.model || runtime.modelConfig.model || "")
    ? "<think></think>\n\n"
    : "";
  const isBenchmarkTask = sprintSlug.startsWith("bench-")
    || scope.targetFile.includes(".heron/benchmarks/tasks/")
    || scope.targetFile.includes(".heron/benchmarks/live_tasks/");
  const localStructuredOutputMode = runtime.modelConfig.provider === "openai-compatible" && Boolean(scope.mode);
  const directWorkspaceEditMode = localStructuredOutputMode && isBenchmarkTask;
  const currentTargetContent = scope.targetFile
    ? readFile(path.join(executionRoot, scope.targetFile))
    : "";
  const directTaskDirRelative = directWorkspaceEditMode && scope.targetFile
    ? path.dirname(scope.targetFile)
    : "";
  const localTargetPath = directWorkspaceEditMode && scope.targetFile
    ? path.basename(scope.targetFile)
    : scope.targetFile;
  const localVerificationCommand = directWorkspaceEditMode && verificationCommand && directTaskDirRelative
    ? verificationCommand.split(directTaskDirRelative.replace(/\\/g, "/") + "/").join("")
    : verificationCommand;
  const targetFileLooksIncomplete = /TODO|throw new Error\(["'`]TODO/i.test(currentTargetContent);
  scope.requireWrite = targetFileLooksIncomplete;
  const benchmarkCarryForwardNotes = isBenchmarkTask
    ? listSectionValues(sprint, "notes").filter((note) => {
        const normalized = normalizeSprintNote(note);
        if (!normalized) {
          return false;
        }
        return (
          normalized.startsWith("Previous winner:")
          || normalized.startsWith("Polish phase:")
          || normalized.startsWith("Polish branch:")
          || normalized.startsWith("Polish incumbent score:")
          || normalized.startsWith("Sage advice round ")
          || normalized.startsWith("Carry forward incumbent summary:")
          || normalized.startsWith("Repair target:")
        );
      })
    : [];
  const isPolishBenchmark = benchmarkCarryForwardNotes.some((note) => /^Polish phase:/i.test(note) || /^Polish persona:/i.test(note));
  const mustChangeBenchmarkTarget = benchmarkCarryForwardNotes.some((note) => /requires a code change\. a no-op is a fail\./i.test(note));
  const benchmarkAssertions = uniquePaths([
    ...(((benchmarkPackEntryForTask(personaName, executionMode, scope.targetFile) || {}).verification_assertions || [])
      .map((item) => String(item || "").trim())
      .filter(Boolean)),
    ...((taskPacket?.acceptance_checks || []).map((item) => String(item || "").trim()).filter(Boolean)),
    ...((taskPacket?.integration_contracts || []).map((item) => String(item || "").trim()).filter(Boolean)),
  ]);
  const benchmarkPackEntry = benchmarkPackEntryForTask(personaName, executionMode, scope.targetFile);
  const benchmarkWhy = String(benchmarkPackEntry?.why || taskPacket?.notes || taskPacket?.goal || "").trim();
  const benchmarkExpectedMove = String(benchmarkPackEntry?.expected_move || taskPacket?.goal || "").trim();
  const benchmarkTaskHints = (benchmarkPackEntry?.task_hints || [])
    .map((item) => String(item || "").trim())
    .filter(Boolean);
  const benchmarkAvoidPatterns = (benchmarkPackEntry?.avoid_patterns || [])
    .map((item) => String(item || "").trim())
    .filter(Boolean);
  const concisePersonaGuidance = personaContent
    .split("\n")
    .map((line) => line.trimEnd())
    .filter(Boolean)
    .slice(0, 14)
    .join("\n");
  const personaPrinciples = relevantPersonaPrinciples(personaName, 3);
  const structuredOutputContractLines = localStructuredOutputMode && !directWorkspaceEditMode
    ? [
        "",
        "## Local Output Contract",
        "Return exact file blocks only:",
        "[[HERON_FILE relative/path]]",
        "```language",
        "<full file content>",
        "```",
        "[[/HERON_FILE]]",
        "Optional summary block:",
        "[[HERON_SUMMARY]]",
        "<one short paragraph>",
        "[[/HERON_SUMMARY]]",
        `Allowed edit scope: ${(scope.editScope || []).join(", ") || scope.targetFile}`,
        "Do not ask to read files. Use the workspace snapshot below as the source of truth.",
        "Do not output bash commands, shell fences, or verification commands as file content.",
        ...(mustChangeBenchmarkTarget ? [] : ["If the target is already correct, emit only [[HERON_SUMMARY]]."]),
        ...(targetFileLooksIncomplete || mustChangeBenchmarkTarget
          ? [
              targetFileLooksIncomplete
                ? `The target file ${scope.targetFile} is incomplete and must be replaced with working code.`
                : `The target file ${scope.targetFile} must be replaced with an updated working implementation.`,
              "Your response is invalid unless it contains a [[HERON_FILE ...]] block for the target file.",
              "Do not return only a summary.",
            ]
          : []),
        ...(isBenchmarkTask
          ? [
              "",
              "## Required Sequence",
              "1. Infer the exact behavior from all embedded verification files, not just the public test.",
              `2. Emit [[HERON_FILE ${scope.targetFile}]] with the full replacement file contents.`,
              "3. Optionally emit [[HERON_SUMMARY]].",
            ]
          : []),
        "",
        "## Workspace Snapshot",
        ...workspaceSnapshot,
      ]
    : [];
  const prompt = isBenchmarkTask && directWorkspaceEditMode
    ? [
        qwenThinkTagGuard,
        `# Persona Pack Task: ${sprintSlug} / ${personaName}`,
        "",
        `You are ${personaName}.`,
        `You are operating inside the task directory and must edit ${localTargetPath} directly using the available tools.`,
        "Do the work in the workspace, then stop with a short plain-text completion note.",
        "",
        "## Persona Guidance",
        concisePersonaGuidance,
        "",
        ...(personaPrinciples.length > 0
          ? [
              "## Persona Principles",
              ...formatPersonaPrincipleBullets(personaPrinciples),
              "",
            ]
          : []),
        "## Mode Overlay",
        `- Mode: ${executionMode}`,
        `- Suggested temperature: ${temperature || "provider-default"}`,
        "",
        "## Round Context",
        `- Time budget: up to ${promptRoundBudgetLabel(taskPacket)} for this round.`,
        "- Other personas are solving the same task from different angles.",
        `- Your best chance of winning is to lean into ${personaName}'s strengths without sacrificing correctness.`,
        executionMode === "polish"
          ? "- Use the budget to make one narrow, high-confidence improvement; do not churn a passing incumbent."
          : "- Use the budget to harden edge cases if they are cheap to verify; do not churn the code just to appear distinctive.",
        "",
        "## Task",
        ...(benchmarkWhy ? [`- Why: ${benchmarkWhy}`] : []),
        ...(benchmarkExpectedMove ? [`- Expected move: ${benchmarkExpectedMove}`] : []),
        `- Target file: ${localTargetPath}`,
        `- Verification command: ${localVerificationCommand || "none"}`,
        ...(benchmarkWhy || benchmarkExpectedMove ? [] : [`- Title: ${title}`]),
        "",
        ...(benchmarkAssertions.length > 0
          ? [
              "## Acceptance Assertions",
              ...benchmarkAssertions.map((item) => `- ${item}`),
              "",
            ]
          : []),
        ...(benchmarkCarryForwardNotes.length > 0
          ? [
              "## Carry Forward Notes",
              ...benchmarkCarryForwardNotes.map((note) => `- ${note}`),
              "",
            ]
          : []),
        ...(benchmarkTaskHints.length > 0
          ? [
              "## Task Hints",
              ...benchmarkTaskHints.map((item) => `- ${item}`),
              "",
            ]
          : []),
        ...(benchmarkAvoidPatterns.length > 0
          ? [
              "## Avoid",
              ...benchmarkAvoidPatterns.map((item) => `- ${item}`),
              "",
            ]
          : []),
        "## Rules",
        ...compactBenchmarkModeRules(executionMode),
        "- Edit only the target file unless the task packet explicitly requires another scoped file.",
        "- Preserve the expected module export shape.",
        "- Before your first tool call, emit one short line exactly like `Strategy: tighten parser edges` using 3-6 words.",
        "- Work directly; do not explain your plan.",
        "- Do not paste the full file into your final answer.",
        "- Do not narrate verification.",
        "- Do not output shell commands.",
        "- The embedded assertions are sufficient; do not spend this round rereading the verification files.",
        ...(isPolishBenchmark
          ? [
              "- Treat the incumbent as the default winner.",
              "- Repair only the exact failing behavior named in the carry-forward notes.",
              "- Do not broaden accepted states, inputs, or transitions unless the repair target explicitly requires it.",
            ]
          : []),
        "",
        "## Completion Contract",
        `- Make the edit directly in ${localTargetPath}.`,
        "- Open with `Strategy: <3-6 words>` before using tools.",
        "- Your final answer should be one short sentence, not code.",
        "",
        "## Current Target File",
        `### ${localTargetPath}`,
        `\`\`\`${path.extname(localTargetPath).replace(/^\./, "") || "text"}`,
        currentTargetContent.trimEnd(),
        "```",
        "",
      ].join("\n")
    : isBenchmarkTask && localStructuredOutputMode
    ? [
        qwenThinkTagGuard,
        `# Heron Task: ${sprintSlug} / ${personaName}`,
        "",
        `You are ${personaName}.`,
        "Follow the persona guidance, but optimize for a direct working solution over narration.",
        "",
        "## Persona Guidance",
        concisePersonaGuidance,
        ...(modeOverlayLines.length > 0 ? ["", ...modeOverlayLines] : []),
        "",
        "## Task",
        `- Sprint: ${sprintSlug}`,
        `- Title: ${title}`,
        `- Target file: ${scope.targetFile}`,
        `- Verification command: ${verificationCommand || "none"}`,
        "",
        ...(benchmarkCarryForwardNotes.length > 0
          ? [
              "## Carry Forward Notes",
              ...benchmarkCarryForwardNotes.map((note) => `- ${note}`),
              "",
            ]
          : []),
        ...(mustChangeBenchmarkTarget
          ? [
              "## Required Delta",
              "- This polish example must change the target file.",
              "- Public tests alone are not sufficient; satisfy every embedded verification file.",
              "- Keep existing passing behavior and add only the narrow behavior required by the carry-forward notes.",
              "",
            ]
          : []),
        "## Rules",
        "- Replace only the target file.",
        "- Preserve the expected module export shape.",
        "- Do not explain your plan.",
        "- Do not narrate verification.",
        "- Produce the file replacement directly.",
        ...(isPolishBenchmark
          ? [
              "- Treat the incumbent as the default winner. If you cannot prove a safer change, leave the file unchanged and emit only [[HERON_SUMMARY]].",
              "- Repair only the exact failing behavior named in the carry-forward notes.",
              "- Do not broaden accepted states, inputs, or transitions unless the repair target explicitly says a valid case is missing.",
              "- If the repair target says to reject unsupported cases, make the logic narrower rather than more permissive.",
            ]
          : []),
        ...(benchmarkCarryForwardNotes.some((note) => /^Sage advice round /i.test(note))
          ? [
              "- Use the Sage advice above to repair the last concrete failure instead of rewriting blindly.",
              "- Preserve already-working behavior unless the advice shows it is wrong.",
            ]
          : []),
        ...structuredOutputContractLines,
        "",
      ].join("\n")
    : [
    qwenThinkTagGuard,
    `# Heron Pi Handoff: ${sprintSlug} / ${personaName}`,
    "",
    "You are executing a Heron sprint through the local pi CLI runtime.",
    "",
    "## Persona",
    personaContent,
    ...(modeOverlayLines.length > 0 ? ["", ...modeOverlayLines] : []),
    "",
    "## Active Sprint Summary",
    `- Sprint: ${sprintSlug}`,
    `- Title: ${title}`,
    `- Model alias: ${modelAlias}`,
    `- Registry provider/model: ${modelConfig.provider} / ${modelConfig.model}`,
    `- Pi runtime provider/model: ${runtime.provider} / ${runtime.model}`,
    `- Endpoint: ${modelConfig.location || "default-provider-endpoint"}`,
    `- Credential source: ${runtimeCredentialSource(modelConfig)}`,
    `- Thinking / temperature: ${thinking} / ${temperature || "provider-default"}`,
    `- Context request/effective: ${context.requested} / ${context.effective}`,
    `- Context pressure: ${context.pressure}${context.anxiety ? " (anxiety-risk)" : ""}`,
    ...(runtime.modelsJsonPath ? [`- Project Pi override: ${path.relative(process.cwd(), runtime.modelsJsonPath)}`] : []),
    `- Current checks: ${checks}`,
    "",
    "## Sprint Contract",
    contractContent,
    "",
    "## Execution Instruction",
    "Implement the sprint objective in the local workspace while staying faithful to the persona and contract.",
    "Prefer minimal, high-signal changes. Keep verification explicit. If you touch code, explain what changed and why in terms of the contract.",
    "Do not emit `<think>` tags or hidden-reasoning scaffolding in the visible response.",
    ...(isBenchmarkTask
      ? [
          "For benchmark tasks, replace the target file with code that passes the provided verification command.",
          "Do not narrate verification steps. Do not describe what you would do. Produce the file replacement directly.",
          "Use the embedded target file and test snapshot as the source of truth.",
        ]
      : []),
    ...structuredOutputContractLines,
    "",
  ].join("\n");

  writeFile(promptPath, prompt);

  const relativePromptPath = path.relative(process.cwd(), promptPath);
  const suggestedCommand = [
    "node .heron/tools/heron.js run-pi-bot",
    JSON.stringify(personaName),
    sprintSlug,
  ].join(" ");

  console.log(promptPath);
  console.log(`prompt_branch=${isBenchmarkTask ? (directWorkspaceEditMode ? "benchmark-direct-edit" : (localStructuredOutputMode ? "benchmark-structured-output" : "generic")) : "generic"}`);
  console.log(`prompt_scope_mode=${scope.mode || "none"}`);
  console.log(`prompt_is_benchmark=${isBenchmarkTask ? "yes" : "no"}`);
  console.log(`prompt_direct_workspace_edit=${directWorkspaceEditMode ? "yes" : "no"}`);
  console.log(`pi_provider=${runtime.provider}`);
  console.log(`pi_model=${runtime.model}`);
  if (runtime.modelsJsonPath) {
    console.log(`pi_models_json=${path.relative(process.cwd(), runtime.modelsJsonPath)}`);
  } else if (runtime.baseUrl) {
    console.log(`pi_base_url=${runtime.baseUrl}`);
  }
  console.log(suggestedCommand);
}

function emitManagerHandoff(optionalSprintSlug) {
  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const sprint = readFile(targetPath);
  const contractPath = path.join(contractsDir, `${sprintSlug}.md`);
  if (!fs.existsSync(contractPath)) {
    throw new Error(`Sprint contract missing: ${contractPath}. Run emit-contract first.`);
  }

  const contractContent = readFile(contractPath);
  const modelAlias = getRoleModelAlias("manager");
  const runtime = resolvePiRuntime(modelAlias, "manager");
  const modelConfig = runtime.modelConfig;
  const title = topLevelValue(sprint, "title") || sprintSlug;
  const context = resolveRoleContext("manager");
  const thinking = getRoleThinkingSetting("manager") || "medium";
  const temperature = getRoleTemperatureSetting("manager") || "";
  const notes = filteredCarryForwardNotes(listSectionValues(sprint, "notes"));
  const checks = [
    `lint=${anyLevelValue(sprint, "lint") || "pending"}`,
    `typecheck=${anyLevelValue(sprint, "typecheck") || "pending"}`,
    `playwright=${anyLevelValue(sprint, "playwright") || "pending"}`,
  ].join(", ");
  const promptSlug = slugify(`${sprintSlug}-manager`);
  const promptPath = path.join(piPromptsDir, `${promptSlug}.md`);
  const prompt = [
    `# Heron Manager Handoff: ${sprintSlug}`,
    "",
    "You are the Heron flagship manager.",
    "",
    "## Agentic Harness: Claude Code (Python/Rust Mirror)",
    "You are operating within an advanced agentic harness that mirrors Claude Code's internal structure and reasoning patterns.",
    "The source code for this harness is available in your knowledge base at `.heron/knowledge/claw-code/`.",
    "This harness provides specialized skills, personas, and systematic tool-use loops designed for high-performance engineering.",
    "Use your understanding of this harness to maintain architectural discipline and drive the swarm with precision.",
    "",
    "## Active Sprint Summary",
    `- Sprint: ${sprintSlug}`,
    `- Title: ${title}`,
    `- Role: flagship-manager`,
    `- Model alias: ${modelAlias}`,
    `- Registry provider/model: ${modelConfig.provider} / ${modelConfig.model}`,
    `- Pi runtime provider/model: ${runtime.provider} / ${runtime.model}`,
    `- Auth source: ${runtime.authSource || runtimeCredentialSource(modelConfig)}`,
    `- Thinking / temperature: ${thinking} / ${temperature || "provider-default"}`,
    `- Context request/effective: ${context.requested} / ${context.effective}`,
    `- Context pressure: ${context.pressure}${context.anxiety ? " (anxiety-risk)" : ""}`,
    `- Current checks: ${checks}`,
    "",
    "## Duties",
    "- Review the active sprint state and contract.",
    "- Produce a concise execution plan for the swarm.",
    "- Identify the main engineering risks and verification priorities.",
    "- Recommend which personas should lead and what they should optimize for.",
    "",
    "## Sprint Contract",
    contractContent,
    "",
    "## Carry Forward Notes",
    ...(notes.length > 0 ? notes.map((note) => `- ${note}`) : ["- No carry-forward notes recorded."]),
    "",
    "## Output Format",
    "- Executive summary",
    "- Recommended lead/support bot strategy",
    "- Main risks",
    "- Verification plan",
    "",
  ].join("\n");

  writeFile(promptPath, prompt);
  return {
    promptPath,
    modelAlias,
    runtime,
    promptContent: prompt,
    sprintSlug,
  };
}

function latestAssistantMessageFromSession(sessionPath) {
  const content = readFile(sessionPath);
  const lines = content.split("\n").filter(Boolean);
  const messages = lines
    .map((line) => {
      try {
        return JSON.parse(line);
      } catch {
        return null;
      }
    })
    .map((entry) => {
      if (!entry || entry.type !== "message") {
        return null;
      }
      if (entry.message && typeof entry.message === "object") {
        return entry.message;
      }
      return entry;
    })
    .filter((entry) => entry && entry.role === "assistant");

  const latest = messages[messages.length - 1];
  if (!latest) {
    return "";
  }

  const contentField = Array.isArray(latest.content) ? latest.content : [];
  const textParts = contentField
    .map((part) => {
      if (typeof part === "string") {
        return part;
      }
      if (part && typeof part === "object") {
        if (typeof part.text === "string") {
          return part.text;
        }
        if (typeof part.content === "string") {
          return part.content;
        }
      }
      return "";
    })
    .filter(Boolean);

  return textParts.join("\n").trim();
}

function structuredOutputScopeForSprint(sprintContent, taskPacket) {
  if (taskPacket && typeof taskPacket === "object") {
    const verification = Array.isArray(taskPacket.verification_commands) ? taskPacket.verification_commands : [];
    const derivedVerificationFiles = verification.flatMap((command) => {
      const match = String(command).match(/(?:^|\s)([./A-Za-z0-9_-]+\.(?:js|cjs|mjs|ts|tsx|py|sh|yaml|yml|json|md))(?:\s|$)/g) || [];
      return match.map((token) => token.trim()).map((token) => token.replace(/^\.\//, ""));
    });
    return {
      mode: taskPacket.workspace_mode === "vacuum" ? "vacuum-task-packet" : "",
      targetFile: String(taskPacket.target_file || "").replace(/^\.\//, ""),
      editScope: uniquePaths([
        ...(Array.isArray(taskPacket.edit_scope) ? taskPacket.edit_scope : []),
        ...(taskPacket.target_file ? [taskPacket.target_file] : []),
      ]),
      contextFiles: uniquePaths([
        ...(Array.isArray(taskPacket.reference_files) ? taskPacket.reference_files : []),
        ...(Array.isArray(taskPacket.edit_scope) ? taskPacket.edit_scope : []),
        ...(taskPacket.target_file ? [taskPacket.target_file] : []),
        ...derivedVerificationFiles,
      ]),
    };
  }
  const notes = listSectionValues(sprintContent, "notes");
  const targetFile = noteValueByPrefix(notes, "Target file: ").replace(/^\.\//, "");
  const verificationCommand = noteValueByPrefix(notes, "Verification command: ");
  const derivedVerificationFiles = (String(verificationCommand).match(/(?:^|\s)([./A-Za-z0-9_-]+\.(?:js|cjs|mjs|ts|tsx|py|sh|yaml|yml|json|md))(?:\s|$)/g) || [])
    .map((token) => token.trim())
    .map((token) => token.replace(/^\.\//, ""));
  if (!targetFile) {
    return { mode: "", targetFile: "", editScope: [], contextFiles: [] };
  }
  return {
    mode: "target-file",
    targetFile,
    editScope: [targetFile],
    contextFiles: uniquePaths([targetFile, ...derivedVerificationFiles]),
  };
}

function structuredOutputWorkspaceSnapshot(scope, workspaceDir) {
  const files = uniquePaths(scope.contextFiles || []);
  if (files.length === 0) {
    return [];
  }
  return files.flatMap((relativePath) => {
    const absolutePath = path.join(workspaceDir, relativePath);
    if (!fs.existsSync(absolutePath) || !fs.statSync(absolutePath).isFile()) {
      return [];
    }
    const language = path.extname(relativePath).replace(/^\./, "") || "text";
    return [
      `### ${relativePath}`,
      `\`\`\`${language}`,
      readFile(absolutePath).trimEnd(),
      "```",
      "",
    ];
  });
}

function extractStructuredAssistantOutput(text, scope) {
  const raw = String(text || "").trim();
  const writes = [];
  const filePattern = /\[\[HERON_FILE\s+([^\]]+)\]\]\s*```[^\n]*\n([\s\S]*?)\n```\s*\[\[\/HERON_FILE\]\]/g;
  const codeLike = (value) => /(?:^|\n)(function\s+\w+\s*\(|class\s+\w+|const\s+\w+\s*=|let\s+\w+\s*=|var\s+\w+\s*=|module\.exports\s*=|exports\.\w+\s*=)/.test(String(value || ""));
  let match = filePattern.exec(raw);
  while (match) {
    writes.push({
      relativePath: String(match[1] || "").trim().replace(/^\.\//, ""),
      content: match[2] ?? "",
    });
    match = filePattern.exec(raw);
  }
  if (writes.length === 0 && scope.targetFile) {
    const fencedBlocks = [...raw.matchAll(/```([^\n]*)\n([\s\S]*?)\n```/g)];
    const fallbackContent = fencedBlocks
      .map((entry) => ({ language: String(entry[1] || "").trim().toLowerCase(), content: entry[2] || "" }))
      .find((entry) => !["bash", "sh", "shell", "text"].includes(entry.language) && codeLike(entry.content))
      ?.content || (codeLike(raw) ? raw : "");
    if (String(fallbackContent || "").trim()) {
      writes.push({
        relativePath: scope.targetFile,
        content: fallbackContent.trimEnd(),
      });
    }
  }
  const summaryMatch = raw.match(/\[\[HERON_SUMMARY\]\]\s*([\s\S]*?)\s*\[\[\/HERON_SUMMARY\]\]/);
  return {
    writes,
    summary: sanitizeSummaryText(summaryMatch?.[1] || raw).slice(0, 280),
  };
}

function sanitizeSummaryText(text) {
  const cleaned = String(text || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, " ")
    .replace(/<\/think>/gi, " ")
    .replace(/\[\[HERON_FILE[^\]]*\]\]/g, " ")
    .replace(/\[\[\/HERON_FILE\]\]/g, " ")
    .replace(/\[\[HERON_SUMMARY\]\]/g, " ")
    .replace(/\[\[\/HERON_SUMMARY\]\]/g, " ")
    .replace(/`{3}[\s\S]*?`{3}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned;
}

function applyStructuredAssistantOutput(sessionPath, workspaceDir, scope) {
  const parsed = extractStructuredAssistantOutput(latestAssistantMessageFromSession(sessionPath), scope);
  if (parsed.writes.length === 0) {
    if (scope.requireWrite) {
      throw new Error(`Structured local-Qwen run did not replace required target file: ${scope.targetFile}`);
    }
    return { files: [], summary: parsed.summary };
  }

  const allowedWrites = new Set(uniquePaths(scope.editScope || []));
  const appliedFiles = [];
  for (const write of parsed.writes) {
    if (!write.relativePath) {
      continue;
    }
    const absolutePath = path.resolve(workspaceDir, write.relativePath);
    const relativePath = normalizedRelativePath(workspaceDir, absolutePath);
    if (relativePath.startsWith("..")) {
      throw new Error(`Structured local-Qwen write escaped workspace: ${write.relativePath}`);
    }
    if (allowedWrites.size > 0 && !allowedWrites.has(relativePath)) {
      throw new Error(`Structured local-Qwen write outside allowed scope: ${relativePath}`);
    }
    ensureParentDir(absolutePath);
    writeFile(absolutePath, write.content.endsWith("\n") ? write.content : `${write.content}\n`);
    appliedFiles.push(relativePath);
  }

  return {
    files: appliedFiles,
    summary: parsed.summary,
  };
}

function isLowSignalSummary(text) {
  const cleaned = sanitizeSummaryText(text).toLowerCase();
  if (!cleaned) {
    return true;
  }
  if (cleaned.length < 40) {
    return true;
  }
  const lowSignalPatterns = [
    /^i need to (read|inspect|review|understand|examine)\b/,
    /^i('| wi)?ll (start|begin|first)\b/,
    /^let me (start|begin|first)\b/,
    /^i('| wi)?ll execute this\b/,
    /\bbefore making any changes\b/,
    /\bunderstand the current codebase\b/,
    /\bread(ing)? the active sprint state\b/,
  ];
  return lowSignalPatterns.some((pattern) => pattern.test(cleaned));
}

function piSessionSummary(sessionPath) {
  const assistantText = sanitizeSummaryText(latestAssistantMessageFromSession(sessionPath));
  if (!assistantText || isLowSignalSummary(assistantText)) {
    return "";
  }
  return assistantText.slice(0, 280);
}

function normalizeSprintNote(note) {
  return String(note || "").replace(/\s+/g, " ").trim();
}

function filteredCarryForwardNotes(notes) {
  const latest = {
    piSummary: "",
    managerSummary: "",
    previousWinner: "",
    inheritedFrom: "",
    retrospectiveReference: "",
  };
  const durable = [];
  const seenDurable = new Set();
  for (const note of notes) {
    const normalized = normalizeSprintNote(note);
    if (!normalized) {
      continue;
    }
    if (normalized.includes("No assistant summary extracted.")) {
      continue;
    }
    if (normalized.startsWith("Imported Pi session:")) {
      continue;
    }
    if (normalized.startsWith("Manager run:")) {
      continue;
    }
    if (normalized.startsWith("Swarm run success:") || normalized.startsWith("Swarm run failure:") || normalized.startsWith("Swarm round:")) {
      continue;
    }
    if (normalized.startsWith("Pi assistant summary:")) {
      const summary = normalized.slice("Pi assistant summary:".length).trim();
      if (isLowSignalSummary(summary)) {
        continue;
      }
      latest.piSummary = `Pi assistant summary: ${summary}`;
      continue;
    }
    if (normalized.startsWith("Manager summary:")) {
      const summary = normalized.slice("Manager summary:".length).trim();
      if (isLowSignalSummary(summary)) {
        continue;
      }
      latest.managerSummary = `Manager summary: ${summary}`;
      continue;
    }
    if (normalized.startsWith("Previous winner:")) {
      latest.previousWinner = normalized;
      continue;
    }
    if (normalized.startsWith("Inherited from:")) {
      latest.inheritedFrom = normalized;
      continue;
    }
    if (normalized.startsWith("Retrospective reference:")) {
      latest.retrospectiveReference = normalized;
      continue;
    }
    if (seenDurable.has(normalized)) {
      continue;
    }
    seenDurable.add(normalized);
    durable.push(normalized);
  }
  return [
    latest.piSummary,
    latest.managerSummary,
    latest.previousWinner,
    latest.inheritedFrom,
    ...durable,
    latest.retrospectiveReference,
  ].filter(Boolean);
}

function retrospectiveHookNotes(notes) {
  const durableCarryForward = notes.filter((note) => note.startsWith("Carry forward:"));
  return durableCarryForward.length > 0 ? durableCarryForward : notes;
}

function appendSprintNote(content, note) {
  const normalized = normalizeSprintNote(note);
  if (!normalized) {
    return content;
  }
  const existingNotes = listSectionValues(content, "notes").map((entry) => normalizeSprintNote(entry));
  if (existingNotes.includes(normalized)) {
    return content;
  }
  const lines = content.split("\n");
  const notesIndex = lines.findIndex((line) => line.trim() === "notes:");
  if (notesIndex === -1) {
    return `${content.trimEnd()}\nnotes:\n  - ${normalized}\n`;
  }

  lines.splice(notesIndex + 1, 0, `  - ${normalized}`);
  return `${lines.join("\n").trimEnd()}\n`;
}

function appendSprintNotes(content, notes) {
  return notes.reduce((current, note) => appendSprintNote(current, note), content);
}

function upsertSprintNoteByPrefix(content, prefix, note) {
  const normalized = normalizeSprintNote(note);
  if (!normalized) {
    return content;
  }
  const lines = content.split("\n");
  const notesIndex = lines.findIndex((line) => line.trim() === "notes:");
  if (notesIndex === -1) {
    return `${content.trimEnd()}\nnotes:\n  - ${normalized}\n`;
  }

  let inserted = false;
  for (let index = notesIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (/^[^ ]/.test(line) && trimmed !== "notes:") {
      break;
    }
    if (trimmed.startsWith("- ") && trimmed.slice(2).startsWith(prefix)) {
      lines[index] = `  - ${normalized}`;
      inserted = true;
      break;
    }
  }

  if (!inserted) {
    lines.splice(notesIndex + 1, 0, `  - ${normalized}`);
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

function removeSprintNotesByPrefixes(content, prefixes) {
  const lines = content.split("\n");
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
    const trimmed = line.trim();
    if (/^[^ ]/.test(line)) {
      nextLines.push(...lines.slice(index));
      break;
    }
    if (trimmed.startsWith("- ")) {
      const note = trimmed.slice(2);
      if (prefixes.some((prefix) => note.startsWith(prefix))) {
        continue;
      }
    }
    nextLines.push(line);
  }

  return `${nextLines.join("\n").trimEnd()}\n`;
}

const transientSwarmNotePrefixes = [
  "Imported Pi session:",
  "Pi assistant summary:",
  "Swarm round:",
  "Swarm candidate:",
  "Swarm candidate summary:",
  "Swarm run success:",
  "Swarm run failure:",
  "Swarm phase completion:",
  "Swarm phase winner:",
  "Swarm final winner:",
  "Swarm Sage summary:",
  "Swarm Critic summary:",
];

function removeTransientSwarmNotes(content) {
  return removeSprintNotesByPrefixes(content, transientSwarmNotePrefixes);
}

function noteValueByPrefix(notes, prefix) {
  return notes.find((note) => note.startsWith(prefix))?.slice(prefix.length).trim() ?? "";
}

function noteValuesByPrefix(notes, prefix) {
  return notes.filter((note) => note.startsWith(prefix)).map((note) => note.slice(prefix.length).trim()).filter(Boolean);
}

function parseKeyValueOutput(text) {
  const data = {};
  for (const line of String(text || "").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || !trimmed.includes("=")) continue;
    const separator = trimmed.indexOf("=");
    const key = trimmed.slice(0, separator);
    const value = trimmed.slice(separator + 1);
    data[key] = value;
  }
  return data;
}

function truncateInline(text, limit = 220) {
  return String(text || "").replace(/\s+/g, " ").trim().slice(0, limit);
}

function maybeRunSageCodeReview(optionalSprintSlug, personaName) {
  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const sprint = readFile(targetPath);
  const notes = listSectionValues(sprint, "notes");
  const targetFile = noteValueByPrefix(notes, "Target file: ");
  const verificationCommand = noteValueByPrefix(notes, "Verification command: ");
  if (!targetFile || !verificationCommand) {
    return null;
  }

  let nextSprint = replaceIndentedValue(sprint, "status", "reviewing-code-submission");
  nextSprint = replaceIndentedValue(nextSprint, "current_focus", "sage-code-review");
  nextSprint = upsertReviewerState(nextSprint, "sage", {
    status: "running",
    current_focus: "sage-code-review",
  });
  writeFile(targetPath, nextSprint);

  const result = spawnSync("npm", ["run", "start", "--prefix", "playwright_mcp_server", "--", "grade-code", "--file", targetFile, "--test", verificationCommand, "--sprint", sprintSlug, "--persona", personaName || topLevelValue(sprint, "winning_candidate") || "pending"], {
    cwd: process.cwd(),
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  });

  if (result.status !== 0) {
    const failedContent = appendSprintNotes(readFile(targetPath), [
      `Sage code review failure: ${(result.stderr || result.stdout || "unknown error").replace(/\s+/g, " ").slice(0, 220)}`,
    ]);
    let failedSprint = upsertReviewerState(failedContent, "sage", {
      status: "failed",
      current_focus: "sage-review-failed",
      summary: truncateInline(result.stderr || result.stdout || "Sage code review failed"),
    });
    failedSprint = replaceIndentedValue(failedSprint, "status", "review-failed");
    failedSprint = replaceIndentedValue(failedSprint, "current_focus", "sage-review-failed");
    writeFile(targetPath, failedSprint);
    throw new Error(`Sage code review failed\nstdout:\n${result.stdout || ""}\nstderr:\n${result.stderr || ""}`);
  }

  const parsed = parseKeyValueOutput(result.stdout);
  const reviewStatus = parsed.status || "fail";
  const checkStatus = parsed.test_status === "pass" ? "pass" : "fail";
  const reviewSummary = parsed.summary || "Sage completed a code review.";
  const resolvedPersonaName = personaName || topLevelValue(sprint, "winning_candidate") || "pending";
  let reviewedContent = readFile(targetPath);
  reviewedContent = removeSprintNotesByPrefixes(reviewedContent, ["Sage review:", "Sage summary:"]);
  reviewedContent = upsertReviewerState(reviewedContent, "sage", {
    status: reviewStatus,
    current_focus: reviewStatus === "pass" ? "sage-approved" : "sage-rejected",
    weighted_total: parsed.weighted_total || "0",
    summary: reviewSummary,
  });
  reviewedContent = replaceIndentedValue(reviewedContent, "status", reviewStatus === "pass" ? "pass" : "fail");
  reviewedContent = replaceIndentedValue(reviewedContent, "current_focus", reviewStatus === "pass" ? "sage-approved" : "sage-rejected");
  reviewedContent = replaceIndentedValue(reviewedContent, "playwright", checkStatus);
  reviewedContent = replaceTopLevelValue(reviewedContent, "winning_candidate", resolvedPersonaName);
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "status", "completed");
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "mode", topLevelValue(reviewedContent, "mode") || "manual-review");
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "winner", resolvedPersonaName);
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "rounds", topLevelValue(reviewedContent, "round") || "1");
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "winner_weighted", parsed.weighted_total || "0");
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "sage_status", reviewStatus);
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "sage_weighted_total", parsed.weighted_total || "0");
  reviewedContent = replaceScopedList(reviewedContent, "latest_run", "events", [
    `Sage reviewed ${resolvedPersonaName} in code mode.`,
    `Verification ${checkStatus}; Sage ${reviewStatus} ${parsed.weighted_total || "0"}.`,
  ]);
  writeFile(targetPath, reviewedContent);

  return {
    sprintSlug,
    targetFile,
    verificationCommand,
    status: reviewStatus,
    weightedTotal: parsed.weighted_total || "",
    summary: reviewSummary,
    testStatus: parsed.test_status || "",
  };
}

function maybeRunSageWorkspaceReview(optionalSprintSlug, personaName) {
  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const sprint = readFile(targetPath);
  const notes = listSectionValues(sprint, "notes");
  const targetFile = noteValueByPrefix(notes, "Target file: ");
  const verificationCommand = noteValueByPrefix(notes, "Verification command: ");
  if (targetFile || verificationCommand) {
    return null;
  }

  let nextSprint = replaceIndentedValue(sprint, "status", "reviewing-workspace-submission");
  nextSprint = replaceIndentedValue(nextSprint, "current_focus", "sage-workspace-review");
  nextSprint = upsertReviewerState(nextSprint, "sage", {
    status: "running",
    current_focus: "sage-workspace-review",
  });
  writeFile(targetPath, nextSprint);

  const result = spawnSync("npm", ["run", "start", "--prefix", "playwright_mcp_server", "--", "grade-workspace", "--sprint", sprintSlug, "--persona", personaName || topLevelValue(sprint, "winning_candidate") || "pending"], {
    cwd: process.cwd(),
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  });

  if (result.status !== 0) {
    const failedContent = appendSprintNotes(readFile(targetPath), [
      `Sage workspace review failure: ${truncateInline(result.stderr || result.stdout || "unknown error")}`,
    ]);
    let failedSprint = upsertReviewerState(failedContent, "sage", {
      status: "failed",
      current_focus: "sage-review-failed",
      summary: truncateInline(result.stderr || result.stdout || "Sage workspace review failed"),
    });
    failedSprint = replaceIndentedValue(failedSprint, "status", "review-failed");
    failedSprint = replaceIndentedValue(failedSprint, "current_focus", "sage-review-failed");
    writeFile(targetPath, failedSprint);
    throw new Error(`Sage workspace review failed\nstdout:\n${result.stdout || ""}\nstderr:\n${result.stderr || ""}`);
  }

  const parsed = parseKeyValueOutput(result.stdout);
  const reviewStatus = parsed.status || "fail";
  const typecheckStatus = parsed.typecheck_status === "pass" ? "pass" : "fail";
  const reviewSummary = parsed.summary || "Sage completed a workspace review.";
  const resolvedPersonaName = personaName || topLevelValue(sprint, "winning_candidate") || "pending";
  let reviewedContent = readFile(targetPath);
  reviewedContent = removeSprintNotesByPrefixes(reviewedContent, ["Sage review:", "Sage summary:"]);
  reviewedContent = upsertReviewerState(reviewedContent, "sage", {
    status: reviewStatus,
    current_focus: reviewStatus === "pass" ? "sage-approved" : "sage-rejected",
    weighted_total: parsed.weighted_total || "0",
    summary: reviewSummary,
  });
  reviewedContent = replaceIndentedValue(reviewedContent, "status", reviewStatus === "pass" ? "pass" : "fail");
  reviewedContent = replaceIndentedValue(reviewedContent, "current_focus", reviewStatus === "pass" ? "sage-approved" : "sage-rejected");
  reviewedContent = replaceIndentedValue(reviewedContent, "typecheck", typecheckStatus);
  reviewedContent = replaceTopLevelValue(reviewedContent, "winning_candidate", resolvedPersonaName);
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "status", "completed");
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "mode", topLevelValue(reviewedContent, "mode") || "manual-review");
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "winner", resolvedPersonaName);
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "rounds", topLevelValue(reviewedContent, "round") || "1");
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "winner_weighted", parsed.weighted_total || "0");
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "sage_status", reviewStatus);
  reviewedContent = upsertScopedField(reviewedContent, "latest_run", "sage_weighted_total", parsed.weighted_total || "0");
  reviewedContent = replaceScopedList(reviewedContent, "latest_run", "events", [
    `Sage reviewed ${resolvedPersonaName} in workspace mode.`,
    `Doctor ${parsed.doctor_status || "unknown"}; typecheck ${parsed.typecheck_status || "unknown"}; Sage ${reviewStatus} ${parsed.weighted_total || "0"}.`,
  ]);
  writeFile(targetPath, reviewedContent);

  return {
    sprintSlug,
    status: reviewStatus,
    weightedTotal: parsed.weighted_total || "",
    summary: reviewSummary,
    doctorStatus: parsed.doctor_status || "",
    typecheckStatus: parsed.typecheck_status || "",
    contractStatus: parsed.contract_status || "",
    mode: "workspace",
  };
}

function maybeRunSageReview(optionalSprintSlug, personaName) {
  return maybeRunSageCodeReview(optionalSprintSlug, personaName) || maybeRunSageWorkspaceReview(optionalSprintSlug, personaName);
}

function criticPolicyForMode(sessionMode) {
  if (sessionMode === "afterpolish") {
    return { label: "blocking", enforceBlocking: true };
  }
  if (sessionMode === "high_polish") {
    return { label: "soft-blocking", enforceBlocking: true };
  }
  return { label: "advisory", enforceBlocking: false };
}

function maybeRunCriticWorkspaceReview(optionalSprintSlug, personaName) {
  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const sprint = readFile(targetPath);
  const sessionMode = swarmSessionMode();
  if (sessionMode === "mvp") {
    return null;
  }
  const criticPolicy = criticPolicyForMode(sessionMode);
  let nextSprint = upsertReviewerState(sprint, "critic", {
    status: "running",
    current_focus: `critic-review-${criticPolicy.label}`,
  });
  writeFile(targetPath, nextSprint);

  const result = spawnSync("npm", ["run", "start", "--prefix", "playwright_mcp_server", "--", "taste-workspace", "--sprint", sprintSlug, "--persona", personaName || topLevelValue(sprint, "winning_candidate") || "pending", "--mode", sessionMode], {
    cwd: process.cwd(),
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
    env: { ...process.env, HERON_REVIEW_ROLE: "critic" },
  });

  if (result.status !== 0) {
    const failedContent = appendSprintNotes(readFile(targetPath), [
      `Critic review failure: ${truncateInline(result.stderr || result.stdout || "unknown error")}`,
    ]);
    const failedSprint = upsertReviewerState(failedContent, "critic", {
      status: "failed",
      current_focus: "critic-review-failed",
      blocking: "yes",
      summary: truncateInline(result.stderr || result.stdout || "Critic review failed"),
    });
    writeFile(targetPath, failedSprint);
    throw new Error(`Critic workspace review failed\nstdout:\n${result.stdout || ""}\nstderr:\n${result.stderr || ""}`);
  }

  const parsed = parseKeyValueOutput(result.stdout);
  const rawBlocking = parsed.blocking === "yes";
  const effectiveBlocking = criticPolicy.enforceBlocking ? rawBlocking : false;
  const reviewSummary = parsed.summary || "The Critic completed a taste review.";
  let reviewedContent = readFile(targetPath);
  reviewedContent = removeSprintNotesByPrefixes(reviewedContent, ["Critic review:", "Critic summary:"]);
  reviewedContent = upsertReviewerState(reviewedContent, "critic", {
    status: parsed.status || "pass",
    current_focus: effectiveBlocking ? "critic-blocking" : criticPolicy.enforceBlocking ? "critic-approved" : "critic-advisory",
    weighted_total: parsed.weighted_total || "0",
    blocking: effectiveBlocking ? "yes" : "no",
    summary: `${reviewSummary} policy=${criticPolicy.label} raw_blocking=${rawBlocking ? "yes" : "no"}`,
  });
  writeFile(targetPath, reviewedContent);

  return {
    sprintSlug,
    mode: "workspace",
    status: parsed.status || "pass",
    weightedTotal: parsed.weighted_total || "",
    blocking: effectiveBlocking ? "yes" : "no",
    summary: reviewSummary,
    policy: criticPolicy.label,
    rawBlocking: rawBlocking ? "yes" : "no",
    visualCohesion: parsed.visual_cohesion || "",
    clarityOfEmphasis: parsed.clarity_of_emphasis || "",
    perceivedQuality: parsed.perceived_quality || "",
    interactionFeel: parsed.interaction_feel || "",
    modeFit: parsed.mode_fit || "",
  };
}

function importPiSession(sessionPathArg, personaNameArg, optionalSprintSlug) {
  if (!sessionPathArg) {
    throw new Error("import-pi-session requires a session JSONL path");
  }

  const sessionPath = path.resolve(sessionPathArg);
  if (!fs.existsSync(sessionPath)) {
    throw new Error(`Session file does not exist: ${sessionPath}`);
  }

  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const summary = piSessionSummary(sessionPath);

  const sprintContent = readFile(targetPath);
  const imported = appendSprintNote(
    sprintContent,
    `Imported Pi session: ${path.relative(process.cwd(), sessionPath)}`
  );
  const withSummary = summary
    ? appendSprintNote(imported, `Pi assistant summary: ${summary}`)
    : imported;

  writeFile(targetPath, withSummary);

  if (personaNameArg) {
    const winnerUpdated = replaceTopLevelValue(withSummary, "winning_candidate", personaNameArg);
    writeFile(targetPath, winnerUpdated);
  }

  console.log(`imported ${path.relative(process.cwd(), sessionPath)} -> ${sprintSlug}`);
}

function newestSessionFile(sessionDir) {
  if (!fs.existsSync(sessionDir)) {
    return "";
  }

  const files = [];
  const stack = [sessionDir];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) {
      continue;
    }
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile() && entry.name.endsWith(".jsonl")) {
        files.push(fullPath);
      }
    }
  }

  return files
    .sort((left, right) => fs.statSync(right).mtimeMs - fs.statSync(left).mtimeMs)[0] ?? "";
}

function sessionCompletionState(sessionPath) {
  if (!sessionPath || !fs.existsSync(sessionPath)) {
    return { complete: false, success: false, role: "", stopReason: "", errorMessage: "", canSalvage: false };
  }

  const lines = readFile(sessionPath).split("\n").filter(Boolean);
  let lastMessage = null;
  let lastMessageEntry = null;
  let sawSuccessfulWorkspaceEdit = false;
  for (const line of lines) {
    try {
      const entry = JSON.parse(line);
      if (entry?.type === "message" && entry?.message) {
        lastMessage = entry.message;
        lastMessageEntry = entry;
        if (
          entry.message.role === "toolResult"
          && entry.message.isError === false
          && ["edit", "write"].includes(String(entry.message.toolName || ""))
        ) {
          sawSuccessfulWorkspaceEdit = true;
        }
      }
    } catch {
      continue;
    }
  }

  const role = lastMessage?.role || "";
  const stopReason = lastMessageEntry?.stopReason || lastMessage?.stopReason || "";
  const errorMessage = lastMessageEntry?.errorMessage || lastMessage?.errorMessage || "";
  const complete = role === "assistant" && stopReason !== "toolUse";
  return {
    complete,
    success: complete && stopReason !== "error" && !errorMessage,
    role,
    stopReason,
    errorMessage,
    canSalvage: !complete && sawSuccessfulWorkspaceEdit && !errorMessage,
  };
}

async function waitForCompletedSession(sessionDir, beforeSession, timeoutMs = 180000, expectedPromptContent = "") {
  const startedAt = Date.now();
  const expectedFingerprint = expectedPromptContent ? promptFingerprint(expectedPromptContent) : "";
  const salvageIdleMs = 15000;
  while (Date.now() - startedAt < timeoutMs) {
    const current = newestSessionFile(sessionDir);
    if (
      current
      && current !== beforeSession
      && (!expectedFingerprint || sessionPromptFingerprint(current) === expectedFingerprint)
    ) {
      const state = sessionCompletionState(current);
      if (state.complete) {
        return { sessionPath: current, ...state };
      }
      if (state.canSalvage) {
        const mtimeMs = fs.statSync(current).mtimeMs;
        if (Date.now() - mtimeMs >= salvageIdleMs) {
          return {
            sessionPath: current,
            ...state,
            complete: true,
            success: true,
            stopReason: "stalled_tool_result",
          };
        }
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  throw new Error(`Timed out waiting for a completed pi session in ${sessionDir}`);
}

async function runPiBotSession(personaName, sprintSlug, options = {}) {
  emitContract(sprintSlug);
  const promptPath = path.join(piPromptsDir, `${slugify(`${sprintSlug}-${personaName}`)}.md`);
  emitPiHandoff(personaName, sprintSlug, { phaseName: options.phaseName || "" });
  const promptContent = readFile(promptPath);
  const workingDir = path.resolve(options.cwd || process.cwd());
  const attemptKey = options.attemptKey || candidateAttemptKey({
    personaName,
    phaseName: options.phaseName || "",
    phaseIndex: options.phaseIndex || 0,
    roundIndex: options.roundIndex || 0,
  });
  const sessionDirBase = path.resolve(options.sessionDirBase || path.join(workingDir, ".heron", "pi_sessions"));
  const sessionDir = path.resolve(options.sessionDir || path.join(sessionDirBase, attemptKey));
  const modelAlias = getRoleModelAlias(`agent:${personaName}`);
  const runtime = resolvePiRuntime(modelAlias);
  const context = resolveRoleContext(`agent:${personaName}`);
  const configuredThinking = getRoleThinkingSetting(`agent:${personaName}`) || getRoleThinkingSetting("swarm-default") || "medium";
  const thinking = effectivePiBotThinking(runtime, configuredThinking);
  const temperature = getRoleTemperatureSetting(`agent:${personaName}`) || getRoleTemperatureSetting("swarm-default") || "";
  const childEnv = buildChildEnvForModel(runtime.modelConfig);
  childEnv.HERON_AGENT_CONTEXT_SETTING = context.setting;
  childEnv.HERON_AGENT_CONTEXT_REQUESTED = String(context.requested);
  childEnv.HERON_AGENT_CONTEXT_EFFECTIVE = String(context.effective);
  childEnv.HERON_AGENT_CONTEXT_PRESSURE = context.pressure;
  childEnv.HERON_AGENT_CONTEXT_ANXIETY = context.anxiety ? "yes" : "no";
  childEnv.HERON_AGENT_THINKING = thinking;
  childEnv.HERON_AGENT_TEMPERATURE = temperature;
  const agentDirBase = path.resolve(options.agentDirBase || path.join(workingDir, ".heron", "runtime", "pi", "project-auth"));
  const agentDir = path.resolve(options.agentDir || path.join(agentDirBase, attemptKey));
  fs.mkdirSync(agentDir, { recursive: true });
  childEnv.PI_CODING_AGENT_DIR = agentDir;
  if (runtime.modelsJsonPath) {
    writePiRoleModels(agentDir);
  }
  const sprintContent = readCandidateSprint(workingDir, sprintSlug);
  const taskPacket = sprintTaskPacketForWorkspace(workingDir, sprintSlug);
  const structuredScope = structuredOutputScopeForSprint(sprintContent, taskPacket);
  const structuredOutputMode = runtime.modelConfig.provider === "openai-compatible" && Boolean(structuredScope.mode);
  const directWorkspaceEditMode = structuredOutputMode
    && (sprintSlug.startsWith("bench-")
      || (structuredScope.targetFile || "").includes(".heron/benchmarks/tasks/")
      || (structuredScope.targetFile || "").includes(".heron/benchmarks/live_tasks/"));
  const directTaskCwd = directWorkspaceEditMode && structuredScope.targetFile
    ? path.join(workingDir, path.dirname(structuredScope.targetFile))
    : workingDir;
  const toolsEnabled = directWorkspaceEditMode || !structuredOutputMode;
  const result = await runPiCliPrompt({
    promptContent,
    runtime,
    childEnv,
    thinking,
    temperature,
    maxTokens: structuredOutputMode ? 900 : 360,
    sessionDir,
    cwd: directTaskCwd,
    tools: directWorkspaceEditMode ? "read,edit,write,ls,find,grep,bash" : "",
    disableTools: !toolsEnabled,
    preferDirectOpenAICompatible: structuredOutputMode && !directWorkspaceEditMode,
  });
  const appliedOutput = structuredOutputMode
    ? directWorkspaceEditMode
      ? { files: structuredScope.editScope || [], summary: "" }
      : applyStructuredAssistantOutput(result.sessionPath, workingDir, structuredScope)
    : { files: [], summary: "" };

  return {
    personaName,
    sprintSlug,
    attemptKey,
    modelAlias,
    provider: piCliProviderForRuntime(runtime),
    model: runtime.model,
    thinking,
    temperature: temperature || "provider-default",
    contextRequested: context.requested,
    contextEffective: context.effective,
    contextPressure: context.pressure,
    modelsJson: runtime.modelsJsonPath ? path.relative(process.cwd(), runtime.modelsJsonPath) : "",
    baseUrl: runtime.modelConfig.location || runtime.baseUrl || "",
    piStdoutLines: result.stdout.split("\n").filter(Boolean).length,
    sessionPath: result.sessionPath,
    sessionRelativePath: path.relative(process.cwd(), result.sessionPath),
    summary: appliedOutput.summary || piSessionSummary(result.sessionPath),
    structuredFiles: appliedOutput.files,
  };
}

async function runPiBot(personaName, optionalSprintSlug) {
  if (!personaName) {
    throw new Error("run-pi-bot requires a persona name");
  }

  const { sprintSlug } = resolveSprintSlug(optionalSprintSlug);
  const result = await runPiBotSession(personaName, sprintSlug);
  importPiSession(result.sessionPath, personaName, sprintSlug);
  console.log(`model_alias=${result.modelAlias}`);
  console.log(`provider=${result.provider}`);
  console.log(`model=${result.model}`);
  console.log(`thinking=${result.thinking}`);
  console.log(`temperature=${result.temperature}`);
  console.log(`context_requested=${result.contextRequested}`);
  console.log(`context_effective=${result.contextEffective}`);
  console.log(`context_pressure=${result.contextPressure}`);
  if (result.modelsJson) {
    console.log(`models_json=${result.modelsJson}`);
  } else if (result.baseUrl) {
    console.log(`base_url=${result.baseUrl}`);
  }
  console.log(`pi_stdout_lines=${result.piStdoutLines}`);
  console.log(`session=${result.sessionRelativePath}`);
  const sageReview = maybeRunSageReview(sprintSlug, personaName);
  if (sageReview) {
    if (sageReview.mode) {
      console.log(`sage_mode=${sageReview.mode}`);
    }
    console.log(`sage_status=${sageReview.status}`);
    console.log(`sage_weighted_total=${sageReview.weightedTotal}`);
    if (sageReview.testStatus) {
      console.log(`sage_test_status=${sageReview.testStatus}`);
    }
    if (sageReview.typecheckStatus) {
      console.log(`sage_typecheck_status=${sageReview.typecheckStatus}`);
    }
  }
  const criticReview = maybeRunCriticWorkspaceReview(sprintSlug, personaName);
  if (criticReview) {
    console.log(`critic_mode=${criticReview.mode}`);
    console.log(`critic_status=${criticReview.status}`);
    console.log(`critic_weighted_total=${criticReview.weightedTotal}`);
    console.log(`critic_blocking=${criticReview.blocking}`);
    console.log(`critic_policy=${criticReview.policy}`);
    console.log(`critic_raw_blocking=${criticReview.rawBlocking}`);
  }
}

async function runManager(optionalSprintSlug) {
  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const contractPath = path.join(contractsDir, `${sprintSlug}.md`);
  if (!fs.existsSync(contractPath)) {
    emitContract(sprintSlug);
  }

  const { promptPath, promptContent, modelAlias, runtime } = emitManagerHandoff(sprintSlug);
  const agentDir = piProjectAuthDir;
  fs.mkdirSync(agentDir, { recursive: true });
  const context = resolveRoleContext("manager");
  const thinking = getRoleThinkingSetting("manager") || "medium";
  const temperature = getRoleTemperatureSetting("manager") || "";
  const childEnv = buildChildEnvForModel(runtime.modelConfig);
  childEnv.PI_CODING_AGENT_DIR = agentDir;

  const sessionDir = path.join(process.cwd(), ".heron", "pi_sessions");
  fs.mkdirSync(sessionDir, { recursive: true });
  const result = await runPiCliPrompt({
    promptContent,
    runtime,
    childEnv,
    thinking,
    sessionDir,
  });

  const sprintContent = readFile(targetPath);
  const summary = piSessionSummary(result.sessionPath);
  const nextSprintContent = appendSprintNotes(sprintContent, [
    `Manager run: session=${path.relative(process.cwd(), result.sessionPath)} provider=${piCliProviderForRuntime(runtime)} model=${runtime.model} thinking=${thinking} context=${context.effective}`,
    ...(summary ? [`Manager summary: ${summary}`] : []),
  ]);
  writeFile(targetPath, nextSprintContent);

  console.log(`prompt=${path.relative(process.cwd(), promptPath)}`);
  console.log(`model_alias=${modelAlias}`);
  console.log(`provider=${piCliProviderForRuntime(runtime)}`);
  console.log(`model=${runtime.model}`);
  console.log(`thinking=${thinking}`);
  console.log(`temperature=${temperature || "provider-default"}`);
  console.log(`context_requested=${context.requested}`);
  console.log(`context_effective=${context.effective}`);
  console.log(`context_pressure=${context.pressure}`);
  console.log(`pi_agent_dir=${path.relative(process.cwd(), agentDir)}`);
  console.log(`pi_auth=${path.relative(process.cwd(), path.join(agentDir, "auth.json"))}`);
  console.log(`session=${path.relative(process.cwd(), result.sessionPath)}`);
}

function normalizedRelativePath(basePath, targetPath) {
  return path.relative(basePath, targetPath).split(path.sep).join("/");
}

function taskPacketPathFromSprintContent(sprintContent) {
  const packetRef = noteValueByPrefix(listSectionValues(sprintContent, "notes"), "Task packet: ");
  return packetRef ? path.resolve(process.cwd(), packetRef) : "";
}

function readTaskPacket(packetPath) {
  if (!packetPath || !fs.existsSync(packetPath)) {
    return null;
  }
  return readJsonFile(packetPath, null);
}

function uniquePaths(paths) {
  return [...new Set(paths.filter(Boolean).map((entry) => entry.replace(/\\/g, "/")))];
}

function taskPacketWorkspaceFiles(taskPacket) {
  if (!taskPacket || typeof taskPacket !== "object") {
    return [];
  }
  const verification = Array.isArray(taskPacket.verification_commands) ? taskPacket.verification_commands : [];
  const derivedVerificationFiles = verification.flatMap((command) => {
    const match = String(command).match(/(?:^|\s)([./A-Za-z0-9_-]+\.(?:js|cjs|mjs|ts|tsx|py|sh|yaml|yml|json|md))(?:\s|$)/g) || [];
    return match.map((token) => token.trim()).map((token) => token.replace(/^\.\//, ""));
  });
  return uniquePaths([
    ...(Array.isArray(taskPacket.workspace_seed_files) ? taskPacket.workspace_seed_files : []),
    ...(Array.isArray(taskPacket.reference_files) ? taskPacket.reference_files : []),
    ...(Array.isArray(taskPacket.edit_scope) ? taskPacket.edit_scope : []),
    ...(taskPacket.target_file ? [taskPacket.target_file] : []),
    ...derivedVerificationFiles,
  ]);
}

function ensureParentDir(targetPath) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
}

function copyRelativeFile(sourceRoot, targetRoot, relativePath) {
  const sourcePath = path.join(sourceRoot, relativePath);
  if (!fs.existsSync(sourcePath)) {
    return;
  }
  const targetPath = path.join(targetRoot, relativePath);
  if (path.resolve(sourcePath) === path.resolve(targetPath)) {
    return;
  }
  ensureParentDir(targetPath);
  fs.cpSync(sourcePath, targetPath, { recursive: true, force: true });
}

function copyAbsoluteFileIntoWorkspace(sourcePath, targetRoot, relativePath) {
  if (!sourcePath || !relativePath || !fs.existsSync(sourcePath)) {
    return;
  }
  const targetPath = path.join(targetRoot, relativePath);
  if (path.resolve(sourcePath) === path.resolve(targetPath)) {
    return;
  }
  ensureParentDir(targetPath);
  fs.cpSync(sourcePath, targetPath, { recursive: true, force: true });
}

function shouldExcludeWorkspacePath(relativePath, promotion = false) {
  if (!relativePath) {
    return false;
  }
  const normalized = relativePath.replace(/^\.\//, "");
  const pathSegments = normalized.split("/").filter(Boolean);
  if (pathSegments.includes("node_modules")) {
    return true;
  }
  const sharedExcluded = [
    ".git",
    ".heron/pi_sessions",
    ".heron/logs",
    ".heron/runtime",
    ".pi",
  ];
  // Allow claw-code even if it's in a normally excluded path (though we symlinked it to knowledge)
  if (normalized.includes("claw-code")) {
    return false;
  }
  if (sharedExcluded.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) {
    return true;
  }
  if (promotion) {
    const promotionExcluded = [
      ".heron/sprints/active",
      ".heron/state",
      ".heron/benchmarks/reports",
    ];
    if (promotionExcluded.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`))) {
      return true;
    }
  }
  return false;
}

function copyWorkspaceSnapshot(sourceDir, targetDir, promotion = false) {
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(targetDir), { recursive: true });
  fs.cpSync(sourceDir, targetDir, {
    recursive: true,
    force: true,
    filter: (src) => !shouldExcludeWorkspacePath(normalizedRelativePath(sourceDir, src), promotion),
  });
}

function copyTaskWorkspaceSnapshot(sourceDir, targetDir, sprintSlug, taskPacket, taskPacketPath = "") {
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });
  const requiredRuntimeFiles = [
    "package.json",
    ".heron/heron-config.yaml",
    ".heron/models.yaml",
    ".heron/state/active-sprint.txt",
    ".heron/mcp",
    ".heron/knowledge",
    ".heron/memory/honcho",
    `.heron/sprints/active/${sprintSlug}.yaml`,
    ".heron/personas",
    ".heron/specs/templates",
    ".heron/tools",
    ".heron/runtime/pi/project-auth",
    "playwright_mcp_server",
    ".pi/models.json",
  ];
  const packetRelativePath = taskPacketPath ? normalizedRelativePath(process.cwd(), taskPacketPath) : "";
  for (const relativePath of uniquePaths([...requiredRuntimeFiles, ...taskPacketWorkspaceFiles(taskPacket)])) {
    copyRelativeFile(sourceDir, targetDir, relativePath);
  }
  if (packetRelativePath && !packetRelativePath.startsWith("..")) {
    copyAbsoluteFileIntoWorkspace(taskPacketPath, targetDir, packetRelativePath);
  }
}

function copyTargetFileWorkspaceSnapshot(sourceDir, targetDir, sprintSlug, scope) {
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });
  const requiredRuntimeFiles = [
    "package.json",
    ".heron/heron-config.yaml",
    ".heron/models.yaml",
    ".heron/state/active-sprint.txt",
    `.heron/sprints/active/${sprintSlug}.yaml`,
    ".heron/runtime/pi/project-auth",
  ];
  for (const relativePath of uniquePaths([...requiredRuntimeFiles, ...(scope.contextFiles || [])])) {
    copyRelativeFile(sourceDir, targetDir, relativePath);
  }
}

function syncWorkspaceSnapshot(sourceDir, targetDir) {
  fs.cpSync(sourceDir, targetDir, {
    recursive: true,
    force: true,
    filter: (src) => !shouldExcludeWorkspacePath(normalizedRelativePath(sourceDir, src), true),
  });
}

function syncCandidateWorkspaceOutcome(sourceDir, targetDir, sprintSlug) {
  const sprintContent = readCandidateSprint(sourceDir, sprintSlug);
  const taskPacket = sprintTaskPacketForWorkspace(sourceDir, sprintSlug);
  const scope = structuredOutputScopeForSprint(sprintContent, taskPacket);
  const scopedFiles = uniquePaths(scope.editScope || []);
  if (scopedFiles.length === 0) {
    syncWorkspaceSnapshot(sourceDir, targetDir);
    return { mode: "full-workspace", files: [] };
  }
  for (const relativePath of scopedFiles) {
    copyRelativeFile(sourceDir, targetDir, relativePath);
  }
  return { mode: scope.mode || "scoped", files: scopedFiles };
}

function phaseWorkspaceRoot(sprintSlug, phaseName, phaseIndex) {
  return path.join(candidateRuntimeRoot, slugify(sprintSlug), `${phaseName}-${phaseIndex}`);
}

function candidateWorkspacePath(sprintSlug, phaseName, phaseIndex, personaName) {
  return path.join(phaseWorkspaceRoot(sprintSlug, phaseName, phaseIndex), slugify(personaName), "workspace");
}

function candidateSprintPath(workspaceDir, sprintSlug) {
  return path.join(workspaceDir, ".heron", "sprints", "active", `${sprintSlug}.yaml`);
}

function candidateSessionDir(workspaceDir) {
  return path.join(workspaceDir, ".heron", "pi_sessions");
}

function candidateAgentRuntimeDir(workspaceDir) {
  return path.join(workspaceDir, ".heron", "runtime", "pi", "project-auth");
}

function candidateAttemptKey({ personaName = "", phaseName = "", phaseIndex = 0, roundIndex = 0 }) {
  return `${slugify(phaseName || "session")}-${phaseIndex || 0}-round-${roundIndex || 0}-${slugify(personaName || "agent")}-${stamp()}-${crypto.randomUUID().slice(0, 8)}`;
}

function readCandidateSprint(workspaceDir, sprintSlug) {
  return readFile(candidateSprintPath(workspaceDir, sprintSlug));
}

function stageCandidateWorkspaces(baseWorkspaceDir, sprintSlug, phaseName, phaseIndex, personas) {
  const rootSprintContent = readFile(sprintFilePath(sprintSlug));
  const packetPath = taskPacketPathFromSprintContent(rootSprintContent);
  const taskPacket = readTaskPacket(packetPath);
  const scope = structuredOutputScopeForSprint(rootSprintContent, taskPacket);
  const staged = [];
  for (const personaName of personas) {
    ensurePiProviderOverride(getRoleModelAlias(`agent:${personaName}`));
    const workspaceDir = candidateWorkspacePath(sprintSlug, phaseName, phaseIndex, personaName);
    if (taskPacket) {
      copyTaskWorkspaceSnapshot(baseWorkspaceDir, workspaceDir, sprintSlug, taskPacket, packetPath);
    } else if (scope.mode === "target-file") {
      copyTargetFileWorkspaceSnapshot(baseWorkspaceDir, workspaceDir, sprintSlug, scope);
    } else {
      copyWorkspaceSnapshot(baseWorkspaceDir, workspaceDir, false);
    }
    refreshWorkspacePiModels(workspaceDir);
    staged.push({ personaName, workspaceDir });
  }
  return staged;
}

function seedPolishCarryForwardNotes(workspaceDir, sprintSlug, incumbentCandidate, phaseIndex, branchIndex) {
  if (!workspaceDir || !incumbentCandidate) {
    return;
  }
  const sprintPath = candidateSprintPath(workspaceDir, sprintSlug);
  if (!fs.existsSync(sprintPath)) {
    return;
  }
  let content = readFile(sprintPath);
  content = removeSprintNotesByPrefixes(content, [
    "Previous winner:",
    "Polish phase:",
    "Polish branch:",
    "Polish incumbent score:",
    "Sage advice round ",
    "Carry forward incumbent summary:",
  ]);
  const incumbentScore = Math.round(candidateCompositeScore(incumbentCandidate) * 10) / 10;
  const notes = [
    `Previous winner: ${incumbentCandidate.personaName || "pending"}`,
    `Polish phase: ${phaseIndex}`,
    `Polish branch: ${branchIndex}`,
    `Polish incumbent score: ${incumbentScore}`,
  ];
  const reviewSummary = truncateInline(incumbentCandidate.review?.summary || "");
  if (reviewSummary) {
    notes.push(`Sage advice round ${phaseIndex}: ${reviewSummary}`);
  }
  const incumbentSummary = truncateInline(incumbentCandidate.summary || "");
  if (incumbentSummary && !isLowSignalSummary(incumbentSummary)) {
    notes.push(`Carry forward incumbent summary: ${incumbentSummary}`);
  }
  writeFile(sprintPath, appendSprintNotes(content, notes));
}

function sprintTaskPacketForWorkspace(workspaceDir, sprintSlug) {
  const sprintContent = readCandidateSprint(workspaceDir, sprintSlug);
  return readTaskPacket(taskPacketPathFromSprintContent(sprintContent));
}

function sageReviewCandidateWorkspace(workspaceDir, sprintSlug, personaName) {
  const sprint = readCandidateSprint(workspaceDir, sprintSlug);
  const notes = listSectionValues(sprint, "notes");
  const targetFile = noteValueByPrefix(notes, "Target file: ");
  const verificationCommand = noteValueByPrefix(notes, "Verification command: ");
  const args = ["run", "start", "--prefix", sageServerPrefixPath, "--"];
  let mode = "workspace";
  if (targetFile && verificationCommand) {
    mode = "code";
    args.push("grade-code", "--file", targetFile, "--test", verificationCommand, "--sprint", sprintSlug, "--persona", personaName);
  } else {
    args.push("grade-workspace", "--sprint", sprintSlug, "--persona", personaName);
  }
  const result = spawnSync("npm", args, {
    cwd: path.join(rootDir, ".."),
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
    env: {
      ...process.env,
      HERON_WORKSPACE_ROOT: workspaceDir,
    },
  });
  if (result.status !== 0) {
    return {
      personaName,
      mode,
      status: "fail",
      weightedTotal: 0,
      summary: truncateInline(result.stderr || result.stdout || "Sage review failed"),
      testStatus: "",
      doctorStatus: "",
      typecheckStatus: "",
      contractStatus: "",
    };
  }
  const parsed = parseKeyValueOutput(result.stdout);
  return {
    personaName,
    mode,
    status: parsed.status || "fail",
    weightedTotal: Number.parseFloat(parsed.weighted_total || "0") || 0,
    summary: parsed.summary || "",
    testStatus: parsed.test_status || "",
    doctorStatus: parsed.doctor_status || "",
    typecheckStatus: parsed.typecheck_status || "",
    contractStatus: parsed.contract_status || "",
  };
}

function salvageTimedOutCandidateWorkspace(workspaceDir, sprintSlug, personaName, sessionMode) {
  const review = sageReviewCandidateWorkspace(workspaceDir, sprintSlug, personaName);
  const criticReview = (sessionMode === "polish" || sessionMode === "afterpolish")
    ? criticReviewCandidateWorkspace(workspaceDir, sprintSlug, personaName, sessionMode)
    : null;
  const sessionPath = newestSessionFile(candidateSessionDir(workspaceDir)) || "";
  if (!sessionPath && Number(review.weightedTotal || 0) <= 0) {
    return null;
  }
  return {
    personaName,
    workspaceDir,
    review,
    criticReview,
    recoveredFromFailure: true,
    sessionPath,
    sessionRelativePath: sessionPath ? path.relative(process.cwd(), sessionPath) : "",
    summary: sessionPath ? piSessionSummary(sessionPath) : `Recovered candidate after timeout: ${review.summary || "workspace reviewed"}`,
  };
}

function criticReviewCandidateWorkspace(workspaceDir, sprintSlug, personaName, sessionMode) {
  if (sessionMode === "mvp") {
    return null;
  }
  const result = spawnSync("npm", ["run", "start", "--prefix", sageServerPrefixPath, "--", "taste-workspace", "--sprint", sprintSlug, "--persona", personaName, "--mode", sessionMode], {
    cwd: path.join(rootDir, ".."),
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
    env: {
      ...process.env,
      HERON_REVIEW_ROLE: "critic",
      HERON_WORKSPACE_ROOT: workspaceDir,
    },
  });
  if (result.status !== 0) {
    return {
      personaName,
      mode: "workspace",
      status: "failed",
      weightedTotal: 0,
      blocking: "yes",
      rawBlocking: "yes",
      policy: criticPolicyForMode(sessionMode).label,
      summary: truncateInline(result.stderr || result.stdout || "Critic review failed"),
    };
  }
  const parsed = parseKeyValueOutput(result.stdout);
  const policy = criticPolicyForMode(sessionMode);
  const rawBlocking = parsed.blocking === "yes";
  return {
    personaName,
    mode: "workspace",
    status: parsed.status || "pass",
    weightedTotal: Number.parseFloat(parsed.weighted_total || "0") || 0,
    blocking: policy.enforceBlocking && rawBlocking ? "yes" : "no",
    rawBlocking: rawBlocking ? "yes" : "no",
    policy: policy.label,
    summary: parsed.summary || "",
  };
}

function candidateEffectivePass(candidate) {
  if (candidate.review?.status !== "pass") {
    return false;
  }
  if (candidate.criticReview?.blocking === "yes") {
    return false;
  }
  return true;
}

function candidateCompositeScore(candidate) {
  const sageScore = Number(candidate.review?.weightedTotal || 0);
  const criticScore = Number(candidate.criticReview?.weightedTotal || 0);
  const criticPolicy = candidate.criticReview?.policy || "none";
  if (criticPolicy === "advisory") {
    return sageScore + criticScore * 0.05;
  }
  if (criticPolicy === "soft-blocking" || criticPolicy === "blocking") {
    return sageScore + criticScore * 0.15;
  }
  return sageScore;
}

function candidateAttemptRank(candidate) {
  const phaseIndex = Number(candidate?.phaseIndex || 0);
  const roundIndex = Number(candidate?.roundIndex || 0);
  const sequence = Number(candidate?.sequence || 0);
  return phaseIndex * 1_000_000 + roundIndex * 1_000 + sequence;
}

function betterCandidate(left, right) {
  const leftPass = candidateEffectivePass(left);
  const rightPass = candidateEffectivePass(right);
  if (leftPass !== rightPass) {
    return leftPass ? left : right;
  }
  const leftScore = candidateCompositeScore(left);
  const rightScore = candidateCompositeScore(right);
  if (leftScore !== rightScore) {
    return leftScore > rightScore ? left : right;
  }
  const leftTestPass = left?.review?.testStatus === "pass";
  const rightTestPass = right?.review?.testStatus === "pass";
  if (leftTestPass !== rightTestPass) {
    return rightTestPass ? right : left;
  }
  const leftRank = candidateAttemptRank(left);
  const rightRank = candidateAttemptRank(right);
  if (leftRank !== rightRank) {
    return rightRank > leftRank ? right : left;
  }
  return left.personaName < right.personaName ? left : right;
}

function bestCandidate(candidates) {
  return candidates.reduce((best, current) => (!best ? current : betterCandidate(best, current)), null);
}

function flattenPhaseCandidates(phaseLogs) {
  const all = [];
  for (const phase of phaseLogs || []) {
    for (const candidate of phase?.successes || []) {
      if (!candidate?.workspaceDir || !candidate?.review) {
        continue;
      }
      all.push(candidate);
    }
  }
  return all;
}

function candidateReviewMismatch(rootReview, candidate) {
  if (!rootReview || !candidate?.review) {
    return false;
  }
  const candidatePass = candidateEffectivePass(candidate);
  const rootPass = String(rootReview.status || "") === "pass";
  if (candidatePass !== rootPass) {
    return true;
  }
  const candidateScore = Number(candidate.review.weightedTotal || 0);
  const rootScore = Number(rootReview.weightedTotal || 0);
  return rootScore + 0.5 < candidateScore;
}

function reconcileWinnerSync(rootDir, sprintSlug, currentWinner, currentRootReview, phaseLogs) {
  const contenders = flattenPhaseCandidates(phaseLogs)
    .sort((left, right) => (betterCandidate(left, right) === left ? -1 : 1));
  let bestWinner = currentWinner;
  let bestReview = currentRootReview;
  let bestSync = path.resolve(currentWinner.workspaceDir) !== path.resolve(process.cwd())
    ? syncCandidateWorkspaceOutcome(currentWinner.workspaceDir, process.cwd(), sprintSlug)
    : { mode: "in-place", files: [] };

  for (const contender of contenders) {
    const sync = path.resolve(contender.workspaceDir) !== path.resolve(process.cwd())
      ? syncCandidateWorkspaceOutcome(contender.workspaceDir, process.cwd(), sprintSlug)
      : { mode: "in-place", files: [] };
    const review = maybeRunSageReview(sprintSlug, contender.personaName);
    const mergedCandidate = { ...contender, criticReview: contender.criticReview || null };
    if (!bestReview || betterCandidate(mergedCandidate, { ...bestWinner, review: bestReview, criticReview: bestWinner.criticReview || null }) === mergedCandidate) {
      bestWinner = contender;
      bestReview = review;
      bestSync = sync;
    }
    if (!candidateReviewMismatch(review, contender)) {
      return { winner: contender, rootReview: review, winnerSync: sync };
    }
  }

  return { winner: bestWinner, rootReview: bestReview, winnerSync: bestSync };
}

function candidateStabilityKey(candidate, relativeTargetFile = "") {
  const reviewStatus = candidate?.review?.status || "unknown";
  const compositeScore = Math.round(candidateCompositeScore(candidate) * 10) / 10;
  if (relativeTargetFile && candidate?.workspaceDir) {
    const absoluteTarget = path.join(candidate.workspaceDir, relativeTargetFile);
    if (fs.existsSync(absoluteTarget)) {
      const content = readFile(absoluteTarget);
      const contentHash = crypto.createHash("sha1").update(content).digest("hex").slice(0, 12);
      return `${reviewStatus}:${compositeScore}:${contentHash}`;
    }
  }
  const summary = truncateInline(candidate?.review?.summary || "", 120);
  return `${reviewStatus}:${compositeScore}:${summary}`;
}

function classifyCandidateFailure(message) {
  const normalized = String(message || "").toLowerCase();
  if (normalized.includes("syntax") || normalized.includes("parse") || normalized.includes("unexpected token")) {
    return "er";
  }
  if (
    normalized.includes("timed out")
    || normalized.includes("enoent")
    || normalized.includes("spawn")
    || normalized.includes("environment")
    || normalized.includes("session")
  ) {
    return "ev";
  }
  return "ev";
}

function stageSwarmCandidateNotes(phaseName, phaseIndex, roundIndex, candidates, failures = []) {
  const notes = [];
  for (const candidate of candidates) {
    const reviewStatus = candidate.review?.status || "unknown";
    const weighted = Math.round(candidateCompositeScore(candidate) * 10) / 10;
    const mode = candidate.review?.mode || "workspace";
    const criticStatus = candidate.criticReview?.status || "skipped";
    notes.push(
      `Swarm candidate: persona=${candidate.personaName} phase=${phaseName} phase_index=${phaseIndex} round=${roundIndex} review=${reviewStatus} weighted=${weighted} mode=${mode} critic=${criticStatus}`
    );
    if (candidate.recoveredFromFailure) {
      notes.push(
        `Swarm recovered: persona=${candidate.personaName} phase=${phaseName} phase_index=${phaseIndex} round=${roundIndex} review=${reviewStatus} weighted=${weighted}`
      );
    }
    if (candidate.paperLanternHint) {
      notes.push(
        `Paper Lantern repair: persona=${candidate.personaName} phase=${phaseName} phase_index=${phaseIndex} round=${roundIndex} hint=${truncateInline(candidate.paperLanternHint, 320)}`
      );
    }
  }
  for (const failure of failures) {
    const code = classifyCandidateFailure(failure.message);
    notes.push(
      `Swarm candidate: persona=${failure.personaName} phase=${phaseName} phase_index=${phaseIndex} round=${roundIndex} review=${code} weighted=0 mode=workspace critic=skipped`
    );
  }
  return notes;
}

function stageSwarmRoundNotes(phaseName, phaseIndex, roundIndex, candidates, failures = [], attemptedPersonas = []) {
  const personasText = (attemptedPersonas.length > 0 ? attemptedPersonas : candidates.map((candidate) => candidate.personaName)).join(", ");
  const passCount = candidates.filter((candidate) => candidateEffectivePass(candidate)).length;
  const roundBest = bestCandidate(candidates);
  const roundBestScore = roundBest ? Math.round(candidateCompositeScore(roundBest) * 10) / 10 : 0;
  const roundSummary = roundBest
    ? `${roundBest.personaName} ${roundBest.review.status} ${roundBestScore}`
    : "none";
  const notes = [
    ...stageSwarmCandidateNotes(phaseName, phaseIndex, roundIndex, candidates, failures),
    `Swarm round: phase=${phaseName} phase_index=${phaseIndex} round=${roundIndex} personas=${personasText} pass=${passCount}/${candidates.length} best=${roundSummary}`,
  ];
  for (const failure of failures) {
    notes.push(`Swarm run failure: ${failure.personaName} phase=${phaseName} phase_index=${phaseIndex} round=${roundIndex} error=${truncateInline(failure.message)}`);
  }
  return notes;
}

function swarmSessionMode() {
  const mode = (getTaskSwarmingValue("session_mode") || "default").toLowerCase();
  return ["default", "mvp", "high_polish", "afterpolish"].includes(mode) ? mode : "default";
}

function taskPacketComplexity(taskPacket) {
  const complexity = String(taskPacket?.complexity || "medium").toLowerCase();
  return ["low", "medium", "high", "xhigh"].includes(complexity) ? complexity : "medium";
}

function deriveSwarmPhasePlan(taskPacket, sessionMode) {
  const complexity = taskPacketComplexity(taskPacket);
  const complexityPlan = {
    low: { mvpRounds: 1, polishRounds: 1, defaultPolishPhases: 1, highPolishPhases: 2 },
    medium: { mvpRounds: 2, polishRounds: 2, defaultPolishPhases: 1, highPolishPhases: 3 },
    high: { mvpRounds: 3, polishRounds: 2, defaultPolishPhases: 1, highPolishPhases: 4 },
    xhigh: { mvpRounds: 4, polishRounds: 3, defaultPolishPhases: 1, highPolishPhases: 5 },
  }[complexity];
  const configuredMaxMvpPhases = Math.max(1, numericValue(getTaskSwarmingValue("max_mvp_phases"), 3));
  const configuredForkCap = Math.max(1, numericValue(getTaskSwarmingValue("high_polish_fork_cap"), 2));
  const stableWinnerRounds = Math.max(1, numericValue(getTaskSwarmingValue("completion_stability_rounds"), 2));

  if (sessionMode === "mvp") {
    return {
      complexity,
      mvpRounds: complexityPlan.mvpRounds,
      polishRounds: 0,
      maxMvpPhases: configuredMaxMvpPhases,
      maxPolishPhases: 0,
      highPolishForkCap: 1,
      stableWinnerRounds,
    };
  }
  if (sessionMode === "afterpolish") {
    return {
      complexity,
      mvpRounds: 0,
      polishRounds: complexityPlan.polishRounds,
      maxMvpPhases: 0,
      maxPolishPhases: complexityPlan.highPolishPhases,
      highPolishForkCap: configuredForkCap,
      stableWinnerRounds,
    };
  }
  if (sessionMode === "high_polish") {
    return {
      complexity,
      mvpRounds: complexityPlan.mvpRounds,
      polishRounds: complexityPlan.polishRounds,
      maxMvpPhases: configuredMaxMvpPhases,
      maxPolishPhases: complexityPlan.highPolishPhases,
      highPolishForkCap: configuredForkCap,
      stableWinnerRounds,
    };
  }
  return {
    complexity,
    mvpRounds: complexityPlan.mvpRounds,
    polishRounds: complexityPlan.polishRounds,
    maxMvpPhases: configuredMaxMvpPhases,
    maxPolishPhases: complexityPlan.defaultPolishPhases,
    highPolishForkCap: 1,
    stableWinnerRounds,
  };
}

function phaseCompletionDecision({ phaseName, sessionMode, roundIndex, maxRounds, candidates, stableWinnerRounds, stableScoreRounds, stableWinnerThreshold }) {
  const best = bestCandidate(candidates);
  const anyPassing = candidates.some((candidate) => candidateEffectivePass(candidate));
  if (roundIndex >= maxRounds) {
    return { complete: true, reason: "round-cap" };
  }
  if (phaseName === "mvp") {
    return { complete: roundIndex >= maxRounds, reason: "round-cap" };
  }
  if (phaseName === "polish" && best && candidateEffectivePass(best) && (stableWinnerRounds >= stableWinnerThreshold || stableScoreRounds >= stableWinnerThreshold)) {
    return { complete: true, reason: "stable-polish-winner" };
  }
  return { complete: false, reason: "" };
}

function orderedStarterPersonasForSprint(sprintContent) {
  const starters = starterEntries().map((entry) => entry.name);
  const leads = listSectionValues(sprintContent, "lead_personas");
  const supports = listSectionValues(sprintContent, "support_personas");
  const ordered = [...leads, ...supports, ...starters];
  return ordered.filter((name, index) => starters.includes(name) && ordered.indexOf(name) === index);
}

function effectiveSwarmConcurrency(personas, configuredConcurrency) {
  const requested = Math.max(1, configuredConcurrency);
  const modelAliases = uniquePaths(
    personas
      .map((personaName) => getRoleModelAlias(`agent:${personaName}`))
      .filter(Boolean)
  );
  const models = modelAliases.map((alias) => getModelByAlias(alias));
  const sharedLocalHeavyEndpoint = models.length > 0
    && models.every((model) =>
      model.provider === "openai-compatible"
      && runtimeClassFromModel(model) === "local-heavy"
      && model.location === models[0]?.location
    );
  if (sharedLocalHeavyEndpoint) {
    return Math.min(requested, localHeavySharedEndpointCap());
  }
  return requested;
}

function metricsUrlForModel(model) {
  const location = String(model?.location || "").trim();
  if (!location || !/^https?:\/\//i.test(location)) {
    return "";
  }
  return location.replace(/\/v1\/?$/i, "/metrics");
}

async function fetchRuntimeMetrics(modelAlias) {
  const model = getModelByAlias(modelAlias);
  const url = metricsUrlForModel(model);
  if (!url) {
    return null;
  }
  try {
    const response = await fetch(url, { method: "GET" });
    if (!response.ok) {
      return null;
    }
    const text = await response.text();
    const capture = (metricName) => {
      const match = text.match(new RegExp(`${metricName}\\{[^\\n]*\\}\\s+([0-9.]+)`));
      return match ? Number.parseFloat(match[1]) : 0;
    };
    return {
      requestsRunning: capture("vllm:num_requests_running"),
      requestsWaiting: capture("vllm:num_requests_waiting"),
      kvUsage: capture("vllm:kv_cache_usage_perc"),
    };
  } catch {
    return null;
  }
}

async function waitForRuntimeIdle(modelAlias, label = "", timeoutMs = 30000) {
  if (!modelAlias) {
    return;
  }
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const metrics = await fetchRuntimeMetrics(modelAlias);
    if (!metrics) {
      return;
    }
    if (metrics.requestsRunning <= 0 && metrics.requestsWaiting <= 0 && metrics.kvUsage <= 0.001) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (label) {
    console.warn(`runtime idle wait timed out for ${label}`);
  }
}

async function runSwarm(optionalSprintSlug) {
  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const runtimeState = await syncModelRuntimeState();
  if (!runtimeState.validSwarm) {
    const pauseMessage = runtimeState.pauseReason || "Invalid model state for Swarm";
    markSprintPausedForModelState(sprintSlug, pauseMessage);
    console.log(`sprint=${sprintSlug}`);
    console.log(`status=paused`);
    console.log(`reason=${pauseMessage}`);
    return;
  }
  let sprintContent = readFile(targetPath);
  const cleanedSprintContent = removeTransientSwarmNotes(sprintContent);
  if (cleanedSprintContent !== sprintContent) {
    writeFile(targetPath, cleanedSprintContent);
    sprintContent = cleanedSprintContent;
  }
  const taskPacket = sprintTaskPacketForWorkspace(process.cwd(), sprintSlug);
  const researchQuery = [
    topLevelValue(sprintContent, "title") || sprintSlug,
    taskPacket?.objective || "",
    Array.isArray(taskPacket?.tags) ? taskPacket.tags.join(", ") : "",
  ].filter(Boolean).join(" | ");
  if (knowledgeProviderForRole("manager") === "paperlantern-code" && researchQuery) {
    try {
      const kickoffBrief = await paperLanternExploreText(
        researchQuery,
        "JavaScript/Node.js implementation; benchmark coding task; prefer practical, testable approaches."
      );
      if (kickoffBrief) {
        sprintContent = upsertSprintNoteByPrefix(
          sprintContent,
          "Paper Lantern kickoff:",
          `Paper Lantern kickoff: ${truncateInline(kickoffBrief, 320)}`
        );
        writeFile(targetPath, sprintContent);
      }
    } catch {
      // Keep swarm execution moving if research lookup fails.
    }
  }
  const targetPersonaCount = Math.max(
    numericValue(getContextPlanningValue("target_active_bots"), 3),
    explicitPersonaCountForSprint(sprintContent)
  );
  const explicitMvpPersonas = explicitPhasePersonasForSprint(sprintContent, "mvp");
  const mvpPersonas = explicitMvpPersonas.length > 0
    ? explicitMvpPersonas
    : selectedPersonasForTask(taskPacket, sprintContent, "mvp", targetPersonaCount);
  if (mvpPersonas.length === 0) {
    throw new Error("No starter personas available for swarm execution");
  }
  const sessionMode = swarmSessionMode();
  const phasePlan = deriveSwarmPhasePlan(taskPacket, sessionMode);
  const sprintNotes = listSectionValues(sprintContent, "notes");
  const codeTargetFile = noteValueByPrefix(sprintNotes, "Target file: ");
  const mvpRounds = phasePlan.mvpRounds;
  const polishRounds = phasePlan.polishRounds;
  const maxMvpPhases = phasePlan.maxMvpPhases;
  const maxPolishPhases = phasePlan.maxPolishPhases;
  const startedAt = new Date().toISOString();
  fs.rmSync(path.join(candidateRuntimeRoot, slugify(sprintSlug)), { recursive: true, force: true });
  const phaseLogs = [];
  let totalRoundsExecuted = 0;
  let latestRunContent = sprintContent;
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "status", "running");
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "started_at", startedAt);
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "mode", sessionMode);
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "winner", "pending");
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "rounds", "0");
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "winner_weighted", "0");
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "sage_status", "running");
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "sage_weighted_total", "0");
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "critic_status", "queued");
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "critic_weighted_total", "0");
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "critic_policy", criticPolicyForMode(sessionMode).label);
  latestRunContent = upsertScopedField(latestRunContent, "latest_run", "log", "pending");
  latestRunContent = replaceScopedList(latestRunContent, "latest_run", "events", [
    `Swarm run started in ${sessionMode} mode with MVP personas ${mvpPersonas.join(", ")}.`,
    `Phase plan mvp=${mvpRounds}x${maxMvpPhases} polish=${polishRounds}x${maxPolishPhases}.`,
  ]);
  latestRunContent = replaceTopLevelValue(latestRunContent, "round", "1");
  writeFile(targetPath, latestRunContent);

async function runPhase(phaseName, phaseIndex, baseWorkspaceDir, rounds, stopOnFirstPassingRound, personas) {
    const staged = stageCandidateWorkspaces(baseWorkspaceDir, sprintSlug, phaseName, phaseIndex, personas);
    const candidateMap = new Map(staged.map((entry) => [entry.personaName, entry.workspaceDir]));
    const phaseCandidates = [];
    let candidateSequence = 0;
    let bestOverall = null;
    let bestPassing = null;
    let anyPassing = false;
    let previousRoundWinnerKey = "";
    let stableWinnerRounds = 0;
    let stableScoreRounds = 0;
    let previousRoundBestScore = null;

    for (let roundIndex = 1; roundIndex <= rounds; roundIndex += 1) {
      const results = [];
      const failures = [];
      let cursor = 0;

      async function worker() {
        while (cursor < personas.length) {
          const currentIndex = cursor;
          cursor += 1;
          const personaName = personas[currentIndex];
          if (!personaName) {
            continue;
          }
          const workspaceDir = candidateMap.get(personaName);
          if (!workspaceDir) {
            continue;
          }
          try {
            const result = await runPiBotSession(personaName, sprintSlug, {
              cwd: workspaceDir,
              phaseName,
              phaseIndex,
              roundIndex,
              sessionDirBase: candidateSessionDir(workspaceDir),
              agentDirBase: candidateAgentRuntimeDir(workspaceDir),
              workspaceDir,
            });
            await waitForRuntimeIdle(result.modelAlias, `${personaName}-swarm`);
            const review = sageReviewCandidateWorkspace(workspaceDir, sprintSlug, personaName);
            await waitForRuntimeIdle(getRoleModelAlias("sage"), "sage");
            let paperLanternHint = "";
            if (knowledgeProviderForRole("sage") === "paperlantern-code" && review.status !== "pass") {
              try {
                const sprintTitle = topLevelValue(readCandidateSprint(workspaceDir, sprintSlug), "title") || sprintSlug;
                paperLanternHint = await paperLanternExploreText(
                  `${sprintTitle} | failure summary: ${review.summary || "candidate failed verification"}`,
                  "Provide repair-oriented implementation guidance for a JavaScript coding benchmark. Focus on likely failure modes and practical alternatives."
                );
              } catch {
                paperLanternHint = "";
              }
            }
            const shouldRunCritic = phaseName === "polish" || sessionMode === "afterpolish";
            const criticReview = shouldRunCritic
              ? criticReviewCandidateWorkspace(workspaceDir, sprintSlug, personaName, sessionMode)
              : null;
            const candidate = {
              ...result,
              workspaceDir,
              review,
              criticReview,
              paperLanternHint,
              phaseName,
              phaseIndex,
              roundIndex,
              sequence: ++candidateSequence,
              salvaged: false,
            };
            results.push(candidate);
            phaseCandidates.push(candidate);
            bestOverall = betterCandidate(bestOverall || candidate, candidate);
            if (candidateEffectivePass(candidate)) {
              anyPassing = true;
              bestPassing = betterCandidate(bestPassing || candidate, candidate);
            }
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            const recovered = (
              message.includes("Timed out waiting for a completed pi session")
              || message.includes("pi CLI never created a session file")
              || message.includes("pi CLI stalled without completing session output")
            )
              ? salvageTimedOutCandidateWorkspace(workspaceDir, sprintSlug, personaName, sessionMode)
              : null;
            if (recovered) {
              recovered.phaseName = phaseName;
              recovered.phaseIndex = phaseIndex;
              recovered.roundIndex = roundIndex;
              recovered.sequence = ++candidateSequence;
              recovered.salvaged = true;
              results.push(recovered);
              phaseCandidates.push(recovered);
              bestOverall = betterCandidate(bestOverall || recovered, recovered);
              if (candidateEffectivePass(recovered)) {
                anyPassing = true;
                bestPassing = betterCandidate(bestPassing || recovered, recovered);
              }
              if (!candidateEffectivePass(recovered)) {
                failures.push({ personaName, message: `${message} | salvaged workspace review=${recovered.review.status} weighted=${recovered.review.weightedTotal}` });
              }
              continue;
            }
            failures.push({ personaName, message });
          }
        }
      }

      const concurrency = effectiveSwarmConcurrency(
        personas,
        Math.max(
          1,
          Math.min(
            numericValue(getRuntimeOrchestrationValue("bot_launch_concurrency"), 2),
            numericValue(getRuntimeOrchestrationValue("max_parallel_sessions"), 4),
            personas.length
          )
        )
      );
      await Promise.all(Array.from({ length: concurrency }, () => worker()));
      totalRoundsExecuted += 1;
      const roundBest = bestCandidate(results);
      const roundBestScore = roundBest ? Math.round(candidateCompositeScore(roundBest) * 10) / 10 : null;
      const roundBestKey = roundBest ? candidateStabilityKey(roundBest, codeTargetFile) : "";
      if (roundBestKey && roundBestKey === previousRoundWinnerKey) {
        stableWinnerRounds += 1;
      } else {
        stableWinnerRounds = roundBestKey ? 1 : 0;
        previousRoundWinnerKey = roundBestKey;
      }
      if (roundBestScore !== null && previousRoundBestScore !== null && Math.abs(roundBestScore - previousRoundBestScore) < 0.05) {
        stableScoreRounds += 1;
      } else {
        stableScoreRounds = roundBestScore !== null ? 1 : 0;
      }
      previousRoundBestScore = roundBestScore;
      const completion = phaseCompletionDecision({
        phaseName,
        sessionMode,
        roundIndex,
        maxRounds: rounds,
        candidates: results,
        stableWinnerRounds,
        stableScoreRounds,
        stableWinnerThreshold: phasePlan.stableWinnerRounds,
      });

      let nextSprintContent = readFile(targetPath);
      nextSprintContent = replaceTopLevelValue(nextSprintContent, "round", String(totalRoundsExecuted));
      nextSprintContent = upsertScopedField(nextSprintContent, "latest_run", "rounds", String(totalRoundsExecuted));
      nextSprintContent = upsertScopedField(
        nextSprintContent,
        "latest_run",
        "log",
        roundBest
          ? `Completed ${phaseName} round ${roundIndex}; best=${roundBest.personaName} ${roundBest.review.status} ${roundBestScore}`
          : `Completed ${phaseName} round ${roundIndex}; no valid candidate output`
      );
      nextSprintContent = appendSprintNotes(nextSprintContent, stageSwarmRoundNotes(phaseName, phaseIndex, roundIndex, results, failures, personas));
      writeFile(targetPath, nextSprintContent);

      phaseLogs.push({
        phaseName,
        phaseIndex,
        roundIndex,
        personas,
        successes: results.map((candidate) => ({
          personaName: candidate.personaName,
          session: candidate.sessionRelativePath,
          workspaceDir: candidate.workspaceDir,
          summary: candidate.summary,
          review: candidate.review,
          criticReview: candidate.criticReview,
        })),
        failures,
        roundBestPersona: roundBest?.personaName || "",
        roundBestWeighted: roundBest ? candidateCompositeScore(roundBest) : 0,
      });

      const nextRoundStart = new Date().toISOString();
      if (completion.complete) {
        break;
      }
      let sprintWithNextStart = readFile(targetPath);
      sprintWithNextStart = upsertScopedField(sprintWithNextStart, "latest_run", "started_at", nextRoundStart);
      writeFile(targetPath, sprintWithNextStart);
    }

    const bestOverallCandidate = bestOverall
      || phaseCandidates.sort((left, right) => candidateCompositeScore(right) - candidateCompositeScore(left))[0]
      || null;
    const bestPassingCandidate = bestPassing || null;

    return {
      phaseName,
      phaseIndex,
      candidates: phaseCandidates,
      anyPassing,
      bestOverallCandidate,
      bestPassingCandidate,
    };
  }

  let mvpWinner = null;
  let bestMvpScore = -Infinity;
  let currentBaseWorkspace = process.cwd();
  if (sessionMode !== "afterpolish") {
    for (let phaseIndex = 1; phaseIndex <= maxMvpPhases; phaseIndex += 1) {
      const phase = await runPhase("mvp", phaseIndex, currentBaseWorkspace, mvpRounds, sessionMode === "mvp", mvpPersonas);
      const phaseWinner = phase.bestPassingCandidate || phase.bestOverallCandidate;
      if (!phaseWinner) {
        continue;
      }
      const score = candidateCompositeScore(phaseWinner);
      if (score > bestMvpScore) {
        bestMvpScore = score;
        mvpWinner = phaseWinner;
      }
      currentBaseWorkspace = phaseWinner.workspaceDir;
    }
  } else {
    mvpWinner = { workspaceDir: process.cwd(), personaName: topLevelValue(sprintContent, "winning_candidate") || "pending", review: { weightedTotal: 0, status: "pass" } };
  }

  if (!mvpWinner) {
    writeSwarmPersonaMemory(taskPacket, sprintSlug, sessionMode, phaseLogs);
    throw new Error("Swarm execution produced no candidate winner; all candidate runs appear to have failed before review");
  }

  let finalWinner = mvpWinner;
  const shouldRunPolish = sessionMode === "default" || sessionMode === "high_polish" || sessionMode === "afterpolish";
  if (shouldRunPolish && (sessionMode === "afterpolish" || mvpWinner.review.status === "pass")) {
    const explicitPolishPersonas = explicitPhasePersonasForSprint(sprintContent, "polish");
    const polishPersonas = explicitPolishPersonas.length > 0
      ? uniquePaths([mvpWinner.personaName, ...explicitPolishPersonas])
      : selectedPersonasForTask(taskPacket, sprintContent, "polish", targetPersonaCount, [mvpWinner.personaName]);
    let branches = [{
      workspaceDir: sessionMode === "afterpolish" ? process.cwd() : mvpWinner.workspaceDir,
      bestScore: Number(mvpWinner.review.weightedTotal || 0),
      branchIndex: 1,
      incumbent: mvpWinner,
    }];
    const polishPhaseCap = sessionMode === "high_polish" ? maxPolishPhases : 1;
    for (let phaseIndex = 1; phaseIndex <= polishPhaseCap; phaseIndex += 1) {
      const nextBranches = [];
      for (const branch of branches) {
        seedPolishCarryForwardNotes(branch.workspaceDir, sprintSlug, branch.incumbent || mvpWinner, phaseIndex, branch.branchIndex);
        const phase = await runPhase("polish", phaseIndex, branch.workspaceDir, polishRounds, false, polishPersonas);
        const passingCandidates = phase.candidates
          .filter((candidate) => candidateEffectivePass(candidate))
          .sort((left, right) => candidateCompositeScore(right) - candidateCompositeScore(left));
        const phaseWinner = passingCandidates[0] || phase.bestOverallCandidate;
        if (!phaseWinner) {
          continue;
        }
        const bestPhaseScore = candidateCompositeScore(phaseWinner);
        const improved = bestPhaseScore > branch.bestScore;

        const finalWinnerScore = candidateCompositeScore(finalWinner);
        if (candidateEffectivePass(phaseWinner) && bestPhaseScore >= finalWinnerScore) {
          finalWinner = phaseWinner;
        }

        if (sessionMode !== "high_polish") {
          nextBranches.push({
            workspaceDir: phaseWinner.workspaceDir,
            bestScore: Math.max(branch.bestScore, bestPhaseScore),
            branchIndex: branch.branchIndex,
            incumbent: phaseWinner,
          });
          continue;
        }
        if (!improved) {
          continue;
        }

        const tieDelta = 1;
        const finalists = passingCandidates
          .filter((candidate) => candidateCompositeScore(candidate) >= bestPhaseScore - tieDelta)
          .slice(0, phasePlan.highPolishForkCap);
        const retained = finalists.length > 0 ? finalists : [phaseWinner];
        retained.forEach((candidate, index) => {
          nextBranches.push({
            workspaceDir: candidate.workspaceDir,
            bestScore: candidateCompositeScore(candidate),
            branchIndex: index + 1,
            incumbent: candidate,
          });
        });
      }
      if (nextBranches.length === 0) {
        break;
      }
      branches = nextBranches.slice(0, phasePlan.highPolishForkCap);
      if (sessionMode !== "high_polish") {
        break;
      }
    }
  }

  let winnerSync = path.resolve(finalWinner.workspaceDir) !== path.resolve(process.cwd())
    ? syncCandidateWorkspaceOutcome(finalWinner.workspaceDir, process.cwd(), sprintSlug)
    : { mode: "in-place", files: [] };
  let finalSprintContent = readFile(targetPath);
  finalSprintContent = replaceTopLevelValue(finalSprintContent, "winning_candidate", finalWinner.personaName);
  writeFile(targetPath, finalSprintContent);

  let rootReview = maybeRunSageReview(sprintSlug, finalWinner.personaName);
  if (candidateReviewMismatch(rootReview, finalWinner)) {
    const reconciled = reconcileWinnerSync(rootDir, sprintSlug, finalWinner, rootReview, phaseLogs);
    finalWinner = reconciled.winner || finalWinner;
    rootReview = reconciled.rootReview || rootReview;
    winnerSync = reconciled.winnerSync || winnerSync;
    finalSprintContent = readFile(targetPath);
    finalSprintContent = replaceTopLevelValue(finalSprintContent, "winning_candidate", finalWinner.personaName);
    writeFile(targetPath, finalSprintContent);
  }
  const criticReview = maybeRunCriticWorkspaceReview(sprintSlug, finalWinner.personaName);
  const logPath = path.join(rootDir, "logs", "agents", `${sprintSlug}-swarm-${stamp()}.json`);
  writeFile(
    logPath,
    `${JSON.stringify(
      {
        sprintSlug,
        startedAt,
        sessionMode,
        mvpPersonas,
        totalRoundsExecuted,
        finalWinner: {
          personaName: finalWinner.personaName,
          weightedTotal: finalWinner.review.weightedTotal,
          status: finalWinner.review.status,
          workspaceDir: finalWinner.workspaceDir,
        },
        winnerSync,
        rootReview,
        criticReview,
        phases: phaseLogs,
      },
      null,
      2
    )}\n`
  );
  writeSwarmPersonaMemory(taskPacket, sprintSlug, sessionMode, phaseLogs, logPath);

  finalSprintContent = readFile(targetPath);
  finalSprintContent = upsertScopedField(finalSprintContent, "latest_run", "status", "completed");
  finalSprintContent = upsertScopedField(finalSprintContent, "latest_run", "mode", sessionMode);
  finalSprintContent = upsertScopedField(finalSprintContent, "latest_run", "winner", finalWinner.personaName);
  finalSprintContent = upsertScopedField(finalSprintContent, "latest_run", "rounds", String(totalRoundsExecuted));
  finalSprintContent = upsertScopedField(finalSprintContent, "latest_run", "winner_weighted", String(finalWinner.review.weightedTotal));
  finalSprintContent = upsertScopedField(finalSprintContent, "latest_run", "sage_status", rootReview?.status || finalWinner.review.status || "unknown");
  finalSprintContent = upsertScopedField(finalSprintContent, "latest_run", "sage_weighted_total", String(rootReview?.weightedTotal || finalWinner.review.weightedTotal || 0));
  finalSprintContent = upsertScopedField(finalSprintContent, "latest_run", "critic_status", criticReview?.status || "skipped");
  finalSprintContent = upsertScopedField(finalSprintContent, "latest_run", "critic_weighted_total", String(criticReview?.weightedTotal || 0));
  finalSprintContent = upsertScopedField(finalSprintContent, "latest_run", "critic_policy", criticReview?.policy || criticPolicyForMode(sessionMode).label);
  finalSprintContent = upsertScopedField(finalSprintContent, "latest_run", "log", path.relative(process.cwd(), logPath));
  finalSprintContent = replaceScopedList(finalSprintContent, "latest_run", "events", [
    `Winner ${finalWinner.personaName} finished ${sessionMode} at ${finalWinner.review.weightedTotal}.`,
    `Sage ${rootReview?.status || finalWinner.review.status} ${rootReview?.weightedTotal || finalWinner.review.weightedTotal} in ${rootReview?.mode || finalWinner.review.mode || "code"} mode.`,
    `Critic ${criticReview?.status || "skipped"} ${criticReview?.weightedTotal || 0} policy=${criticReview?.policy || criticPolicyForMode(sessionMode).label}.`,
    `Rounds ${totalRoundsExecuted}; MVP personas ${mvpPersonas.join(", ")}.`,
    `Log ${path.relative(process.cwd(), logPath)}.`,
  ]);
  writeFile(targetPath, finalSprintContent);

  console.log(`sprint=${sprintSlug}`);
  console.log(`mode=${sessionMode}`);
  console.log(`mvp_personas=${mvpPersonas.join(",")}`);
  console.log(`rounds=${totalRoundsExecuted}`);
  console.log(`winner=${finalWinner.personaName}`);
  console.log(`winner_weighted=${finalWinner.review.weightedTotal}`);
  if (rootReview) {
    console.log(`sage_mode=${rootReview.mode || "code"}`);
    console.log(`sage_status=${rootReview.status}`);
    console.log(`sage_weighted_total=${rootReview.weightedTotal}`);
  }
  if (criticReview) {
    console.log(`critic_mode=${criticReview.mode || "workspace"}`);
    console.log(`critic_status=${criticReview.status}`);
    console.log(`critic_weighted_total=${criticReview.weightedTotal}`);
    console.log(`critic_blocking=${criticReview.blocking}`);
    console.log(`critic_policy=${criticReview.policy}`);
    console.log(`critic_raw_blocking=${criticReview.rawBlocking}`);
  }
  console.log(`log=${path.relative(process.cwd(), logPath)}`);
}

function runSageCodeReview(optionalPersonaName, optionalSprintSlug) {
  const { sprintSlug } = resolveSprintSlug(optionalSprintSlug);
  const sprint = readFile(sprintFilePath(sprintSlug));
  const personaName = optionalPersonaName || topLevelValue(sprint, "winning_candidate") || "pending";
  const review = maybeRunSageReview(sprintSlug, personaName);
  if (!review) {
    throw new Error(`Sprint ${sprintSlug} does not expose a Sage-reviewable target or workspace contract`);
  }
  console.log(`sprint=${review.sprintSlug}`);
  console.log(`sage_mode=${review.mode || "code"}`);
  if (review.targetFile) {
    console.log(`target_file=${review.targetFile}`);
  }
  if (review.verificationCommand) {
    console.log(`verification_command=${review.verificationCommand}`);
  }
  console.log(`sage_status=${review.status}`);
  console.log(`sage_weighted_total=${review.weightedTotal}`);
  if (review.testStatus) {
    console.log(`sage_test_status=${review.testStatus}`);
  }
  if (review.doctorStatus) {
    console.log(`sage_doctor_status=${review.doctorStatus}`);
  }
  if (review.typecheckStatus) {
    console.log(`sage_typecheck_status=${review.typecheckStatus}`);
  }
  if (review.contractStatus) {
    console.log(`sage_contract_status=${review.contractStatus}`);
  }
}

function runCriticReview(optionalPersonaName, optionalSprintSlug) {
  const { sprintSlug } = resolveSprintSlug(optionalSprintSlug);
  const sprint = readFile(sprintFilePath(sprintSlug));
  const personaName = optionalPersonaName || topLevelValue(sprint, "winning_candidate") || "pending";
  const review = maybeRunCriticWorkspaceReview(sprintSlug, personaName);
  if (!review) {
    throw new Error(`Sprint ${sprintSlug} is in MVP mode or does not require a Critic review`);
  }
  console.log(`sprint=${review.sprintSlug}`);
  console.log(`critic_mode=${review.mode}`);
  console.log(`critic_status=${review.status}`);
  console.log(`critic_weighted_total=${review.weightedTotal}`);
  console.log(`critic_blocking=${review.blocking}`);
  console.log(`critic_policy=${review.policy}`);
  console.log(`critic_raw_blocking=${review.rawBlocking}`);
  console.log(`critic_visual_cohesion=${review.visualCohesion}`);
  console.log(`critic_clarity_of_emphasis=${review.clarityOfEmphasis}`);
  console.log(`critic_perceived_quality=${review.perceivedQuality}`);
  console.log(`critic_interaction_feel=${review.interactionFeel}`);
  console.log(`critic_mode_fit=${review.modeFit}`);
}

function handoffSummary(optionalSprintSlug) {
  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const sprint = readFile(targetPath);
  const title = topLevelValue(sprint, "title") || sprintSlug;
  const status = topLevelValue(sprint, "status") || "unknown";
  const round = topLevelValue(sprint, "round") || "0";
  const winner = topLevelValue(sprint, "winning_candidate") || "pending";
  const notes = listSectionValues(sprint, "notes");
  const inheritedFrom = notes.find((note) => note.startsWith("Inherited from: "))?.replace("Inherited from: ", "") ?? "";
  const contractPath = path.join(contractsDir, `${sprintSlug}.md`);
  const retrospectivePath = inheritedFrom
    ? path.join(retrospectivesDir, `${inheritedFrom}.md`)
    : path.join(retrospectivesDir, `${sprintSlug}.md`);

  console.log(`Sprint: ${sprintSlug}`);
  console.log(`Title: ${title}`);
  console.log(`State: status=${status} round=${round} winner=${winner}`);
  console.log(`YAML: .heron/sprints/active/${sprintSlug}.yaml`);
  console.log(`Contract: ${fs.existsSync(contractPath) ? `.heron/specs/contracts/${sprintSlug}.md` : "missing"}`);
  console.log(`Retrospective: ${fs.existsSync(retrospectivePath) ? path.relative(process.cwd(), retrospectivePath) : "missing"}`);
  console.log("Carry-forward:");
  for (const note of notes) {
    console.log(`- ${note}`);
  }
}

function bootstrapSprint(briefPathArg, sprintSlugArg) {
  if (!briefPathArg) {
    throw new Error("bootstrap-sprint requires a brief path");
  }

  const briefPath = path.resolve(briefPathArg);
  const briefContent = readFile(briefPath);
  const config = parseHeronConfig(readFile(heronConfigPath));
  const objective = compactValue(
    sectionValue(briefContent, "Objective"),
    "Execute the current Heron programming unit."
  );
  const definitionOfDone = compactValue(
    compactSectionList(sectionValue(briefContent, "Definition Of Done"), ""),
    "Meet the sprint contract and satisfy the Sage gate."
  );
  const integrationSpecifics = compactValue(
    compactSectionList(sectionValue(briefContent, "Integration Specifics"), ""),
    "No integration constraints recorded."
  );
  const memoryRecall = compactValue(
    compactSectionList(sectionValue(briefContent, "Relevant Memory Recall"), ""),
    "No prior memory recall captured."
  );

  const sprintSlug = slugify(sprintSlugArg || path.basename(briefPath, path.extname(briefPath)));
  if (!sprintSlug) {
    throw new Error("Could not derive a sprint slug");
  }

  const leadPersonas = selectLeadPersonas(config, briefContent);
  const supportPersonas = config.starters
    .map((starter) => starter.name)
    .filter((name) => !leadPersonas.includes(name));

  const sprintYaml = buildSprintYaml({
    sprintId: sprintSlug,
    title: objective,
    leadPersonas,
    supportPersonas,
    notes: [
      `Definition of done: ${definitionOfDone}`,
      `Integration specifics: ${integrationSpecifics}`,
      `Memory recall: ${memoryRecall}`,
      `Source brief: ${path.relative(process.cwd(), briefPath)}`,
    ],
  });

  const targetPath = path.join(activeSprintsDir, `${sprintSlug}.yaml`);
  writeFile(targetPath, sprintYaml);
  setActiveSprint(sprintSlug);
  console.log(targetPath);
}

function listSprintSlugs() {
  try {
    return fs
      .readdirSync(activeSprintsDir)
      .filter((entry) => entry.endsWith(".yaml"))
      .map((entry) => entry.replace(/\.yaml$/, ""))
      .sort();
  } catch {
    return [];
  }
}

function listSprints() {
  const activeSprint = getActiveSprintSlug();
  for (const sprintSlug of listSprintSlugs()) {
    console.log(`${sprintSlug === activeSprint ? "*" : " "} ${sprintSlug}`);
  }
}

function showSprint(sprintSlugArg) {
  const sprintSlug = sprintSlugArg || getActiveSprintSlug();
  if (!sprintSlug) {
    throw new Error("No active sprint is set");
  }
  const targetPath = sprintFilePath(sprintSlug);
  if (!fs.existsSync(targetPath)) {
    throw new Error(`Sprint does not exist: ${sprintSlug}`);
  }
  process.stdout.write(readFile(targetPath));
}

function resolveSprintSlug(optionalSprintSlug) {
  const sprintSlug = optionalSprintSlug || getActiveSprintSlug();
  if (!sprintSlug) {
    throw new Error("No active sprint is set");
  }
  const targetPath = sprintFilePath(sprintSlug);
  if (!fs.existsSync(targetPath)) {
    throw new Error(`Sprint does not exist: ${sprintSlug}`);
  }
  return { sprintSlug, targetPath };
}

function replaceTopLevelValue(content, key, value) {
  const pattern = new RegExp(`^(\\s*${key}:\\s*).+$`, "m");
  if (!pattern.test(content)) {
    throw new Error(`Could not find field: ${key}`);
  }
  return content.replace(pattern, `$1${value}`);
}

function replaceIndentedValue(content, key, value) {
  const pattern = new RegExp(`^(\\s+${key}:\\s*).+$`, "m");
  if (!pattern.test(content)) {
    throw new Error(`Could not find field: ${key}`);
  }
  return content.replace(pattern, `$1${value}`);
}

function upsertScopedField(content, scopeHeader, key, value, options = {}) {
  const { insertBeforeTopLevelKey = "winning_candidate", defaultFields = [] } = options;
  const lines = content.split("\n");
  let scopeStart = lines.findIndex((line) => line.trim() === `${scopeHeader}:`);

  if (scopeStart === -1) {
    const insertAt = lines.findIndex((line) => line.trim().startsWith(`${insertBeforeTopLevelKey}:`));
    const blockLines = [
      `${scopeHeader}:`,
      ...defaultFields.map(([fieldKey, fieldValue]) => `  ${fieldKey}: ${fieldValue}`),
    ];
    const targetIndex = insertAt === -1 ? lines.length : insertAt;
    lines.splice(targetIndex, 0, ...blockLines);
    scopeStart = targetIndex;
  }

  let scopeEnd = lines.length;
  for (let index = scopeStart + 1; index < lines.length; index += 1) {
    if (/^[^ ]/.test(lines[index])) {
      scopeEnd = index;
      break;
    }
  }

  for (let index = scopeStart + 1; index < scopeEnd; index += 1) {
    if (lines[index].trim().startsWith(`${key}: `)) {
      lines[index] = `  ${key}: ${value}`;
      return `${lines.join("\n").trimEnd()}\n`;
    }
  }

  lines.splice(scopeEnd, 0, `  ${key}: ${value}`);
  return `${lines.join("\n").trimEnd()}\n`;
}

function upsertReviewerState(content, role, fields) {
  const defaultFields = role === "critic"
    ? [
      ["status", "queued"],
      ["current_focus", "waiting-for-sage"],
      ["weighted_total", "0"],
      ["blocking", "no"],
      ["summary", "pending"],
    ]
    : [
      ["status", "queued"],
      ["current_focus", "initial-acceptance-review"],
      ["weighted_total", "0"],
      ["summary", "pending"],
    ];

  let next = content;
  for (const [key, value] of Object.entries(fields)) {
    next = upsertScopedField(next, role, key, value, { defaultFields });
  }
  return next;
}

function replaceScopedList(content, scopeHeader, key, values) {
  const lines = content.split("\n");
  const scopeStart = lines.findIndex((line) => line.trim() === `${scopeHeader}:`);
  if (scopeStart === -1) {
    throw new Error(`Could not find scope: ${scopeHeader}`);
  }

  let scopeEnd = lines.length;
  for (let index = scopeStart + 1; index < lines.length; index += 1) {
    if (/^[^ ]/.test(lines[index])) {
      scopeEnd = index;
      break;
    }
  }

  let listStart = -1;
  for (let index = scopeStart + 1; index < scopeEnd; index += 1) {
    if (lines[index].trim() === `${key}:`) {
      listStart = index;
      break;
    }
  }

  const nextListLines = values.length > 0
    ? values.map((value) => `    - ${value}`)
    : ["    - pending"];

  if (listStart === -1) {
    lines.splice(scopeEnd, 0, `  ${key}:`, ...nextListLines);
    return `${lines.join("\n").trimEnd()}\n`;
  }

  let listEnd = listStart + 1;
  while (listEnd < scopeEnd && /^\s{4}- /.test(lines[listEnd])) {
    listEnd += 1;
  }
  lines.splice(listStart, listEnd - listStart, `  ${key}:`, ...nextListLines);
  return `${lines.join("\n").trimEnd()}\n`;
}

function topLevelValue(content, key) {
  const match = content.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
  return match?.[1]?.trim() ?? "";
}

function anyLevelValue(content, key) {
  const match = content.match(new RegExp(`^\\s*${key}:\\s*(.+)$`, "m"));
  return match?.[1]?.trim() ?? "";
}

function listSectionValues(content, key) {
  const lines = content.split("\n");
  const values = [];
  let inSection = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!inSection) {
      if (trimmed === `${key}:`) {
        inSection = true;
      }
      continue;
    }
    if (/^[^ ]/.test(line) && trimmed !== `${key}:`) {
      break;
    }
    if (trimmed.startsWith("- ")) {
      values.push(trimmed.slice(2));
    }
  }

  return values;
}

function upsertLessonEntry(existingContent, sprintSlug, entryBlock) {
  const escapedSlug = sprintSlug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `\\n## R-[^\\n]+: ${escapedSlug}\\n(?:- .*\\n?)*`,
    "m"
  );

  if (pattern.test(existingContent)) {
    return existingContent.replace(pattern, `\n${entryBlock}\n`);
  }

  return `${existingContent.trimEnd()}\n\n${entryBlock}\n`;
}

function updateSprintFile(optionalSprintSlug, updater) {
  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const nextContent = updater(readFile(targetPath));
  writeFile(targetPath, nextContent);
  console.log(`${sprintSlug} updated`);
}

function setSprintStatus(status, optionalSprintSlug) {
  if (!status) {
    throw new Error("set-sprint-status requires a status");
  }
  updateSprintFile(optionalSprintSlug, (content) => replaceTopLevelValue(content, "status", status));
}

function setSprintRound(roundValue, optionalSprintSlug) {
  const roundNumber = Number.parseInt(roundValue ?? "", 10);
  if (!Number.isFinite(roundNumber) || roundNumber < 1) {
    throw new Error("set-sprint-round requires a positive integer round");
  }
  updateSprintFile(optionalSprintSlug, (content) => replaceTopLevelValue(content, "round", String(roundNumber)));
}

function setSprintCheck(checkName, status, optionalSprintSlug) {
  if (!["lint", "typecheck", "playwright"].includes(checkName)) {
    throw new Error("set-sprint-check requires one of: lint, typecheck, playwright");
  }
  if (!status) {
    throw new Error("set-sprint-check requires a status");
  }
  updateSprintFile(optionalSprintSlug, (content) => replaceIndentedValue(content, checkName, status));
}

function setSprintWinner(winner, optionalSprintSlug) {
  if (!winner) {
    throw new Error("set-sprint-winner requires a persona name");
  }
  updateSprintFile(optionalSprintSlug, (content) => replaceTopLevelValue(content, "winning_candidate", winner));
}

function setSprintBudget(field, value, optionalSprintSlug) {
  if (!["allocated_tokens", "spent_tokens", "remaining_tokens"].includes(field)) {
    throw new Error("set-sprint-budget requires one of: allocated, spent, remaining");
  }
  const numericValue = Number.parseInt(value ?? "", 10);
  if (!Number.isFinite(numericValue) || numericValue < 0) {
    throw new Error("set-sprint-budget requires a non-negative integer value");
  }
  updateSprintFile(optionalSprintSlug, (content) => replaceIndentedValue(content, field, String(numericValue)));
}

function closeSprint(optionalSprintSlug) {
  const { sprintSlug, targetPath } = resolveSprintSlug(optionalSprintSlug);
  const content = readFile(targetPath);
  const title = topLevelValue(content, "title") || sprintSlug;
  const winner = topLevelValue(content, "winning_candidate") || "pending";
  const status = topLevelValue(content, "status") || "unknown";
  const round = topLevelValue(content, "round") || "0";
  const checks = [
    `lint=${anyLevelValue(content, "lint") || "pending"}`,
    `typecheck=${anyLevelValue(content, "typecheck") || "pending"}`,
    `playwright=${anyLevelValue(content, "playwright") || "pending"}`,
  ].join(", ");
  const notes = listSectionValues(content, "notes");
  const leadPersonas = listSectionValues(content, "lead_personas");
  const retrospectivePath = path.join(retrospectivesDir, `${sprintSlug}.md`);
  const retrospective = [
    `# Retrospective: ${sprintSlug}`,
    "",
    "## Outcome",
    `${title}`,
    "",
    "## Winner",
    winner,
    "",
    "## What Worked",
    `- Sprint closed from status \`${status}\` after round ${round}.`,
    `- Lead personas: ${leadPersonas.join(", ") || "none recorded"}.`,
    `- Check summary: ${checks}.`,
    "",
    "## Notes Carried Forward",
    ...(notes.length > 0 ? notes.map((note) => `- ${note}`) : ["- No sprint notes recorded."]),
    "",
    "## Next Steps",
    "- Persist the key lesson into Honcho-compatible memory if this sprint changes future planning.",
    "- Start the next sprint or reactivate this one only if the Sage finds a concrete regression.",
    "",
  ].join("\n");

  const memoryEntry = [
    `## R-${stamp().slice(0, 10)}: ${sprintSlug}`,
    `- Winner: ${winner}.`,
    `- Closure state: status=${status}, round=${round}, checks=${checks}.`,
    `- Carry forward: ${notes[0] ?? "No notes recorded."}`,
    `- Retrospective: .heron/retrospectives/memos/${sprintSlug}.md`,
  ].join("\n");

  writeFile(retrospectivePath, retrospective);
  const existingLessons = readFile(honchoLessonsPath);
  writeFile(honchoLessonsPath, upsertLessonEntry(existingLessons, sprintSlug, memoryEntry));
  writeFile(targetPath, replaceTopLevelValue(content, "status", "completed"));
  console.log(retrospectivePath);
}

function handoffSprint(newSprintSlugArg, sourceSprintSlugArg) {
  const newSprintSlug = slugify(newSprintSlugArg ?? "");
  if (!newSprintSlug) {
    throw new Error("handoff-sprint requires a new sprint slug");
  }
  const source = resolveSprintSlug(sourceSprintSlugArg);
  const sourceContent = readFile(source.targetPath);
  const sourceTitle = topLevelValue(sourceContent, "title") || source.sprintSlug;
  const sourceWinner = topLevelValue(sourceContent, "winning_candidate") || "pending";
  const sourceNotes = listSectionValues(sourceContent, "notes");
  const leadPersonas = listSectionValues(sourceContent, "lead_personas");
  const supportPersonas = listSectionValues(sourceContent, "support_personas");
  const retrospectivePath = path.join(retrospectivesDir, `${source.sprintSlug}.md`);
  const retrospectiveExists = fs.existsSync(retrospectivePath);

  if (fs.existsSync(sprintFilePath(newSprintSlug))) {
    throw new Error(`Sprint already exists: ${newSprintSlug}`);
  }

  const nextTitle = `${sourceTitle} - follow-on`;
  const notes = [
    `Inherited from: ${source.sprintSlug}`,
    `Previous winner: ${sourceWinner}`,
    ...(sourceNotes.length > 0
      ? sourceNotes.map((note) => `Carry forward: ${note}`)
      : ["Carry forward: no prior sprint notes recorded."]),
    retrospectiveExists
      ? `Retrospective reference: .heron/retrospectives/memos/${source.sprintSlug}.md`
      : `Retrospective reference: missing for ${source.sprintSlug}`,
  ];

  const sprintYaml = buildSprintYaml({
    sprintId: newSprintSlug,
    title: nextTitle,
    leadPersonas: leadPersonas.length > 0 ? leadPersonas : [sourceWinner].filter(Boolean),
    supportPersonas,
    notes,
  });

  const targetPath = sprintFilePath(newSprintSlug);
  writeFile(targetPath, sprintYaml);
  setActiveSprint(newSprintSlug);
  console.log(targetPath);
}

function printStatus() {
  const config = parseHeronConfig(readFile(heronConfigPath));
  const activeSprint = getActiveSprintSlug() || "none";
  const managerContext = resolveRoleContext("manager");
  const sageContext = resolveRoleContext("sage");
  const criticContext = resolveRoleContext("critic");
  const swarmContext = resolveRoleContext("swarm-default");
  console.log(`${config.systemName} status`);
  console.log(`objective: ${config.objective}`);
  console.log(`guardrails: max_rounds=${config.maxRounds} concurrency=${config.concurrencyLimit} context=${config.contextTokens}`);
  console.log(`context_planning: mode=${getContextPlanningValue("optimization_mode") || "balanced"} vram_gb=${getContextPlanningValue("local_vram_budget_gb") || "48"} target_bots=${getContextPlanningValue("target_active_bots") || "3"}`);
  console.log(`runtime_orchestration: bots=${getRuntimeOrchestrationValue("bot_launch_concurrency") || "2"} manager=${getRuntimeOrchestrationValue("manager_concurrency") || "1"} sage=${getRuntimeOrchestrationValue("sage_concurrency") || "1"} critic=${getRuntimeOrchestrationValue("critic_concurrency") || "1"} sessions=${getRuntimeOrchestrationValue("max_parallel_sessions") || "4"}`);
  console.log(`reasoning_profiles: manager=${getRoleThinkingSetting("manager")}/${getRoleTemperatureSetting("manager")} sage=${getRoleThinkingSetting("sage")}/${getRoleTemperatureSetting("sage")} critic=${getRoleThinkingSetting("critic")}/${getRoleTemperatureSetting("critic")} swarm=${getRoleThinkingSetting("swarm-default")}/${getRoleTemperatureSetting("swarm-default")}`);
  console.log(`role_contexts: manager=${managerContext.effective} sage=${sageContext.effective} critic=${criticContext.effective} swarm=${swarmContext.effective}`);
  const flagshipAuth = resolveFlagshipAuth();
  console.log(`flagship_auth: ${flagshipAuth.authMode} via ${flagshipAuth.source} (${flagshipAuth.present ? "present" : "missing"})`);
  console.log(`knowledge: default=${getKnowledgeValue("knowledge", "default_provider") || "unset"} manager=${getKnowledgeValue("knowledge_role_access", "manager") || "unset"} sage=${getKnowledgeValue("knowledge_role_access", "sage") || "unset"} critic=${getKnowledgeValue("knowledge_role_access", "critic") || "unset"} swarm=${getKnowledgeValue("knowledge_role_access", "swarm") || "unset"}`);
  console.log(`active_sprint: ${activeSprint}`);
  console.log(`starters: ${config.starters.length}`);
  for (const starter of config.starters) {
    console.log(`  - ${starter.name}: ${starter.focus}`);
  }
  console.log(`bench: ${config.bench.length}`);
  for (const agent of config.bench) {
    console.log(`  - ${agent.name}: ${agent.focus}`);
  }
}

function doctor() {
  const findings = [];
  const configExists = fs.existsSync(heronConfigPath);
  findings.push([configExists ? "ok" : "warn", "heron-config", configExists ? "present" : "missing"]);
  const modelsExists = fs.existsSync(modelsConfigPath);
  findings.push([modelsExists ? "ok" : "warn", "model-registry", modelsExists ? "present" : "missing"]);

  const lessonsExists = fs.existsSync(honchoLessonsPath);
  findings.push([lessonsExists ? "ok" : "warn", "honcho-lessons", lessonsExists ? "present" : "missing"]);

  const activeSprint = getActiveSprintSlug();
  const activeSprintValid = activeSprint ? fs.existsSync(sprintFilePath(activeSprint)) : false;
  findings.push([
    activeSprintValid ? "ok" : "warn",
    "active-sprint-pointer",
    activeSprintValid ? activeSprint : activeSprint ? `${activeSprint} missing` : "unset",
  ]);

  const sprintCount = listSprintSlugs().length;
  findings.push([sprintCount > 0 ? "ok" : "warn", "active-sprint-files", `${sprintCount} discovered`]);

  const configContent = configExists ? readFile(heronConfigPath) : "";
  const swarmEntries = configExists ? parseSwarmEntries(configContent) : [];
  const models = modelsExists ? getModels() : [];
  const modelAliases = new Set(models.map((entry) => entry.alias));
  const starterCount = swarmEntries.filter((entry) => entry.rosterStatus === "starter").length;
  findings.push([starterCount > 0 ? "ok" : "warn", "starter-roster", `${starterCount} starters configured`]);

  const managerAlias = configContent.match(/^manager:[\s\S]*?^\s*model_alias:\s*(.+)$/m)?.[1]?.trim();
  const sageAlias = configContent.match(/^sage:[\s\S]*?^\s*model_alias:\s*(.+)$/m)?.[1]?.trim();
  const criticAlias = configContent.match(/^critic:[\s\S]*?^\s*model_alias:\s*(.+)$/m)?.[1]?.trim();
  const swarmDefaultAlias = configContent.match(/^swarm_defaults:[\s\S]*?^\s*model_alias:\s*(.+)$/m)?.[1]?.trim();
  if (managerAlias) {
    findings.push([modelAliases.has(managerAlias) ? "ok" : "warn", "manager-model", managerAlias]);
  }
  if (sageAlias) {
    findings.push([modelAliases.has(sageAlias) ? "ok" : "warn", "sage-model", sageAlias]);
  }
  if (criticAlias) {
    findings.push([modelAliases.has(criticAlias) ? "ok" : "warn", "critic-model", criticAlias]);
  }
  if (swarmDefaultAlias) {
    findings.push([modelAliases.has(swarmDefaultAlias) ? "ok" : "warn", "swarm-default-model", swarmDefaultAlias]);
  }
  findings.push([getContextPlanningValue("optimization_mode") ? "ok" : "warn", "context-planning-mode", getContextPlanningValue("optimization_mode") || "missing"]);
  findings.push([numericValue(getContextPlanningValue("local_vram_budget_gb"), 0) > 0 ? "ok" : "warn", "context-vram-budget", getContextPlanningValue("local_vram_budget_gb") || "missing"]);
  findings.push([numericValue(getContextPlanningValue("target_active_bots"), 0) > 0 ? "ok" : "warn", "context-target-bots", getContextPlanningValue("target_active_bots") || "missing"]);
  findings.push([numericValue(getRuntimeOrchestrationValue("bot_launch_concurrency"), 0) > 0 ? "ok" : "warn", "bot-launch-concurrency", getRuntimeOrchestrationValue("bot_launch_concurrency") || "missing"]);
  findings.push([numericValue(getRuntimeOrchestrationValue("max_parallel_sessions"), 0) > 0 ? "ok" : "warn", "max-parallel-sessions", getRuntimeOrchestrationValue("max_parallel_sessions") || "missing"]);
  const flagshipAuth = resolveFlagshipAuth();
  if (flagshipAuth.authMode === "oauth_token_store") {
    findings.push([flagshipAuth.tokenStorePath ? "ok" : "warn", "flagship-auth-token-store", flagshipAuth.tokenStorePath || "missing"]);
    findings.push([flagshipAuth.tokenStoreExists ? "ok" : "warn", "flagship-auth-token-store-exists", flagshipAuth.tokenStoreExists ? flagshipAuth.tokenStorePath : "missing"]);
    findings.push([flagshipAuth.accessTokenPresent ? "ok" : "warn", "flagship-auth-access-token", flagshipAuth.accessTokenPresent ? flagshipAuth.tokenProvider : "missing"]);
    if (flagshipAuth.profilePath) {
      findings.push([flagshipAuth.profileExists ? "ok" : "warn", "flagship-auth-profile", flagshipAuth.profileExists ? flagshipAuth.profilePath : "missing"]);
    }
  } else {
    findings.push([flagshipAuth.envVar ? "ok" : "warn", "flagship-auth-env", flagshipAuth.envVar || "missing"]);
  }
  const defaultKnowledge = getKnowledgeValue("knowledge", "default_provider");
  findings.push([defaultKnowledge ? "ok" : "warn", "knowledge-default-provider", defaultKnowledge || "missing"]);
  const knowledgeConfigPath = path.join(rootDir, "mcp", "knowledge-postgres.json");
  findings.push([fs.existsSync(knowledgeConfigPath) ? "ok" : "warn", "knowledge-mcp-config", fs.existsSync(knowledgeConfigPath) ? ".heron/mcp/knowledge-postgres.json" : "missing"]);
  const knowledgeReadmePath = path.join(rootDir, "knowledge", "README.md");
  findings.push([fs.existsSync(knowledgeReadmePath) ? "ok" : "warn", "knowledge-readme", fs.existsSync(knowledgeReadmePath) ? ".heron/knowledge/README.md" : "missing"]);

  for (const model of models) {
    const hasProvider = Boolean(model.provider);
    const hasRawModel = Boolean(model.model);
    const hasLocation = Boolean(model.location);
    findings.push([hasProvider ? "ok" : "warn", `model:${model.alias}:provider`, model.provider || "missing"]);
    findings.push([hasRawModel ? "ok" : "warn", `model:${model.alias}:model`, model.model || "missing"]);
    if (model.provider === "openai-compatible") {
      findings.push([hasLocation ? "ok" : "warn", `model:${model.alias}:location`, model.location || "missing"]);
    }
    findings.push([numericValue(model.capabilities?.maxContextTokens, 0) > 0 ? "ok" : "warn", `model:${model.alias}:max-context`, model.capabilities?.maxContextTokens || "missing"]);
    findings.push([numericValue(model.capabilities?.recommendedContextTokens, 0) > 0 ? "ok" : "warn", `model:${model.alias}:recommended-context`, model.capabilities?.recommendedContextTokens || "missing"]);
    if (model.credentials?.type === "env") {
      findings.push([
        model.credentials.envVar ? "ok" : "warn",
        `model:${model.alias}:credentials`,
        model.credentials.envVar ? `env:${model.credentials.envVar}` : "env credential missing env_var",
      ]);
    }
    if (model.credentials?.type === "literal") {
      const literalReady = Boolean(model.credentials.value && model.credentials.envVar);
      findings.push([
        literalReady ? "ok" : "warn",
        `model:${model.alias}:credentials`,
        literalReady
          ? `literal via env:${model.credentials.envVar}`
          : "literal credential should include env_var and value",
      ]);
    }
  }

  for (const entry of swarmEntries) {
    const relativePath = entry.path.startsWith(".heron/")
      ? entry.path.slice(".heron/".length)
      : entry.path.replace(/^\.\//, "");
    const resolvedPath = path.join(rootDir, relativePath);
    const exists = fs.existsSync(resolvedPath);
    findings.push([exists ? "ok" : "warn", `persona:${entry.name}`, exists ? entry.path : `missing ${entry.path}`]);
    if (entry.modelAlias) {
      findings.push([modelAliases.has(entry.modelAlias) ? "ok" : "warn", `agent-model:${entry.name}`, entry.modelAlias]);
    }
    findings.push(["ok", `agent-thinking:${entry.name}`, entry.thinking || getRoleThinkingSetting("swarm-default") || "unset"]);
    findings.push(["ok", `agent-temperature:${entry.name}`, entry.temperature || getRoleTemperatureSetting("swarm-default") || "unset"]);
  }

  const hasWarnings = findings.some(([level]) => level === "warn");
  console.log(`Heron doctor: ${hasWarnings ? "warnings" : "ok"}`);
  for (const [level, scope, detail] of findings) {
    console.log(`${level}\t${scope}\t${detail}`);
  }

  if (hasWarnings) {
    process.exitCode = 1;
  }
}

function runRoster(args) {
  const child = spawnSync(process.execPath, [rosterToolPath, ...args], {
    stdio: "inherit",
  });
  if (child.status !== 0) {
    process.exitCode = child.status ?? 1;
  }
}

async function main() {
  const [, , rawCommand, ...args] = process.argv;
  const normalized = normalizeCommand(rawCommand, args);
  const command = normalized.command;
  const commandArgs = normalized.args;
  let forceExitAfterCommand = true;
  const exitOneShot = () => process.exit(process.exitCode ?? 0);

  try {
  switch (command) {
    case "help":
      usage();
      break;
    case "help-topic":
      topicUsage(commandArgs[0]);
      break;
    case "status":
      printStatus();
      break;
    case "doctor":
      doctor();
      break;
    case "list-models":
      listModels();
      break;
    case "show-model":
      showModel(commandArgs[0]);
      break;
    case "role-models":
      roleModels();
      break;
    case "sync-model-runtime":
      await syncModelRuntimeCommand();
      exitOneShot();
      return;
      break;
    case "monitor-model-runtime":
      forceExitAfterCommand = false;
      await monitorModelRuntime(commandArgs[0]);
      return;
      break;
    case "set-role-model":
      setRoleModel(commandArgs[0], commandArgs[1]);
      break;
    case "context-status":
      contextStatus();
      break;
    case "auth-status":
      authStatus();
      break;
    case "auth-use-hermes":
      useHermesAuth();
      break;
    case "auth-use-openclaw":
      useOpenClawAuth();
      break;
    case "auth-use-api-key":
      useApiKeyAuth();
      break;
    case "knowledge-status":
      knowledgeStatus();
      break;
    case "knowledge-probe":
      await knowledgeProbe();
      break;
    case "knowledge-list-tools":
      await knowledgeListTools();
      break;
    case "knowledge-explore":
      await knowledgeExplore(commandArgs.join(" "));
      break;
    case "set-knowledge-default":
      setKnowledgeDefault(commandArgs[0]);
      break;
    case "set-role-knowledge":
      setRoleKnowledge(commandArgs[0], commandArgs[1]);
      break;
    case "set-role-context":
      setRoleContext(commandArgs[0], commandArgs[1]);
      break;
    case "set-context-policy":
      if (!["balanced", "aggressive", "conservative"].includes(commandArgs[0] ?? "")) {
        throw new Error("set-context-policy requires one of: balanced, aggressive, conservative");
      }
      setContextPlanningValue("optimization_mode", commandArgs[0]);
      break;
    case "set-vram-budget": {
      const value = Number.parseInt(commandArgs[0] ?? "", 10);
      if (!Number.isFinite(value) || value <= 0) {
        throw new Error("set-vram-budget requires a positive integer");
      }
      setContextPlanningValue("local_vram_budget_gb", String(value));
      break;
    }
    case "set-target-active-bots": {
      const value = Number.parseInt(commandArgs[0] ?? "", 10);
      if (!Number.isFinite(value) || value <= 0) {
        throw new Error("set-target-active-bots requires a positive integer");
      }
      setContextPlanningValue("target_active_bots", String(value));
      break;
    }
    case "reasoning-status":
      reasoningStatus();
      break;
    case "set-role-thinking":
      setRoleThinking(commandArgs[0], commandArgs[1]);
      break;
    case "set-role-temperature":
      setRoleTemperature(commandArgs[0], commandArgs[1]);
      break;
    case "concurrency-status":
      concurrencyStatus();
      break;
    case "set-bot-concurrency": {
      const value = Number.parseInt(commandArgs[0] ?? "", 10);
      if (!Number.isFinite(value) || value <= 0) {
        throw new Error("set-bot-concurrency requires a positive integer");
      }
      setRuntimeOrchestrationValue("bot_launch_concurrency", String(value));
      break;
    }
    case "set-max-parallel-sessions": {
      const value = Number.parseInt(commandArgs[0] ?? "", 10);
      if (!Number.isFinite(value) || value <= 0) {
        throw new Error("set-max-parallel-sessions requires a positive integer");
      }
      setRuntimeOrchestrationValue("max_parallel_sessions", String(value));
      break;
    }
    case "sage-runtime":
      printResolvedRuntime("sage");
      break;
    case "critic-runtime":
      printResolvedRuntime("critic");
      break;
    case "manager-runtime":
      printResolvedRuntime("manager");
      break;
    case "run-sage":
      forceExitAfterCommand = false;
      runSage();
      break;
    case "run-critic":
      forceExitAfterCommand = false;
      runCritic();
      break;
    case "run-sage-review":
      runSageCodeReview(commandArgs[0], commandArgs[1]);
      exitOneShot();
      return;
      break;
    case "run-critic-review":
      runCriticReview(commandArgs[0], commandArgs[1]);
      exitOneShot();
      return;
      break;
    case "run-manager":
      await runManager(commandArgs[0]);
      exitOneShot();
      return;
      break;
    case "new-task-packet":
      createTaskPacket(commandArgs[0]);
      break;
    case "list-task-packets":
      listTaskPackets();
      break;
    case "show-task-packet":
      showTaskPacket(commandArgs[0]);
      break;
    case "attach-task-packet":
      attachTaskPacket(commandArgs[0], commandArgs[1]);
      break;
    case "bootstrap-benchmark-project":
      bootstrapBenchmarkProject(commandArgs[0]);
      break;
    case "show-benchmark-project":
      showBenchmarkProject(commandArgs[0]);
      break;
    case "reset-benchmark-project":
      resetBenchmarkProject(commandArgs[0]);
      break;
    case "run-benchmark-project":
      await runBenchmarkProject(commandArgs[0]);
      exitOneShot();
      return;
      break;
    case "run-project-qa":
      runProjectQaCommand(commandArgs[0]);
      break;
    case "new-brief":
      createFromTemplate(briefTemplatePath, briefsDir, commandArgs[0] ?? "", "Heron brief");
      break;
    case "new-contract":
      createFromTemplate(contractTemplatePath, activeSprintsDir, commandArgs[0] ?? "", "Heron sprint contract");
      break;
    case "emit-contract":
      emitContract(commandArgs[0]);
      break;
    case "emit-pi-handoff":
      emitPiHandoff(commandArgs[0], commandArgs[1]);
      break;
    case "import-pi-session":
      importPiSession(commandArgs[0], commandArgs[1], commandArgs[2]);
      break;
    case "run-pi-bot":
      await runPiBot(commandArgs[0], commandArgs[1]);
      exitOneShot();
      return;
      break;
    case "run-swarm":
      await runSwarm(commandArgs[0]);
      exitOneShot();
      return;
      break;
    case "shell-snippet":
      shellSnippet();
      break;
    case "handoff-summary":
      handoffSummary(commandArgs[0]);
      break;
    case "bootstrap-sprint":
      bootstrapSprint(commandArgs[0], commandArgs[1]);
      break;
    case "list-sprints":
      listSprints();
      break;
    case "show-sprint":
      showSprint(commandArgs[0]);
      break;
    case "activate-sprint":
      if (!commandArgs[0]) {
        throw new Error("activate-sprint requires a sprint slug");
      }
      setActiveSprint(commandArgs[0]);
      console.log(`active sprint -> ${commandArgs[0]}`);
      break;
    case "set-sprint-status":
      setSprintStatus(commandArgs[0], commandArgs[1]);
      break;
    case "set-sprint-round":
      setSprintRound(commandArgs[0], commandArgs[1]);
      break;
    case "set-sprint-check":
      setSprintCheck(commandArgs[0], commandArgs[1], commandArgs[2]);
      break;
    case "set-sprint-winner":
      setSprintWinner(commandArgs[0], commandArgs[1]);
      break;
    case "set-sprint-budget": {
      const fieldMap = {
        allocated: "allocated_tokens",
        spent: "spent_tokens",
        remaining: "remaining_tokens",
      };
      const field = fieldMap[commandArgs[0]];
      if (!field) {
        throw new Error("set-sprint-budget requires one of: allocated, spent, remaining");
      }
      setSprintBudget(field, commandArgs[1], commandArgs[2]);
      break;
    }
    case "close-sprint":
      closeSprint(commandArgs[0]);
      break;
    case "handoff-sprint":
      handoffSprint(commandArgs[0], commandArgs[1]);
      break;
    case "roster":
      if (commandArgs.length === 0) {
        usage();
        process.exitCode = 1;
        break;
      }
      runRoster(commandArgs);
      break;
    default:
      usage();
      process.exitCode = rawCommand ? 1 : 0;
  }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Error: ${message}`);
    process.exitCode = 1;
  }

  if (forceExitAfterCommand) {
    process.exit(process.exitCode ?? 0);
  }
}

export {
  likelyPathsFromDiagnostics,
  createProjectQaFollowUpTask,
  workspaceFunctionHealthyForProject,
  criticBlockedOnlyByProjectInfrastructure,
  runProjectIntegrationQa,
  writeSwarmPersonaMemory,
};

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  void main();
}
