/* =====================================================================
   AchievementChain – front-end
   Talks directly to the local blockchain node (no MetaMask needed):
   the node gives us 20 test accounts and we simply "log in" as one of them.
   Sections:  1) setup   2) helpers   3) load data   4) draw screen   5) actions
   ===================================================================== */

// ---------- 1) SETUP ----------
const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
const read = new ethers.Contract(CONFIG.address, CONFIG.abi, provider); // read-only contract

let accounts = [];        // all test account addresses
let signer = null;        // the account we are logged in as
let me = "";              // its address
let contract = null;      // contract connected to the signer (can send transactions)
let role = "";            // "admin" | "issuer" | "student" | "visitor"
let students = [];        // [{ address, name, points }] sorted by points
let selected = "";        // student shown in the "Achievements" card
let validAccounts = [];    // Hardhat accounts that have an admin, issuer or student role

const $ = (id) => document.getElementById(id);

// ---------- 2) HELPERS ----------
// Escape text before putting it in HTML (names are typed by users!)
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const short = (a) => a.slice(0, 6) + "…" + a.slice(-4);
const nameOf = (a) => (students.find((s) => s.address === a) || {}).name || "Account #" + accounts.indexOf(a);

// Levels are only a display idea: computed from the points, nothing stored.
const LEVELS = [
  { name: "Bronze", min: 0 },
  { name: "Silver", min: 100 },
  { name: "Gold", min: 200 },
  { name: "Platinum", min: 400 },
];
function levelOf(pts) {
  let i = 0;
  LEVELS.forEach((l, k) => { if (pts >= l.min) i = k; });
  return i;
}

function toast(msg, type = "ok") {
  const t = $("toast");
  t.textContent = msg;
  t.className = "show " + type;
  setTimeout(() => (t.className = ""), 3500);
}

// Show the revert message written in the smart contract ("Only issuer", ...)
function errorText(e) {
  return e.reason || (e.info && e.info.error && e.info.error.message) || e.shortMessage || e.message;
}

// ---------- 3) LOAD DATA FROM THE BLOCKCHAIN ----------
async function loadStudents() {
  const addrs = await read.getStudents();
  students = [];
  for (const a of addrs) {
    students.push({ address: a, name: await read.names(a), points: Number(await read.points(a)) });
  }
  students.sort((x, y) => y.points - x.points);
}

async function detectRole() {
  if (me === (await read.admin())) return "admin";
  if (await read.isIssuer(me)) return "issuer";
  if (await read.isStudent(me)) return "student";
  return "visitor";
}

async function refresh() {
  role = await detectRole();
  await loadStudents();
  await buildValidAccounts();
  if (!validAccounts.some((entry) => entry.address === me)) {
    const fallback = validAccounts[0];
    if (fallback) {
      signer = await provider.getSigner(fallback.index);
      me = fallback.address;
      contract = read.connect(signer);
      role = await detectRole();
    }
  }
  if (!selected || !students.find((s) => s.address === selected)) {
    selected = role === "student" ? me : students.length ? students[0].address : "";
  }
  await buildLoginList();
  await drawActivity();
  await draw();
}

async function buildValidAccounts() {
  const adminAddr = await read.admin();
  validAccounts = [];
  for (let i = 0; i < accounts.length; i++) {
    const address = accounts[i];
    if (address === adminAddr || await read.isIssuer(address) || await read.isStudent(address)) {
      validAccounts.push({ address, index: i });
    }
  }
}

async function drawActivity() {
  const awarded = await read.queryFilter(read.filters.PointsAwarded());
  const revoked = await read.queryFilter(read.filters.AchievementRevoked());
  const events = [
    ...awarded.map((event) => ({
      block: Number(event.blockNumber),
      html: `<b>${esc(nameOf(event.args.student))}</b> received <b>${esc(event.args.title)}</b> · +${event.args.points} pts`
    })),
    ...revoked.map((event) => ({
      block: Number(event.blockNumber),
      html: `<b>${esc(nameOf(event.args.student))}</b> award revoked · ${esc(event.args.title)}`
    }))
  ].sort((a, b) => b.block - a.block).slice(0, 8);

  $("activity-log").innerHTML = events.length
    ? events.map((event) => `<div class="activity-row"><span class="activity-dot"></span><div>${event.html}<small>Block #${event.block}</small></div></div>`).join("")
    : `<p class="empty">No chain activity yet.</p>`;
}

