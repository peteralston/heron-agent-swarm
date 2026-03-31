#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

const rootDir = path.resolve(__dirname, "..", "..");
const modelsConfigPath = path.join(rootDir, ".heron", "models.yaml");
const reportsDir = path.join(rootDir, ".heron", "benchmarks", "reports");

function parseArgs(argv) {
  const options = {
    alias: "qwen-bot-local",
    concurrency: [1, 2, 4, 8],
    requestsPerLevel: 8,
    maxTokens: 24,
    prompt: "Return exactly the text: endpoint-ok",
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--alias") options.alias = argv[++index];
    else if (arg === "--concurrency") options.concurrency = String(argv[++index] || "").split(",").map((v) => Number.parseInt(v, 10)).filter(Number.isFinite);
    else if (arg === "--requests") options.requestsPerLevel = Number.parseInt(argv[++index], 10) || options.requestsPerLevel;
    else if (arg === "--max-tokens") options.maxTokens = Number.parseInt(argv[++index], 10) || options.maxTokens;
    else if (arg === "--prompt") options.prompt = String(argv[++index] || options.prompt);
    else if (arg === "--help") options.help = true;
  }
  return options;
}

function printHelp() {
  console.log("Usage:");
  console.log("  node .heron/tools/endpoint-benchmark.cjs [--alias qwen-bot-local] [--concurrency 1,2,4,8] [--requests 8]");
}

function readFile(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

function writeFile(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function parseModelsConfig(content) {
  const lines = content.split("\n");
  const models = [];
  let inModels = false;
  let current = null;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!inModels) {
      if (trimmed === "models:") inModels = true;
      continue;
    }
    if (/^[^ ]/.test(line) && trimmed !== "models:") break;
    if (trimmed.startsWith("- alias: ")) {
      if (current) models.push(current);
      current = { alias: trimmed.slice(9) };
      continue;
    }
    if (!current) continue;
    if (trimmed.startsWith("provider: ")) current.provider = trimmed.slice(10);
    if (trimmed.startsWith("model: ")) current.model = trimmed.slice(7);
    if (trimmed.startsWith("location: ")) current.location = trimmed.slice(10);
  }
  if (current) models.push(current);
  return models;
}

function modelByAlias(alias) {
  const entry = parseModelsConfig(readFile(modelsConfigPath)).find((item) => item.alias === alias);
  if (!entry) throw new Error(`Unknown model alias: ${alias}`);
  return entry;
}

async function singleRequest(model, prompt, maxTokens) {
  const started = Date.now();
  try {
    const body = {
      model: model.model,
      stream: false,
      max_tokens: maxTokens,
      temperature: 0,
      messages: [{ role: "user", content: prompt }],
    };
    if (/^Qwen\/Qwen3\.5-/i.test(model.model)) {
      body.chat_template_kwargs = { enable_thinking: false };
    }
    const response = await fetch(`${model.location.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const text = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      durationMs: Date.now() - started,
      body: text.slice(0, 500),
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      durationMs: Date.now() - started,
      body: error instanceof Error ? error.message : String(error),
    };
  }
}

function percentile(values, ratio) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * ratio) - 1));
  return sorted[index];
}

async function runLevel(model, prompt, maxTokens, concurrency, requestsPerLevel) {
  const totalRequests = Math.max(concurrency, requestsPerLevel);
  const queued = Array.from({ length: totalRequests }, (_, index) => index);
  const results = [];
  let cursor = 0;
  async function worker() {
    while (cursor < queued.length) {
      const current = cursor;
      cursor += 1;
      if (current >= queued.length) return;
      results.push(await singleRequest(model, prompt, maxTokens));
    }
  }
  const started = Date.now();
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const totalDurationMs = Date.now() - started;
  const latencies = results.map((item) => item.durationMs);
  const successCount = results.filter((item) => item.ok).length;
  return {
    concurrency,
    totalRequests,
    successCount,
    failureCount: totalRequests - successCount,
    successRate: Number(((successCount / Math.max(1, totalRequests)) * 100).toFixed(1)),
    meanLatencyMs: Number((latencies.reduce((sum, value) => sum + value, 0) / Math.max(1, latencies.length)).toFixed(1)),
    p50LatencyMs: percentile(latencies, 0.5),
    p95LatencyMs: percentile(latencies, 0.95),
    wallClockMs: totalDurationMs,
    throughputRps: Number((totalRequests / Math.max(1, totalDurationMs / 1000)).toFixed(2)),
    sampleFailure: results.find((item) => !item.ok)?.body || "",
  };
}

function markdownReport(model, options, levels) {
  const lines = [
    "# Heron Direct Endpoint Concurrency Benchmark",
    "",
    `Generated: ${new Date().toISOString()}`,
    "",
    `- Alias: ${options.alias}`,
    `- Provider: ${model.provider}`,
    `- Model: ${model.model}`,
    `- Endpoint: ${model.location}`,
    `- Requests per level: ${options.requestsPerLevel}`,
    "",
    "| Concurrency | Success Rate | Mean ms | P50 ms | P95 ms | Wall ms | Throughput rps | Failures |",
    "| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...levels.map((level) => `| ${level.concurrency} | ${level.successRate}% | ${level.meanLatencyMs} | ${level.p50LatencyMs} | ${level.p95LatencyMs} | ${level.wallClockMs} | ${level.throughputRps} | ${level.failureCount} |`),
    "",
  ];
  const failures = levels.filter((level) => level.sampleFailure);
  if (failures.length > 0) {
    lines.push("## Sample Failures");
    lines.push("");
    for (const level of failures) {
      lines.push(`- concurrency=${level.concurrency}: ${level.sampleFailure}`);
    }
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }
  const model = modelByAlias(options.alias);
  const levels = [];
  for (const concurrency of options.concurrency) {
    levels.push(await runLevel(model, options.prompt, options.maxTokens, concurrency, options.requestsPerLevel));
  }
  fs.mkdirSync(reportsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const jsonPath = path.join(reportsDir, `endpoint-benchmark-${stamp}.json`);
  const mdPath = path.join(reportsDir, `endpoint-benchmark-${stamp}.md`);
  writeFile(jsonPath, `${JSON.stringify({ options, model, levels }, null, 2)}\n`);
  writeFile(mdPath, markdownReport(model, options, levels));
  console.log(jsonPath);
  console.log(mdPath);
  for (const level of levels) {
    console.log(`concurrency=${level.concurrency}\tsuccess_rate=${level.successRate}%\tp50_ms=${level.p50LatencyMs}\tp95_ms=${level.p95LatencyMs}\tthroughput_rps=${level.throughputRps}\tfailures=${level.failureCount}`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exit(1);
});
