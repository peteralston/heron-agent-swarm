import React, { useEffect, useState } from "react";
import { Box, Newline, render, Text } from "ink";
import { loadRuntimeSnapshot, type AgentStatus } from "./heronData.js";

const statusCycle: AgentStatus[] = [
  "planning",
  "coding",
  "self-check",
  "awaiting_sage",
  "polish",
];

function nextStatus(index: number, tick: number): AgentStatus {
  return statusCycle[(index + tick) % statusCycle.length] ?? "planning";
}

function statusColor(status: AgentStatus): "white" | "yellow" | "green" | "cyan" | "magenta" {
  switch (status) {
    case "planning":
      return "white";
    case "coding":
      return "yellow";
    case "self-check":
      return "green";
    case "awaiting_sage":
      return "cyan";
    case "polish":
      return "magenta";
    default:
      return "white";
  }
}

function phaseProgress(tick: number): string {
  const filled = (tick % 6) + 1;
  return `${"#".repeat(filled)}${".".repeat(6 - filled)}`;
}

function reviewColor(status: string): "green" | "yellow" | "red" | "cyan" | "white" {
  const normalized = status.toLowerCase();
  if (normalized.includes("pass") || normalized.includes("approved")) return "green";
  if (normalized.includes("running") || normalized.includes("review")) return "cyan";
  if (normalized.includes("fail") || normalized.includes("rejected") || normalized.includes("blocking")) return "red";
  if (normalized.includes("queued") || normalized.includes("advisory")) return "yellow";
  return "white";
}

function policyColor(policy: string): "red" | "yellow" | "white" {
  const normalized = policy.toLowerCase();
  if (normalized.includes("blocking")) return "red";
  if (normalized.includes("advisory")) return "yellow";
  return "white";
}

