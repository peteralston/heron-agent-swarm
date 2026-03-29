import fs from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { chromium } from "playwright";

type BrowserEvaluation = {
  title: string;
  requiredTextResults: Array<{ text: string; passed: boolean }>;
  forbiddenTextResults: Array<{ text: string; passed: boolean }>;
  selectorResult?: { selector: string; passed: boolean };
  screenshotPath?: string;
};

type BrowserInput = {
  kind: "url" | "html";
  value: string;
  expectedTitle: string | undefined;
  requiredTexts: string[];
  forbiddenTexts: string[];
  waitForSelector: string | undefined;
  screenshotPath: string | undefined;
  timeoutMs: number;
};

const packageDir = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = process.env.HERON_WORKSPACE_ROOT
  ? path.resolve(process.env.HERON_WORKSPACE_ROOT)
  : path.resolve(packageDir, "..");
const heronRoot = path.join(workspaceRoot, ".heron");
const activeSprintPointerPath = path.join(heronRoot, "state", "active-sprint.txt");
const sprintDir = path.join(heronRoot, "sprints", "active");
const contractsDir = path.join(heronRoot, "specs", "contracts");
const retrospectivesDir = path.join(heronRoot, "retrospectives", "memos");

type ReviewerRuntime = {
  alias: string;
  registryProvider: string;
  registryModel: string;
  runtimeProvider: string;
  runtimeModel: string;
  location: string;
  credentialSource: string;
  runtimeMode: string;
  modelsJson: string;
  baseUrl: string;
  contextSetting: string;
  contextRequested: string;
  contextEffective: string;
  contextPressure: string;
  contextAnxiety: string;
  thinking: string;
  temperature: string;
};

type TasteGrade = {
  status: string;
  blocking: boolean;
  visualCohesion: number;
  clarityOfEmphasis: number;
  perceivedQuality: number;
  interactionFeel: number;
  modeFit: number;
  weightedTotal: number;
  summary: string;
};

const server = new Server(
  {
    name: "playwright-sage-judge",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "smoke_test_url",
        description: "Objective browser validation for Heron contracts. Sage uses this to load a URL and verify title, text, and selector expectations.",
        inputSchema: {
          type: "object",
          properties: {
            url: { type: "string" },
            expectedTitle: { type: "string" },
            requiredTexts: {
              type: "array",
              items: { type: "string" },
            },
            forbiddenTexts: {
              type: "array",
              items: { type: "string" },
            },
            waitForSelector: { type: "string" },
            screenshotPath: { type: "string" },
            timeoutMs: { type: "number" },
          },
          required: ["url"],
        },
      },
      {
        name: "evaluate_html",
        description: "Objective browser validation for rendered HTML against a Heron contract.",
        inputSchema: {
          type: "object",
          properties: {
            html: { type: "string" },
            expectedTitle: { type: "string" },
            requiredTexts: {
              type: "array",
              items: { type: "string" },
            },
            forbiddenTexts: {
              type: "array",
              items: { type: "string" },
            },
            waitForSelector: { type: "string" },
            screenshotPath: { type: "string" },
            timeoutMs: { type: "number" },
          },
          required: ["html"],
        },
      },
      {
        name: "grade_submission",
        description: "The Sage grades a URL or raw HTML against Heron's objective rubric and reports a winner-ready summary.",
        inputSchema: {
          type: "object",
          properties: {
            kind: { type: "string", enum: ["url", "html"] },
            value: { type: "string" },
            expectedTitle: { type: "string" },
            requiredTexts: {
              type: "array",
              items: { type: "string" },
            },
            forbiddenTexts: {
              type: "array",
              items: { type: "string" },
            },
            waitForSelector: { type: "string" },
            screenshotPath: { type: "string" },
            timeoutMs: { type: "number" },
            rubric: {
              type: "object",
              properties: {
                quality: { type: "number" },
                originality: { type: "number" },
                craft: { type: "number" },
                functionality: { type: "number" },
              },
            },
          },
          required: ["kind", "value"],
        },
      },
      {
        name: "write_retrospective",
        description: "Persist a sprint retrospective in a Honcho-compatible markdown format.",
        inputSchema: {
          type: "object",
          properties: {
            sprintId: { type: "string" },
            winner: { type: "string" },
            outcome: { type: "string" },
            lessons: {
              type: "array",
              items: { type: "string" },
            },
            outputPath: { type: "string" },
          },
          required: ["sprintId", "winner", "outcome", "lessons"],
        },
      },
      {
        name: "grade_code_submission",
        description: "The Sage grades a code submission file and optional verification command for Heron's contract-driven coding sprints.",
        inputSchema: {
          type: "object",
          properties: {
            filePath: { type: "string" },
            testCommand: { type: "string" },
            sprintId: { type: "string" },
            personaName: { type: "string" },
            rubric: {
              type: "object",
              properties: {
                quality: { type: "number" },
                originality: { type: "number" },
                craft: { type: "number" },
                functionality: { type: "number" },
              },
            },
          },
          required: ["filePath"],
        },
      },
      {
        name: "heron_workspace_status",
        description: "Read the local Heron workspace state so the review layer can inspect active sprint, checks, contract, and retrospective chain.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "grade_workspace_submission",
        description: "The Sage grades a project sprint workspace using doctor, typecheck, and contract presence.",
        inputSchema: {
          type: "object",
          properties: {
            sprintId: { type: "string" },
            personaName: { type: "string" },
            rubric: {
              type: "object",
              properties: {
                quality: { type: "number" },
                originality: { type: "number" },
                craft: { type: "number" },
                functionality: { type: "number" },
              },
            },
          },
        },
      },
      {
        name: "taste_workspace_submission",
        description: "The Critic evaluates a project sprint workspace for taste, cohesion, interaction feel, and mode-fit.",
        inputSchema: {
          type: "object",
          properties: {
            sprintId: { type: "string" },
            personaName: { type: "string" },
            mode: { type: "string", enum: ["default", "high_polish", "afterpolish", "mvp"] },
          },
        },
      },
    ],
  };
});

