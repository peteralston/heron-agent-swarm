import fs from "node:fs";
import path from "node:path";

export type AgentStatus =
  | "planning"
  | "coding"
  | "self-check"
  | "awaiting_sage"
  | "polish";

export type AgentCard = {
  name: string;
  philosophy: string;
  focus: string;
  accent: "magenta" | "yellow" | "red" | "blue" | "cyan" | "green" | "white";
  rosterStatus: "starter" | "bench";
  isLead: boolean;
  isSupport: boolean;
  score: number;
  tokens: number;
  currentTask: string;
};

export type SprintPhase = {
  label: string;
  subtitle: string;
  sageStatus: string;
  criticStatus: string;
};

type RuntimeSnapshot = {
  agents: AgentCard[];
  interviewPrompts: string[];
  memoryHighlights: string[];
  sprintPhase: SprintPhase;
  sessionMode: string;
  sprintRound: string;
  sprintBudget: string;
  contextTarget: string;
  activeStarters: number;
  activeSprintTitle: string;
  checksSummary: string;
  activeSprintSlug: string;
  winningCandidate: string;
  leadPersonas: string;
  supportPersonas: string;
  contractStatus: string;
  retrospectiveStatus: string;
  inheritedFrom: string;
  roleModelSummary: string;
  contextSummary: string;
  contextPolicy: string;
  reasoningSummary: string;
  concurrencySummary: string;
  latestEvents: string[];
  latestRunStatus: string;
  latestRunWinner: string;
  latestRunWeighted: string;
  latestRunLog: string;
  latestRunRounds: string;
  latestRunPolicy: string;
};

const workspaceRoot = path.resolve(process.cwd(), "..");
const heronRoot = path.join(workspaceRoot, ".heron");
const heronConfigPath = path.join(heronRoot, "heron-config.yaml");
const modelsConfigPath = path.join(heronRoot, "models.yaml");
const sprintDir = path.join(heronRoot, "sprints", "active");
const activeSprintPointerPath = path.join(heronRoot, "state", "active-sprint.txt");
const memoryPath = path.join(heronRoot, "memory", "honcho", "lessons_learned_retrospectives.md");
const interviewTemplatePath = path.join(heronRoot, "specs", "templates", "project-interview.md");
const contractsDir = path.join(heronRoot, "specs", "contracts");
const retrospectivesDir = path.join(heronRoot, "retrospectives", "memos");

const accentByColor: Record<string, AgentCard["accent"]> = {
  "#ff7edb": "magenta",
  "#fede5d": "yellow",
  "#ff6e96": "red",
  "#ff9e64": "blue",
  "#7edbff": "cyan",
  "#a9ff7e": "green",
};

const philosophyByName: Record<string, string> = {
  "The Minimalist": "Less is more.",
  "The Architect": "Foundation first.",
  "The Pragmatist": "Resilience over purity.",
  "The Maverick": "Creative disruption.",
  "The Empathetic": "Code is for people.",
  "The Formalist": "Correctness is provable.",
  "The Operator": "Reality is runtime.",
};

type RawAgent = {
  name: string;
  focus?: string;
  color?: string;
  rosterStatus?: "starter" | "bench";
  modelAlias?: string;
  contextTokens?: string;
};

type ModelSpec = {
  alias: string;
  recommendedContextTokens?: number;
  maxContextTokens?: number;
  estimatedVramGb?: number;
  runtimeClass?: string;
};

function readText(filePath: string): string {
  return fs.readFileSync(filePath, "utf8");
}

function safeReadText(filePath: string, fallback: string): string {
  try {
    return readText(filePath);
  } catch {
    return fallback;
  }
}

function lineValue(content: string, key: string): string {
  const match = content.match(new RegExp(`^\\s*${key}:\\s*(.+)$`, "m"));
  return match?.[1]?.trim() ?? "";
}

