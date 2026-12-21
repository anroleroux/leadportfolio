/* ============================================================
   demo.js — the offline seed.

   Fills every model in localStorage from one example: Thandi starts
   Nkosi Robotics and owns all of it, allocates 10% of the company to
   the "Medium duty robotics product range" portfolio as its
   originator, and splits that stake over its parts. Pieter has become
   originator of the prototype project and Lerato is applying for the
   arm. Karoo bought part of the MD‑1's stake, which values the
   company; money moves through one ledger. The products, the
   integration service and the prototype carry forecasts, which add up
   to the company's projected value. So a visitor lands on a
   populated app. All models are rewritten whenever DEMO_VERSION
   changes, so an edit here reaches browsers that already hold an
   older copy. Keep the rows in step with the README's Models section.

   dev-only: once an online build exists it reads the real back end
   and this file stays out of its map.
   ============================================================ */

var DEMO_VERSION = 17;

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
        Object.keys(r).forEach(function (k) { if (k !== "sub" && k !== "by" && k !== "at") row[k] = r[k]; });
        Object.keys(extra || {}).forEach(function (k) { if (!(k in row)) row[k] = extra[k]; });
        var status = r.sub[1] || "accepted";
        row.submitted_by = r.sub[0];
        row.replaces_id = r.sub[2] || null;
        row.score = demoCombinedScore(model, r.id);
        row.status = status;
        row.accepted_at = status === "submitted" ? null : (r.at || "2026-11-03T10:00:00Z");
        row.accepted_by = status === "submitted" ? null : (r.by || 1);
        return row;
    });
}

var DEMO_PARTIES = [
    { id: 1, name: "Thandi Nkosi", kind: "person" },              // owner, portfolio originator
    { id: 2, name: "Pieter van Wyk", kind: "person" },
    { id: 3, name: "Lerato Mokoena", kind: "person" },
    { id: 4, name: "Sipho Dlamini", kind: "person" },
    { id: 5, name: "Karoo Machining", kind: "organisation" },
    /* Fresh parties with nothing yet, to test with from the "Acting as"
       menu: invest, take tasks, apply to originate or for positions,
       score, buy and sell. */
    { id: 6, name: "Naledi Khumalo", kind: "person" },
    { id: 7, name: "Johan Botha", kind: "person" },
    { id: 8, name: "Ayesha Patel", kind: "person" },
    { id: 9, name: "Mandla Zulu", kind: "person" },
    { id: 10, name: "Riaan Smit", kind: "person" },
    { id: 11, name: "Fynbos Capital", kind: "organisation" },
    { id: 12, name: "Ubuntu Makers Co-op", kind: "organisation" }
];

var DEMO_COMPONENTS = [
    { id: 1, parent_id: null, kind: "portfolio", slug: "md-robotics", name: "Medium duty robotics product range",
      summary: "Mobile bases and arms for 20–100 kg payloads in workshops, farms and warehouses.",
      company_id: 1, stake: 10, position: 1, sub: [1] },
    { id: 2, parent_id: 1, kind: "product", slug: "md-1", name: "MD‑1 Mobile Base",
      summary: "Four-wheel differential base, 80 kg payload, 6 h runtime.", stake: 30, position: 1, sub: [1] },
    { id: 3, parent_id: 1, kind: "product", slug: "md-arm", name: "MD‑Arm 6‑axis",
      summary: "6-axis arm, 10 kg payload, mounts on the MD‑1.", stake: 25, position: 2, sub: [2] },
    { id: 4, parent_id: 1, kind: "program", slug: "launch-2027", name: "Range launch 2027",
      summary: "Everything needed to sell the first two products.", stake: 20, position: 3, sub: [1] },
    { id: 5, parent_id: 4, kind: "project", slug: "md-1-prototype", name: "MD‑1 prototype build",
      summary: "Design, build and test three MD‑1 prototypes.", stake: 60, position: 1, sub: [2] },
    { id: 6, parent_id: 4, kind: "project", slug: "certification", name: "Safety certification",
      summary: "Machinery safety assessment for the MD‑1.", stake: 25, position: 2, sub: [4, "submitted"] },
    { id: 7, parent_id: 1, kind: "service", slug: "integration", name: "Integration support",
      summary: "Fitting the range into a customer's site and workflow.", stake: 10, position: 4, sub: [3] },
    { id: 8, parent_id: 1, kind: "capability", slug: "machining", name: "Precision machining",
      summary: "In-range machining of drive and joint parts.", stake: 5, position: 5, sub: [5, "submitted"] }
];

/* Who originates which part. The portfolio's originator also holds
   every part below it until someone else is accepted for one. */