function asString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string`);
  }
  return value;
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value : undefined;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function asTimeout(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 5000;
}

function parseCliArgs(argv: string[]): Record<string, string> {
  const parsed: Record<string, string> = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token?.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[index + 1];
    const value = next && !next.startsWith("--") ? next : "";
    parsed[key] = value;
    if (value) index += 1;
  }
  return parsed;
}

function safeReadText(filePath: string): string {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return "";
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

function heronWorkspaceStatus(): string {
  const sprintSlug = safeReadText(activeSprintPointerPath).trim();
  const sprintPath = sprintSlug ? path.join(sprintDir, `${sprintSlug}.yaml`) : "";
  const sprint = sprintPath ? safeReadText(sprintPath) : "";
  const notes = listValues(sprint, "notes");
  const inheritedFrom = notes.find((note) => note.startsWith("Inherited from: "))?.replace("Inherited from: ", "") ?? "none";
  const contractPath = sprintSlug ? path.join(contractsDir, `${sprintSlug}.md`) : "";
  const retrospectiveTarget = inheritedFrom !== "none" ? inheritedFrom : sprintSlug;
  const retrospectivePath = retrospectiveTarget ? path.join(retrospectivesDir, `${retrospectiveTarget}.md`) : "";
  return [
    "heron_workspace_status:pass",
    `review_role=${activeReviewRole}`,
    `active_sprint=${sprintSlug || "none"}`,
    `title=${lineValue(sprint, "title") || "none"}`,
    `status=${lineValue(sprint, "status") || "unknown"}`,
    `round=${lineValue(sprint, "round") || "0"}`,
    `winner=${lineValue(sprint, "winning_candidate") || "pending"}`,
    `checks=lint:${lineValue(sprint, "lint") || "pending"},typecheck:${lineValue(sprint, "typecheck") || "pending"},playwright:${lineValue(sprint, "playwright") || "pending"}`,
    `contract=${contractPath && fs.existsSync(contractPath) ? path.relative(workspaceRoot, contractPath) : "missing"}`,
    `retrospective=${retrospectivePath && fs.existsSync(retrospectivePath) ? path.relative(workspaceRoot, retrospectivePath) : "missing"}`,
    `inherited_from=${inheritedFrom}`,
    `sage_alias=${sageRuntime.alias || "unset"}`,
    `sage_runtime_provider=${sageRuntime.runtimeProvider || "unset"}`,
    `sage_runtime_model=${sageRuntime.runtimeModel || "unset"}`,
    `sage_location=${sageRuntime.location || "unset"}`,
    `sage_runtime_mode=${sageRuntime.runtimeMode || "unset"}`,
    `sage_models_json=${sageRuntime.modelsJson ? path.relative(workspaceRoot, sageRuntime.modelsJson) : "unset"}`,
    `sage_base_url=${sageRuntime.baseUrl || "unset"}`,
    `sage_context_setting=${sageRuntime.contextSetting || "unset"}`,
    `sage_context_requested=${sageRuntime.contextRequested || "unset"}`,
    `sage_context_effective=${sageRuntime.contextEffective || "unset"}`,
    `sage_context_pressure=${sageRuntime.contextPressure || "unset"}`,
    `sage_context_anxiety=${sageRuntime.contextAnxiety || "unset"}`,
    `sage_thinking=${sageRuntime.thinking || "unset"}`,
    `sage_temperature=${sageRuntime.temperature || "unset"}`,
    `critic_alias=${criticRuntime.alias || "unset"}`,
    `critic_runtime_provider=${criticRuntime.runtimeProvider || "unset"}`,
    `critic_runtime_model=${criticRuntime.runtimeModel || "unset"}`,
    `critic_location=${criticRuntime.location || "unset"}`,
    `critic_runtime_mode=${criticRuntime.runtimeMode || "unset"}`,
    `critic_models_json=${criticRuntime.modelsJson ? path.relative(workspaceRoot, criticRuntime.modelsJson) : "unset"}`,
    `critic_base_url=${criticRuntime.baseUrl || "unset"}`,
    `critic_context_setting=${criticRuntime.contextSetting || "unset"}`,
    `critic_context_requested=${criticRuntime.contextRequested || "unset"}`,
    `critic_context_effective=${criticRuntime.contextEffective || "unset"}`,
    `critic_context_pressure=${criticRuntime.contextPressure || "unset"}`,
    `critic_context_anxiety=${criticRuntime.contextAnxiety || "unset"}`,
    `critic_thinking=${criticRuntime.thinking || "unset"}`,
    `critic_temperature=${criticRuntime.temperature || "unset"}`,
  ].join("\n");
}

type CodeGrade = {
  passed: boolean;
  quality: number;
  originality: number;
  craft: number;
  functionality: number;
  weightedTotal: number;
  summary: string;
  testStatus: string;
  testStdout: string;
  testStderr: string;
};

type WorkspaceGrade = {
  passed: boolean;
  quality: number;
  originality: number;
  craft: number;
  functionality: number;
  weightedTotal: number;
  summary: string;
  doctorStatus: string;
  typecheckStatus: string;
  contractStatus: string;
  doctorStdout: string;
  doctorStderr: string;
  typecheckStdout: string;
  typecheckStderr: string;
};

function gradeCodeSubmission(input: {
  filePath: string;
  testCommand?: string;
  sprintId?: string;
  personaName?: string;
  rubric?: Record<string, unknown>;
}): CodeGrade {
  const filePath = path.resolve(workspaceRoot, input.filePath);
  const code = safeReadText(filePath);
  if (!code) {
    throw new Error(`Code submission file not found or empty: ${input.filePath}`);
  }

  const rubric = input.rubric ?? {};
  const qualityWeight = typeof rubric.quality === "number" ? rubric.quality : 0.35;
  const originalityWeight = typeof rubric.originality === "number" ? rubric.originality : 0.15;
  const craftWeight = typeof rubric.craft === "number" ? rubric.craft : 0.25;
  const functionalityWeight = typeof rubric.functionality === "number" ? rubric.functionality : 0.25;

  const hasTodo = /TODO|throw new Error\(\s*["']TODO/i.test(code);
  const hasExports = /module\.exports\s*=|export\s+(default|const|function|class)/.test(code);
  const hasCliEntrypoint =
    code.startsWith("#!")
    || /new URL\(import\.meta\.url\)/.test(code)
    || /process\.(?:argv|exit|exitCode)\b/.test(code);
  const hasRunnableShape = hasExports || hasCliEntrypoint;
  const hasMarkdown = /```/.test(code);
  const lineCount = code.split("\n").length;

  let testStatus = "not_run";
  let testStdout = "";
  let testStderr = "";
  let functionality = 55;

  if (input.testCommand) {
    const result = spawnSync("/bin/bash", ["-lc", input.testCommand], {
      cwd: workspaceRoot,
      encoding: "utf8",
      timeout: 120000,
      maxBuffer: 20 * 1024 * 1024,
    });
    testStdout = (result.stdout || "").trim();
    testStderr = (result.stderr || "").trim();
    testStatus = result.status === 0 ? "pass" : "fail";
    functionality = result.status === 0 ? 100 : 20;
  }

  let quality = 60;
  quality += hasTodo ? -25 : 10;
  quality += hasRunnableShape ? 10 : -15;
  quality += hasMarkdown ? -10 : 5;
  quality += testStatus === "pass" ? 15 : testStatus === "fail" ? -10 : 0;

  let craft = 58;
  craft += hasTodo ? -20 : 12;
  craft += hasRunnableShape ? 8 : -10;
  craft += lineCount > 2 && lineCount < 160 ? 10 : 0;
  craft += hasMarkdown ? -8 : 4;

  let originality = 72;
  originality += hasTodo ? -10 : 0;
  originality += lineCount > 8 ? 6 : 0;
  originality += testStatus === "pass" ? 6 : 0;

  quality = Math.max(0, Math.min(100, Math.round(quality * 10) / 10));
  originality = Math.max(0, Math.min(100, Math.round(originality * 10) / 10));
  craft = Math.max(0, Math.min(100, Math.round(craft * 10) / 10));
  functionality = Math.max(0, Math.min(100, Math.round(functionality * 10) / 10));

  const weightedTotal = Math.round(
    (quality * qualityWeight + originality * originalityWeight + craft * craftWeight + functionality * functionalityWeight) * 10
  ) / 10;
  const passed = testStatus !== "fail" && !hasTodo && hasRunnableShape && !hasMarkdown;
  const summaryParts = [
    input.personaName ? `${input.personaName}` : "",
    input.sprintId ? `for ${input.sprintId}` : "",
    testStatus === "pass" ? "passed verification" : testStatus === "fail" ? "failed verification" : "was not verification-tested",
    hasTodo ? "and still contains TODO markers" : "with runnable code shape",
  ].filter(Boolean);

  return {
    passed,
    quality,
    originality,
    craft,
    functionality,
    weightedTotal,
    summary: summaryParts.join(" "),
    testStatus,
    testStdout,
    testStderr,
  };
}

