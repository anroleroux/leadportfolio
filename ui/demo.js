/* ============================================================
   demo.js — the offline seed.

   Fills every model in localStorage from one example portfolio, the
   "Medium duty robotics product range", so a visitor lands on a
   populated app. All models are rewritten whenever DEMO_VERSION
   changes, so an edit here reaches browsers that already hold an
   older copy. Keep the rows in step with the README's Models section.

   dev-only: once an online build exists it reads the real back end
   and this file stays out of its map.
   ============================================================ */

var DEMO_VERSION = 5;

var DEMO_AT = "2026-11-02T09:00:00Z";      // one timestamp for every seeded row

/* Individual scores, all kept: [submission_model, submission_id,
   scorer party, value]. A submission's combined `score` is derived from
   these below — summed here only because the real scoring mechanism is
   a separate concern, connected later. */
var DEMO_SCORES = [
    ["components", 6, 1, 5], ["components", 6, 2, 4],
    ["positions", 5, 3, 4], ["positions", 5, 4, 4],
    ["appointments", 2, 1, 5], ["appointments", 2, 2, 5], ["appointments", 2, 4, 4],
    ["appointments", 4, 2, 3], ["appointments", 4, 3, 3],
    ["tasks", 6, 1, 4], ["tasks", 6, 2, 4], ["tasks", 6, 3, 3],
    ["tasks", 8, 2, 3], ["tasks", 8, 3, 2], ["tasks", 8, 4, 2]
];

function demoCombinedScore(model, id) {
    var mine = DEMO_SCORES.filter(function (s) { return s[0] === model && s[1] === id; });
    return mine.length ? mine.reduce(function (sum, s) { return sum + s[3]; }, 0) : null;
}

/* Submission fields, shared by every submission. sub: [submitted_by,
   status (default accepted), replaces_id]. */
function demoRows(model, rows, extra) {
    return rows.map(function (r) {
        var row = {};
        Object.keys(r).forEach(function (k) { if (k !== "sub") row[k] = r[k]; });
        Object.keys(extra || {}).forEach(function (k) { if (!(k in row)) row[k] = extra[k]; });
        var status = r.sub[1] || "accepted";
        row.submitted_by = r.sub[0];
        row.replaces_id = r.sub[2] || null;
        row.score = demoCombinedScore(model, r.id);
        row.status = status;
        row.accepted_at = status === "submitted" ? null : "2026-11-03T10:00:00Z";
        return row;
    });
}

var DEMO_PARTIES = [
    { id: 1, name: "Thandi Nkosi", kind: "person" },              // originator
    { id: 2, name: "Pieter van Wyk", kind: "person" },
    { id: 3, name: "Lerato Mokoena", kind: "person" },
    { id: 4, name: "Sipho Dlamini", kind: "person" },
    { id: 5, name: "Karoo Machining", kind: "organisation" }
];

var DEMO_COMPONENTS = [
    { id: 1, parent_id: null, kind: "portfolio", slug: "md-robotics", name: "Medium duty robotics product range",
      summary: "Mobile bases and arms for 20–100 kg payloads in workshops, farms and warehouses.",
      originator_id: 1, position: 1, sub: [1] },
    { id: 2, parent_id: 1, kind: "product", slug: "md-1", name: "MD‑1 Mobile Base",
      summary: "Four-wheel differential base, 80 kg payload, 6 h runtime.", position: 1, sub: [1] },
    { id: 3, parent_id: 1, kind: "product", slug: "md-arm", name: "MD‑Arm 6‑axis",
      summary: "6-axis arm, 10 kg payload, mounts on the MD‑1.", position: 2, sub: [2] },
    { id: 4, parent_id: 1, kind: "program", slug: "launch-2027", name: "Range launch 2027",
      summary: "Everything needed to sell the first two products.", position: 3, sub: [1] },
    { id: 5, parent_id: 4, kind: "project", slug: "md-1-prototype", name: "MD‑1 prototype build",
      summary: "Design, build and test three MD‑1 prototypes.", position: 1, sub: [2] },
    { id: 6, parent_id: 4, kind: "project", slug: "certification", name: "Safety certification",
      summary: "Machinery safety assessment for the MD‑1.", position: 2, sub: [4, "submitted"] },
    { id: 7, parent_id: 1, kind: "service", slug: "integration", name: "Integration support",
      summary: "Fitting the range into a customer's site and workflow.", position: 4, sub: [3] },
    { id: 8, parent_id: 1, kind: "capability", slug: "machining", name: "Precision machining",
      summary: "In-range machining of drive and joint parts.", position: 5, sub: [5, "submitted"] }
];

var DEMO_POSITIONS = [
    { id: 1, component_id: 5, title: "Mechanical engineer", description: "Chassis, drive modules and wheel assemblies.",
      pay: 38000, pay_period: "month", openings: 1, sub: [1] },
    { id: 2, component_id: 5, title: "Firmware developer", description: "Motor control and the safety controller.",
      pay: 36000, pay_period: "month", openings: 1, sub: [2] },
    { id: 3, component_id: 1, title: "Portfolio coordinator", description: "Keeps the breakdown current and submissions moving.",
      pay: 6500, pay_period: "week", openings: 1, sub: [1] },
    { id: 4, component_id: 3, title: "Controls engineer", description: "Kinematics and trajectory planning for the arm.",
      pay: 40000, pay_period: "month", openings: 1, sub: [3, "submitted"] },
    /* A change to an accepted row is a new submission that replaces it. */
    { id: 5, component_id: 5, title: "Mechanical engineer", description: "Chassis, drive modules and wheel assemblies.",
      pay: 42000, pay_period: "month", openings: 1, sub: [2, "submitted", 1] }
];

