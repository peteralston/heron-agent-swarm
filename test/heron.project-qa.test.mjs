import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  likelyPathsFromDiagnostics,
  createProjectQaFollowUpTask,
  workspaceFunctionHealthyForProject,
  criticBlockedOnlyByProjectInfrastructure,
} from "../.heron/tools/heron.js";

const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

test("likelyPathsFromDiagnostics extracts likely repo file paths", () => {
  const paths = likelyPathsFromDiagnostics(
    "Type error in tui/index.tsx:32:17 and .heron/tools/heron.js:600",
    "See playwright_mcp_server/index.ts:1540 and src/ignore.txt"
  );

  assert.deepEqual(paths.slice(0, 3), [
    "tui/index.tsx",
    ".heron/tools/heron.js",
    "playwright_mcp_server/index.ts",
  ]);
});

test("createProjectQaFollowUpTask writes a remediation packet with function-first checks", () => {
  const projectSlug = "unit-qa-project";
  const packetSlug = `${projectSlug}--integration-qa-followup`;
  const packetPath = path.join(repoRoot, ".heron", "tasks", "packets", "generated", `${packetSlug}.json`);

  try {
    const created = createProjectQaFollowUpTask(
      projectSlug,
      {
        title: "Unit QA Project",
        tasks: [
          { slug: "first-task", title: "First task" },
          { slug: "second-task", title: "Second task" },
        ],
      },
      {
        workspace: {
          summary: "Doctor failed because tui/index.tsx still violates width invariants",
          doctorStdout: "warn\tfile\ttui/index.tsx",
          doctorStderr: "",
          typecheckStdout: "error in .heron/tools/heron.js",
          typecheckStderr: "",
        },
        critic: {
          summary: "Project still feels disconnected even though major tasks landed",
        },
      }
    );

    assert.equal(created.slug, packetSlug);
    assert.equal(created.packetPath, packetPath);
    assert.ok(fs.existsSync(packetPath));

    const packet = JSON.parse(fs.readFileSync(packetPath, "utf8"));
    assert.equal(packet.title, "Resolve integration QA findings for Unit QA Project");
    assert.equal(packet.feature, "Integration QA");
    assert.equal(packet.target_file, "tui/index.tsx");
    assert.ok(packet.acceptance_checks.includes("Project workspace health passes doctor."));
    assert.ok(packet.acceptance_checks.includes("Critic no longer marks the assembled project as blocking."));
    assert.deepEqual(packet.verification_commands, ["npm run heron:doctor", "npm run heron:typecheck"]);
  } finally {
    fs.rmSync(packetPath, { force: true });
  }
});

test("workspaceFunctionHealthyForProject ignores benign project doctor role warnings", () => {
  assert.equal(workspaceFunctionHealthyForProject({
    typecheckStatus: "pass",
    doctorStdout: [
      "Heron doctor: warnings",
      "warn\tsage-model\tgemma-4-moe-local",
    ].join("\n"),
  }), true);

  assert.equal(workspaceFunctionHealthyForProject({
    typecheckStatus: "pass",
    doctorStdout: [
      "Heron doctor: warnings",
      "warn\tpersona:The Empath\tmissing .heron/personas/empathetic.md",
    ].join("\n"),
  }), false);
});

test("criticBlockedOnlyByProjectInfrastructure ignores critic blocks caused only by contract/doctor project-scope noise", () => {
  const workspace = {
    typecheckStatus: "pass",
    doctorStdout: "warn\tsage-model\tgemma-4-moe-local",
  };
  assert.equal(criticBlockedOnlyByProjectInfrastructure({
    summary: "Project for gemma-pl-core-ten needs another Critic polish pass mode=afterpolish doctor=fail typecheck=pass contract=missing",
  }, workspace), true);

  assert.equal(criticBlockedOnlyByProjectInfrastructure({
    summary: "Project still has broken flows typecheck=fail and regression risk",
  }, workspace), false);
});