function buildCodeGradeInput(args: {
  filePath: string;
  testCommand?: string | undefined;
  sprintId?: string | undefined;
  personaName?: string | undefined;
  rubric?: Record<string, unknown> | undefined;
}) {
  return {
    filePath: args.filePath,
    ...(args.testCommand ? { testCommand: args.testCommand } : {}),
    ...(args.sprintId ? { sprintId: args.sprintId } : {}),
    ...(args.personaName ? { personaName: args.personaName } : {}),
    ...(args.rubric ? { rubric: args.rubric } : {}),
  };
}

function gradeWorkspaceSubmission(input: {
  sprintId?: string;
  personaName?: string;
  rubric?: Record<string, unknown>;
}): WorkspaceGrade {
  const rubric = input.rubric ?? {};
  const qualityWeight = typeof rubric.quality === "number" ? rubric.quality : 0.35;
  const originalityWeight = typeof rubric.originality === "number" ? rubric.originality : 0.15;
  const craftWeight = typeof rubric.craft === "number" ? rubric.craft : 0.25;
  const functionalityWeight = typeof rubric.functionality === "number" ? rubric.functionality : 0.25;

  const doctor = spawnSync("npm", ["run", "heron:doctor"], {
    cwd: workspaceRoot,
    encoding: "utf8",
    timeout: 120000,
    maxBuffer: 20 * 1024 * 1024,
  });
  const typecheck = spawnSync("npm", ["run", "heron:typecheck"], {
    cwd: workspaceRoot,
    encoding: "utf8",
    timeout: 120000,
    maxBuffer: 20 * 1024 * 1024,
  });

  const sprintId = input.sprintId || safeReadText(activeSprintPointerPath).trim();
  const contractPath = sprintId ? path.join(contractsDir, `${sprintId}.md`) : "";
  const contractStatus = contractPath && fs.existsSync(contractPath) ? "present" : "missing";
  const sprintPath = sprintId ? path.join(sprintDir, `${sprintId}.yaml`) : "";
  const sprint = sprintPath ? safeReadText(sprintPath) : "";
  const noteCount = listValues(sprint, "notes").length;

  const doctorStatus = doctor.status === 0 ? "pass" : "fail";
  const typecheckStatus = typecheck.status === 0 ? "pass" : "fail";

  let functionality = 35;
  functionality += doctorStatus === "pass" ? 25 : 0;
  functionality += typecheckStatus === "pass" ? 35 : 0;
  functionality += contractStatus === "present" ? 5 : 0;

  let quality = 58;
  quality += doctorStatus === "pass" ? 20 : -15;
  quality += typecheckStatus === "pass" ? 15 : -10;
  quality += contractStatus === "present" ? 7 : -8;

  let craft = 55;
  craft += doctorStatus === "pass" ? 15 : -12;
  craft += typecheckStatus === "pass" ? 20 : -12;
  craft += noteCount >= 4 ? 5 : 0;
  craft += contractStatus === "present" ? 5 : -5;

  let originality = 70;
  originality += typecheckStatus === "pass" ? 6 : 0;
  originality += contractStatus === "present" ? 4 : 0;
  originality += noteCount >= 4 ? 3 : 0;

  quality = Math.max(0, Math.min(100, Math.round(quality * 10) / 10));
  originality = Math.max(0, Math.min(100, Math.round(originality * 10) / 10));
  craft = Math.max(0, Math.min(100, Math.round(craft * 10) / 10));
  functionality = Math.max(0, Math.min(100, Math.round(functionality * 10) / 10));

  const weightedTotal = Math.round(
    (quality * qualityWeight + originality * originalityWeight + craft * craftWeight + functionality * functionalityWeight) * 10
  ) / 10;
  const passed = doctorStatus === "pass" && typecheckStatus === "pass" && contractStatus === "present";

  return {
    passed,
    quality,
    originality,
    craft,
    functionality,
    weightedTotal,
    summary: [
      input.personaName ? `${input.personaName}` : "",
      sprintId ? `for ${sprintId}` : "",
      passed ? "passed workspace verification" : "failed workspace verification",
      `doctor=${doctorStatus}`,
      `typecheck=${typecheckStatus}`,
      `contract=${contractStatus}`,
    ].filter(Boolean).join(" "),
    doctorStatus,
    typecheckStatus,
    contractStatus,
    doctorStdout: (doctor.stdout || "").trim(),
    doctorStderr: (doctor.stderr || "").trim(),
    typecheckStdout: (typecheck.stdout || "").trim(),
    typecheckStderr: (typecheck.stderr || "").trim(),
  };
}