function listValues(content: string, key: string): string[] {
  const lines = content.split("\n");
  const values: string[] = [];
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

function latestActiveSprintPath(): string | undefined {
  try {
    return fs
      .readdirSync(sprintDir)
      .filter((entry) => entry.endsWith(".yaml"))
      .map((entry) => path.join(sprintDir, entry))
      .sort((left, right) => fs.statSync(right).mtimeMs - fs.statSync(left).mtimeMs)[0];
  } catch {
    return undefined;
  }
}

function configuredActiveSprintPath(): string | undefined {
  const sprintSlug = safeReadText(activeSprintPointerPath, "").trim();
  if (!sprintSlug) {
    return latestActiveSprintPath();
  }
  const targetPath = path.join(sprintDir, `${sprintSlug}.yaml`);
  if (fs.existsSync(targetPath)) {
    return targetPath;
  }
  return latestActiveSprintPath();
}

function interviewPromptsFromTemplate(): string[] {
  const template = safeReadText(interviewTemplatePath, "");
  return template
    .split("\n")
    .filter((line) => line.startsWith("## "))
    .map((line) => line.replace("## ", "").trim())
    .filter((line) => line !== "Relevant Memory Recall")
    .slice(0, 3)
    .map((line) => `${line}: capture the essential constraints clearly.`);
}

function memoryHighlightsFromFile(): string[] {
  const content = safeReadText(memoryPath, "");
  return content
    .split("\n")
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2))
    .slice(0, 3);
}

function parseAgents(config: string, sprint: string): AgentCard[] {
  const lines = config.split("\n");
  const agents: AgentCard[] = [];
  const leads = new Set(listValues(sprint, "lead_personas"));
  const supports = new Set(listValues(sprint, "support_personas"));
  let inSwarm = false;
  let current: RawAgent | null = null;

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
      if (current?.name) {
        const name = current.name;
        const isLead = leads.has(name);
        const isSupport = supports.has(name);
        agents.push({
          name,
          philosophy: philosophyByName[name] ?? "Distinct software philosophy.",
          focus: current.focus ?? "general problem solving",
          accent: accentByColor[current.color ?? ""] ?? "white",
          rosterStatus: (current.rosterStatus as AgentCard["rosterStatus"]) ?? "starter",
          isLead,
          isSupport,
          score: isLead ? 9.0 : isSupport ? 8.4 : 8.0,
          tokens: isLead ? 14500 : isSupport ? 11800 : 10200,
          currentTask: isLead
            ? "leading the current sprint contract"
            : isSupport
              ? "supporting the active sprint"
              : "standing by for selection",
        });
      }
      current = { name: trimmed.slice(8) };
      continue;
    }

    if (!current) {
      continue;
    }

    if (trimmed.startsWith("focus: ")) {
      current.focus = trimmed.slice(7);
    }
    if (trimmed.startsWith("color: ")) {
      current.color = trimmed.slice(7).replaceAll('"', "");
    }
    if (trimmed.startsWith("roster_status: ")) {
      current.rosterStatus = trimmed.slice(15) === "bench" ? "bench" : "starter";
    }
    if (trimmed.startsWith("model_alias: ")) {
      current.modelAlias = trimmed.slice(13);
    }
    if (trimmed.startsWith("context_tokens: ")) {
      current.contextTokens = trimmed.slice(16);
    }
  }

  if (current?.name) {
    const name = current.name;
    const isLead = leads.has(name);
    const isSupport = supports.has(name);
    agents.push({
      name,
      philosophy: philosophyByName[name] ?? "Distinct software philosophy.",
      focus: current.focus ?? "general problem solving",
      accent: accentByColor[current.color ?? ""] ?? "white",
      rosterStatus: (current.rosterStatus as AgentCard["rosterStatus"]) ?? "starter",
      isLead,
      isSupport,
      score: isLead ? 9.0 : isSupport ? 8.4 : 8.0,
      tokens: isLead ? 14500 : isSupport ? 11800 : 10200,
      currentTask: isLead
        ? "leading the current sprint contract"
        : isSupport
          ? "supporting the active sprint"
          : "standing by for selection",
    });
  }

  return agents;
}

