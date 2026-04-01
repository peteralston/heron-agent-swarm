import React, { useEffect, useState } from "react";
import { Box, render, Text } from "ink";
import { loadRuntimeSnapshot, type AgentCard, type AgentStatus, type ProjectMapNode } from "./heronData.js";

function reviewColor(status: string): "green" | "yellow" | "red" | "cyan" | "white" {
  const normalized = status.toLowerCase();
  if (normalized.includes("pass") || normalized.includes("approved") || normalized.includes("completed")) return "green";
  if (normalized.includes("running") || normalized.includes("review")) return "cyan";
  if (normalized.includes("stale")) return "red";
  if (normalized.includes("fail") || normalized.includes("rejected") || normalized.includes("blocking")) return "red";
  if (normalized.includes("queued") || normalized.includes("advisory") || normalized.includes("waiting")) return "yellow";
  return "white";
}

function statusColor(status: AgentStatus): "green" | "yellow" | "cyan" | "magenta" | "white" {
  switch (status) {
    case "winner":
      return "green";
    case "leading_mvp":
      return "yellow";
    case "supporting_mvp":
      return "yellow";
    case "polish_ready":
      return "yellow";
    case "awaiting_sage":
      return "yellow";
    default:
      return "white";
  }
}

function statusLabel(status: AgentStatus): string {
  switch (status) {
    case "leading_mvp":
      return "leading MVP";
    case "supporting_mvp":
      return "supporting MVP";
    case "polish_ready":
      return "polish ready";
    case "awaiting_sage":
      return "awaiting Sage";
    case "winner":
      return "winner";
    default:
      return "ready";
  }
}

function truncate(text: string, width: number): string {
  return text.length > width ? `${text.slice(0, width - 3)}...` : text;
}

function wrapText(text: string, width: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= width) {
      current = candidate;
      continue;
    }
    if (current) {
      lines.push(current);
      if (lines.length === maxLines) {
        return lines.map((line, index) => index === maxLines - 1 ? truncate(line, width) : line);
      }
      current = word.length > width ? truncate(word, width) : word;
    } else {
      lines.push(truncate(word, width));
      if (lines.length === maxLines) {
        return lines;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length > maxLines) {
    return lines.slice(0, maxLines);
  }
  if (words.join(" ").length > lines.join(" ").length && lines.length > 0) {
    lines[lines.length - 1] = truncate(lines[lines.length - 1] || "", width);
  }
  return lines;
}

function roleTag(agent: AgentCard): string {
  if (agent.isLead) return "LEAD";
  if (agent.isSupport) return "SUPPORT";
  return "CORE";
}

function AgentCardView({ agent, isWinner }: { agent: AgentCard; isWinner: boolean }) {
  return (
    <Box
      flexDirection="column"
      width={34}
      marginRight={1}
      paddingLeft={1}
      borderStyle="round"
      borderColor={agent.accent}
    >
      <Box>
        <Text color={agent.accent}>{truncate(agent.name, 28)}</Text>
        {isWinner ? <Text color="greenBright"> *</Text> : null}
      </Box>
      <Text>{truncate(`${agent.benchmarkFit || "unknown"} - ${agent.liveState}`, 31)}</Text>
      <Text color={statusColor(agent.status)}>{truncate(statusLabel(agent.status), 31)}</Text>
      <Text>{truncate(`round HS ${agent.roundScore} | latest ${agent.latestScore}`, 31)}</Text>
      <Text>{truncate(`attempts ${agent.attempts} | wins ${agent.wins} | passes ${agent.passes}`, 31)}</Text>
      <Text>{truncate(agent.focus, 31)}</Text>
    </Box>
  );
}

function numericScore(value: string): number {
  const parsed = Number.parseFloat(String(value || "").trim());
  return Number.isFinite(parsed) ? parsed : -1;
}

function SlotHeader({ label }: { label: string }) {
  return (
    <Box width={35} justifyContent="center" marginRight={1}>
      <Text color="gray">{label}</Text>
    </Box>
  );
}