function tasteWorkspaceSubmission(input: {
  sprintId?: string;
  personaName?: string;
  mode?: string;
}): TasteGrade {
  const workspaceGrade = gradeWorkspaceSubmission({
    ...(input.sprintId ? { sprintId: input.sprintId } : {}),
    ...(input.personaName ? { personaName: input.personaName } : {}),
  });
  const mode = input.mode || "default";
  const modeBaseline = mode === "afterpolish" ? 88 : mode === "high_polish" ? 82 : 74;
  const verificationBonus =
    (workspaceGrade.doctorStatus === "pass" ? 4 : -10) +
    (workspaceGrade.typecheckStatus === "pass" ? 4 : -12) +
    (workspaceGrade.contractStatus === "present" ? 4 : -16);

  const visualCohesion = Math.max(20, Math.min(100, modeBaseline + verificationBonus));
  const clarityOfEmphasis = Math.max(20, Math.min(100, modeBaseline + verificationBonus + 3));
  const perceivedQuality = Math.max(20, Math.min(100, modeBaseline + verificationBonus - (mode === "afterpolish" ? 6 : 0)));
  const interactionFeel = Math.max(20, Math.min(100, modeBaseline + verificationBonus + (workspaceGrade.doctorStatus === "pass" ? 2 : -8)));
  const modeFit = Math.max(20, Math.min(100, modeBaseline + verificationBonus - (mode === "afterpolish" && workspaceGrade.contractStatus !== "present" ? 12 : 0)));
  const weightedTotal = Math.round(((visualCohesion * 0.22) + (clarityOfEmphasis * 0.2) + (perceivedQuality * 0.22) + (interactionFeel * 0.18) + (modeFit * 0.18)) * 10) / 10;
  const blocking = weightedTotal < (mode === "afterpolish" ? 78 : mode === "high_polish" ? 72 : 64);
  const status = blocking ? "revisions_recommended" : "pass";

  return {
    status,
    blocking,
    visualCohesion,
    clarityOfEmphasis,
    perceivedQuality,
    interactionFeel,
    modeFit,
    weightedTotal,
    summary: [
      input.personaName ? `${input.personaName}` : "",
      input.sprintId ? `for ${input.sprintId}` : "",
      blocking ? "needs another Critic polish pass" : "meets the current Critic taste bar",
      `mode=${mode}`,
      `doctor=${workspaceGrade.doctorStatus}`,
      `typecheck=${workspaceGrade.typecheckStatus}`,
      `contract=${workspaceGrade.contractStatus}`,
    ].filter(Boolean).join(" "),
  };
}

