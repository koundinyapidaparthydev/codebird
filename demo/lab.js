import runs from "./traces.js";
const get = (id) => document.getElementById(id);
const cases = [
  [
    "Rover · docking test",
    "Python / kinematics",
    "Reversed steering",
    "Swapping wheel speeds reverses the turn. The rover misses the dock by 3.2 meters.",
    "omega = (left - right) / 0.4",
    "omega = (right - left) / 0.4",
    "Tick",
  ],
  [
    "8-bit CPU · die view",
    "Verilog / arithmetic",
    "Dropped carry bit",
    "250 + 10 wraps to 4 in eight bits. Save the ninth bit so the next add-with-carry instruction can use it.",
    "acc <= acc + imm;",
    "{carry, acc} <= acc + imm;",
    "Cycle",
  ],
  [
    "Linear regression",
    "Python / training",
    "Exploding updates",
    "The loss is a mean, but its gradient is summed over four samples. That makes the update four times too large.",
    "w -= 0.105 * gradient",
    "w -= 0.105 * (gradient / len(xs))",
    "Epoch",
  ],
];
let k = 0,
  v = 0,
  t = 0,
  timer;
const slider = get("scrub"),
  tabs = [...document.querySelectorAll("#domains button")];
const green = "#96f2cb",
  red = "#ff977b";