// ---------- 4) DRAW THE SCREEN ----------
async function draw() {
  document.body.className = "role-" + role;
  // role pill
  const pill = $("role");
  pill.textContent = role.toUpperCase();
  pill.className = "pill " + role;

  // panels visible depending on role (the contract ALSO enforces this - the UI is only cosmetic)
  $("issuer-panel").hidden = role !== "issuer";
  $("admin-panel").hidden = role !== "admin";

  // stats
  const total = students.reduce((sum, s) => sum + s.points, 0);
  $("stat-students").textContent = students.length;
  $("stat-points").textContent = total;
  $("stat-top").textContent = students.length && students[0].points > 0 ? students[0].name : "–";
  const mine = students.find((s) => s.address === me);
  $("stat-mine").textContent = mine ? mine.points : "–";

  // leaderboard
  $("leaderboard").innerHTML = students.length
    ? students.map((s, i) => `
        <div class="lb-row ${s.address === selected ? "active" : ""}" data-addr="${s.address}">
          <div class="rank ${i < 3 ? "r" + (i + 1) : ""}">${i + 1}</div>
          <div class="lb-name">${esc(s.name)}<small>${short(s.address)} · ${LEVELS[levelOf(s.points)].name}</small></div>
          <div class="lb-pts">${s.points} pts</div>
        </div>`).join("")
    : `<p class="empty">No students yet.</p>`;
  document.querySelectorAll(".lb-row").forEach((row) => {
    row.onclick = () => { selected = row.dataset.addr; draw(); };
  });

  // achievements of the selected student
  await drawAchievements();

  await fillDropdowns();
}

async function drawAchievements() {
  const s = students.find((x) => x.address === selected);
  if (!s) {
    $("ach-title").textContent = "Achievements";
    $("level").innerHTML = "";
    $("achievements").innerHTML = `<p class="empty">Select a student.</p>`;
    return;
  }
  $("ach-title").textContent = "🎖 " + s.name + "'s achievements";

  // level progress bar
  const li = levelOf(s.points);
  const next = LEVELS[li + 1];
  const pct = next ? ((s.points - LEVELS[li].min) / (next.min - LEVELS[li].min)) * 100 : 100;
  $("level").innerHTML = `
    <div class="level">
      <div class="level-top"><b>${LEVELS[li].name}</b>
        <span>${next ? s.points + " / " + next.min + " pts to " + next.name : "Max level reached"}</span></div>
      <div class="bar"><div style="width:${pct}%"></div></div>
    </div>`;

  // list of achievements
  const list = await read.getAchievements(s.address);
  $("achievements").innerHTML = list.length
    ? [...list].reverse().map((a, reversedIndex) => {
        const index = list.length - 1 - reversedIndex;
        const revoked = a.revoked;
        const canRevoke = !revoked &&
          (role === "admin" || (role === "issuer" && a.issuer.toLowerCase() === me.toLowerCase()));
        return `
        <div class="ach ${revoked ? "revoked" : ""}">
          <div class="medal">${categoryIcon(a.category)}</div>
          <div class="info"><b>${esc(a.title)}</b>
            <small>${esc(a.category)} · ${new Date(Number(a.date) * 1000).toLocaleString()} · by ${esc(nameOf(a.issuer))}</small>
            ${revoked ? '<span class="revoked-label">Revoked</span>' : ""}</div>
          <div class="plus">${revoked ? "0" : "+" + a.points}</div>
          ${canRevoke ? `<button class="revoke" data-index="${index}" title="Permanently mark this award as revoked">Revoke</button>` : ""}
        </div>`;
      }).join("")
    : `<p class="empty">No achievements yet.</p>`;

  document.querySelectorAll(".revoke").forEach((button) => {
    button.onclick = () => send(button,
      () => contract.revokeAchievement(selected, Number(button.dataset.index)),
      "Achievement revoked ✔");
  });
}

function categoryIcon(category) {
  return { Workshop: "W", Hackathon: "H", Competition: "C", Volunteering: "V" }[category] || "A";
}