const App = () => {
  const [tick, setTick] = useState(0);
  const [runtime, setRuntime] = useState(() => loadRuntimeSnapshot());
  const starters = runtime.agents.filter((agent) => agent.rosterStatus === "starter");

  useEffect(() => {
    const timer = setInterval(() => {
      setTick((current) => current + 1);
    }, 1200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const refresh = setInterval(() => {
      setRuntime(loadRuntimeSnapshot());
    }, 1500);
    return () => clearInterval(refresh);
  }, []);

  const winningAgent = starters
    .map((agent, index) => ({
      ...agent,
      liveScore: agent.score + ((tick + index) % 3) * 0.1,
      liveStatus: nextStatus(index, tick),
    }))
    .sort((left, right) => right.liveScore - left.liveScore)[0];
  const currentWinner = runtime.latestRunWinner || runtime.winningCandidate;

  return (
    <Box flexDirection="column" padding={1} borderStyle="round" borderColor="cyan">
      <Text color="green" bold>
        Heron Agent Swarm TUI
      </Text>
      <Text color="white">
        Heron online. Seven-bot core swarm, Sage review, and Critic review are live.
      </Text>
      <Newline />

      <Box>
        <Box flexDirection="column" width={42} marginRight={2}>
          <Text color="yellowBright">Sprint</Text>
          <Text>ID: {runtime.activeSprintSlug}</Text>
          <Text>Mode: {runtime.sessionMode}</Text>
          <Text>Title: {runtime.activeSprintTitle}</Text>
          <Text>Contract: {runtime.contractStatus}</Text>
          <Text>Lead personas: {runtime.leadPersonas}</Text>
          <Text>Support personas: {runtime.supportPersonas}</Text>
          <Text>Core roster: {runtime.activeStarters}</Text>
          <Text>Checks: {runtime.checksSummary}</Text>
          <Text>Budget: {runtime.sprintBudget}</Text>
          <Text>Context target: {runtime.contextTarget} tokens</Text>
          <Text>Context policy: {runtime.contextPolicy}</Text>
          <Text>Models: {runtime.roleModelSummary}</Text>
        </Box>

        <Box flexDirection="column" width={42} marginRight={2}>
          <Text color="yellowBright">Latest Run</Text>
          <Text>
            Status: <Text color={reviewColor(runtime.latestRunStatus)}>{runtime.latestRunStatus}</Text>
          </Text>
          <Text>
            Winner: <Text color="greenBright">{runtime.latestRunWinner}</Text>
          </Text>
          <Text>
            Winner weighted: <Text color="greenBright">{runtime.latestRunWeighted}</Text>
          </Text>
          <Text>
            Phase: <Text color="yellow">{runtime.sprintPhase.label}</Text>
          </Text>
          <Text>Rounds: {runtime.latestRunRounds}</Text>
          <Text>{runtime.sprintPhase.subtitle}</Text>
          <Text>
            Sage: <Text color={reviewColor(runtime.sprintPhase.sageStatus)}>{runtime.sprintPhase.sageStatus}</Text>
          </Text>
          <Text>
            Critic: <Text color={reviewColor(runtime.sprintPhase.criticStatus)}>{runtime.sprintPhase.criticStatus}</Text>
          </Text>
          <Text>
            Critic policy: <Text color={policyColor(runtime.latestRunPolicy)}>{runtime.latestRunPolicy}</Text>
          </Text>
          <Text>
            Progress: <Text color="cyan">{phaseProgress(tick)}</Text>
          </Text>
          <Text>Log: {runtime.latestRunLog}</Text>
          <Text>Reasoning: {runtime.reasoningSummary}</Text>
          <Text>Concurrency: {runtime.concurrencySummary}</Text>
        </Box>

        <Box flexDirection="column" width={46}>
          <Text color="yellowBright">Run Context</Text>
          <Text>Recorded winner: {runtime.winningCandidate}</Text>
          <Text>
            Current lead: <Text color={winningAgent?.accent ?? "white"}>{winningAgent?.name ?? "Pending"}</Text>
          </Text>
          <Text>Role context: {runtime.contextSummary}</Text>
          <Text>Inherited from: {runtime.inheritedFrom || "none"}</Text>
          <Text>Retrospective: {runtime.retrospectiveStatus}</Text>
          <Newline />
          <Text color="yellowBright">Latest Happenings</Text>
          {runtime.latestEvents.map((event) => (
            <Text key={event}>{`- ${event}`}</Text>
          ))}
        </Box>
      </Box>

      <Newline />
      <Box>
        <Box flexDirection="column" width={46} marginRight={2}>
          <Text color="yellowBright">Interview</Text>
          {runtime.interviewPrompts.map((prompt) => (
            <Text key={prompt}>{`- ${prompt}`}</Text>
          ))}
          <Newline />
          <Text color="yellowBright">Memory Recall</Text>
          {runtime.memoryHighlights.map((item) => (
            <Text key={item}>{`- ${item}`}</Text>
          ))}
        </Box>

        <Box flexDirection="column" width={42}>
          <Text color="yellowBright">Review Lanes</Text>
          <Text>Sage: contract compliance, functionality, regressions</Text>
          <Text>Critic: taste, cohesion, interaction feel, mode-fit</Text>
          <Text>Tools: Playwright MCP, lint, typecheck, screenshots</Text>
          <Text>Objective gate: Sage determines contract pass/fail</Text>
          <Text>Experience gate: Critic determines taste and mode-fit</Text>
          <Text>Run state: latest_run is primary, notes are durable context</Text>
        </Box>
      </Box>

      <Newline />
      <Text color="yellowBright">Core Roster</Text>
      <Box flexDirection="row" flexWrap="wrap">
        {starters.map((agent, index) => {
          const status = nextStatus(index, tick);
          const score = (agent.score + ((tick + index) % 3) * 0.1).toFixed(1);
          const roleTag = agent.isLead ? "LEAD" : agent.isSupport ? "SUPPORT" : "CORE";
          const roleColor = agent.isLead ? "yellow" : agent.isSupport ? "cyan" : "white";
          const isWinner = agent.name === currentWinner;
          return (
            <Box
              key={agent.name}
              flexDirection="column"
              width={36}
              marginRight={2}
              marginBottom={1}
              paddingLeft={1}
              borderStyle="round"
              borderColor={isWinner ? "green" : agent.accent}
            >
              <Text color={isWinner ? "greenBright" : agent.accent}>
                {agent.name}{isWinner ? " [WINNER]" : ""}
              </Text>
              <Text color={roleColor}>{roleTag}</Text>
              <Text>{agent.philosophy}</Text>
              <Text>Focus: {agent.focus}</Text>
              <Text>
                Status: <Text color={statusColor(status)}>{status}</Text>
              </Text>
              <Text>Score: {score}</Text>
              <Text>Context: {agent.tokens.toLocaleString()} tok</Text>
            </Box>
          );
        })}
      </Box>

      <Newline />
      <Text color="yellowBright">Activity</Text>
      <Text>[Heron] Contract, mode, and sprint artifacts loaded from live .heron state.</Text>
      <Text>[Swarm] Core philosophy roster, lead/support assignments, and run rhythm are mirrored from the active sprint file.</Text>
      <Text>[Sage] Objective contract review status is sourced from the sprint's structured judge state and checks.</Text>
      <Text>[Critic] Taste and experience review state is sourced from the sprint's structured reviewer state.</Text>
      <Text>[Memory] Lessons and retrospective chain state are loaded from the local markdown store.</Text>
    </Box>
  );
};

render(<App />);