var DEMO_APPOINTMENTS = [
    { id: 1, position_id: 1, party_id: 2, starts_on: "2026-11-09", ends_on: null, sub: [2] },
    { id: 2, position_id: 2, party_id: 3, starts_on: "2026-11-16", ends_on: null, sub: [3] },
    { id: 3, position_id: 3, party_id: 1, starts_on: "2026-11-02", ends_on: null, sub: [1] },
    { id: 4, position_id: 2, party_id: 4, starts_on: "2026-12-01", ends_on: null, sub: [4, "submitted"] }
];

var DEMO_TASKS = [
    { id: 1, component_id: 1, parent_id: null, title: "Break the range down into products and projects",
      assignee_id: 1, progress: "done", sub: [1] },
    { id: 2, component_id: 5, parent_id: null, title: "Drive module", assignee_id: 2, progress: "in_progress", sub: [2] },
    { id: 3, component_id: 5, parent_id: 2, title: "Drive module CAD", assignee_id: 2, progress: "done", sub: [2] },
    { id: 4, component_id: 5, parent_id: 2, title: "Gearbox selection", assignee_id: 2, progress: "open", sub: [2] },
    { id: 5, component_id: 5, parent_id: null, title: "Motor controller firmware", assignee_id: 3, progress: "in_progress", sub: [3] },
    { id: 6, component_id: 5, parent_id: null, title: "Chassis frame", assignee_id: null, progress: "open", sub: [4, "submitted"] },
    { id: 8, component_id: 5, parent_id: null, title: "Chassis frame from aluminium extrusion",
      assignee_id: null, progress: "open", sub: [5, "submitted"] },
    { id: 7, component_id: 3, parent_id: null, title: "Arm reach and payload study", assignee_id: null, progress: "open", sub: [3, "submitted"] }
].map(function (t, i) { t.description = t.description || ""; t.position = i + 1; return t; });

var DEMO_INVESTMENTS = [
    { id: 1, component_id: 1, party_id: 1, kind: "money", description: "Seed capital", value: 150000, hours: null,
      return_kind: "equity", return_rate: 40, return_terms: "40% of the portfolio.", sub: [1] },
    { id: 2, component_id: 2, party_id: 5, kind: "money", description: "Prototype funding", value: 250000, hours: null,
      return_kind: "revenue_share", return_rate: 5, return_terms: "5% of MD‑1 revenue until 2× is returned.", sub: [5] },
    { id: 3, component_id: 5, party_id: 5, kind: "asset", description: "CNC machining, 40 h", value: 32000, hours: null,
      return_kind: "in_kind", return_rate: null, return_terms: "First two production MD‑1 units at cost.", sub: [5] },
    { id: 4, component_id: 3, party_id: 4, kind: "time", description: "Evenings on the arm's kinematics", value: 45000, hours: 150,
      return_kind: "revenue_share", return_rate: 1.5, return_terms: "1.5% of MD‑Arm revenue.", sub: [4, "submitted"] },
    { id: 5, component_id: 2, party_id: 2, kind: "money", description: "Bridging loan", value: 60000, hours: null,
      return_kind: "repayment", return_rate: 8, return_terms: "Repaid within 18 months at 8% a year.", sub: [2] },
    { id: 6, component_id: 7, party_id: 3, kind: "money", description: "Community contribution", value: 2000, hours: null,
      return_kind: "none", return_rate: null, return_terms: "A donation.", sub: [3] }
];

var DEMO_REVENUES = [
    { id: 1, component_id: 7, amount: 12000, received_on: "2026-12-05", description: "Pilot site survey" }
];

function seedDemo() {
    if (localStorage.getItem("demo_version") === String(DEMO_VERSION)) return;

    saveLocal("parties", DEMO_PARTIES.map(function (p) {
        return { id: p.id, name: p.name, kind: p.kind, created_at: DEMO_AT };
    }));
    saveLocal("components", demoRows("components", DEMO_COMPONENTS, { originator_id: null, created_at: DEMO_AT }));
    saveLocal("positions", demoRows("positions", DEMO_POSITIONS, { created_at: DEMO_AT }));
    saveLocal("appointments", demoRows("appointments", DEMO_APPOINTMENTS, { created_at: DEMO_AT }));
    saveLocal("tasks", demoRows("tasks", DEMO_TASKS, { created_at: DEMO_AT }));
    saveLocal("investments", demoRows("investments", DEMO_INVESTMENTS, { created_at: DEMO_AT }));
    saveLocal("revenues", DEMO_REVENUES);
    saveLocal("scores", DEMO_SCORES.map(function (sc, i) {
        return { id: i + 1, submission_model: sc[0], submission_id: sc[1], party_id: sc[2],
                 value: sc[3], created_at: DEMO_AT };
    }));

    try { localStorage.setItem("demo_version", String(DEMO_VERSION)); } catch (e) { /* blocked */ }
}
