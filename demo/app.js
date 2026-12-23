import data from "./data.js";
import { aggregateScores, scoreFixture } from "./score.js";
const el = (id) => document.getElementById(id);
function add(parent, tag, text, cls = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  parent.append(node);
  return node;
}
const percent = (x) => (100 * x).toFixed(1) + "%";
const cases = data.cases;
for (const c of cases) el("sample").add(new Option(c.name, c.id));
el("sample").selectedIndex = cases.findIndex((c) => c.id.startsWith("14"));
let patched = false;
function render() {
  const sample = cases[el("sample").selectedIndex];
  const view = sample.versions[Number(patched)];
  el("toggle").textContent = patched
    ? "Back to original"
    : "View patch";
  el("file").textContent = sample.file;
  el("version").textContent = patched ? "Unified diff" : "Original";
  el("code").replaceChildren();
  const lines = sample.versions.map(v=>v.source.trimEnd().split("\n"))
  function lineRow(line,n,kind=""){
    const row=add(el("code"),"span","",kind)
    add(row,"i",String(n).padStart(2)+" "+(kind==="added"?"+":kind==="removed"?"−":" "))
    row.append(line)
  }
  if(patched){
    const [a,b]=lines
    // Longest common subsequence for the small bundled examples.
    const lengths=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0))
    for(let i=a.length-1;i>=0;i--) for(let j=b.length-1;j>=0;j--)
      lengths[i][j]=a[i]===b[j]?1+lengths[i+1][j+1]:Math.max(lengths[i+1][j],lengths[i][j+1])
    let i=0,j=0
    while(i<a.length||j<b.length){
      if(a[i]===b[j]){lineRow(a[i++],++j)}
      else if(j===b.length||(i<a.length&&lengths[i+1][j]>=lengths[i][j+1]))lineRow(a[i],++i,"removed")
      else lineRow(b[j],++j,"added")
    }
  }else lines[0].forEach((line,i)=>{
    const hits=view.findings.filter(f=>f.line===i+1)
    lineRow(line,i+1,hits.length?"hit":"")
    for(const f of hits)add(el("code"),"em",f.message,"inline-note")
  })
  el("count").textContent =
    view.findings.length + " FINDING" + (view.findings.length === 1 ? "" : "S");
  const list = el("issues");
  list.replaceChildren();
  if (patched) {
    add(list, "h3", "No remaining findings", "good");
    add(
      list,
      "p",
      "The sandbox rules no longer flag this example. A human still needs to check behavior.",
    );
  }
  for (const f of view.findings) {
    add(list, "h3", f.severity.toUpperCase() + " · Line " + f.line, f.severity);
    add(list, "strong", f.message);
    add(
      list,
      "p",
      {
        no_var: "Use let for a changing counter, or const for a fixed value.",
        no_console: "Remove the debug log before merging.",
        eqeqeq: "Use strict equality to avoid type coercion.",
      }[f.rule] || f.suggestion,
    );
  }
  el("trace").replaceChildren();
  const info = {
    list_files: sample.file,
    grep: "Checked source patterns",
    run_lint: "Checked style rules",
    git_diff: "No standalone Git checkout",
  };
  for (const name of view.tools)
    add(el("trace"), "div", name + "  ·  " + info[name]);
  score();
}
function score() {
  const threshold = el("threshold").value;
  const results = cases.map((c) => {
    const findings = c.versions[0].findings.filter(
      (f) => threshold !== "critical" || f.severity === "critical",
    );
    return scoreFixture(
      c,
      threshold === "all"
        ? findings.map((f) => ({ ...f, severity: "high" }))
        : findings,
    );
  });
  const r = aggregateScores(results);
  el("metrics").replaceChildren();
  for (const [name, value] of [
    ["Precision", r.precision],
    ["Recall", r.recall],
    ["F1", r.f1],
  ]) {
    const cell = add(el("metrics"), "div", name);
    add(
      cell,
      "b",
      name === "Precision" && !r.truePositives && !r.falsePositives
        ? "—"
        : percent(value),
    );
  }
  el("explain").textContent =
    "Re-score the six original examples. A stricter threshold can miss bugs. Counting style notes can add false alarms.";
  el("breakdown").textContent =
    r.truePositives +
    " matched  ·  " +
    r.falsePositives +
    " false alarms  ·  " +
    r.falseNegatives +
    " missed";
}
const full = aggregateScores(data.scores);
el("full").textContent =
  "Default threshold · " +
  full.truePositives +
  " matches · " +
  full.falsePositives +
  " false alarms · " +
  full.falseNegatives +
  " missed · F1 " +
  percent(full.f1);
for (const row of data.scores) {
  const line = add(el("table"), "div", row.id);
  add(
    line,
    "span",
    row.truePositives + " / " + row.labeledMustFix + " matched",
  );
}
el("sample").onchange = () => {
  patched = false;
  render();
};
el("toggle").onclick = () => {
  patched = !patched;
  render();
};
el("threshold").onchange = score;
render();