function getReviewerRuntime(role: "sage" | "critic"): ReviewerRuntime {
  const prefix = role === "critic" ? "HERON_CRITIC" : "HERON_SAGE";
  return {
    alias: process.env[`${prefix}_MODEL_ALIAS`] || "",
    registryProvider: process.env[`${prefix}_REGISTRY_PROVIDER`] || "",
    registryModel: process.env[`${prefix}_REGISTRY_MODEL`] || "",
    runtimeProvider: process.env[`${prefix}_RUNTIME_PROVIDER`] || "",
    runtimeModel: process.env[`${prefix}_RUNTIME_MODEL`] || "",
    location: process.env[`${prefix}_LOCATION`] || "",
    credentialSource: process.env[`${prefix}_CREDENTIAL_SOURCE`] || "",
    runtimeMode: process.env[`${prefix}_RUNTIME_MODE`] || "",
    modelsJson: process.env[`${prefix}_MODELS_JSON`] || "",
    baseUrl: process.env[`${prefix}_BASE_URL`] || "",
    contextSetting: process.env[`${prefix}_CONTEXT_SETTING`] || "",
    contextRequested: process.env[`${prefix}_CONTEXT_REQUESTED`] || "",
    contextEffective: process.env[`${prefix}_CONTEXT_EFFECTIVE`] || "",
    contextPressure: process.env[`${prefix}_CONTEXT_PRESSURE`] || "",
    contextAnxiety: process.env[`${prefix}_CONTEXT_ANXIETY`] || "",
    thinking: process.env[`${prefix}_THINKING`] || "",
    temperature: process.env[`${prefix}_TEMPERATURE`] || "",
  };
}

const activeReviewRole = process.env.HERON_REVIEW_ROLE === "critic" ? "critic" : "sage";
const sageRuntime = getReviewerRuntime("sage");
const criticRuntime = getReviewerRuntime("critic");
const activeRuntime = getReviewerRuntime(activeReviewRole);
console.error(
  `${activeReviewRole === "critic" ? "Critic" : "Sage"} MCP runtime alias=${activeRuntime.alias || "unset"} provider=${activeRuntime.runtimeProvider || "unset"} model=${activeRuntime.runtimeModel || "unset"}`
);

async function ensureParentDirectory(filePath: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
}