function scopedValue(content: string, scopeHeader: string, key: string): string {
  const match = content.match(new RegExp(`^${scopeHeader}:[\\s\\S]*?^\\s*${key}:\\s*(.+)$`, "m"));
  return match?.[1]?.trim() ?? "";
}

function scopedListValues(content: string, scopeHeader: string, key: string): string[] {
  const lines = content.split("\n");
  const values: string[] = [];
  let inScope = false;
  let inList = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!inScope) {
      if (trimmed === `${scopeHeader}:`) {
        inScope = true;
      }
      continue;
    }
    if (/^[^ ]/.test(line) && trimmed !== `${scopeHeader}:`) {
      break;
    }
    if (!inList) {
      if (trimmed === `${key}:`) {
        inList = true;
      }
      continue;
    }
    if (/^\s{4}- /.test(line)) {
      values.push(trimmed.slice(2));
      continue;
    }
    if (/^\s{2}[A-Za-z0-9_-]+:/.test(line)) {
      break;
    }
  }

  return values;
}

function parseModels(content: string): ModelSpec[] {
  const lines = content.split("\n");
  const models: ModelSpec[] = [];
  let inModels = false;
  let current: ModelSpec | null = null;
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
    if (inCapabilities && trimmed.startsWith("recommended_context_tokens: ")) {
      current.recommendedContextTokens = Number.parseInt(trimmed.slice(28), 10);
      continue;
    }
    if (inCapabilities && trimmed.startsWith("max_context_tokens: ")) {
      current.maxContextTokens = Number.parseInt(trimmed.slice(20), 10);
      continue;
    }
    if (inCapabilities && trimmed.startsWith("estimated_vram_gb: ")) {
      current.estimatedVramGb = Number.parseInt(trimmed.slice(19), 10);
      continue;
    }
    if (inCapabilities && trimmed.startsWith("runtime_class: ")) {
      current.runtimeClass = trimmed.slice(15);
      continue;
    }
  }

  if (current) {
    models.push(current);
  }
  return models;
}

function parseSwarmConfig(config: string): RawAgent[] {
  const lines = config.split("\n");
  const agents: RawAgent[] = [];
  let inSwarm = false;
  let current: RawAgent | null = null;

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
        agents.push(current);
      }
      current = { name: trimmed.slice(8) };
      continue;
    }
    if (!current) {
      continue;
    }
    if (trimmed.startsWith("roster_status: ")) {
      current.rosterStatus = trimmed.slice(15) === "bench" ? "bench" : "starter";
    }
    if (trimmed.startsWith("model_alias: ")) {
      current.modelAlias = trimmed.slice(13);
    }
    if (trimmed.startsWith("context_tokens: ")) {
      current.contextTokens = trimmed.slice(16);
    }
  }
  if (current) {
    agents.push(current);
  }
  return agents;
}

function titleMode(mode: string): string {
  if (mode === "mvp") return "MVP";
  if (mode === "high_polish") return "HighPolish";
  if (mode === "afterpolish") return "Afterpolish";
  return "Default";
}

