const fs = require("node:fs/promises");
const path = require("node:path");
const os = require("node:os");
const ts = require("../ai-code-reviewer-backend/node_modules/typescript");
const {
  deterministicReview,
} = require("../ai-code-reviewer-backend/dist/services/deterministic.reviewer");
const { loadFixtures } = require("../ai-code-reviewer-backend/dist/eval/load");
const {
  scoreFixture,
  aggregateScores,
} = require("../ai-code-reviewer-backend/dist/eval/score");

const samples = {
  "04": ["Loop boundary", (s) => s.replace("<=", "<")],
  "01": [
    "Missing profile",
    (s) =>
      s.replace(
        "user.name.toUpperCase(); // MAYBE_NULL",
        "user?.name?.toUpperCase() ?? 'Unknown';",
      ),
  ],
  "07": ["Loose equality", (s) => s.replace(" == ", " === ")],
  "09": [
    "Debug output",
    (s) =>
      s
        .replace("var label", "const label")
        .replace("  console.log(label);\n", ""),
  ],
  10: [
    "Feature flag",
    (s) => s.replace("var enabled", "const enabled").replace(" == ", " === "),
  ],
  14: [
    "Loop counter",
    (s) =>
      s
        .replace("var n = 0;\n", "")
        .replace("  for", "  let n = 0;\n  for")
        .replace("<=", "<"),
  ],
};
async function review(root) {
  const { findings, toolCalls } = await deterministicReview(root);
  if (toolCalls.some((t) => !t.ok)) throw Error("Tool failed");
  return { findings, tools: toolCalls.map((t) => t.name) };
}
async function build() {
  const out = path.join(__dirname, "dist");
  const cases = [],
    scores = [];
  for (const fixture of await loadFixtures(path.resolve("fixtures/eval"))) {
    const before = await review(fixture.inputDir);
    scores.push(scoreFixture(fixture, before.findings));
    const sample = samples[fixture.id.slice(0, 2)];
    if (!sample) continue;
    const [name, fix] = sample;
    const [file] = await fs.readdir(fixture.inputDir);
    const source = await fs.readFile(path.join(fixture.inputDir, file), "utf8");
    const patched = fix(source);
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "cb-replay-"));
    try {
      await fs.writeFile(path.join(tmp, file), patched);
      const after = await review(tmp);
      if (
        !before.findings.length ||
        after.findings.length ||
        patched === source
      )
        throw Error(name);
      cases.push({
        name,
        file,
        id: fixture.id,
        labels: fixture.labels,
        versions: [
          { source, ...before },
          { source: patched, ...after },
        ],
      });
    } finally {
      await fs.rm(tmp, { recursive: true, force: true });
    }
  }
  if (cases.length !== Object.keys(samples).length)
    throw Error("Missing examples");
  await fs.mkdir(out, { recursive: true });
  for (const file of ["index.html", "app.js", "style.css", "lab.js", "lab.css", "traces.js"])
    await fs.copyFile(path.join(__dirname, file), path.join(out, file));
  const scorer = await fs.readFile(
    "ai-code-reviewer-backend/src/eval/score.ts",
    "utf8",
  );
  const code = ts.transpileModule(scorer, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  await fs.writeFile(path.join(out, "score.js"), code);
  await fs.writeFile(
    path.join(out, "data.js"),
    "export default " + JSON.stringify({ cases, scores }),
  );
  console.log(
    cases.length,
    "patch comparisons;",
    scores.length,
    "fixtures",
    aggregateScores(scores),
  );
}
build().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