var DEMO_ORIGINATIONS = [
    { id: 1, component_id: 1, party_id: 1, sub: [1] },
    { id: 2, component_id: 5, party_id: 2, sub: [2] },              // accepted by Thandi
    { id: 3, component_id: 3, party_id: 3, sub: [3, "submitted"] }  // Lerato applying for the arm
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
      assignee_id: 1, progress: "done", stake: 0, hours: 16, completed_at: "2026-11-04T08:00:00Z", sub: [1] },
    { id: 2, component_id: 5, parent_id: null, title: "Drive module", assignee_id: 2, progress: "in_progress", stake: 10, hours: 80, sub: [2] },
    { id: 3, component_id: 5, parent_id: 2, title: "Drive module CAD", assignee_id: 2, progress: "done", stake: 8, hours: 40,        // Pieter, in his paid position: no stake
      completed_at: "2026-12-01T15:00:00Z", sub: [2] },
    { id: 4, component_id: 5, parent_id: 2, title: "Gearbox selection", assignee_id: 4, progress: "done", stake: 4, hours: 24,
      completed_at: "2026-12-12T09:00:00Z", sub: [2] },        // Sipho, unpaid: earns its stake
    { id: 5, component_id: 5, parent_id: null, title: "Motor controller firmware", assignee_id: 3, progress: "done", stake: 12, hours: 120, sub: [3] },
    { id: 6, component_id: 5, parent_id: null, title: "Chassis frame", assignee_id: null, progress: "open", stake: 10, hours: 60, sub: [4, "submitted"] },
    { id: 8, component_id: 5, parent_id: null, title: "Chassis frame from aluminium extrusion",
      assignee_id: null, progress: "open", stake: 10, hours: 70, sub: [5, "submitted"] },
    { id: 7, component_id: 3, parent_id: null, title: "Arm reach and payload study", assignee_id: null, progress: "open", stake: 5, hours: 30, sub: [3, "submitted"] }
].map(function (t, i) {
    t.description = t.description || "";
    t.completed_at = t.completed_at || null;
    t.hours = t.hours || null;
    t.position = i + 1;
    return t;
});

var DEMO_INVESTMENTS = [
    { id: 1, component_id: 1, party_id: 1, kind: "money", description: "Seed capital", value: 150000, hours: null,
      return_kind: "repayment", return_rate: 0, return_terms: "Repaid from the range's first revenue.", sub: [1] },
    { id: 2, component_id: 2, party_id: 5, kind: "money", description: "Prototype funding", value: 250000, hours: null,
      return_kind: "revenue_share", return_rate: 5, return_terms: "5% of MD‑1 revenue until 2× is returned.", sub: [5] },
    { id: 3, component_id: 5, party_id: 5, kind: "asset", description: "CNC machining, 40 h", value: 32000, hours: null,
      return_kind: "in_kind", return_rate: null, return_terms: "First two production MD‑1 units at cost.", sub: [5] },
    { id: 4, component_id: 3, party_id: 4, kind: "time", description: "Evenings on the arm's kinematics", value: 45000, hours: 150,
      return_kind: "revenue_share", return_rate: 1.5, return_terms: "1.5% of MD‑Arm revenue.", sub: [4] },
    { id: 5, component_id: 2, party_id: 2, kind: "money", description: "Bridging loan", value: 60000, hours: null,
      return_kind: "repayment", return_rate: 8, return_terms: "Repaid within 18 months at 8% a year.", sub: [2] },
    { id: 6, component_id: 7, party_id: 3, kind: "money", description: "Community contribution", value: 2000, hours: null,
      return_kind: "none", return_rate: null, return_terms: "A donation.", sub: [3] }
];

var DEMO_COMPANIES = [
    { id: 1, slug: "nkosi-robotics", name: "Nkosi Robotics",
      summary: "Robots for small and medium workshops, farms and warehouses.", discount_rate: 40 }
];

/* The founder owns the whole company; 10% of it is allocated to the
   portfolio (its root stake), out of her holding. */
var DEMO_HOLDINGS = [
    { id: 1, company_id: 1, party_id: 1, percent: 100 }
];

/* Only originators price stakes, by offering part of one. Karoo
   bought 20% of the MD‑1's stake (0.6% of the company) for R21,000 —
   which values the company at R3.5m. The arm's offering is still open. */
/* Opened to investors: 30% of MD-1's stake (on 2026-12-08) and 20% of
   MD-Arm's (2026-12-01); Pieter asks to open 15% of the prototype. The
   system prices them. */
var DEMO_OFFERINGS = [
    { id: 1, component_id: 2, stake: 30, terms: "Ownership only; no say in the product.", sub: [1], by: 1, at: "2026-12-08T09:00:00Z" },
    { id: 2, component_id: 3, stake: 20, terms: "Ownership only.", sub: [1], by: 1, at: "2026-12-01T09:00:00Z" },
    { id: 3, component_id: 5, stake: 15, terms: "For tooling.", sub: [2, "submitted"] }
];