// Fill the <select> lists with readable account names (so nobody types 0x addresses)
async function fillDropdowns() {
  const opt = (a, label) => `<option value="${a}">${esc(label)}</option>`;
  const registered = new Set(students.map((s) => s.address));
  const adminAddr = await read.admin();
  const studentCandidates = [];
  const issuerCandidates = [];

  for (let i = 0; i < accounts.length; i++) {
    const address = accounts[i];
    const isIssuer = await read.isIssuer(address);
    const isStudent = await read.isStudent(address);

    if (address !== adminAddr && !registered.has(address) && !isIssuer) {
      studentCandidates.push(`<option value="${address}">Account #${i} – ${short(address)}</option>`);
    }
    if (address !== adminAddr && !isStudent) {
      issuerCandidates.push(
        `<option value="${address}">Account #${i} – ${short(address)}${isIssuer ? " – Issuer" : ""}</option>`
      );
    }
  }

  $("reg-address").innerHTML = studentCandidates.length
    ? studentCandidates.join("")
    : `<option value="">No eligible accounts</option>`;
  $("reg-btn").disabled = studentCandidates.length === 0;
  $("issuer-address").innerHTML = issuerCandidates.join("");
  $("award-student").innerHTML = students.map((s) => opt(s.address, s.name)).join("");
}

// ---------- 5) ACTIONS (each one sends a transaction) ----------
async function send(button, action, okMessage) {
  button.disabled = true;
  try {
    const tx = await action();   // sign + send
    await tx.wait();             // wait until it is mined in a block
    toast(okMessage, "ok");
    await refresh();
    button.disabled = false;
    return true;
  } catch (e) {
    toast("❌ " + errorText(e), "err");
    button.disabled = false;
    return false;
  }
}

$("reg-btn").onclick = () =>
  send($("reg-btn"),
    () => contract.registerStudent($("reg-address").value, $("reg-name").value.trim()),
    "Student registered ✔").then((ok) => ok && ($("reg-name").value = ""));

$("award-btn").onclick = () =>
  send($("award-btn"),
    () => contract.awardPoints(
      $("award-student").value,
      $("award-title").value.trim(),
      Number($("award-points").value),
      $("award-category").value
    ),
    "Points awarded ✔").then((ok) => ok && ($("award-title").value = ""));

$("issuer-add").onclick = () =>
  send($("issuer-add"), () => contract.addIssuer($("issuer-address").value), "Issuer added ✔");

$("issuer-remove").onclick = () =>
  send($("issuer-remove"), () => contract.removeIssuer($("issuer-address").value), "Issuer removed ✔");

$("refresh-log").onclick = async () => {
  await drawActivity();
  toast("Chain activity refreshed", "ok");
};

// Switching account = "logging in" as another person
async function login(index) {
  signer = await provider.getSigner(index);
  me = accounts[index];
  contract = read.connect(signer);
  selected = "";
  await refresh();
}
$("account").onchange = (e) => login(Number(e.target.value));

// ---------- START ----------
// Login list: "Account #3 – Serine" etc. (rebuilt after every change)
async function buildLoginList() {
  const adminAddr = await read.admin();
  const options = [];
  for (const entry of validAccounts) {
    let label = "Account #" + entry.index;
    if (entry.address === adminAddr) label += " – Admin";
    else if (await read.isIssuer(entry.address)) label += " – Issuer";
    else if (await read.isStudent(entry.address)) label += " – " + (await read.names(entry.address));
    options.push(`<option value="${entry.index}">${esc(label)}</option>`);
  }
  $("account").innerHTML = options.join("");
  const current = validAccounts.findIndex((entry) => entry.address === me);
  $("account").value = current >= 0 ? String(validAccounts[current].index) : (
    validAccounts[0] ? String(validAccounts[0].index) : ""
  );
}

async function start() {
  try {
    accounts = (await provider.listAccounts()).map((a) => a.address);
    me = accounts[0];
    await login(0);
  } catch (e) {
    document.querySelector("main").innerHTML =
      `<section class="card"><h2>⚠ Cannot reach the blockchain</h2>
       <p class="hint">Start the local node first: <code>npm run node</code>, then <code>npm run deploy</code>, then reload this page.</p>
       <p class="empty">${esc(e.message)}</p></section>`;
  }
}
start();
