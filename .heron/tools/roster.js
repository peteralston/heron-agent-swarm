#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const personaDir = path.join(rootDir, "personas");
const configPath = path.join(rootDir, "heron-config.yaml");
const swarmConfigPath = path.join(rootDir, "heron-swarm-config.yaml");
const templatePath = path.join(personaDir, "_persona-template.md");

function usage() {
  console.log(`Heron roster tool

Usage:
  node .heron/tools/roster.js list
  node .heron/tools/roster.js start "The Formalist"
  node .heron/tools/roster.js bench "The Maverick"
  node .heron/tools/roster.js create "The Analyst" analyst "#8fd3ff" starter "evidence gathering and synthesis"
`);
}

function readFile(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function writeFile(filePath, content) {
  fs.writeFileSync(filePath, content, "utf8");
}

function parseRosterEntriesFromHeronConfig(content) {
  const lines = content.split("\n");
  const entries = [];
  let inSwarm = false;
  let current = null;

  for (const line of lines) {
    if (!inSwarm) {
      if (line.trim() === "swarm:") {
        inSwarm = true;
      }
      continue;
    }

    if (/^[^ ]/.test(line) && line.trim() !== "swarm:") {
      break;
    }

    const trimmed = line.trim();
    if (trimmed.startsWith("- name: ")) {
      if (current) {
        entries.push(current);
      }
      current = { name: trimmed.slice(8), rosterStatus: "starter" };
      continue;
    }

    if (!current) {
      continue;
    }

    if (trimmed.startsWith("focus: ")) {
      current.focus = trimmed.slice(7);
    }

    if (trimmed.startsWith("path: ")) {
      current.path = trimmed.slice(6);
    }

    if (trimmed.startsWith("color: ")) {
      current.color = trimmed.slice(7).replaceAll('"', "");
    }

    if (trimmed.startsWith("roster_status: ")) {
      current.rosterStatus = trimmed.slice(15);
    }
  }

  if (current) {
    entries.push(current);
  }

  return entries;
}

function updateRosterStatus(content, targetName, nextStatus, fieldName) {
  const lines = content.split("\n");
  let currentName = null;
  let updated = false;

  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();

    if (trimmed.startsWith("- name: ")) {
      currentName = trimmed.slice(8);
      continue;
    }

    if (trimmed.startsWith("- agent: ")) {
      currentName = trimmed.slice(9);
      continue;
    }

    if (currentName === targetName && trimmed.startsWith(`${fieldName}: `)) {
      const indent = lines[index].match(/^\s*/)?.[0] ?? "";
      lines[index] = `${indent}${fieldName}: ${nextStatus}`;
      updated = true;
      currentName = null;
    }
  }

  if (!updated) {
    throw new Error(`Could not find ${fieldName} for "${targetName}"`);
  }

  return lines.join("\n");
}

function appendHeronPersona(content, entry) {
  const block = [
    `  - name: ${entry.name}`,
    `    path: .heron/personas/${entry.slug}.md`,
    `    color: "${entry.color}"`,
    `    focus: ${entry.focus}`,
    `    roster_status: ${entry.rosterStatus}`,
  ].join("\n");

  return content.endsWith("\n") ? `${content}${block}\n` : `${content}\n${block}\n`;
}

function appendSwarmPersona(content, entry) {
  const block = [
    `  - agent: ${entry.name}`,
    `    focus: ${entry.focus}`,
    `    roster_status: ${entry.rosterStatus}`,
  ].join("\n");

  const marker = "\nthe_sage:\n";
  const markerIndex = content.indexOf(marker);
  if (markerIndex === -1) {
    throw new Error("Could not locate swarm_personalities block in heron-swarm-config.yaml");
  }

  return `${content.slice(0, markerIndex)}${block}\n${content.slice(markerIndex + 1)}`;
}

function createPersonaFile(name, slug) {
  const template = readFile(templatePath)
    .replace("The New Persona", name)
    .replace("One sentence that defines how this bot approaches software work.", `${name} approaches software work with a distinct, specialized lens.`)
    .replace("- Rule 1", "- Replace this rule with a concrete operating constraint.")
    .replace("- Outcome 1", "- Replace this outcome with a measurable sign of strong work.");

  const targetPath = path.join(personaDir, `${slug}.md`);
  if (fs.existsSync(targetPath)) {
    throw new Error(`Persona file already exists: ${targetPath}`);
  }

  writeFile(targetPath, template);
}

function listRoster() {
  const entries = parseRosterEntriesFromHeronConfig(readFile(configPath));
  for (const entry of entries) {
    console.log(`${entry.rosterStatus}\t${entry.name}\t${entry.focus ?? ""}`);
  }
}

function setRosterStatus(targetName, nextStatus) {
  const nextHeron = updateRosterStatus(readFile(configPath), targetName, nextStatus, "roster_status");
  const nextSwarm = updateRosterStatus(readFile(swarmConfigPath), targetName, nextStatus, "roster_status");
  writeFile(configPath, nextHeron);
  writeFile(swarmConfigPath, nextSwarm);
  console.log(`${targetName} -> ${nextStatus}`);
}

function createPersona(name, slug, color, rosterStatus, focus) {
  const heronConfig = readFile(configPath);
  const entries = parseRosterEntriesFromHeronConfig(heronConfig);
  if (entries.some((entry) => entry.name === name)) {
    throw new Error(`Persona already exists in config: ${name}`);
  }

  createPersonaFile(name, slug);

  const entry = { name, slug, color, rosterStatus, focus };
  writeFile(configPath, appendHeronPersona(heronConfig, entry));
  writeFile(swarmConfigPath, appendSwarmPersona(readFile(swarmConfigPath), entry));
  console.log(`Created persona ${name} at .heron/personas/${slug}.md`);
}

const [, , command, ...args] = process.argv;

try {
  switch (command) {
    case "list":
      listRoster();
      break;
    case "start":
      setRosterStatus(args.join(" "), "starter");
      break;
    case "bench":
      setRosterStatus(args.join(" "), "bench");
      break;
    case "create": {
      const [name, slug, color, rosterStatus, ...focusParts] = args;
      const focus = focusParts.join(" ");
      if (!name || !slug || !color || !rosterStatus || !focus) {
        usage();
        process.exitCode = 1;
        break;
      }
      if (rosterStatus !== "starter" && rosterStatus !== "bench") {
        throw new Error(`Invalid roster status: ${rosterStatus}`);
      }
      createPersona(name, slug, color, rosterStatus, focus);
      break;
    }
    default:
      usage();
      process.exitCode = command ? 1 : 0;
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
  process.exitCode = 1;
}