/* Karoo bought 10% of MD-1's stake (0.3% of the company) two days after
   it opened: the estimate (R543,000) × demand 0.98 — the company's first
   purchase, so it set the value outright (R532,193) and MD-1's
   multiplier restarted at 1.1. Then 5% of MD-Arm's stake (0.125% of the
   company) at demand 0.87, two weeks after it opened: a small purchase
   below demand, so it pulls the value down a little (R522,836). */
var DEMO_PURCHASES = [
    { id: 1, component_id: 2, offering_id: 1, party_id: 5, stake: 10, percent: 0.3, multiplier: 0.9801, value_before: 543000,
      price: 1596.58, value_after: 532193, created_at: "2026-12-10T12:00:00Z" },
    { id: 2, component_id: 3, offering_id: 2, party_id: 5, stake: 5, percent: 0.125, multiplier: 0.8677, value_before: 532193,
      price: 577.23, value_after: 522836, created_at: "2026-12-15T12:00:00Z" }
];

/* Forecasts: each part's own revenue and cost per year, [low, likely,
   high] — low is the pessimistic case. Accepted on 2026-12-16, after
   both purchases, so the estimate those purchases started from is
   unchanged. Karoo suggests a more optimistic MD‑1 forecast. */
function demoYear(year, revenue, cost) {
    return { year: year, revenue_low: revenue[0], revenue_likely: revenue[1], revenue_high: revenue[2],
             cost_low: cost[0], cost_likely: cost[1], cost_high: cost[2] };
}

var DEMO_FORECAST_AT = "2026-12-16T09:00:00Z";

var DEMO_FORECASTS = [
    { id: 1, component_id: 2, sub: [1], at: DEMO_FORECAST_AT, years: [                 // MD-1 Mobile Base
        demoYear(2027, [270000, 540000, 810000], [660000, 620000, 700000]),
        demoYear(2028, [810000, 1620000, 2430000], [1100000, 1250000, 1600000]),
        demoYear(2029, [1350000, 2700000, 4050000], [1400000, 1900000, 2500000]),
        demoYear(2030, [1800000, 3600000, 5400000], [1700000, 2450000, 3200000]),
        demoYear(2031, [2250000, 4500000, 6750000], [2000000, 3000000, 3900000])] },
    { id: 2, component_id: 3, sub: [3], at: DEMO_FORECAST_AT, years: [                 // MD-Arm, sells from 2028
        demoYear(2028, [150000, 400000, 700000], [600000, 650000, 750000]),
        demoYear(2029, [500000, 1200000, 2000000], [800000, 1000000, 1300000]),
        demoYear(2030, [900000, 2000000, 3200000], [1000000, 1400000, 1900000]),
        demoYear(2031, [1300000, 2800000, 4400000], [1200000, 1800000, 2400000])] },
    { id: 3, component_id: 7, sub: [3], at: DEMO_FORECAST_AT, years: [                 // Integration support
        demoYear(2027, [90000, 180000, 270000], [90000, 120000, 160000]),
        demoYear(2028, [180000, 360000, 540000], [150000, 230000, 310000]),
        demoYear(2029, [270000, 540000, 810000], [210000, 330000, 450000]),
        demoYear(2030, [360000, 720000, 1080000], [260000, 430000, 600000]),
        demoYear(2031, [450000, 900000, 1350000], [310000, 520000, 740000])] },
    { id: 4, component_id: 5, sub: [2], at: DEMO_FORECAST_AT, years: [                 // the prototype: cost only
        demoYear(2027, [0, 0, 0], [600000, 480000, 420000])] },
    { id: 5, component_id: 2, sub: [5, "submitted", 1], years: [                       // Karoo: MD-1 sells faster
        demoYear(2027, [400000, 650000, 900000], [680000, 640000, 720000]),
        demoYear(2028, [1000000, 1950000, 2900000], [1150000, 1350000, 1700000]),
        demoYear(2029, [1600000, 3250000, 4800000], [1500000, 2100000, 2800000]),
        demoYear(2030, [2200000, 4300000, 6400000], [1850000, 2700000, 3600000]),
        demoYear(2031, [2700000, 5400000, 8100000], [2200000, 3300000, 4400000])] }
];

/* Sipho puts his earned stake up for sale; no one has bought it yet,
   so he may sell it to the company (its budget can pay). */
var DEMO_SALES = [
    { id: 1, company_id: 1, seller_id: 4, kind: "earned", percent: 0.048, status: "open",
      buyer_id: null, paid: null, closed_at: null, created_at: "2026-12-14T09:00:00Z" }
];

/* The ledger: [kind, amount, from component, to component (null = the
   company's own budget), party, on, description, source]. */