function line(points, color, dash = "") {
  return `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${dash}"/>`;
}
function label(x, y, text, color = "#c7d8e4") {
  return `<text x="${x}" y="${y}" fill="${color}">${text}</text>`;
}
function draw() {
  const trace = runs[k][v],
    [a, b, h] = trace[t],
    color = v ? green : red;
  let scene =
    '<defs><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#344756"/></pattern></defs><rect width="600" height="360" fill="url(#grid)"/>';
  let reading;
  if (k === 0) {
    const xy = ([x, y]) => [90 + 170 * x, 180 - 75 * y];
    const [x, y] = xy(trace[t]);
    scene +=
      line("90,180 362,180 362,60", green, "6 6") +
      label(60, 235, "START") +
      label(412, 66, "DOCK", green);
    scene +=
      '<path d="M330 83V32H394V83" stroke="#96f2cb" stroke-width="6" fill="none"/>';
    scene += line(
      trace
        .slice(0, t + 1)
        .map(xy)
        .join(" "),
      color,
    );
    scene += `<g transform="translate(${x},${y}) rotate(${(-h * 180) / Math.PI})">
 <rect x="-27" y="-36" width="54" height="72" rx="9" fill="#05090e" stroke="#677a87" stroke-width="3"/>
 <rect x="-34" y="-25" width="68" height="50" rx="12" fill="#dae6eb"/>
 <rect x="11" y="-20" width="17" height="40" rx="8" fill="#182630"/>
 <circle cx="20" cy="-10" r="4" fill="${green}"/><circle cx="20" cy="10" r="4" fill="${green}"/>
 <circle cx="-11" cy="0" r="13" fill="#344655" stroke="#859ba8" stroke-width="4"/>
 <path d="M40 -10L54 0L40 10Z" fill="${color}"/></g>`;
    reading = Math.hypot(1.6 - a, 1.6 - b).toFixed(2) + " m from dock";
  } else if (k === 1) {
    scene +=
      '<rect x="95" y="40" width="410" height="280" rx="12" fill="#233741" stroke="#63777b"/>';
    for (let i = 0; i < 18; i++)
      for (const y of [25, 320])
        scene += `<rect x="${111 + i * 21}" y="${y}" width="9" height="15" fill="#ccae71"/>`;
    for (let i = 0; i < 12; i++)
      for (const x of [80, 505])
        scene += `<rect x="${x}" y="${55 + i * 22}" width="15" height="9" fill="#ccae71"/>`;
    scene += line("200,116 200,250 404,250 404,116 200,116", color);
    for (const [x, y, name, value] of [
      [
        116,
        66,
        "Program ROM",
        ["RESET", "LOAD 250", "ADD 10", "ADC 0", "HALT"][t],
      ],
      [318, 66, "Accumulator", a.toString(2).padStart(8, "0")],
      [116, 198, "ALU", ["Idle", "250", "250 + 10", "4 + 0 + C", "Idle"][t]],
      [318, 198, "Carry flag", "C = " + b],
    ]) {
      scene +=
        `<rect x="${x}" y="${y}" width="166" height="94" rx="3" fill="#101a26" stroke="${color}"/>` +
        label(x + 14, y + 32, name) +
        label(x + 14, y + 67, value, color);
    }
    reading = "ACC " + a + " · Carry " + b + " · Target 5";
  } else {
    const pt = ([loss], i) => [
      70 + i * 16,
      292 - (Math.log10(Math.max(loss, 1e-18)) + 18) * 11,
    ];
    for (const exp of [3, 0, -6, -12, -18]) {
      const y = 292 - (exp + 18) * 11;
      scene +=
        line("70," + y + " 550," + y, "#283944") + label(16, y + 5, "1e" + exp);
    }
    scene +=
      label(70, 34, "Mean squared error · log scale") +
      label(70, 327, "Epoch 0") +
      label(470, 327, "Epoch 30");
    scene +=
      line(runs[k][1 - v].map(pt).join(" "), "#8495a7", "4 6") +
      line(
        trace
          .slice(0, t + 1)
          .map(pt)
          .join(" "),
        color,
      );
    const [x, y] = pt(trace[t], t);
    scene +=
      `<circle cx="${x}" cy="${y}" r="6" fill="${color}"/>` +
      label(216, 327, "Dashed: " + (v ? "original" : "patched"));
    reading = "Loss " + a.toPrecision(3) + " · w " + b.toFixed(3);
  }
  get("scene").innerHTML = scene;
  get("scene").setAttribute("aria-label", cases[k][0] + " " + reading);
  get("reading").textContent = reading;
  get("tick").textContent = cases[k][6] + " " + t + "/" + slider.max;
  slider.value = t;
  get("phase").textContent = v ? "Patched" : "Original";
  get("phase").style.color = color;
}
function stop() {
  clearInterval(timer);
  timer = null;
  get("play").textContent = "Replay";
}
function play() {
  stop();
  if (t >= +slider.max) t = 0;
  draw();
  get("play").textContent = "Pause";
  timer = setInterval(() => {
    t++;
    draw();
    if (t >= +slider.max) stop();
  }, 3600 / +slider.max);
}
function select(i, version = 0) {
  stop();
  k = i;
  v = version;
  tabs.forEach((btn, j) => btn.setAttribute("aria-pressed", i === j));
  const [title, language, bug, why, minus, plus] = cases[k];
  for (const [id, value] of Object.entries({ title, language, bug, why }))
    get(id).textContent = value;
  get("change").replaceChildren();
  for (const [text, cls] of [
    ["− " + minus, "removed"],
    ["+ " + plus, "added"],
  ]) {
    const row = document.createElement("div");
    row.className = cls;
    row.textContent = text;
    get("change").append(row);
  }
  get("fix").textContent = v ? "Replay original" : "Replay fix";
  slider.max = runs[k][v].length - 1;
  t = +slider.max;
  draw();
}
const slugs = ["robotics", "chips", "training"];
tabs.forEach((btn, i) => (btn.onclick = () => {
  history.replaceState(null,"","#"+slugs[i]);
  select(i);
}));
slider.oninput = () => {
  stop();
  t = +slider.value;
  draw();
};
get("play").onclick = () => (timer ? stop() : play());
get("fix").onclick = () => {
  select(k, 1 - v);
  play();
  if (innerWidth < 821)
    get("lab").querySelector(".screen").scrollIntoView({ block: "start" });
};
function fromHash(){
  const index = slugs.indexOf(location.hash.slice(1));
  select(Math.max(0,index));
}
window.addEventListener("hashchange",fromHash);
fromHash();
