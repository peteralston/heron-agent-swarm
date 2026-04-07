import fs from "node:fs";
import path from "node:path";

export type AgentStatus =
  | "leading_mvp"
  | "supporting_mvp"
  | "polish_ready"
  | "winner"
  | "awaiting_sage"
  | "ready";

export type AgentCard = {
  name: string;
  shortName: string;
  focus: string;
  strategy: string;
  accent: string;
  rosterStatus: "starter" | "bench";
  isLead: boolean;
  isSupport: boolean;
  benchmarkFit: string;
  liveState: string;
  preferredModes: string[];
  operatorNote: string;
  roundScore: string;
  lastRoundScore: string;
  latestScore: string;
  attempts: number;
  wins: number;
  passes: number;
  status: AgentStatus;
  tokens: number;
  currentTask: string;
};

export type SprintPhase = {
  label: string;
  subtitle: string;
  sageStatus: string;
  criticStatus: string;
};

export type ProjectMapNode = {
  slug: string;
  order: number;
  title: string;
  goal: string;
  module: string;
  complexity: string;
  leads: string[];
  supports: string[];
  status: string;
  depth: number;
  accent: string;
  isCurrent: boolean;
  winner: string;
  score: string;
  winnerAccent: string;
};

type RuntimeSnapshot = {
  agents: AgentCard[];
  projectHighlights: string[];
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
  latestRunDisplayScore: string;
  latestRunLog: string;
  latestRunRounds: string;
  latestRunPolicy: string;
  projectSessionStatus: string;
  activitySpinner: string;
  activityLegend: string;
  taskComplexityLabel: string;
  roundTimeLimitLabel: string;
  roundTimeLimitText: string;
  mvpTimerLabel: string;
  mvpTimerBar: string;
  polishTimerLabel: string;
  polishTimerBar: string;
  roundTimerLabel: string;
  roundTimerBar: string;
  statusLabel: string;
  statusLines: string[];
  taskTimeElapsedLabel: string;
  projectTimeElapsedLabel: string;
  projectTitle: string;
  projectMap: ProjectMapNode[];
};

type LiveCandidateRuntime = {
  phaseName: string;
  phaseRound: number;
  activePersonas: string[];
  phaseDir: string;
  startedAtMs: number;
};

type ProjectSessionState = {
  projectSlug?: string;
  status?: string;
  currentTask?: string;
  completedTasks?: string[];
  issueTasks?: string[];
  startedAt?: string;
  completedAt?: string;
};

type ModelRuntimeState = {
  syncedAt?: string;
  validSwarm?: boolean;
  pauseReason?: string;
  roles?: Record<string, string>;
};

