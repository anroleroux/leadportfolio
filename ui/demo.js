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

var DEMO_VERSION = 2;

var DEMO_AT = "2026-11-02T09:00:00Z";      // one timestamp for every seeded row

/* Review fields, shared by every submission. */
function demoReview(by, status, at) {
    return { submitted_by: by, status: status || "accepted",
             reviewed_at: status === "submitted" ? null : (at || "2026-11-03T10:00:00Z") };
}

function demoRows(rows, extra) {
    return rows.map(function (r) {
        var row = {};
        Object.keys(r).forEach(function (k) { if (k !== "review") row[k] = r[k]; });
        Object.keys(extra || {}).forEach(function (k) { if (!(k in row)) row[k] = extra[k]; });
        var review = r.review || [row.submitted_by || 1];
        var fields = demoReview(review[0], review[1]);
        Object.keys(fields).forEach(function (k) { row[k] = fields[k]; });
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

/* review: [submitted_by, status] — status defaults to accepted. */
var DEMO_COMPONENTS = [
    { id: 1, parent_id: null, kind: "portfolio", slug: "md-robotics", name: "Medium duty robotics product range",
      summary: "Mobile bases and arms for 20–100 kg payloads in workshops, farms and warehouses.",
      originator_id: 1, position: 1, review: [1] },
    { id: 2, parent_id: 1, kind: "product", slug: "md-1", name: "MD‑1 Mobile Base",
      summary: "Four-wheel differential base, 80 kg payload, 6 h runtime.", position: 1, review: [1] },
    { id: 3, parent_id: 1, kind: "product", slug: "md-arm", name: "MD‑Arm 6‑axis",
      summary: "6-axis arm, 10 kg payload, mounts on the MD‑1.", position: 2, review: [2] },
    { id: 4, parent_id: 1, kind: "program", slug: "launch-2027", name: "Range launch 2027",
      summary: "Everything needed to sell the first two products.", position: 3, review: [1] },
    { id: 5, parent_id: 4, kind: "project", slug: "md-1-prototype", name: "MD‑1 prototype build",
      summary: "Design, build and test three MD‑1 prototypes.", position: 1, review: [2] },
    { id: 6, parent_id: 4, kind: "project", slug: "certification", name: "Safety certification",
      summary: "Machinery safety assessment for the MD‑1.", position: 2, review: [4, "submitted"] },
    { id: 7, parent_id: 1, kind: "service", slug: "integration", name: "Integration support",
      summary: "Fitting the range into a customer's site and workflow.", position: 4, review: [3] },
    { id: 8, parent_id: 1, kind: "capability", slug: "machining", name: "Precision machining",
      summary: "In-range machining of drive and joint parts.", position: 5, review: [5, "submitted"] }
];

var DEMO_POSITIONS = [
    { id: 1, component_id: 5, title: "Mechanical engineer", description: "Chassis, drive modules and wheel assemblies.",
      pay: 38000, pay_period: "month", openings: 1, review: [1] },
    { id: 2, component_id: 5, title: "Firmware developer", description: "Motor control and the safety controller.",
      pay: 36000, pay_period: "month", openings: 1, review: [2] },
    { id: 3, component_id: 1, title: "Portfolio coordinator", description: "Keeps the breakdown current and the reviews moving.",
      pay: 6500, pay_period: "week", openings: 1, review: [1] },
    { id: 4, component_id: 3, title: "Controls engineer", description: "Kinematics and trajectory planning for the arm.",
      pay: 40000, pay_period: "month", openings: 1, review: [3, "submitted"] }
];

var DEMO_APPOINTMENTS = [
    { id: 1, position_id: 1, party_id: 2, starts_on: "2026-11-09", ends_on: null, review: [2] },
    { id: 2, position_id: 2, party_id: 3, starts_on: "2026-11-16", ends_on: null, review: [3] },
    { id: 3, position_id: 3, party_id: 1, starts_on: "2026-11-02", ends_on: null, review: [1] },
    { id: 4, position_id: 2, party_id: 4, starts_on: "2026-12-01", ends_on: null, review: [4, "rejected"] }
];

var DEMO_TASKS = [
    { id: 1, component_id: 1, parent_id: null, title: "Break the range down into products and projects",
      assignee_id: 1, progress: "done", review: [1] },
    { id: 2, component_id: 5, parent_id: null, title: "Drive module", assignee_id: 2, progress: "in_progress", review: [2] },
    { id: 3, component_id: 5, parent_id: 2, title: "Drive module CAD", assignee_id: 2, progress: "done", review: [2] },
    { id: 4, component_id: 5, parent_id: 2, title: "Gearbox selection", assignee_id: 2, progress: "open", review: [2] },
    { id: 5, component_id: 5, parent_id: null, title: "Motor controller firmware", assignee_id: 3, progress: "in_progress", review: [3] },
    { id: 6, component_id: 5, parent_id: null, title: "Chassis frame", assignee_id: null, progress: "open", review: [4, "submitted"] },
    { id: 7, component_id: 3, parent_id: null, title: "Arm reach and payload study", assignee_id: null, progress: "open", review: [3, "submitted"] }
].map(function (t, i) { t.description = t.description || ""; t.position = i + 1; return t; });

var DEMO_INVESTMENTS = [
    { id: 1, component_id: 1, party_id: 1, kind: "money", description: "Seed capital", value: 150000, hours: null,
      return_kind: "equity", return_rate: 40, return_terms: "40% of the portfolio.", review: [1] },
    { id: 2, component_id: 2, party_id: 5, kind: "money", description: "Prototype funding", value: 250000, hours: null,
      return_kind: "revenue_share", return_rate: 5, return_terms: "5% of MD‑1 revenue until 2× is returned.", review: [5] },
    { id: 3, component_id: 5, party_id: 5, kind: "asset", description: "CNC machining, 40 h", value: 32000, hours: null,
      return_kind: "in_kind", return_rate: null, return_terms: "First two production MD‑1 units at cost.", review: [5] },
    { id: 4, component_id: 3, party_id: 4, kind: "time", description: "Evenings on the arm's kinematics", value: 45000, hours: 150,
      return_kind: "revenue_share", return_rate: 1.5, return_terms: "1.5% of MD‑Arm revenue.", review: [4, "submitted"] },
    { id: 5, component_id: 2, party_id: 2, kind: "money", description: "Bridging loan", value: 60000, hours: null,
      return_kind: "repayment", return_rate: 8, return_terms: "Repaid within 18 months at 8% a year.", review: [2] },
    { id: 6, component_id: 7, party_id: 3, kind: "money", description: "Community contribution", value: 2000, hours: null,
      return_kind: "none", return_rate: null, return_terms: "A donation.", review: [3] }
];

var DEMO_REVENUES = [
    { id: 1, component_id: 7, amount: 12000, received_on: "2026-12-05", description: "Pilot site survey" }
];

function seedDemo() {
    if (localStorage.getItem("demo_version") === String(DEMO_VERSION)) return;

    saveLocal("parties", DEMO_PARTIES.map(function (p) {
        return { id: p.id, name: p.name, kind: p.kind, created_at: DEMO_AT };
    }));
    saveLocal("components", demoRows(DEMO_COMPONENTS, { originator_id: null, created_at: DEMO_AT }));
    saveLocal("positions", demoRows(DEMO_POSITIONS, { created_at: DEMO_AT }));
    saveLocal("appointments", demoRows(DEMO_APPOINTMENTS));
    saveLocal("tasks", demoRows(DEMO_TASKS, { created_at: DEMO_AT }));
    saveLocal("investments", demoRows(DEMO_INVESTMENTS, { created_at: DEMO_AT }));
    saveLocal("revenues", DEMO_REVENUES);

    try { localStorage.setItem("demo_version", String(DEMO_VERSION)); } catch (e) { /* blocked */ }
}