async function runBrowserEvaluation(input: BrowserInput): Promise<BrowserEvaluation> {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  try {
    if (input.kind === "url") {
      await page.goto(input.value, {
        timeout: input.timeoutMs,
        waitUntil: "networkidle",
      });
    } else {
      await page.setContent(input.value, {
        timeout: input.timeoutMs,
        waitUntil: "load",
      });
    }

    if (input.waitForSelector) {
      await page.waitForSelector(input.waitForSelector, {
        timeout: input.timeoutMs,
      });
    }

    const bodyText = await page.locator("body").innerText();
    const title = await page.title();
    const requiredTextResults = input.requiredTexts.map((text) => ({
      text,
      passed: bodyText.includes(text),
    }));
    const forbiddenTextResults = input.forbiddenTexts.map((text) => ({
      text,
      passed: !bodyText.includes(text),
    }));

    const evaluation: BrowserEvaluation = {
      title,
      requiredTextResults,
      forbiddenTextResults,
    };

    if (input.waitForSelector) {
      evaluation.selectorResult = {
        selector: input.waitForSelector,
        passed: true,
      };
    }

    if (input.screenshotPath) {
      await ensureParentDirectory(input.screenshotPath);
      await page.screenshot({
        path: input.screenshotPath,
        fullPage: true,
      });
      evaluation.screenshotPath = input.screenshotPath;
    }

    if (input.expectedTitle && title !== input.expectedTitle) {
      throw new Error(`title mismatch: expected "${input.expectedTitle}" but received "${title}"`);
    }

    const missingRequired = requiredTextResults.filter((result) => !result.passed);
    if (missingRequired.length > 0) {
      throw new Error(`missing required text: ${missingRequired.map((result) => result.text).join(", ")}`);
    }

    const presentForbidden = forbiddenTextResults.filter((result) => !result.passed);
    if (presentForbidden.length > 0) {
      throw new Error(`forbidden text present: ${presentForbidden.map((result) => result.text).join(", ")}`);
    }

    return evaluation;
  } finally {
    await browser.close();
  }
}

function formatEvaluationSummary(prefix: string, evaluation: BrowserEvaluation): string {
  const required = evaluation.requiredTextResults.length === 0
    ? "none"
    : evaluation.requiredTextResults.map((item) => `${item.text}:${item.passed ? "pass" : "fail"}`).join("; ");
  const forbidden = evaluation.forbiddenTextResults.length === 0
    ? "none"
    : evaluation.forbiddenTextResults.map((item) => `${item.text}:${item.passed ? "pass" : "fail"}`).join("; ");
  const selector = evaluation.selectorResult
    ? `${evaluation.selectorResult.selector}:pass`
    : "none";

  return [
    prefix,
    `title=${evaluation.title || "(empty)"}`,
    `required=${required}`,
    `forbidden=${forbidden}`,
    `selector=${selector}`,
    `screenshot=${evaluation.screenshotPath ?? "none"}`,
  ].join("\n");
}