function ProjectMapNodeView({ node }: { node: ProjectMapNode }) {
  const indent = Math.min(node.depth * 4, 12);
  const connector = node.depth > 0 ? "└─" : "•";
  const availableWidth = Math.max(18, 58 - indent);
  const titleLines = wrapText(node.title, availableWidth, 2);
  const titleColor = node.isCurrent ? "#ff9e64" : node.status === "completed" ? "green" : node.status === "issue" ? "red" : "white";
  return (
    <Box marginLeft={indent} flexDirection="column">
      <Box>
        <Text color={node.accent}>
          {connector} {String(node.order).padStart(2, "0")}
        </Text>
        <Text color={titleColor}> {titleLines[0] || ""}</Text>
      </Box>
      {titleLines.slice(1).map((line, index) => (
        <Box key={`${node.slug}-line-${index}`} marginLeft={5}>
          <Text color={titleColor}>{line}</Text>
        </Box>
      ))}
      {node.status === "completed" && node.winner ? (
        <Box marginLeft={5}>
          <Text color={node.winnerAccent}>{truncate(node.winner.replace(/^The\s+/, ""), 18)}</Text>
          <Text>{` ${node.score || "--"}`}</Text>
        </Box>
      ) : null}
    </Box>
  );
}

function ProjectMapView({ projectTitle, nodes, activitySpinner, activityLegend }: { projectTitle: string; nodes: ProjectMapNode[]; activitySpinner: string; activityLegend: string }) {
  const current = nodes.find((node) => node.isCurrent) || nodes.find((node) => node.status === "todo") || nodes[nodes.length - 1];
  const doneCount = nodes.filter((node) => node.status === "completed").length;
  const issueCount = nodes.filter((node) => node.status === "issue").length;
  return (
    <Box flexDirection="column" width={73} marginLeft={1} borderStyle="round" borderColor="gray" paddingLeft={1}>
      <Text color="yellowBright">Project Map</Text>
      <Box>
        <Text color="white">{activitySpinner}</Text>
        <Text> </Text>
        <Text>{truncate(projectTitle, 67)}</Text>
      </Box>
      <Text color="gray">{truncate(activityLegend, 69)}</Text>
      {current ? (
        <Box flexDirection="column" marginTop={1}>
          <Text color="#ff9e64">{truncate(`${String(current.order).padStart(2, "0")} ${current.title}`, 69)}</Text>
          <Text>{truncate(`${current.module || "TASK"} | ${current.complexity || "medium"} | ${current.status}`, 69)}</Text>
          {wrapText(current.goal || "Awaiting task assignment.", 69, 3).map((line, index) => (
            <Text key={`goal-${index}`}>{line}</Text>
          ))}
        </Box>
      ) : null}
      <Text>{truncate(`done ${doneCount}/${nodes.length} | issues ${issueCount}`, 69)}</Text>
      <Box flexDirection="column" marginTop={1}>
        {nodes.map((node) => (
          <ProjectMapNodeView key={node.slug || String(node.order)} node={node} />
        ))}
      </Box>
    </Box>
  );
}