function summarizeRecentNote(note: string): string {
  if (note.startsWith("Swarm candidate: ")) {
    const persona = note.match(/persona=(.+?) review=/)?.[1] ?? note.match(/persona=(.+?) mode=/)?.[1] ?? "candidate";
    const phase = note.match(/phase=([^ ]+)/)?.[1] ?? "phase";
    const round = note.match(/round=([^ ]+)/)?.[1] ?? "?";
    const weighted = note.match(/weighted=([^ ]+)/)?.[1] ?? "?";
    return `${persona} submitted ${phase} round ${round} at ${weighted}.`;
  }
  if (note.startsWith("Swarm round: ")) {
    const phase = note.match(/phase=([^ ]+)/)?.[1] ?? "phase";
    const round = note.match(/round=([^ ]+)/)?.[1] ?? "?";
    const personas = note.match(/personas=(.+)$/)?.[1] ?? "active starters";
    return `${phase} round ${round} ran for ${personas}.`;
  }
  if (note.startsWith("Swarm phase winner: ")) {
    const phase = note.match(/phase=([^ ]+)/)?.[1] ?? "phase";
    const persona = note.match(/persona=(.+?) weighted=/)?.[1] ?? "winner";
    const weighted = note.match(/weighted=([^ ]+)/)?.[1] ?? "?";
    return `${phase} winner: ${persona} at ${weighted}.`;
  }
  if (note.startsWith("Swarm phase completion: ")) {
    const phase = note.match(/phase=([^ ]+)/)?.[1] ?? "phase";
    const round = note.match(/round=([^ ]+)/)?.[1] ?? "?";
    const reason = note.match(/reason=(.+)$/)?.[1] ?? "complete";
    return `${phase} phase closed after round ${round} because ${reason}.`;
  }
  if (note.startsWith("Sage review: ")) {
    const persona = note.match(/persona=(.+?) mode=/)?.[1] ?? note.match(/persona=(.+?) status=/)?.[1] ?? "candidate";
    const status = note.match(/status=([^ ]+)/)?.[1] ?? "pending";
    const weighted = note.match(/weighted=([^ ]+)/)?.[1] ?? "?";
    return `Sage marked ${persona} ${status} at ${weighted}.`;
  }
  if (note.startsWith("Swarm Sage summary: ") || note.startsWith("Sage summary: ")) {
    const summary = note.replace(/^Swarm Sage summary:\s*/, "").replace(/^Sage summary:\s*/, "");
    return summary.length > 86 ? `${summary.slice(0, 83)}...` : summary;
  }
  if (note.startsWith("Verification command: ")) {
    return `Verification command set: ${note.replace("Verification command: ", "")}.`;
  }
  if (note.startsWith("Integration contract: ")) {
    return `Integration contract: ${note.replace("Integration contract: ", "")}`;
  }
  return note.length > 86 ? `${note.slice(0, 83)}...` : note;
}

function phaseForStatus(status: string, sageStatus: string, criticStatus: string): SprintPhase {
  if (status === "acceptance") {
    return {
      label: "Acceptance Round",
      subtitle: "contract-first execution toward MVP compliance",
      sageStatus,
      criticStatus,
    };
  }
  if (status === "polish") {
    return {
      label: "Polish Round",
      subtitle: "objective pass complete, polishing against mode expectations",
      sageStatus,
      criticStatus,
    };
  }
  return {
    label: "Verification Gate",
    subtitle: "objective checks first, experiential review when the mode calls for it",
    sageStatus,
    criticStatus,
  };
}