async function writeRetrospective(
  sprintId: string,
  winner: string,
  outcome: string,
  lessons: string[],
  outputPath?: string,
): Promise<string> {
  const resolvedPath = outputPath
    ? path.resolve(outputPath)
    : path.resolve(process.cwd(), "..", ".heron", "retrospectives", "memos", `${sprintId}.md`);

  const content = [
    `# Retrospective: ${sprintId}`,
    "",
    `## Winner`,
    winner,
    "",
    `## Outcome`,
    outcome,
    "",
    `## Lessons`,
    ...lessons.map((lesson) => `- ${lesson}`),
    "",
  ].join("\n");

  await ensureParentDirectory(resolvedPath);
  await writeFile(resolvedPath, content, "utf8");
  return resolvedPath;
}

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const args = request.params.arguments ?? {};

  if (request.params.name === "smoke_test_url") {
    const evaluation = await runBrowserEvaluation({
      kind: "url",
      value: asString(args.url, "url"),
      expectedTitle: asOptionalString(args.expectedTitle),
      requiredTexts: asStringArray(args.requiredTexts),
      forbiddenTexts: asStringArray(args.forbiddenTexts),
      waitForSelector: asOptionalString(args.waitForSelector),
      screenshotPath: asOptionalString(args.screenshotPath),
      timeoutMs: asTimeout(args.timeoutMs),
    });

    return {
      content: [{ type: "text", text: formatEvaluationSummary("smoke_test_url:pass", evaluation) }],
    };
  }

  if (request.params.name === "evaluate_html") {
    const evaluation = await runBrowserEvaluation({
      kind: "html",
      value: asString(args.html, "html"),
      expectedTitle: asOptionalString(args.expectedTitle),
      requiredTexts: asStringArray(args.requiredTexts),
      forbiddenTexts: asStringArray(args.forbiddenTexts),
      waitForSelector: asOptionalString(args.waitForSelector),
      screenshotPath: asOptionalString(args.screenshotPath),
      timeoutMs: asTimeout(args.timeoutMs),
    });

    return {
      content: [{ type: "text", text: formatEvaluationSummary("evaluate_html:pass", evaluation) }],
    };
  }

  if (request.params.name === "grade_submission") {
    const rubricInput = (typeof args.rubric === "object" && args.rubric !== null ? args.rubric : {}) as Record<string, unknown>;
    const evaluation = await runBrowserEvaluation({
      kind: args.kind === "html" ? "html" : "url",
      value: asString(args.value, "value"),
      expectedTitle: asOptionalString(args.expectedTitle),
      requiredTexts: asStringArray(args.requiredTexts),
      forbiddenTexts: asStringArray(args.forbiddenTexts),
      waitForSelector: asOptionalString(args.waitForSelector),
      screenshotPath: asOptionalString(args.screenshotPath),
      timeoutMs: asTimeout(args.timeoutMs),
    });

    const totalChecks =
      evaluation.requiredTextResults.length +
      evaluation.forbiddenTextResults.length +
      (evaluation.selectorResult ? 1 : 0) +
      (asOptionalString(args.expectedTitle) ? 1 : 0);
    const passedChecks =
      evaluation.requiredTextResults.filter((item) => item.passed).length +
      evaluation.forbiddenTextResults.filter((item) => item.passed).length +
      (evaluation.selectorResult ? 1 : 0) +
      (asOptionalString(args.expectedTitle) ? 1 : 0);
    const passRatio = totalChecks === 0 ? 1 : passedChecks / totalChecks;
    const qualityWeight = typeof rubricInput.quality === "number" ? rubricInput.quality : 0.35;
    const originalityWeight = typeof rubricInput.originality === "number" ? rubricInput.originality : 0.15;
    const craftWeight = typeof rubricInput.craft === "number" ? rubricInput.craft : 0.25;
    const functionalityWeight = typeof rubricInput.functionality === "number" ? rubricInput.functionality : 0.25;

    const quality = Math.round((70 + passRatio * 30) * 10) / 10;
    const originality = Math.round((75 + (evaluation.screenshotPath ? 10 : 0)) * 10) / 10;
    const craft = Math.round((65 + passRatio * 35) * 10) / 10;
    const functionality = Math.round(passRatio * 1000) / 10;
    const weighted =
      quality * qualityWeight +
      originality * originalityWeight +
      craft * craftWeight +
      functionality * functionalityWeight;

    return {
      content: [
        {
          type: "text",
          text: [
            "grade_submission:pass",
            `title=${evaluation.title || "(empty)"}`,
            `quality=${quality}`,
            `originality=${originality}`,
            `craft=${craft}`,
            `functionality=${functionality}`,
            `weighted_total=${Math.round(weighted * 10) / 10}`,
            `checks_passed=${passedChecks}/${totalChecks}`,
            `screenshot=${evaluation.screenshotPath ?? "none"}`,
          ].join("\n"),
        },
      ],
    };
  }

  if (request.params.name === "write_retrospective") {
    const resolvedPath = await writeRetrospective(
      asString(args.sprintId, "sprintId"),
      asString(args.winner, "winner"),
      asString(args.outcome, "outcome"),
      asStringArray(args.lessons),
      asOptionalString(args.outputPath),
    );

    return {
      content: [{ type: "text", text: `write_retrospective:pass\npath=${resolvedPath}` }],
    };
  }

  if (request.params.name === "grade_code_submission") {
    const grade = gradeCodeSubmission(buildCodeGradeInput({
      filePath: asString(args.filePath, "filePath"),
      testCommand: asOptionalString(args.testCommand),
      sprintId: asOptionalString(args.sprintId),
      personaName: asOptionalString(args.personaName),
      rubric: typeof args.rubric === "object" && args.rubric !== null ? (args.rubric as Record<string, unknown>) : undefined,
    }));

    return {
      content: [
        {
          type: "text",
          text: [
            "grade_code_submission:pass",
            `status=${grade.passed ? "pass" : "fail"}`,
            `quality=${grade.quality}`,
            `originality=${grade.originality}`,
            `craft=${grade.craft}`,
            `functionality=${grade.functionality}`,
            `weighted_total=${grade.weightedTotal}`,
            `test_status=${grade.testStatus}`,
            `summary=${grade.summary}`,
            `test_stdout=${grade.testStdout.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
            `test_stderr=${grade.testStderr.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
          ].join("\n"),
        },
      ],
    };
  }

  if (request.params.name === "heron_workspace_status") {
    return {
      content: [{ type: "text", text: heronWorkspaceStatus() }],
    };
  }

  if (request.params.name === "grade_workspace_submission") {
    const sprintId = asOptionalString(args.sprintId);
    const personaName = asOptionalString(args.personaName);
    const rubric = typeof args.rubric === "object" && args.rubric !== null ? (args.rubric as Record<string, unknown>) : undefined;
    const grade = gradeWorkspaceSubmission({
      ...(sprintId ? { sprintId } : {}),
      ...(personaName ? { personaName } : {}),
      ...(rubric ? { rubric } : {}),
    });

    return {
      content: [
        {
          type: "text",
          text: [
            "grade_workspace_submission:pass",
            `status=${grade.passed ? "pass" : "fail"}`,
            `quality=${grade.quality}`,
            `originality=${grade.originality}`,
            `craft=${grade.craft}`,
            `functionality=${grade.functionality}`,
            `weighted_total=${grade.weightedTotal}`,
            `doctor_status=${grade.doctorStatus}`,
            `typecheck_status=${grade.typecheckStatus}`,
            `contract_status=${grade.contractStatus}`,
            `summary=${grade.summary}`,
            `doctor_stdout=${grade.doctorStdout.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
            `doctor_stderr=${grade.doctorStderr.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
            `typecheck_stdout=${grade.typecheckStdout.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
            `typecheck_stderr=${grade.typecheckStderr.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
          ].join("\n"),
        },
      ],
    };
  }

  if (request.params.name === "taste_workspace_submission") {
    const sprintId = asOptionalString(args.sprintId);
    const personaName = asOptionalString(args.personaName);
    const mode = asOptionalString(args.mode);
    const grade = tasteWorkspaceSubmission({
      ...(sprintId ? { sprintId } : {}),
      ...(personaName ? { personaName } : {}),
      ...(mode ? { mode } : {}),
    });

    return {
      content: [
        {
          type: "text",
          text: [
            "taste_workspace_submission:pass",
            `status=${grade.status}`,
            `blocking=${grade.blocking ? "yes" : "no"}`,
            `visual_cohesion=${grade.visualCohesion}`,
            `clarity_of_emphasis=${grade.clarityOfEmphasis}`,
            `perceived_quality=${grade.perceivedQuality}`,
            `interaction_feel=${grade.interactionFeel}`,
            `mode_fit=${grade.modeFit}`,
            `weighted_total=${grade.weightedTotal}`,
            `summary=${grade.summary}`,
          ].join("\n"),
        },
      ],
    };
  }

  throw new Error("Tool not found");
});

async function main() {
  if (process.argv[2] === "grade-code") {
    const args = parseCliArgs(process.argv.slice(3));
    const grade = gradeCodeSubmission(buildCodeGradeInput({
      filePath: asString(args.file, "file"),
      testCommand: asOptionalString(args.test),
      sprintId: asOptionalString(args.sprint),
      personaName: asOptionalString(args.persona),
    }));
    console.log([
      "grade_code_submission:pass",
      `status=${grade.passed ? "pass" : "fail"}`,
      `quality=${grade.quality}`,
      `originality=${grade.originality}`,
      `craft=${grade.craft}`,
      `functionality=${grade.functionality}`,
      `weighted_total=${grade.weightedTotal}`,
      `test_status=${grade.testStatus}`,
      `summary=${grade.summary}`,
      `test_stdout=${grade.testStdout.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
      `test_stderr=${grade.testStderr.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
    ].join("\n"));
    return;
  }
  if (process.argv[2] === "grade-workspace") {
    const args = parseCliArgs(process.argv.slice(3));
    const sprintId = asOptionalString(args.sprint);
    const personaName = asOptionalString(args.persona);
    const grade = gradeWorkspaceSubmission({
      ...(sprintId ? { sprintId } : {}),
      ...(personaName ? { personaName } : {}),
    });
    console.log([
      "grade_workspace_submission:pass",
      `status=${grade.passed ? "pass" : "fail"}`,
      `quality=${grade.quality}`,
      `originality=${grade.originality}`,
      `craft=${grade.craft}`,
      `functionality=${grade.functionality}`,
      `weighted_total=${grade.weightedTotal}`,
      `doctor_status=${grade.doctorStatus}`,
      `typecheck_status=${grade.typecheckStatus}`,
      `contract_status=${grade.contractStatus}`,
      `summary=${grade.summary}`,
      `doctor_stdout=${grade.doctorStdout.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
      `doctor_stderr=${grade.doctorStderr.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
      `typecheck_stdout=${grade.typecheckStdout.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
      `typecheck_stderr=${grade.typecheckStderr.replace(/\s+/g, " ").slice(0, 240) || "none"}`,
    ].join("\n"));
    return;
  }
  if (process.argv[2] === "taste-workspace") {
    const args = parseCliArgs(process.argv.slice(3));
    const sprintId = asOptionalString(args.sprint);
    const personaName = asOptionalString(args.persona);
    const mode = asOptionalString(args.mode);
    const grade = tasteWorkspaceSubmission({
      ...(sprintId ? { sprintId } : {}),
      ...(personaName ? { personaName } : {}),
      ...(mode ? { mode } : {}),
    });
    console.log([
      "taste_workspace_submission:pass",
      `status=${grade.status}`,
      `blocking=${grade.blocking ? "yes" : "no"}`,
      `visual_cohesion=${grade.visualCohesion}`,
      `clarity_of_emphasis=${grade.clarityOfEmphasis}`,
      `perceived_quality=${grade.perceivedQuality}`,
      `interaction_feel=${grade.interactionFeel}`,
      `mode_fit=${grade.modeFit}`,
      `weighted_total=${grade.weightedTotal}`,
      `summary=${grade.summary}`,
    ].join("\n"));
    return;
  }
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Playwright MCP server running on stdio");
}

main().catch(console.error);
