/* ============================================================
   demo.js — the offline seed.

   Fills every model in localStorage from one small example: Thandi
   starts Nkosi Robotics and owns all of it, allocates 10% of the
   company to the "Medium duty robotics" portfolio as its originator,
   and puts one product under it, the MD‑1 Mobile Base, which Pieter
   originates. Both carry a full five-year forecast, accepted before
   anything was sold, so the forecasts set the company's starting
   value. Karoo then buys part of the MD‑1's stake twice, and the first
   pilot unit is sold — each moves the value. So a visitor lands on a
   populated app. All models are rewritten whenever DEMO_VERSION
   changes, so an edit here reaches browsers that already hold an
   older copy. Keep the rows in step with the README's Models section.

   dev-only: once an online build exists it reads the real back end
   and this file stays out of its map.
   ============================================================ */

var DEMO_VERSION = 19;

var DEMO_AT = "2026-11-02T09:00:00Z";      // one timestamp for every seeded row

/* Individual scores, all kept: [submission_model, submission_id,
   scorer party, value]. A submission's combined `score` is derived from
   these below — summed here only because the real scoring mechanism is
   a separate concern, connected later. */
var DEMO_SCORES = [
    ["positions", 4, 3, 4], ["positions", 4, 4, 4],
    ["appointments", 4, 1, 3], ["appointments", 4, 3, 3],
    ["tasks", 6, 1, 4], ["tasks", 6, 3, 3],
    ["tasks", 7, 3, 2], ["tasks", 7, 4, 2],
    ["forecasts", 3, 1, 3], ["forecasts", 3, 4, 4]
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
    { id: 2, name: "Pieter van Wyk", kind: "person" },            // originates the MD-1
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

/* One portfolio, one product. */
var DEMO_COMPONENTS = [
    { id: 1, parent_id: null, kind: "portfolio", slug: "md-robotics", name: "Medium duty robotics",
      summary: "Mobile robots for 20–100 kg payloads in workshops, farms and warehouses.",
      company_id: 1, stake: 10, position: 1, sub: [1] },
    { id: 2, parent_id: 1, kind: "product", slug: "md-1", name: "MD‑1 Mobile Base",
      summary: "Four-wheel differential base, 80 kg payload, 6 h runtime.", stake: 60, position: 1, sub: [1] }
];

/* Thandi originates the portfolio; Pieter was accepted for the MD-1. */
var DEMO_ORIGINATIONS = [
    { id: 1, component_id: 1, party_id: 1, sub: [1] },
    { id: 2, component_id: 2, party_id: 2, sub: [2] }
];

var DEMO_POSITIONS = [
    { id: 1, component_id: 2, title: "Mechanical engineer", description: "Chassis, drive modules and wheel assemblies.",
      pay: 38000, pay_period: "month", openings: 1, sub: [2] },
    { id: 2, component_id: 2, title: "Firmware developer", description: "Motor control and the safety controller.",
      pay: 36000, pay_period: "month", openings: 1, sub: [2] },
    { id: 3, component_id: 1, title: "Portfolio coordinator", description: "Keeps the breakdown current and submissions moving.",
      pay: 3000, pay_period: "week", openings: 1, sub: [1] },
    /* A change to an accepted row is a new submission that replaces it. */
    { id: 4, component_id: 2, title: "Mechanical engineer", description: "Chassis, drive modules and wheel assemblies.",
      pay: 42000, pay_period: "month", openings: 1, sub: [2, "submitted", 1] }
];

var DEMO_APPOINTMENTS = [
    { id: 1, position_id: 1, party_id: 2, starts_on: "2026-11-09", ends_on: null, sub: [2] },
    { id: 2, position_id: 2, party_id: 3, starts_on: "2026-11-16", ends_on: null, sub: [3] },
    { id: 3, position_id: 3, party_id: 1, starts_on: "2026-11-02", ends_on: null, sub: [1] },
    { id: 4, position_id: 2, party_id: 4, starts_on: "2027-01-04", ends_on: null, sub: [4, "submitted"] }
];

var DEMO_TASKS = [
    /* Each part's originator task, created with it; the MD-1's moved
       from Thandi, who created it, to Pieter, its first originator. */
    { id: 1, component_id: 1, parent_id: null, kind: "originator", title: "Originate Medium duty robotics",
      assignee_id: 1, progress: "done", stake: 2, completed_at: "2026-11-03T10:00:00Z", position: 0, sub: [1] },
    { id: 8, component_id: 2, parent_id: null, kind: "originator", title: "Originate MD‑1 Mobile Base",
      assignee_id: 2, progress: "done", stake: 2, completed_at: "2026-11-03T10:00:00Z", position: 0, sub: [1] },
    { id: 2, component_id: 2, parent_id: null, title: "Drive module", assignee_id: 2, progress: "in_progress", stake: 10, hours: 80, sub: [2] },
    { id: 3, component_id: 2, parent_id: 2, title: "Drive module CAD", assignee_id: 2, progress: "done", stake: 8, hours: 40,        // Pieter, in his paid position: no stake
      completed_at: "2026-12-01T15:00:00Z", sub: [2] },
    { id: 4, component_id: 2, parent_id: 2, title: "Gearbox selection", assignee_id: 4, progress: "done", stake: 4, hours: 24,
      completed_at: "2026-12-12T09:00:00Z", sub: [2] },        // Sipho, unpaid: earns its stake
    { id: 5, component_id: 2, parent_id: null, title: "Motor controller firmware", assignee_id: 3, progress: "done", stake: 12, hours: 120, sub: [3] },
    { id: 6, component_id: 2, parent_id: null, title: "Chassis frame", assignee_id: null, progress: "open", stake: 10, hours: 60, sub: [4, "submitted"] },
    { id: 7, component_id: 2, parent_id: null, title: "Chassis frame from aluminium extrusion",
      assignee_id: null, progress: "open", stake: 10, hours: 70, sub: [5, "submitted"] }
].map(function (t, i) {
    t.description = t.description || "";
    t.completed_at = t.completed_at || null;
    t.hours = t.hours || null;
    t.kind = t.kind || "work";
    if (t.position === undefined) t.position = i + 1;
    return t;
});

var DEMO_INVESTMENTS = [
    { id: 1, component_id: 1, party_id: 1, kind: "money", description: "Seed capital", value: 150000, hours: null,
      return_kind: "repayment", return_rate: 0, return_terms: "Repaid from the range's first revenue.", sub: [1] },
    { id: 2, component_id: 2, party_id: 5, kind: "money", description: "Prototype funding", value: 250000, hours: null,
      return_kind: "revenue_share", return_rate: 5, return_terms: "5% of MD‑1 revenue until 2× is returned.", sub: [5] },
    { id: 3, component_id: 2, party_id: 5, kind: "asset", description: "CNC machining, 40 h", value: 32000, hours: null,
      return_kind: "in_kind", return_rate: null, return_terms: "First two production MD‑1 units at cost.", sub: [5] },
    { id: 4, component_id: 2, party_id: 4, kind: "time", description: "Evenings on the drive kinematics", value: 45000, hours: 150,
      return_kind: "revenue_share", return_rate: 1.5, return_terms: "1.5% of MD‑1 revenue.", sub: [4] },
    { id: 5, component_id: 2, party_id: 2, kind: "money", description: "Bridging loan", value: 60000, hours: null,
      return_kind: "repayment", return_rate: 8, return_terms: "Repaid within 18 months at 8% a year.", sub: [2] }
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

/* Forecasts: each part's own revenue and cost per year, [low, likely,
   high] — low is the pessimistic case. Costs include the positions'
   pay. Accepted on 2026-11-05, before anything was sold, so they set
   the company's starting value. Karoo suggests a more optimistic MD‑1
   forecast. */
function demoYear(year, revenue, cost) {
    return { year: year, revenue_low: revenue[0], revenue_likely: revenue[1], revenue_high: revenue[2],
             cost_low: cost[0], cost_likely: cost[1], cost_high: cost[2] };
}

var DEMO_FORECAST_AT = "2026-11-05T09:00:00Z";

var DEMO_FORECASTS = [
    { id: 1, component_id: 2, sub: [2], at: DEMO_FORECAST_AT, years: [                 // MD-1: pilots only in 2026, ~8 units in 2027
        demoYear(2026, [0, 0, 90000], [280000, 250000, 220000]),
        demoYear(2027, [720000, 1440000, 2160000], [1550000, 1700000, 2000000]),
        demoYear(2028, [1620000, 3240000, 4860000], [2200000, 2600000, 3400000]),
        demoYear(2029, [2700000, 5400000, 8100000], [2900000, 3800000, 5300000]),
        demoYear(2030, [3780000, 7560000, 11340000], [3600000, 5000000, 7200000]),
        demoYear(2031, [4860000, 9720000, 14580000], [4300000, 6200000, 9100000])] },
    { id: 2, component_id: 1, sub: [1], at: DEMO_FORECAST_AT, years: [                 // the portfolio's own overhead
        demoYear(2026, [0, 0, 0], [30000, 25000, 22000]),
        demoYear(2027, [0, 0, 0], [184000, 160000, 144000]),
        demoYear(2028, [0, 0, 0], [196000, 170000, 153000]),
        demoYear(2029, [0, 0, 0], [207000, 180000, 162000]),
        demoYear(2030, [0, 0, 0], [219000, 190000, 171000]),
        demoYear(2031, [0, 0, 0], [230000, 200000, 180000])] },
    { id: 3, component_id: 2, sub: [5, "submitted", 1], years: [                       // Karoo: MD-1 sells faster
        demoYear(2026, [0, 0, 90000], [280000, 250000, 220000]),
        demoYear(2027, [860000, 1730000, 2590000], [1600000, 1800000, 2100000]),
        demoYear(2028, [1940000, 3890000, 5830000], [2350000, 2850000, 3700000]),
        demoYear(2029, [3240000, 6480000, 9720000], [3200000, 4250000, 5900000]),
        demoYear(2030, [4540000, 9070000, 13610000], [4000000, 5650000, 8100000]),
        demoYear(2031, [5830000, 11660000, 17500000], [4800000, 7000000, 10300000])] }
];

/* Pieter opened 30% of MD-1's stake to investors (accepted by Thandi on
   2026-12-08); the system prices it. */
var DEMO_OFFERINGS = [
    { id: 1, component_id: 2, stake: 30, terms: "Ownership only; no say in the product.", sub: [2], by: 1, at: "2026-12-08T09:00:00Z" }
];

/* Karoo buys twice from the MD-1: 10% of its stake (0.6% of the
   company) two days after it opened — the company's first purchase, so
   the estimate (the forecasts' likely projected value then) × demand
   sets the value outright — and 5% more (0.3%) five days later, at a
   multiplier above 1, which lifts it: R1,416,521 × 0.9789 = R1,386,632,
   then × 1.0461 ^ 0.3 = R1,405,508 (worked out with the app's own
   rules). */
var DEMO_PURCHASES = [
    { id: 1, component_id: 2, offering_id: 1, party_id: 5, stake: 10, percent: 0.6, multiplier: 0.9789, value_before: 1416521,
      price: 8319.79, value_after: 1386632, created_at: "2026-12-10T12:00:00Z" },
    { id: 2, component_id: 2, offering_id: 1, party_id: 5, stake: 5, percent: 0.3, multiplier: 1.0461, value_before: 1386632,
      price: 4351.67, value_after: 1405508, created_at: "2026-12-15T12:00:00Z" }
];

/* Sipho puts his earned stake (the gearbox task: 4% of MD-1's stake,
   0.24% of the company) up for sale; no one has bought it yet, so he
   may sell it to the company (its budget can pay). */
var DEMO_SALES = [
    { id: 1, company_id: 1, seller_id: 4, kind: "earned", percent: 0.24, status: "open",
      buyer_id: null, paid: null, closed_at: null, created_at: "2026-12-14T09:00:00Z" }
];

/* The ledger: [kind, amount, from component, to component (null = the
   company's own budget), party, on, description, source]. */
var DEMO_TRANSFERS = [
    ["investment", 150000, null, 1, 1, "2026-11-03", "Seed capital", ["investments", 1]],
    ["investment", 250000, null, 2, 5, "2026-11-03", "Prototype funding", ["investments", 2]],
    ["investment", 60000, null, 2, 2, "2026-11-03", "Bridging loan", ["investments", 5]],
    ["expense", 8500, 2, null, null, "2026-11-25", "Motors and drivers", null],
    ["purchase", 8319.79, null, 2, 5, "2026-12-10", "10% of MD‑1 Mobile Base", ["purchases", 1]],
    ["purchase", 4351.67, null, 2, 5, "2026-12-15", "5% of MD‑1 Mobile Base", ["purchases", 2]],
    /* After both purchases: the first pilot MD-1 sold, above the
       forecast for 2026, which lifts the projected value and so the
       company's value in proportion. */
    ["revenue", 95000, null, 2, null, "2026-12-18", "First pilot MD‑1 unit", null],
    ["levy", 14250, 2, null, null, "2026-12-18", "15% of First pilot MD‑1 unit", ["transfers", 7]],
    ["grant", 1500, null, 2, null, "2026-12-19", "Pilot site travel", null]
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
                 description: t[6], on: t[5], recorded_by: 1, created_at: t[5] + "T12:00:00Z" };   // recorded on its date
    }));
    saveLocal("scores", DEMO_SCORES.map(function (sc, i) {
        return { id: i + 1, submission_model: sc[0], submission_id: sc[1], party_id: sc[2],
                 value: sc[3], created_at: DEMO_AT };
    }));

    try { localStorage.setItem("demo_version", String(DEMO_VERSION)); } catch (e) { /* blocked */ }
}