export function loadRuntimeSnapshot(): RuntimeSnapshot {
  const config = safeReadText(heronConfigPath, "");
  const models = parseModels(safeReadText(modelsConfigPath, ""));
  const sprintPath = configuredActiveSprintPath();
  const sprint = sprintPath ? safeReadText(sprintPath, "") : "";
  const sprintSlug = sprintPath ? path.basename(sprintPath, ".yaml") : "none";
  const agents = parseAgents(config, sprint);
  const starters = agents.filter((agent) => agent.rosterStatus === "starter");
  const allocated = lineValue(sprint, "allocated_tokens") || "0";
  const spent = lineValue(sprint, "spent_tokens") || "0";
  const title = lineValue(sprint, "title") || "No active sprint";
  const sprintStatus = lineValue(sprint, "status") || "verification";
  const sprintRound = lineValue(sprint, "round") || "0";
  const sessionMode = titleMode(scopedValue(config, "task_swarming", "session_mode") || "default");
  const sageStatus = scopedValue(sprint, "sage", "current_focus") || scopedValue(sprint, "sage", "status") || "awaiting-evaluation";
  const criticStatus = scopedValue(sprint, "critic", "current_focus")
    || scopedValue(sprint, "critic", "status")
    || (sessionMode === "MVP"
      ? "idle in MVP mode"
      : sessionMode === "Default"
        ? "selective review"
        : "polish review expected");
  const contextTarget = lineValue(config, "max_context_tokens") || "4096";
  const planningMode = scopedValue(config, "context_planning", "optimization_mode") || "balanced";
  const vramBudget = scopedValue(config, "context_planning", "local_vram_budget_gb") || "48";
  const targetBots = Number.parseInt(scopedValue(config, "context_planning", "target_active_bots") || "3", 10);
  const backoffPerBot = Number.parseInt(scopedValue(config, "context_planning", "context_backoff_per_extra_bot") || "2048", 10);
  const botLaunchConcurrency = scopedValue(config, "runtime_orchestration", "bot_launch_concurrency") || "2";
  const maxParallelSessions = scopedValue(config, "runtime_orchestration", "max_parallel_sessions") || "4";
  const starterEntries = parseSwarmConfig(config).filter((agent) => agent.rosterStatus !== "bench");
  const swarmDefaultAlias = scopedValue(config, "swarm_defaults", "model_alias");
  const swarmDefaultContext = scopedValue(config, "swarm_defaults", "context_tokens") || "auto";
  const swarmDefaultThinking = scopedValue(config, "swarm_defaults", "thinking") || "medium";
  const swarmDefaultTemperature = scopedValue(config, "swarm_defaults", "temperature") || "0.3";
  const managerAlias = scopedValue(config, "manager", "model_alias");
  const managerContext = scopedValue(config, "manager", "context_tokens") || "auto";
  const managerThinking = scopedValue(config, "manager", "thinking") || "medium";
  const managerTemperature = scopedValue(config, "manager", "temperature") || "0.2";
  const sageAlias = scopedValue(config, "sage", "model_alias");
  const sageContext = scopedValue(config, "sage", "context_tokens") || "auto";
  const sageThinking = scopedValue(config, "sage", "thinking") || "high";
  const sageTemperature = scopedValue(config, "sage", "temperature") || "0.1";
  const criticAlias = scopedValue(config, "critic", "model_alias") || "unset";
  const criticContext = scopedValue(config, "critic", "context_tokens") || "auto";
  const criticThinking = scopedValue(config, "critic", "thinking") || "high";
  const criticTemperature = scopedValue(config, "critic", "temperature") || "0.2";

  function resolveRoleSummary(alias: string, setting: string): string {
    const model = models.find((entry) => entry.alias === alias);
    const requested = setting === "auto"
      ? model?.recommendedContextTokens ?? 8192
      : Number.parseInt(setting, 10);
    const modelMax = model?.maxContextTokens ?? requested;
    const plannedWorkers = Math.max(1, Math.min(starterEntries.length, targetBots));
    const affordableWorkers = (model?.estimatedVramGb ?? 0) > 0
      ? Math.max(1, Math.floor(Number.parseInt(vramBudget, 10) / Math.max(1, model?.estimatedVramGb ?? 1)))
      : 1;
    const pressureUnits = Math.floor(Math.max(0, starterEntries.length - targetBots) / 2) + Math.max(0, plannedWorkers - affordableWorkers);
    const effective = Math.max(2048, Math.min(modelMax, requested - pressureUnits * backoffPerBot));
    const pressure = effective === requested ? "low" : effective / requested < 0.75 ? "high" : "medium";
    return `${effective}/${requested} ${pressure}`;
  }

  const notes = listValues(sprint, "notes");
  const inheritedFrom = notes.find((note) => note.startsWith("Inherited from: "))?.replace("Inherited from: ", "") ?? "";
  const winningCandidate = lineValue(sprint, "winning_candidate") || "Pending";
  const leadPersonas = listValues(sprint, "lead_personas").join(", ") || "Pending";
  const supportPersonas = listValues(sprint, "support_personas").join(", ") || "Pending";
  const contractPath = path.join(contractsDir, `${sprintSlug}.md`);
  const retrospectiveTarget = inheritedFrom || sprintSlug;
  const retrospectivePath = path.join(retrospectivesDir, `${retrospectiveTarget}.md`);
  const checks = ["lint", "typecheck", "playwright"]
    .map((name) => `${name}:${lineValue(sprint, name) || "pending"}`)
    .join(" ");
  const latestRunWinner = scopedValue(sprint, "latest_run", "winner");
  const latestRunRounds = scopedValue(sprint, "latest_run", "rounds");
  const latestRunMode = scopedValue(sprint, "latest_run", "mode");
  const latestRunStatus = scopedValue(sprint, "latest_run", "status") || "idle";
  const latestRunWeighted = scopedValue(sprint, "latest_run", "winner_weighted") || "0";
  const latestRunLog = scopedValue(sprint, "latest_run", "log") || "pending";
  const latestRunPolicy = scopedValue(sprint, "latest_run", "critic_policy") || "pending";
  const latestRunEvents = scopedListValues(sprint, "latest_run", "events").filter((event) => event !== "pending");
  const latestEvents = (latestRunEvents.length > 0
    ? latestRunEvents
    : notes.slice(-5).map(summarizeRecentNote).reverse()
  ).slice(0, 5);
  const effectiveWinningCandidate = latestRunWinner || winningCandidate;
  const effectiveSprintRound = latestRunRounds || sprintRound;
  const effectiveSessionMode = latestRunMode || sessionMode;

  return {
    agents,
    interviewPrompts: interviewPromptsFromTemplate(),
    memoryHighlights: memoryHighlightsFromFile(),
    sprintPhase: phaseForStatus(sprintStatus, sageStatus, criticStatus),
    sessionMode: effectiveSessionMode,
    sprintRound: effectiveSprintRound,
    sprintBudget: `${spent} / ${allocated} tokens`,
    contextTarget,
    activeStarters: starters.length,
    activeSprintTitle: title,
    checksSummary: checks,
    activeSprintSlug: sprintSlug,
    winningCandidate: effectiveWinningCandidate,
    leadPersonas,
    supportPersonas,
    contractStatus: fs.existsSync(contractPath) ? `.heron/specs/contracts/${sprintSlug}.md` : "missing",
    retrospectiveStatus: fs.existsSync(retrospectivePath)
      ? `.heron/retrospectives/memos/${retrospectiveTarget}.md`
      : "missing",
    inheritedFrom,
    roleModelSummary: `mgr ${managerAlias} | sage ${sageAlias} | critic ${criticAlias} | swarm ${swarmDefaultAlias}`,
    contextSummary: `mgr ${resolveRoleSummary(managerAlias, managerContext)} | sage ${resolveRoleSummary(sageAlias, sageContext)} | critic ${resolveRoleSummary(criticAlias, criticContext)} | swarm ${resolveRoleSummary(swarmDefaultAlias, swarmDefaultContext)}`,
    contextPolicy: `${planningMode} | VRAM ${vramBudget} GB | target bots ${targetBots}`,
    reasoningSummary: `mgr ${managerThinking}/${managerTemperature} | sage ${sageThinking}/${sageTemperature} | critic ${criticThinking}/${criticTemperature} | swarm ${swarmDefaultThinking}/${swarmDefaultTemperature}`,
    concurrencySummary: `launch ${botLaunchConcurrency} bots | target ${targetBots} active | max ${maxParallelSessions} sessions`,
    latestEvents,
    latestRunStatus,
    latestRunWinner: effectiveWinningCandidate,
    latestRunWeighted,
    latestRunLog,
    latestRunRounds: effectiveSprintRound,
    latestRunPolicy,
  };
}