var DEMO_TRANSFERS = [
    ["investment", 150000, null, 1, 1, "2026-11-03", "Seed capital", ["investments", 1]],
    ["investment", 250000, null, 2, 5, "2026-11-03", "Prototype funding", ["investments", 2]],
    ["investment", 60000, null, 2, 2, "2026-11-03", "Bridging loan", ["investments", 5]],
    ["investment", 2000, null, 7, 3, "2026-11-03", "Community contribution", ["investments", 6]],
    ["grant", 1500, null, 4, null, "2026-12-06", "Launch program start-up", null],
    ["service", 20000, 2, 5, null, "2026-11-20", "Prototype build, first batch", null],
    ["expense", 8500, 5, null, null, "2026-11-25", "Motors and drivers", null],
    ["revenue", 12000, null, 7, null, "2026-12-05", "Pilot site survey", null],
    ["levy", 1800, 7, null, null, "2026-12-05", "15% of Pilot site survey", ["transfers", 8]],
    ["purchase", 1596.58, null, 2, 5, "2026-12-10", "10% of MD‑1 Mobile Base", ["purchases", 1]],
    ["purchase", 577.23, null, 3, 5, "2026-12-15", "5% of MD‑Arm 6‑axis", ["purchases", 2]],
    /* After the latest purchase: the first MD-1 sold, which lifts the
       projected value and so the company's value in proportion. (The
       prototype's expense above is in its 2026 cost, before and after.) */
    ["revenue", 95000, null, 2, null, "2026-12-18", "First pilot MD‑1 unit", null],
    ["levy", 14250, 2, null, null, "2026-12-18", "15% of First pilot MD‑1 unit", ["transfers", 12]]
];

/* Throw away every change and write the demo again (header button).
   Asks first: everything entered in this browser is lost. */
function resetDemo() {
    if (!window.confirm("Reset to the demo? Everything you have added or changed in this browser is lost.")) return;
    try {
        localStorage.removeItem("demo_version");
        localStorage.removeItem("acting_party");
    } catch (e) { /* blocked */ }
    seedDemo();
    closeSubmit();
    refresh();
    openHome();
}

function seedDemo() {
    if (localStorage.getItem("demo_version") === String(DEMO_VERSION)) return;

    saveLocal("parties", DEMO_PARTIES.map(function (p) {
        return { id: p.id, name: p.name, kind: p.kind, created_at: DEMO_AT };
    }));
    saveLocal("companies", DEMO_COMPANIES.map(function (c) {
        return { id: c.id, slug: c.slug, name: c.name, summary: c.summary, discount_rate: c.discount_rate, created_at: DEMO_AT };
    }));
    saveLocal("holdings", DEMO_HOLDINGS.map(function (h) {
        return { id: h.id, company_id: h.company_id, party_id: h.party_id, percent: h.percent, created_at: DEMO_AT };
    }));
    saveLocal("components", demoRows("components", DEMO_COMPONENTS, { company_id: null, created_at: DEMO_AT }));
    saveLocal("originations", demoRows("originations", DEMO_ORIGINATIONS, { created_at: DEMO_AT }));
    saveLocal("positions", demoRows("positions", DEMO_POSITIONS, { created_at: DEMO_AT }));
    saveLocal("appointments", demoRows("appointments", DEMO_APPOINTMENTS, { created_at: DEMO_AT }));
    saveLocal("tasks", demoRows("tasks", DEMO_TASKS, { created_at: DEMO_AT }));
    saveLocal("investments", demoRows("investments", DEMO_INVESTMENTS, { created_at: DEMO_AT }));
    saveLocal("offerings", demoRows("offerings", DEMO_OFFERINGS, { created_at: DEMO_AT }));
    saveLocal("forecasts", demoRows("forecasts", DEMO_FORECASTS, { created_at: DEMO_AT }));
    saveLocal("purchases", DEMO_PURCHASES);
    saveLocal("sales", DEMO_SALES);
    saveLocal("transfers", DEMO_TRANSFERS.map(function (t, i) {
        return { id: i + 1, company_id: 1, kind: t[0], amount: t[1], from_component_id: t[2], to_component_id: t[3],
                 party_id: t[4], source_model: t[7] ? t[7][0] : null, source_id: t[7] ? t[7][1] : null,
                 description: t[6], on: t[5], recorded_by: 1, created_at: DEMO_AT };
    }));
    saveLocal("scores", DEMO_SCORES.map(function (sc, i) {
        return { id: i + 1, submission_model: sc[0], submission_id: sc[1], party_id: sc[2],
                 value: sc[3], created_at: DEMO_AT };
    }));

    try { localStorage.setItem("demo_version", String(DEMO_VERSION)); } catch (e) { /* blocked */ }
}