function formatClock(timestampMs: number): string {
  const date = new Date(timestampMs);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:${String(date.getSeconds()).padStart(2, "0")}`;
}

function swarmProcessAlive(sprintSlug: string): boolean {
  try {
    for (const entry of fs.readdirSync("/proc", { withFileTypes: true })) {
      if (!entry.isDirectory() || !/^\d+$/.test(entry.name)) {
        continue;
      }
      const cmdlinePath = path.join("/proc", entry.name, "cmdline");
      let cmdline = "";
      try {
        cmdline = fs.readFileSync(cmdlinePath, "utf8").replace(/\0/g, " ").trim();
      } catch {
        continue;
      }
      if (
        cmdline.includes(`node .heron/tools/heron.js run-swarm ${sprintSlug}`)
        || cmdline.includes("node .heron/tools/heron.js run-benchmark-project")
      ) {
        return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

function personaShortName(name: string): string {
  return String(name || "").replace(/^The\s+/, "");
}

const workspaceRoot = path.resolve(process.cwd(), "..");
const heronRoot = path.join(workspaceRoot, ".heron");
const heronConfigPath = path.join(heronRoot, "heron-config.yaml");
const modelsConfigPath = path.join(heronRoot, "models.yaml");
const modelRuntimeStatePath = path.join(heronRoot, "state", "model-runtime.json");
const sprintDir = path.join(heronRoot, "sprints", "active");
const activeSprintPointerPath = path.join(heronRoot, "state", "active-sprint.txt");
const memoryPath = path.join(heronRoot, "memory", "honcho", "lessons_learned_retrospectives.md");
const contractsDir = path.join(heronRoot, "specs", "contracts");
const retrospectivesDir = path.join(heronRoot, "retrospectives", "memos");
const benchmarkProjectsDir = path.join(heronRoot, "benchmarks", "projects");
const candidateRuntimeRoot = path.join("/tmp", "heron-candidates");

const accentByColor: Record<string, string> = {
  "#ff7edb": "magenta",
  "#fede5d": "yellow",
  "#ff6e96": "red",
  "#ff9e64": "blue",
  "#7edbff": "cyan",
  "#a9ff7e": "green",
  "#ff5a5a": "red",
  "#5ac8fa": "blue",
  "#ffd166": "yellow",
};

const accentByName: Record<string, string> = {
  "The Minimalist": "white",
  "The Architect": "#a3b8ff",
  "The Pragmatist": "#7edbff",
  "The Empath": "cyan",
  "The Formalist": "yellow",
  "The Operator": "blue",
  "The Maverick": "magenta",
  "The Radical": "red",
  "The Mechanist": "#8ab4f8",
  "The Synthesist": "#c792ea",
};

const philosophyByName: Record<string, string> = {
  "The Minimalist": "Less is more.",
  "The Architect": "Foundation first.",
  "The Pragmatist": "Resilience over purity.",
  "The Maverick": "Creative disruption.",
  "The Empath": "Code is for people.",
  "The Formalist": "Correctness is provable.",
  "The Operator": "Reality is runtime.",
  "The Radical": "Reframe the problem.",
  "The Mechanist": "Expose the machinery.",
  "The Synthesist": "Reconcile the tradeoff.",
};

type RawAgent = {
  name: string;
  focus?: string;
  color?: string;
  rosterStatus?: "starter" | "bench";
  modelAlias?: string;
  contextTokens?: string;
  benchmarkFit?: string;
  preferredModes?: string[];
  operatorNote?: string;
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

function readTaskPacket(filePath: string): Record<string, unknown> | null {
  try {
    return JSON.parse(readText(filePath)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function readModelRuntimeState(): ModelRuntimeState {
  try {
    return JSON.parse(readText(modelRuntimeStatePath)) as ModelRuntimeState;
  } catch {
    return {};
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

function memoryHighlightsFromFile(): string[] {
  const content = safeReadText(memoryPath, "");
  return content
    .split("\n")
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2))
    .slice(0, 3);
}

function parseAgents(config: string): RawAgent[] {
  const lines = config.split("\n");
  const agents: RawAgent[] = [];
  let inSwarm = false;
  let current: RawAgent | null = null;
  let inPreferredModes = false;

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
        agents.push(current);
      }
      current = { name: trimmed.slice(8), preferredModes: [] };
      inPreferredModes = false;
      continue;
    }

    if (!current) {
      continue;
    }

    if (trimmed.startsWith("focus: ")) {
      current.focus = trimmed.slice(7);
      inPreferredModes = false;
    }
    if (trimmed.startsWith("color: ")) {
      current.color = trimmed.slice(7).replaceAll('"', "");
      inPreferredModes = false;
    }
    if (trimmed.startsWith("roster_status: ")) {
      current.rosterStatus = trimmed.slice(15) === "bench" ? "bench" : "starter";
      inPreferredModes = false;
    }
    if (trimmed.startsWith("model_alias: ")) {
      current.modelAlias = trimmed.slice(13);
      inPreferredModes = false;
    }
    if (trimmed.startsWith("context_tokens: ")) {
      current.contextTokens = trimmed.slice(16);
      inPreferredModes = false;
    }
    if (trimmed.startsWith("benchmark_fit: ")) {
      current.benchmarkFit = trimmed.slice(15);
      inPreferredModes = false;
    }
    if (trimmed === "preferred_modes:") {
      current.preferredModes = [];
      inPreferredModes = true;
      continue;
    }
    if (inPreferredModes && trimmed.startsWith("- ")) {
      current.preferredModes?.push(trimmed.slice(2));
      continue;
    }
    if (trimmed.startsWith("operator_note: ")) {
      current.operatorNote = trimmed.slice(15);
      inPreferredModes = false;
    }
    if (/^[A-Za-z0-9_-]+: /.test(trimmed)) {
      inPreferredModes = false;
    }
  }

  if (current?.name) {
    agents.push(current);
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

type PersonaStats = {
  attempts: number;
  wins: number;
  passes: number;
  weightedTotal: number;
  latestScore: string;
  latestAt: number;
};

function activeSprintFiles(): string[] {
  try {
    return fs
      .readdirSync(sprintDir)
      .filter((entry) => entry.endsWith(".yaml"))
      .map((entry) => path.join(sprintDir, entry));
  } catch {
    return [];
  }
}

function benchmarkBaseScore(fit: string): number {
  switch (fit) {
    case "specialist":
      return 84;
    case "emerging":
      return 78;
    case "provisional":
      return 72;
    case "unknown":
      return 66;
    case "demoted":
      return 58;
    default:
      return 64;
  }
}

function personaStats(projectId = ""): Map<string, PersonaStats> {
  const stats = new Map<string, PersonaStats>();
  const files = activeSprintFiles()
    .map((filePath) => ({ filePath, mtimeMs: fs.statSync(filePath).mtimeMs }))
    .sort((left, right) => left.mtimeMs - right.mtimeMs);
  for (const { filePath, mtimeMs } of files) {
    const basename = path.basename(filePath, ".yaml");
    if (projectId && !basename.startsWith(`${projectId}--`)) {
      continue;
    }
    const content = safeReadText(filePath, "");
    const notes = listValues(content, "notes");
    for (const note of notes) {
      if (!note.startsWith("Swarm round: ")) {
        continue;
      }
      const personasRaw = note.match(/personas=([^ ](?:.*?)) pass=/)?.[1] ?? "";
      const personas = personasRaw.split(",").map((value) => value.trim()).filter(Boolean);
      for (const persona of personas) {
        const existing = stats.get(persona) || { attempts: 0, wins: 0, passes: 0, weightedTotal: 0, latestScore: "--", latestAt: 0 };
        existing.attempts += 1;
        stats.set(persona, existing);
      }
      const bestPersona = note.match(/best=(.+?) (?:pass|fail) /)?.[1] ?? "";
      const bestScore = note.match(/(?:pass|fail) ([0-9.]+)/)?.[1] ?? "";
      if (bestPersona && bestScore) {
        const existing = stats.get(bestPersona) || { attempts: 0, wins: 0, passes: 0, weightedTotal: 0, latestScore: "--", latestAt: 0 };
        if (mtimeMs >= existing.latestAt) {
          existing.latestScore = bestScore;
          existing.latestAt = mtimeMs;
        }
        stats.set(bestPersona, existing);
      }
    }
    const latestRunStatus = scopedValue(content, "latest_run", "status");
    const winner = scopedValue(content, "latest_run", "winner") || lineValue(content, "winning_candidate");
    const sageStatus = scopedValue(content, "sage", "status");
    const weighted = Number.parseFloat(scopedValue(content, "sage", "weighted_total") || "0");
    if (!winner || winner.toLowerCase() === "pending" || latestRunStatus !== "completed") {
      continue;
    }
    const existing = stats.get(winner) || { attempts: 0, wins: 0, passes: 0, weightedTotal: 0, latestScore: "--", latestAt: 0 };
    existing.wins += 1;
    if (sageStatus === "pass") {
      existing.passes += 1;
      existing.weightedTotal += weighted;
    }
    if (weighted > 0 && mtimeMs >= existing.latestAt) {
      existing.latestScore = String(weighted);
      existing.latestAt = mtimeMs;
    }
    stats.set(winner, existing);
  }
  return stats;
}

function activitySpinnerFrame(status: string, active: boolean, freshnessMs: number, projectSessionStatus = ""): string {
  if (projectSessionStatus === "completed") {
    return "✓";
  }
  if (status === "stale") {
    return "X";
  }
  if (!active) {
    return "○";
  }
  if (freshnessMs > 20000) {
    return "!";
  }
  const frames = ["|", "/", "|", "\\"];
  const index = Math.floor(Date.now() / 250) % frames.length;
  return frames[index] || "|";
}

function activityLegend(): string {
  return "Spinner Legend | active - spinning | idle - ○ | stale - X | slow - ! | done - ✓";
}

function resolveAgentStatus(sprintStatus: string, latestRunStatus: string, sageStatus: string, isLead: boolean, isSupport: boolean, isWinner: boolean): AgentStatus {
  if (latestRunStatus === "running" && isLead) {
    return sprintStatus === "polish" ? "polish_ready" : "leading_mvp";
  }
  if (latestRunStatus === "running" && isSupport) {
    return sprintStatus === "polish" ? "polish_ready" : "supporting_mvp";
  }
  const normalizedSage = sageStatus.toLowerCase();
  if (isWinner && latestRunStatus === "completed") {
    return "winner";
  }
  if (normalizedSage.includes("running") || normalizedSage.includes("review")) {
    return "awaiting_sage";
  }
  if (sprintStatus === "polish" && (isLead || isSupport)) {
    return "polish_ready";
  }
  if (sprintStatus === "acceptance" && isLead) {
    return "leading_mvp";
  }
  if (sprintStatus === "acceptance" && isSupport) {
    return "supporting_mvp";
  }
  return "ready";
}

function extractPersonaFromNote(note: string): string {
  return note.match(/persona=(.+?) phase=/)?.[1]
    ?? note.match(/persona=(.+?) mode=/)?.[1]
    ?? note.match(/persona=(.+?) status=/)?.[1]
    ?? note.match(/persona=(.+?) review=/)?.[1]
    ?? "candidate";
}

function roundBudgetFromComplexity(complexity: string): { mvpRounds: number; polishRounds: number } {
  switch (complexity) {
    case "low":
      return { mvpRounds: 1, polishRounds: 1 };
    case "high":
      return { mvpRounds: 3, polishRounds: 2 };
    case "xhigh":
      return { mvpRounds: 4, polishRounds: 3 };
    default:
      return { mvpRounds: 2, polishRounds: 2 };
  }
}

function bar(current: number, total: number, width = 10, showCounts = true): string {
  const safeTotal = Math.max(1, total);
  const clamped = Math.max(0, Math.min(current, safeTotal));
  const filled = Math.round((clamped / safeTotal) * width);
  const graphic = `${"█".repeat(filled)}${"·".repeat(width - filled)}`;
  return showCounts ? `${graphic} ${clamped}/${safeTotal}` : graphic;
}

function projectHighlightsFromSprint(sprint: string): string[] {
  const notes = listValues(sprint, "notes");
  const keepers = [
    "Project benchmark: ",
    "Task slug: ",
    "Task tags: ",
    "Integration contract: ",
    "Medium benchmark objective: ",
  ];
  return notes
    .filter((note) => keepers.some((prefix) => note.startsWith(prefix)))
    .map((note) => note.replace(/^Project benchmark: /, "Project: ")
      .replace(/^Task slug: /, "Task: ")
      .replace(/^Task tags: /, "Tags: ")
      .replace(/^Integration contract: /, "Contract: ")
      .replace(/^Medium benchmark objective: /, "Objective: "))
    .slice(0, 5);
}

type ProjectManifestTask = {
  slug?: string;
  title?: string;
  goal?: string;
  priority?: number;
  module?: string;
  complexity?: string;
  lead_personas?: string[];
  support_personas?: string[];
  depends_on?: string[];
};

type ProjectManifest = {
  id?: string;
  title?: string;
  tasks?: ProjectManifestTask[];
};

function readProjectManifest(projectId: string): ProjectManifest | null {
  if (!projectId) {
    return null;
  }
  const filePath = path.join(benchmarkProjectsDir, `${projectId}.json`);
  try {
    return JSON.parse(readText(filePath)) as ProjectManifest;
  } catch {
    return null;
  }
}

function sprintStatusForTask(projectId: string, taskSlug: string): {
  status: string;
  winner: string;
  score: string;
  sageStatus: string;
} {
  const filePath = path.join(sprintDir, `${projectId}--${taskSlug}.yaml`);
  const content = safeReadText(filePath, "");
  return {
    status: lineValue(content, "status") || "queued",
    winner: scopedValue(content, "latest_run", "winner") || lineValue(content, "winning_candidate") || "",
    score: scopedValue(content, "latest_run", "winner_weighted") || scopedValue(content, "sage", "weighted_total") || "",
    sageStatus: scopedValue(content, "sage", "status") || "",
  };
}

function isTaskComplete(status: string, sageStatus: string): boolean {
  return status === "completed" || sageStatus === "pass";
}

function taskIssueState(status: string, sageStatus: string): boolean {
  const normalized = `${status} ${sageStatus}`.toLowerCase();
  return normalized.includes("interrupt")
    || normalized.includes("fail")
    || normalized.includes("reject")
    || normalized.includes("block");
}

function buildProjectMap(projectId: string, activeTaskSlug: string): { projectTitle: string; nodes: ProjectMapNode[] } {
  const manifest = readProjectManifest(projectId);
  const session = readProjectSession(projectId);
  const tasks = [...(manifest?.tasks || [])]
    .filter((task) => task.slug)
    .sort((left, right) => (left.priority ?? 999) - (right.priority ?? 999));

  if (tasks.length === 0) {
    return { projectTitle: projectId || "Project map", nodes: [] };
  }

  const taskStateBySlug = new Map(tasks.map((task) => [task.slug || "", sprintStatusForTask(projectId, task.slug || "")]));
  const orderBySlug = new Map(tasks.map((task, index) => [task.slug || "", index + 1]));
  const normalizedDependencies = tasks.map((task, index) => ({
    task,
    deps: (task.depends_on && task.depends_on.length > 0)
      ? task.depends_on.filter(Boolean)
      : (index > 0 ? [tasks[index - 1]?.slug || ""] : []).filter(Boolean),
  }));
  const depthBySlug = new Map<string, number>();
  const resolveDepth = (slug: string, seen = new Set<string>()): number => {
    if (depthBySlug.has(slug)) {
      return depthBySlug.get(slug) || 0;
    }
    if (seen.has(slug)) {
      return 0;
    }
    seen.add(slug);
    const item = normalizedDependencies.find((entry) => entry.task.slug === slug);
    const depth = item && item.deps.length > 0
      ? Math.min(4, Math.max(...item.deps.map((dep) => resolveDepth(dep, new Set(seen))) ) + 1)
      : 0;
    depthBySlug.set(slug, depth);
    return depth;
  };
  const firstOpenTask = tasks.find((task) => {
    const state = taskStateBySlug.get(task.slug || "") || { status: "queued", sageStatus: "" };
    return !isTaskComplete(state.status, state.sageStatus);
  });
  const sessionCurrentTaskSlug = String(session?.currentTask || "").replace(`${projectId}--`, "");
  const currentTaskSlug = session?.status === "completed"
    ? ""
    : sessionCurrentTaskSlug || firstOpenTask?.slug || activeTaskSlug || "";

  const nodes = tasks.map((task) => {
    const slug = task.slug || "";
    const sprintState = taskStateBySlug.get(slug) || { status: "queued", winner: "", score: "", sageStatus: "" };
    const complete = isTaskComplete(sprintState.status, sprintState.sageStatus);
    const issue = !complete && taskIssueState(sprintState.status, sprintState.sageStatus);
    const isCurrent = Boolean(currentTaskSlug) && slug === currentTaskSlug && !complete;
    return {
      slug: task?.slug || "",
      order: orderBySlug.get(slug) || 0,
      title: task?.title || task?.slug || "Task",
      goal: task?.goal || "",
      module: task?.module || "",
      complexity: task?.complexity || "",
      leads: task?.lead_personas || [],
      supports: task?.support_personas || [],
      status: complete ? "completed" : isCurrent ? "current" : issue ? "issue" : "todo",
      depth: resolveDepth(slug),
      accent: complete ? "green" : isCurrent ? "#ff9e64" : issue ? "red" : "gray",
      isCurrent,
      winner: sprintState.winner || "",
      score: complete && sprintState.sageStatus === "pass" ? (sprintState.score || "--") : "--",
      winnerAccent: accentByName[sprintState.winner || ""] ?? "white",
    };
  });

  return {
    projectTitle: manifest?.title || projectId,
    nodes,
  };
}

function readProjectSession(projectId: string): ProjectSessionState | null {
  if (!projectId) {
    return null;
  }
  const filePath = path.join(workspaceRoot, ".heron", "state", "projects", `${projectId}.json`);
  try {
    return JSON.parse(readText(filePath)) as ProjectSessionState;
  } catch {
    return null;
  }
}

function titleMode(mode: string): string {
  if (mode === "mvp") return "MVP";
  if (mode === "high_polish") return "HighPolish";
  if (mode === "afterpolish") return "Afterpolish";
  return "Default";
}

function summarizeRecentNote(note: string): string {
  const clean = String(note || "").replace(/[^\x20-\x7E]/g, "").trim();
  if (clean.startsWith("Swarm candidate: ")) {
    const botPersona = extractPersonaFromNote(clean);
    const phase = clean.match(/phase=([^ ]+)/)?.[1] ?? "phase";
    const round = clean.match(/round=([^ ]+)/)?.[1] ?? "?";
    const weighted = clean.match(/weighted=([^ ]+)/)?.[1] ?? "?";
    return `${botPersona} submitted ${phase} round ${round} at ${weighted}.`;
  }
  if (clean.startsWith("Swarm round: ")) {
    const phase = clean.match(/phase=([^ ]+)/)?.[1] ?? "phase";
    const round = clean.match(/round=([^ ]+)/)?.[1] ?? "?";
    const botPersonas = clean.match(/personas=(.+)$/)?.[1] ?? "active starters";
    return `${phase} round ${round} ran for ${botPersonas}.`;
  }
  if (clean.startsWith("Swarm phase winner: ")) {
    const phase = clean.match(/phase=([^ ]+)/)?.[1] ?? "phase";
    const botPersona = clean.match(/persona=(.+?) weighted=/)?.[1] ?? "winner";
    const weighted = clean.match(/weighted=([^ ]+)/)?.[1] ?? "?";
    return `${phase} winner: ${botPersona} at ${weighted}.`;
  }
  if (clean.startsWith("Swarm phase completion: ")) {
    const phase = clean.match(/phase=([^ ]+)/)?.[1] ?? "phase";
    const round = clean.match(/round=([^ ]+)/)?.[1] ?? "?";
    const reason = clean.match(/reason=(.+)$/)?.[1] ?? "complete";
    return `${phase} phase closed after round ${round} because ${reason}.`;
  }
  if (clean.startsWith("Sage review: ")) {
    const botPersona = extractPersonaFromNote(clean);
    const status = clean.match(/status=([^ ]+)/)?.[1] ?? "pending";
    const weighted = clean.match(/weighted=([^ ]+)/)?.[1] ?? "?";
    return `Sage marked ${botPersona} ${status} at ${weighted}.`;
  }
  if (clean.startsWith("Swarm Sage summary: ") || clean.startsWith("Sage summary: ")) {
    const summary = clean.replace(/^Swarm Sage summary:\s*/, "").replace(/^Sage summary:\s*/, "");
    return summary.length > 86 ? `${summary.slice(0, 83)}...` : summary;
  }
  if (clean.startsWith("Verification command: ")) {
    return `Verification command set: ${clean.replace("Verification command: ", "")}.`;
  }
  if (clean.startsWith("Integration contract: ")) {
    return `Integration contract: ${clean.replace("Integration contract: ", "")}`;
  }
  return clean.length > 86 ? `${clean.slice(0, 83)}...` : clean;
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

function slugifyValue(value: string): string {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function titleCaseSlug(value: string): string {
  return value
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function currentLiveCandidateRuntime(sprintSlug: string, startedAfterMs = 0): LiveCandidateRuntime | null {
  const sprintRoot = path.join(candidateRuntimeRoot, slugifyValue(sprintSlug));
  if (!fs.existsSync(sprintRoot)) {
    return null;
  }

  const phaseDirs = fs.readdirSync(sprintRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((name) => /^(mvp|polish)-\d+$/.test(name))
    .filter((name) => {
      if (!startedAfterMs) {
        return true;
      }
      const phaseRoot = path.join(sprintRoot, name);
      return (fs.statSync(phaseRoot).mtimeMs || 0) >= startedAfterMs;
    })
    .sort((left, right) => {
      const [, leftPhase = "", leftRound = "0"] = left.match(/^(.*)-(\d+)$/) || [];
      const [, rightPhase = "", rightRound = "0"] = right.match(/^(.*)-(\d+)$/) || [];
      if (leftPhase !== rightPhase) {
        return leftPhase.localeCompare(rightPhase);
      }
      return Number.parseInt(leftRound, 10) - Number.parseInt(rightRound, 10);
    });

  const current = phaseDirs[phaseDirs.length - 1];
  if (!current) {
    return null;
  }

  const match = current.match(/^(mvp|polish)-(\d+)$/);
  if (!match) {
    return null;
  }

  const phaseName = match[1] ?? "mvp";
  const phaseRound = Number.parseInt(match[2] ?? "1", 10) || 1;
  const phaseRoot = path.join(sprintRoot, current);
  const activePersonas = fs.readdirSync(phaseRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => titleCaseSlug(entry.name.replace(/^the-/, "the-")));
  const sessionStarts = fs.readdirSync(phaseRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const personaSessionDir = path.join(phaseRoot, entry.name, "workspace", ".heron", "pi_sessions");
      if (!fs.existsSync(personaSessionDir)) {
        return 0;
      }
      const latestSession = fs.readdirSync(personaSessionDir, { withFileTypes: true })
        .filter((child) => child.isFile() && child.name.endsWith(".jsonl"))
        .map((child) => path.join(personaSessionDir, child.name))
        .sort((left, right) => fs.statSync(right).mtimeMs - fs.statSync(left).mtimeMs)[0];
      if (!latestSession) {
        return 0;
      }
      const stat = fs.statSync(latestSession);
      return stat.birthtimeMs || stat.ctimeMs || stat.mtimeMs || 0;
    })
    .filter((value) => value > 0);
  const phaseStat = fs.statSync(phaseRoot);
  const startedAtMs = sessionStarts.length > 0
    ? Math.min(...sessionStarts)
    : (phaseStat.birthtimeMs || phaseStat.ctimeMs || phaseStat.mtimeMs);

  return {
    phaseName,
    phaseRound,
    activePersonas,
    phaseDir: phaseRoot,
    startedAtMs,
  };
}

function latestPersonaSessionPath(sprintSlug: string, personaName: string): string {
  const personaSlug = slugifyValue(personaName);
  const sprintRoot = path.join(candidateRuntimeRoot, slugifyValue(sprintSlug));
  if (!fs.existsSync(sprintRoot)) {
    return "";
  }
  const matches: string[] = [];
  const stack = [sprintRoot];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || !fs.existsSync(current)) continue;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (
        entry.isFile()
        && entry.name.endsWith(".jsonl")
        && fullPath.includes(`/${personaSlug}/workspace/.heron/pi_sessions/`)
      ) {
        matches.push(fullPath);
      }
    }
  }
  return matches.sort((left, right) => fs.statSync(right).mtimeMs - fs.statSync(left).mtimeMs)[0] || "";
}

function latestPersonaStopReason(sprintSlug: string, personaName: string): string {
  const sessionPath = latestPersonaSessionPath(sprintSlug, personaName);
  if (!sessionPath) {
    return "";
  }
  const lines = safeReadText(sessionPath, "").split("\n").filter(Boolean);
  let stopReason = "";
  for (const line of lines) {
    try {
      const entry = JSON.parse(line) as { type?: string; message?: { role?: string; stopReason?: string } };
      if (entry.type === "message" && entry.message?.role === "assistant" && entry.message.stopReason) {
        stopReason = entry.message.stopReason;
      }
    } catch {
      continue;
    }
  }
  return stopReason;
}

function latestPersonaStrategy(sprintSlug: string, personaName: string, fallback: string): string {
  const sessionPath = latestPersonaSessionPath(sprintSlug, personaName);
  if (!sessionPath) {
    return fallback;
  }
  const lines = safeReadText(sessionPath, "").split("\n").filter(Boolean);
  const pendingCalls = new Map<string, { name: string; path: string; command: string }>();
  let explicitStrategy = "";
  let sawLs = false;
  let sawReadTest = false;
  let sawReadSolution = false;
  let sawEditSuccess = false;
  let sawEditError = false;
  let sawVerify = false;
  let sawBash = false;

  for (const line of lines) {
    try {
      const entry = JSON.parse(line) as {
        type?: string;
        message?: {
          role?: string;
          content?: Array<{
            type?: string;
            id?: string;
            name?: string;
            arguments?: { path?: string; command?: string };
          }>;
          toolCallId?: string;
          toolName?: string;
          isError?: boolean;
        };
      };
      if (entry.type !== "message" || !entry.message) {
        continue;
      }
      if (entry.message.role === "assistant") {
        for (const part of entry.message.content || []) {
          if (part.type === "text" && typeof (part as { text?: string }).text === "string") {
            const text = String((part as { text?: string }).text || "").trim();
            const strategy = text.match(/(?:^|\n)Strategy:\s*(.+)$/im)?.[1]?.trim() || "";
            if (strategy && !explicitStrategy) {
              explicitStrategy = truncateInlineValue(strategy.replace(/\.$/, "").trim(), 31);
            }
          }
        }
        for (const part of entry.message.content || []) {
          if (part.type !== "toolCall" || !part.id) {
            continue;
          }
          pendingCalls.set(part.id, {
            name: part.name || "",
            path: part.arguments?.path || "",
            command: part.arguments?.command || "",
          });
        }
        continue;
      }
      if (entry.message.role !== "toolResult" || !entry.message.toolCallId) {
        continue;
      }
      const pending = pendingCalls.get(entry.message.toolCallId);
      const toolName = entry.message.toolName || pending?.name || "";
      const toolPath = pending?.path || "";
      const toolCommand = pending?.command || "";
      const isError = Boolean(entry.message.isError);
      if (toolName === "ls" && !isError) {
        sawLs = true;
      }
      if (toolName === "read" && !isError) {
        if (toolPath.endsWith("test.cjs")) sawReadTest = true;
        if (toolPath.endsWith("solution.cjs")) sawReadSolution = true;
      }
      if (toolName === "edit") {
        if (isError) {
          sawEditError = true;
        } else {
          sawEditSuccess = true;
        }
      }
      if (toolName === "bash") {
        sawBash = true;
        if (!isError && /node\s+test\.cjs/.test(toolCommand)) {
          sawVerify = true;
        }
      }
    } catch {
      continue;
    }
  }

  if (explicitStrategy) return explicitStrategy;
  if (sawEditSuccess && sawVerify && sawReadTest) return "read tests, patch, verify";
  if (sawEditSuccess && sawEditError) return "patch, refine, verify";
  if (sawEditSuccess && sawVerify) return "patch target, then verify";
  if (sawReadTest && sawEditSuccess) return "read tests, patch fast";
  if (sawReadSolution && sawEditSuccess) return "inspect code, then refine";
  if (sawEditSuccess) return "patch target directly";
  if (sawReadTest) return "inspect tests first";
  if (sawLs) return "scan task files";
  if (sawBash) return "verify assumptions";
  return fallback;
}

function failureStateForPersona(notes: string[], phaseName: string, roundNumber: string, personaName: string): string {
  const relevant = notes.find((note) =>
    note.startsWith("Swarm run failure: ")
    && note.includes(`${personaName} `)
    && note.includes(`phase=${phaseName}`)
    && note.includes(`round=${roundNumber}`)
  ) || "";
  const lower = relevant.toLowerCase();
  if (!relevant) return "";
  if (lower.includes("syntax") || lower.includes("parse")) return "er";
  if (lower.includes("timed out") || lower.includes("environment") || lower.includes("spawn") || lower.includes("enoent")) return "ev";
  return "ev";
}

function candidateNoteForPersona(notes: string[], phaseName: string, roundNumber: string, personaName: string): { review: string; weighted: string } | null {
  const matches: Array<{ review: string; weighted: string }> = [];
  for (const note of notes) {
    if (!note.startsWith("Swarm candidate: ")) {
      continue;
    }
    const phase = note.match(/phase=([^ ]+)/)?.[1] ?? "";
    const round = note.match(/round=([^ ]+)/)?.[1] ?? "";
    const persona = extractPersonaFromNote(note);
    if (phase !== phaseName || round !== roundNumber || persona !== personaName) {
      continue;
    }
    matches.push({
      review: note.match(/review=([^ ]+)/)?.[1] ?? "",
      weighted: note.match(/weighted=([^ ]+)/)?.[1] ?? "",
    });
  }
  if (matches.length === 0) {
    return null;
  }
  const reviewRank = (review: string): number => {
    if (review === "pass") return 4;
    if (review === "fail") return 3;
    if (review === "er") return 2;
    if (review === "ev") return 1;
    return 0;
  };
  return matches.sort((left, right) => {
    const rankDelta = reviewRank(right.review) - reviewRank(left.review);
    if (rankDelta !== 0) {
      return rankDelta;
    }
    return Number.parseFloat(right.weighted || "0") - Number.parseFloat(left.weighted || "0");
  })[0] || null;
}

function candidateDisplayForPersona(
  notes: string[],
  phaseName: string,
  roundNumber: string,
  personaName: string,
  latestRunStatus: string,
  isWinner: boolean,
  latestRunWeighted: string,
  sageStatus: string,
  phaseHighScores: Map<string, string>,
  phaseLatestScores: Map<string, string>
): { roundScore: string; latestScore: string } {
  const historicalHigh = phaseHighScores.get(personaName) || "--";
  const historicalLatest = phaseLatestScores.get(personaName) || "--";
  const candidateNote = candidateNoteForPersona(notes, phaseName, roundNumber, personaName);
  if (candidateNote) {
    if (candidateNote.review === "pass") {
      const display = candidateNote.weighted || "--";
      return { roundScore: historicalHigh !== "--" ? historicalHigh : display, latestScore: display };
    }
    if (candidateNote.review === "er" || candidateNote.review === "ev") {
      return { roundScore: historicalHigh, latestScore: candidateNote.review };
    }
    if (candidateNote.review === "fail") {
      return { roundScore: historicalHigh, latestScore: "no" };
    }
  }
  const failureCode = failureStateForPersona(notes, phaseName, roundNumber, personaName);
  if (latestRunStatus !== "running" && isWinner) {
    if (sageStatus === "pass") {
      const display = latestRunWeighted || "--";
      return { roundScore: historicalHigh !== "--" ? historicalHigh : display, latestScore: display };
    }
    if (sageStatus === "fail") {
      return { roundScore: historicalHigh, latestScore: "no" };
    }
  }
  if (failureCode) {
    return { roundScore: historicalHigh, latestScore: failureCode };
  }
  const roundNote = notes.find((note) =>
    note.startsWith("Swarm round: ")
    && note.includes(`phase=${phaseName}`)
    && note.includes(`round=${roundNumber}`)
    && note.includes(`best=${personaName} `)
  ) || "";
  if (roundNote) {
    const weighted = roundNote.match(/(?:pass|fail) ([0-9.]+)/)?.[1] ?? "";
    const passed = roundNote.includes(`best=${personaName} pass `);
    if (passed && weighted) {
      return { roundScore: historicalHigh !== "--" ? historicalHigh : weighted, latestScore: weighted };
    }
    return { roundScore: historicalHigh, latestScore: "no" };
  }
  return {
    roundScore: historicalHigh,
    latestScore: historicalLatest,
  };
}

function liveStateForPersona(
  sprintSlug: string,
  personaName: string,
  latestRunStatus: string,
  runAlive: boolean,
  activeThisSprint: boolean,
  notes: string[],
  phaseName: string,
  roundNumber: string,
  isWinner: boolean
): string {
  if (!activeThisSprint) {
    return "relaxing";
  }
  if (runAlive) {
    const failureCode = failureStateForPersona(notes, phaseName, roundNumber, personaName);
    if (failureCode) return "destructed";
    const stopReason = latestPersonaStopReason(sprintSlug, personaName);
    if (stopReason === "stop") return "resting";
    return "coding";
  }
  if (latestRunStatus === "completed") {
    if (isWinner) return "won";
    return "resting";
  }
  if (latestRunStatus === "stale" || latestRunStatus === "failed" || latestRunStatus === "interrupted") {
    return "destructed";
  }
  return "relaxing";
}

function phaseScoresFromNotes(notes: string[], phaseName: string): Map<string, string> {
  const scores = new Map<string, string>();
  for (const note of notes) {
    if (!note.startsWith("Swarm candidate: ")) {
      continue;
    }
    const phase = note.match(/phase=([^ ]+)/)?.[1] ?? "";
    if (phase !== phaseName) {
      continue;
    }
    const persona = extractPersonaFromNote(note);
    const review = note.match(/review=([^ ]+)/)?.[1] ?? "";
    const weighted = note.match(/weighted=([^ ]+)/)?.[1] ?? "";
    if (!persona || !weighted || review !== "pass") {
      continue;
    }
    const previous = Number.parseFloat(scores.get(persona) || "0");
    const next = Number.parseFloat(weighted || "0");
    if (!scores.has(persona) || next > previous) {
      scores.set(persona, weighted);
    }
  }
  return scores;
}

function phaseLatestScoresFromNotes(notes: string[], phaseName: string): Map<string, string> {
  const scores = new Map<string, string>();
  for (const note of notes) {
    if (!note.startsWith("Swarm candidate: ")) {
      continue;
    }
    const phase = note.match(/phase=([^ ]+)/)?.[1] ?? "";
    if (phase !== phaseName) {
      continue;
    }
    const persona = extractPersonaFromNote(note);
    const review = note.match(/review=([^ ]+)/)?.[1] ?? "";
    const weighted = note.match(/weighted=([^ ]+)/)?.[1] ?? "";
    if (!persona || scores.has(persona)) {
      continue;
    }
    if (review === "pass" && weighted) {
      scores.set(persona, weighted);
      continue;
    }
    if (review === "fail") {
      scores.set(persona, "no");
      continue;
    }
    if (review === "er" || review === "ev") {
      scores.set(persona, review);
    }
  }
  return scores;
}

function latestRoundScoresFromNotes(notes: string[], phaseName: string): Map<string, string> {
  const scores = new Map<string, string>();
  let latestRound = "";
  let latestPhaseIndex = "";
  for (const note of notes) {
    if (!note.startsWith("Swarm candidate: ")) {
      continue;
    }
    const phase = note.match(/phase=([^ ]+)/)?.[1] ?? "";
    if (phase !== phaseName) {
      continue;
    }
    const phaseIndex = note.match(/phase_index=([^ ]+)/)?.[1] ?? "";
    const round = note.match(/round=([^ ]+)/)?.[1] ?? "";
    if (!latestRound) {
      latestRound = round;
      latestPhaseIndex = phaseIndex;
    }
    if (round !== latestRound || phaseIndex !== latestPhaseIndex) {
      continue;
    }
    const persona = extractPersonaFromNote(note);
    const review = note.match(/review=([^ ]+)/)?.[1] ?? "";
    const weighted = note.match(/weighted=([^ ]+)/)?.[1] ?? "";
    if (!persona || scores.has(persona)) {
      continue;
    }
    if (review === "pass" && weighted) {
      scores.set(persona, weighted);
    } else if (review === "fail") {
      scores.set(persona, "no");
    } else if (review === "er" || review === "ev") {
      scores.set(persona, review);
    }
  }
  return scores;
}

function phaseBestScoresFromRoundNotes(notes: string[], phaseName: string): Map<string, string> {
  const scores = new Map<string, string>();
  for (const note of notes) {
    if (!note.startsWith("Swarm round: ")) {
      continue;
    }
    const phase = note.match(/phase=([^ ]+)/)?.[1] ?? "";
    if (phase !== phaseName) {
      continue;
    }
    const persona = note.match(/best=(.+?) (?:pass|fail) /)?.[1] ?? "";
    const weighted = note.match(/(?:pass|fail) ([0-9.]+)/)?.[1] ?? "";
    if (!persona || !weighted) {
      continue;
    }
    const previous = Number.parseFloat(scores.get(persona) || "0");
    const next = Number.parseFloat(weighted || "0");
    if (!scores.has(persona) || next > previous) {
      scores.set(persona, weighted);
    }
  }
  return scores;
}

function roundScoresFromNotes(notes: string[], phaseName: string, roundNumber: string): Map<string, string> {
  const scores = new Map<string, string>();
  for (const note of notes) {
    if (!note.startsWith("Swarm candidate: ")) {
      continue;
    }
    const phase = note.match(/phase=([^ ]+)/)?.[1] ?? "";
    const round = note.match(/round=([^ ]+)/)?.[1] ?? "";
    if (phase !== phaseName || round !== roundNumber) {
      continue;
    }
    const persona = extractPersonaFromNote(note);
    const weighted = note.match(/weighted=([^ ]+)/)?.[1] ?? "";
    if (!persona || !weighted) {
      continue;
    }
    const previous = Number.parseFloat(scores.get(persona) || "0");
    const next = Number.parseFloat(weighted || "0");
    if (!scores.has(persona) || next > previous) {
      scores.set(persona, weighted);
    }
  }
  return scores;
}

function roundBestScoresFromRoundNotes(notes: string[], phaseName: string, roundNumber: string): Map<string, string> {
  const scores = new Map<string, string>();
  for (const note of notes) {
    if (!note.startsWith("Swarm round: ")) {
      continue;
    }
    const phase = note.match(/phase=([^ ]+)/)?.[1] ?? "";
    const round = note.match(/round=([^ ]+)/)?.[1] ?? "";
    if (phase !== phaseName || round !== roundNumber) {
      continue;
    }
    const persona = note.match(/best=(.+?) (?:pass|fail) /)?.[1] ?? "";
    const weighted = note.match(/(?:pass|fail) ([0-9.]+)/)?.[1] ?? "";
    if (persona && weighted) {
      scores.set(persona, weighted);
    }
  }
  return scores;
}

function latestCandidateSessionPath(sprintSlug: string): string {
  const sprintRoot = path.join(candidateRuntimeRoot, slugifyValue(sprintSlug));
  if (!fs.existsSync(sprintRoot)) {
    return "";
  }

  const sessions: string[] = [];
  const stack = [sprintRoot];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || !fs.existsSync(current)) {
      continue;
    }
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
      } else if (entry.isFile() && entry.name.endsWith(".jsonl")) {
        sessions.push(fullPath);
      }
    }
  }

  return sessions.sort((left, right) => fs.statSync(right).mtimeMs - fs.statSync(left).mtimeMs)[0] || "";
}

function liveSessionSummary(sprintSlug: string): string {
  const sessionPath = latestCandidateSessionPath(sprintSlug);
  if (!sessionPath) {
    const sprintRoot = path.join(candidateRuntimeRoot, slugifyValue(sprintSlug));
    return fs.existsSync(sprintRoot) ? "Candidates staged; waiting for first session." : "";
  }

  const personaSegment = sessionPath.split(path.sep).find((segment) => segment.startsWith("the-")) || "";
  const personaLabel = personaSegment ? `The ${titleCaseSlug(personaSegment.replace(/^the-/, ""))}` : "Candidate";
  const lines = safeReadText(sessionPath, "")
    .split("\n")
    .filter(Boolean);

  let lastAssistant = "";
  let lastToolAction = "";
  for (const line of lines) {
    try {
      const entry = JSON.parse(line) as {
        type?: string;
        message?: {
          role?: string;
          stopReason?: string;
          content?: Array<{ type?: string; text?: string; name?: string; arguments?: { path?: string } }>;
        };
      };
      if (entry.type !== "message" || !entry.message) {
        continue;
      }
      if (entry.message.role === "assistant") {
        const textPart = (entry.message.content || []).find((part) => part.type === "text" && part.text)?.text || "";
        if (textPart.trim()) {
          lastAssistant = textPart.replace(/<\/?think>/g, "").replace(/\s+/g, " ").trim();
        }
        const toolPart = (entry.message.content || []).find((part) => part.type === "toolCall");
        if (toolPart) {
          const toolName = toolPart.name || "tool";
          const target = toolPart.arguments?.path ? ` ${toolPart.arguments.path}` : "";
          lastToolAction = `${toolName}${target}`;
        }
      }
    } catch {
      continue;
    }
  }

  const stamp = formatClock(fs.statSync(sessionPath).mtimeMs);
  const cleanLastToolAction = lastToolAction.replace(/[^\x20-\x7E]/g, "").trim();
  const cleanLastAssistant = lastAssistant.replace(/[^\x20-\x7E]/g, "").trim();
  
  if (cleanLastToolAction) {
    return `[${stamp}] ${personaLabel}: ${truncateInlineValue(cleanLastToolAction, 48)}`;
  }
  if (cleanLastAssistant) {
    return `[${stamp}] ${personaLabel}: ${truncateInlineValue(cleanLastAssistant, 48)}`;
  }
  return `[${stamp}] ${personaLabel}: session active`;
}

function centralizedStatusLines(latestRunStatus: string, latestRunLog: string, latestEvents: string[], sprintUpdatedAtMs: number): string[] {
  const lines: string[] = [];
  const sprintStamp = `[${formatClock(sprintUpdatedAtMs)}]`;
  if (latestRunStatus === "running" && latestEvents[0]) {
    lines.push(latestEvents[0]);
  }
  if (latestRunLog && latestRunLog !== "pending") {
    lines.push(`${sprintStamp} ${latestRunLog}`);
  }
  for (const event of latestEvents.slice(1)) {
    if (event && !lines.includes(event)) {
      lines.push(`${sprintStamp} ${event}`);
    }
    if (lines.length >= 2) {
      break;
    }
  }
  if (lines.length === 0) {
    lines.push("Waiting for swarm activity.");
  }
  return lines.slice(0, 2);
}

function truncateInlineValue(text: string, width: number): string {
  return text.length > width ? `${text.slice(0, width - 3)}...` : text;
}

function expectedRoundMinutes(complexity: string): number {
  switch (complexity) {
    case "low":
      return 2;
    case "high":
      return 7;
    case "xhigh":
      return 10;
    default:
      return 5;
  }
}

function mmssFromMs(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function roundTimeLimitTextFromMs(durationMs: number): string {
  const totalMinutes = Math.max(1, Math.round(durationMs / 60000));
  return totalMinutes === 1 ? "1 minute" : `${totalMinutes} minutes`;
}

function compactPersonaFocus(name: string, focus: string): string {
  const explicit: Record<string, string> = {
    "The Minimalist": "legible & lean",
    "The Architect": "modular & future-safe",
    "The Pragmatist": "resilience & stable delivery",
    "The Maverick": "nonlinear solutions & leverage",
    "The Empath": "UX & API ergonomics",
    "The Formalist": "type safety & correctness",
    "The Operator": "runtime & observability",
    "The Radical": "reframing & breaking local maxima",
    "The Mechanist": "explicit state & determinism",
    "The Synthesist": "reconciling competing virtues",
  };
  if (explicit[name]) {
    return explicit[name];
  }
  return String(focus || "")
    .replace(/\band\b/g, "&")
    .replace(/human-centered /g, "")
    .replace(/technical /g, "")
    .replace(/runtime behavior, /g, "")
    .replace(/explicit state, /g, "")
    .replace(/, and /g, " & ")
    .replace(/, /g, " | ")
    .trim();
}

export function loadRuntimeSnapshot(): RuntimeSnapshot {
  const config = safeReadText(heronConfigPath, "");
  const models = parseModels(safeReadText(modelsConfigPath, ""));
  const modelRuntime = readModelRuntimeState();
  const sprintPath = configuredActiveSprintPath();
  const sprint = sprintPath ? safeReadText(sprintPath, "") : "";
  const sprintSlug = sprintPath ? path.basename(sprintPath, ".yaml") : "none";
  const rawAgents = parseAgents(config);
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
  let projectId = notes.find((note) => note.startsWith("Project benchmark: "))?.replace("Project benchmark: ", "") ?? "";
  
  if (!projectId && sprintSlug !== "none") {
    // Fallback: Extract project ID from slug (e.g., "live-core-ten--workflow-ticket-machine" -> "live-core-ten")
    const parts = sprintSlug.split("--");
    if (parts.length > 1) {
      projectId = parts[0] || "";
    }
  }

  const projectSession = readProjectSession(projectId);
  const statsByPersona = personaStats(projectId);
  const taskSlug = notes.find((note) => note.startsWith("Task slug: "))?.replace("Task slug: ", "")
    ?? (projectId && sprintSlug.startsWith(`${projectId}--`) ? sprintSlug.slice(projectId.length + 2) : "");
  const projectMap = buildProjectMap(projectId, projectSession?.currentTask ? projectSession.currentTask.replace(`${projectId}--`, "") : taskSlug);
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
  const latestRunStartedAt = scopedValue(sprint, "latest_run", "started_at");
  const declaredLatestRunStatus = scopedValue(sprint, "latest_run", "status") || "idle";
  const runAlive = declaredLatestRunStatus === "running" && swarmProcessAlive(sprintSlug);
  const latestRunStatus = declaredLatestRunStatus === "running" && !runAlive ? "stale" : declaredLatestRunStatus;
  const startedAfterMs = latestRunStartedAt ? (Date.parse(latestRunStartedAt) || 0) : 0;
  const liveRuntime = runAlive ? currentLiveCandidateRuntime(sprintSlug, startedAfterMs) : null;
  const latestRunWeighted = scopedValue(sprint, "latest_run", "winner_weighted") || "0";
  const latestRunDisplayScore = (scopedValue(sprint, "sage", "status") || "") === "pass"
    ? latestRunWeighted
    : ((scopedValue(sprint, "sage", "status") || "") === "fail" ? "no" : "--");
  const latestRunLog = scopedValue(sprint, "latest_run", "log") || "pending";
  const latestRunPolicy = scopedValue(sprint, "latest_run", "critic_policy") || "pending";
  const latestRunEvents = scopedListValues(sprint, "latest_run", "events").filter((event) => event !== "pending");
  const liveSessionEvent = runAlive ? liveSessionSummary(sprintSlug) : "";
  const latestEvents = ([liveSessionEvent].filter(Boolean).concat((latestRunEvents.length > 0
    ? latestRunEvents
    : notes.slice(-5).map(summarizeRecentNote).reverse()
  ))).slice(0, 5);
  const sprintUpdatedAtMs = sprintPath && fs.existsSync(sprintPath) ? fs.statSync(sprintPath).mtimeMs : Date.now();
  const latestSessionPath = runAlive ? latestCandidateSessionPath(sprintSlug) : "";
  const latestActivityAtMs = latestSessionPath && fs.existsSync(latestSessionPath)
    ? fs.statSync(latestSessionPath).mtimeMs
    : sprintUpdatedAtMs;
  const activityFreshnessMs = Math.max(0, Date.now() - latestActivityAtMs);
  const statusLines = centralizedStatusLines(latestRunStatus, latestRunLog, latestEvents, sprintUpdatedAtMs);
  if (modelRuntime.validSwarm === false) {
    statusLines.unshift(modelRuntime.pauseReason || "Invalid model state for Swarm");
  }
  const hasCommittedWinner = latestRunStatus === "completed";
  const effectiveWinningCandidate = hasCommittedWinner
    ? ((latestRunWinner && latestRunWinner !== "pending" ? latestRunWinner : "")
      || (winningCandidate && winningCandidate !== "Pending" ? winningCandidate : ""))
    : "";
  const effectiveSprintRound = latestRunStatus === "running" && liveRuntime ? String(liveRuntime.phaseRound) : (latestRunRounds || sprintRound || "1");
  const effectiveSessionMode = latestRunStatus === "running" && liveRuntime ? liveRuntime.phaseName : (latestRunMode || sessionMode);
  const leads = new Set(listValues(sprint, "lead_personas"));
  const supports = new Set(listValues(sprint, "support_personas"));
  const phaseScores = phaseScoresFromNotes(notes, effectiveSessionMode.toLowerCase());
  const phaseLatestScores = phaseLatestScoresFromNotes(notes, effectiveSessionMode.toLowerCase());
  const latestRoundScores = latestRoundScoresFromNotes(notes, effectiveSessionMode.toLowerCase());
  const swarmStarterEntries = rawAgents.filter((agent) => agent.rosterStatus !== "bench");
  const agents = rawAgents.map((agent) => {
    const isLead = leads.has(agent.name);
    const isSupport = supports.has(agent.name);
    const stats = statsByPersona.get(agent.name) || { attempts: 0, wins: 0, passes: 0, weightedTotal: 0, latestScore: "--", latestAt: 0 };
    const avgPassWeighted = stats.passes > 0 ? stats.weightedTotal / stats.passes : 0;
    const baseScore = stats.passes > 0 ? avgPassWeighted : benchmarkBaseScore(agent.benchmarkFit || "unknown");
    const historicalScore = Math.round(Math.min(99, Math.max(50, baseScore + (isLead ? 2 : isSupport ? 1 : 0))));
    const model = models.find((entry) => entry.alias === (agent.modelAlias || swarmDefaultAlias));
    const tokens = Number.parseInt(agent.contextTokens || "", 10)
      || model?.recommendedContextTokens
      || 10240;
    const liveActive = latestRunStatus === "running" && Boolean(liveRuntime?.activePersonas.includes(agent.name));
    const status = resolveAgentStatus(sprintStatus, latestRunStatus, sageStatus, isLead, isSupport, agent.name === effectiveWinningCandidate);
    const activeThisSprint = isLead || isSupport || liveActive || (Boolean(effectiveWinningCandidate) && agent.name === effectiveWinningCandidate);
    const scoreDisplay = agent.rosterStatus !== "bench"
        ? candidateDisplayForPersona(
            notes,
            effectiveSessionMode.toLowerCase(),
            effectiveSprintRound,
            agent.name,
            latestRunStatus,
            agent.name === effectiveWinningCandidate,
            (latestRunWeighted || scopedValue(sprint, "sage", "weighted_total") || "").trim(),
            scopedValue(sprint, "sage", "status") || "",
            phaseScores,
            phaseLatestScores
          )
      : { roundScore: "--", latestScore: "--" };
    const currentTask = isLead
      ? `leading ${sprintSlug}`
      : isSupport
        ? `supporting ${sprintSlug}`
        : "ready for assignment";
    return {
      name: agent.name,
      shortName: personaShortName(agent.name),
      philosophy: philosophyByName[agent.name] ?? "Distinct software philosophy.",
      focus: compactPersonaFocus(agent.name, agent.focus ?? "general problem solving"),
      strategy: agent.rosterStatus === "bench"
        ? "relaxing off-sprint"
        : latestPersonaStrategy(
            sprintSlug,
            agent.name,
            liveActive ? "working the contract" : "ready for next attempt"
          ),
      accent: accentByName[agent.name] ?? accentByColor[agent.color ?? ""] ?? "white",
      rosterStatus: (agent.rosterStatus as AgentCard["rosterStatus"]) ?? "starter",
      isLead,
      isSupport,
      benchmarkFit: agent.benchmarkFit || "unknown",
      liveState: liveStateForPersona(
        sprintSlug,
        agent.name,
        latestRunStatus,
        runAlive,
        activeThisSprint,
        notes,
        effectiveSessionMode.toLowerCase(),
        effectiveSprintRound,
        agent.name === effectiveWinningCandidate
      ),
      preferredModes: agent.preferredModes || [],
      operatorNote: agent.operatorNote || "",
      attempts: stats.attempts,
      roundScore: scoreDisplay.roundScore,
      lastRoundScore: latestRoundScores.get(agent.name) || "--",
      latestScore: scoreDisplay.latestScore,
      wins: stats.wins,
      passes: stats.passes,
      status,
      tokens,
      currentTask,
    };
  });
  const starters = agents.filter((agent) => agent.rosterStatus === "starter");
  const packetPathNote = notes.find((note) => note.startsWith("Task packet: "))?.replace("Task packet: ", "") ?? "";
  const taskPacket = packetPathNote ? readTaskPacket(path.join(workspaceRoot, packetPathNote)) : null;
  const complexity = String(taskPacket?.complexity || "medium").toLowerCase();
  const { mvpRounds, polishRounds } = roundBudgetFromComplexity(complexity);
  const maxMvpPhases = Number.parseInt(scopedValue(config, "task_swarming", "max_mvp_phases") || "3", 10);
  const mvpTarget = Math.max(1, mvpRounds * Math.max(1, maxMvpPhases));
  const polishTarget = effectiveSessionMode.toLowerCase() === "mvp" ? 0 : polishRounds;
  const consumedRounds = Number.parseInt(effectiveSprintRound || "0", 10);
  const usedMvpRounds = Math.min(consumedRounds, mvpTarget);
  const usedPolishRounds = effectiveSessionMode.toLowerCase().includes("polish")
    ? Math.min(consumedRounds, Math.max(1, polishTarget))
    : 0;
  const roundBudgetMinutes = expectedRoundMinutes(complexity);
  const roundBudgetMs = roundBudgetMinutes * 60 * 1000;
  const stableRoundStartedAtMs = startedAfterMs > 0
    ? startedAfterMs
    : (liveRuntime?.startedAtMs || 0);
  const roundElapsedMs = latestRunStatus === "running" && stableRoundStartedAtMs > 0
    ? Math.max(0, Date.now() - stableRoundStartedAtMs)
    : 0;
  const roundConsumedUnits = latestRunStatus === "running" && liveRuntime
    ? Math.min(roundBudgetMs, roundElapsedMs)
    : 0;
  const sprintStartMs = latestRunStartedAt ? Date.parse(latestRunStartedAt) : 0;
  const sprintTimeElapsedLabel = sprintStartMs > 0
    ? mmssFromMs(Date.now() - sprintStartMs)
    : "--:--";
  const projectStartMs = projectSession?.startedAt ? Date.parse(projectSession.startedAt) : 0;
  const projectEndMs = projectSession?.completedAt ? Date.parse(projectSession.completedAt) : Date.now();
  const projectTimeElapsedLabel = projectStartMs > 0
    ? mmssFromMs(Math.max(0, projectEndMs - projectStartMs))
    : "--:--";

  return {
    agents,
    projectHighlights: projectHighlightsFromSprint(sprint),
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
    winningCandidate: effectiveWinningCandidate || "Pending",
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
    latestRunDisplayScore,
    latestRunLog,
    latestRunRounds: effectiveSprintRound,
    latestRunPolicy,
    projectSessionStatus: projectSession?.status || "",
    activitySpinner: activitySpinnerFrame(latestRunStatus, runAlive, activityFreshnessMs, projectSession?.status || ""),
    activityLegend: activityLegend(),
    taskComplexityLabel: `${complexity.charAt(0).toUpperCase()}${complexity.slice(1)} Task`,
    roundTimeLimitLabel: mmssFromMs(roundBudgetMs),
    roundTimeLimitText: roundTimeLimitTextFromMs(roundBudgetMs),
    mvpTimerLabel: "MVP Rounds",
    mvpTimerBar: bar(usedMvpRounds, mvpTarget),
    polishTimerLabel: "Polish Rounds",
    polishTimerBar: polishTarget > 0 ? bar(usedPolishRounds, polishTarget) : "not scheduled",
    roundTimerLabel: latestRunStatus === "running"
      ? (roundElapsedMs <= roundBudgetMs
        ? `${mmssFromMs(roundElapsedMs)} elapsed | ${mmssFromMs(roundBudgetMs - roundElapsedMs)} left`
        : `${mmssFromMs(roundElapsedMs)} elapsed | ${mmssFromMs(roundElapsedMs - roundBudgetMs)} over`)
      : `${mmssFromMs(roundBudgetMs)} budget`,
    roundTimerBar: latestRunStatus === "running" ? bar(roundConsumedUnits, roundBudgetMs, 24, false) : "not running",
    statusLabel: "Live Status",
    statusLines,
    projectTitle: projectMap.projectTitle,
    taskTimeElapsedLabel: sprintTimeElapsedLabel,
    projectTimeElapsedLabel: projectTimeElapsedLabel,
    projectMap: projectMap.nodes,
  };
}