const App = () => {
  const [runtime, setRuntime] = useState(() => loadRuntimeSnapshot());
  const starters = runtime.agents.filter((agent) => agent.rosterStatus === "starter");
  const currentWinner = runtime.latestRunStatus === "completed" ? runtime.latestRunWinner : "";
  const isPresent = (agent: AgentCard | undefined): agent is AgentCard => Boolean(agent);
  const leads = starters.filter((agent) => agent.isLead);
  const alternates = starters.filter((agent) => !agent.isLead && agent.isSupport);
  const bench = starters.filter((agent) => !agent.isLead && !agent.isSupport);
  const firstRow = [leads[0], alternates[0], alternates[1]].filter(isPresent);
  const secondRow = [bench[0], bench[1], bench[2]].filter(isPresent);
  const activeSprintAgents = [leads[0], alternates[0], alternates[1]]
    .filter(isPresent)
    .sort((left, right) => {
      const leftLatest = numericScore(left.latestScore);
      const rightLatest = numericScore(right.latestScore);
      if (leftLatest !== rightLatest) {
        return rightLatest - leftLatest;
      }
      const leftRound = numericScore(left.roundScore);
      const rightRound = numericScore(right.roundScore);
      if (leftRound !== rightRound) {
        return rightRound - leftRound;
      }
      return left.name.localeCompare(right.name);
    });
  const inLead = activeSprintAgents.find((agent) => numericScore(agent.latestScore) >= 0);
  const lastRoundLeader = activeSprintAgents.find((agent) => numericScore(agent.roundScore) >= 0);

  useEffect(() => {
    const refresh = setInterval(() => {
      setRuntime(loadRuntimeSnapshot());
    }, 250);
    return () => clearInterval(refresh);
  }, []);

  return (
    <Box flexDirection="column" borderStyle="round" borderColor="cyan">
      <Text color="green" bold>
        Heron Bot Swarm TUI
      </Text>

      <Box>
        <Box flexDirection="column" width={105}>
          <Box>
            <Box flexDirection="column" width={38} marginRight={2} borderStyle="round" borderColor="gray" paddingLeft={1}>
              <Text color="yellowBright">Sprint</Text>
              <Box>
                <Text>In the Lead: </Text>
                <Text color={inLead?.accent || "white"}>
                  {truncate((inLead?.name || "--").replace(/^The\s+/, ""), 20)}
                </Text>
                <Text>{` ${inLead?.latestScore || "--"}`}</Text>
              </Box>
              <Box>
                <Text>Last Round: </Text>
                <Text color={lastRoundLeader?.accent || "white"}>
                  {truncate((lastRoundLeader?.name || "--").replace(/^The\s+/, ""), 18)}
                </Text>
                <Text>{` ${lastRoundLeader?.roundScore || "--"}`}</Text>
              </Box>
            {activeSprintAgents.map((agent) => (
              <Box key={`sprint-${agent.name}`}>
                <Text color={agent.accent}>{truncate(agent.shortName, 14)}</Text>
                <Text>{` ${truncate(agent.liveState, 20)}`}</Text>
              </Box>
            ))}
            <Text color="white">{`Task time: ${runtime.taskTimeElapsedLabel}`}</Text>
            <Text color="white">{`Project time: ${runtime.projectTimeElapsedLabel}`}</Text>
          </Box>

            <Box flexDirection="column" width={36} borderStyle="round" borderColor="gray" paddingLeft={1}>
              <Text color="yellowBright">{`Task Sprint Budgets`}</Text>
              <Text color="white">{`Size: ${runtime.taskComplexityLabel.replace(/ Task$/, "")}`}</Text>
              <Text>{runtime.mvpTimerLabel}</Text>
              <Text color="cyan">{runtime.mvpTimerBar}</Text>
              <Text>{runtime.polishTimerLabel}</Text>
              <Text color="magenta">{runtime.polishTimerBar}</Text>
              <Text color="white">{`Round Length: ${runtime.roundTimeLimitText}`}</Text>
              <Text>{runtime.roundTimerLabel}</Text>
              <Text color="yellow">{runtime.roundTimerBar}</Text>
            </Box>
          </Box>

          <Box flexDirection="column" marginTop={1} width={105} borderStyle="round" borderColor="gray" paddingLeft={1}>
            <Box>
              <Text color="yellowBright">{runtime.statusLabel}</Text>
              <Box marginLeft={1}>
                <Text color="white">{runtime.activitySpinner}</Text>
              </Box>
            </Box>
            <Text color="white">{truncate(runtime.statusLines[0] || "", 101)}</Text>
            <Text color="white">{truncate(runtime.statusLines[1] || "", 101)}</Text>
            <Text>{truncate(`checks ${runtime.checksSummary}`, 101)}</Text>
          </Box>

          <Box marginTop={1}>
            <SlotHeader label="LEAD" />
            <SlotHeader label="ALTERNATE" />
            <SlotHeader label="ALTERNATE" />
          </Box>
          <Box>
            {firstRow.map((agent) => (
              <AgentCardView key={agent.name} agent={agent} isWinner={agent.name === currentWinner} />
            ))}
          </Box>
          <Box marginTop={1}>
            <SlotHeader label="BENCH" />
            <SlotHeader label="BENCH" />
            <SlotHeader label="BENCH" />
          </Box>
          <Box>
            {secondRow.map((agent) => (
              <AgentCardView key={agent.name} agent={agent} isWinner={agent.name === currentWinner} />
            ))}
          </Box>
        </Box>

        <ProjectMapView
          projectTitle={runtime.projectTitle}
          nodes={runtime.projectMap}
          activitySpinner={runtime.activitySpinner}
          activityLegend={runtime.activityLegend}
        />
      </Box>
    </Box>
  );
};

render(<App />);
