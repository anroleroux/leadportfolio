/* ============================================================
   Lead Portfolio — layout.js
   The shell the composer wraps around every component: the reactive
   core, the localStorage data layer, the demo seed, shared helpers
   and the router, then the components themselves.
   ============================================================ */

/* {{reactivity-js}} */

/* ---- The data layer ----
   One localStorage key per model, holding that model's JSON array.
   Relations are ids, joined in helpers rather than in storage. Ids
   are local and monotonic, mirroring a database auto-increment, so
   the same code keeps working when a back end lands behind //online
   markers. No models exist yet — see the README. */

function loadLocal(model) {
    try {
        return JSON.parse(localStorage.getItem(model)) || [];
    } catch (e) {
        return [];                      // storage blocked or corrupt → empty
    }
}

function saveLocal(model, rows) {
    shareValueCache = {};               /* values are derived from storage */
    try {
        localStorage.setItem(model, JSON.stringify(rows));
    } catch (e) { /* storage blocked → the page still works, nothing persists */ }
}

function nextLocalId(model) {
    return loadLocal(model).reduce(function (max, row) {
        return row.id > max ? row.id : max;
    }, 0) + 1;
}

/* {{demo-js}} */

/* ---- Lookups ----
   Only `accepted` rows are part of a portfolio. An accepted row is
   never edited: a change is a replacement submission (`replaces_id`),
   and once that is accepted the original is `superseded`. References
   to the original (a child's parent_id, an appointment's position_id
   …) are not rewritten either; they are followed to the current
   version with currentId() when read. */

var SUBMISSION_MODELS = ["components", "originations", "offerings", "positions", "appointments", "tasks", "investments", "forecasts"];

function byPosition(a, b) { return a.position - b.position; }
function isAccepted(row) { return row.status === "accepted"; }
function isSubmitted(row) { return row.status === "submitted"; }

/* Shown in the structure: accepted rows and new submissions — not
   superseded rows, and not pending changes (those wait in the queue). */
function isShown(row) {
    return row.status === "accepted" || (row.status === "submitted" && !row.replaces_id);
}

function findBy(model, key, value) {
    return loadLocal(model).filter(function (row) { return row[key] === value; })[0];
}

function rowById(model, id) { return findBy(model, "id", id); }
function partyById(id) { return rowById("parties", id); }
function componentById(id) { return rowById("components", id); }
function parties() { return loadLocal("parties"); }
function companies() { return loadLocal("companies"); }
function companyById(id) { return rowById("companies", id); }
function companyBySlug(slug) { return findBy("companies", "slug", slug); }

/* Follow accepted replacements from a row to its current version. */
function currentId(model, id) {
    if (id === null || id === undefined) return id;
    var rows = loadLocal(model), seen = 0;
    for (;;) {
        var next = rows.filter(function (r) { return r.replaces_id === id && r.status !== "submitted"; })[0];
        if (!next || ++seen > 100) return id;
        id = next.id;
    }
}

/* A component by slug: a row and its replacements share one; the
   current accepted version wins, else a new submission. */
function componentBySlug(slug) {
    var rows = loadLocal("components").filter(function (c) { return c.slug === slug && isShown(c); });
    return rows.filter(isAccepted)[0] || rows[0];
}

/* Root components: the portfolios, all or one company's. */
function portfolios(companyId) {
    return loadLocal("components").filter(function (c) {
        return c.parent_id === null && isShown(c) && (companyId === undefined || c.company_id === companyId);
    }).sort(byPosition);
}

/* A component's shown children, in order. */
function childrenOf(id) {
    return loadLocal("components").filter(function (c) {
        return c.parent_id !== null && isShown(c) && currentId("components", c.parent_id) === id;
    }).sort(byPosition);
}

/* Every shown component under a root (not the root itself), any depth. */
function descendantsOf(rootId) {
    var out = [], frontier = [rootId];
    while (frontier.length) {
        childrenOf(frontier.shift()).forEach(function (c) { out.push(c); frontier.push(c.id); });
    }
    return out;
}

/* Walk up to the portfolio a component belongs to. */
function rootOf(id) {
    var c = componentById(id), guard = 0;
    while (c && c.parent_id !== null && guard++ < 100) c = componentById(currentId("components", c.parent_id));
    return c;
}

/* Rows of a model on one component (following replaced components). */
function rowsOn(model, componentId) {
    return loadLocal(model).filter(function (r) { return currentId("components", r.component_id) === componentId; });
}

/* Rows of a model anywhere in a portfolio (root included). */
function rowsInPortfolio(model, rootId) {
    var ids = [rootId].concat(descendantsOf(rootId).map(function (c) { return c.id; }));
    return loadLocal(model).filter(function (r) { return ids.indexOf(currentId("components", r.component_id)) !== -1; });
}

function appointmentsInPortfolio(rootId) {
    var ids = rowsInPortfolio("positions", rootId).map(function (p) { return p.id; });
    return loadLocal("appointments").filter(function (a) { return ids.indexOf(currentId("positions", a.position_id)) !== -1; });
}

function originationsInPortfolio(rootId) {
    var ids = [rootId].concat(descendantsOf(rootId).map(function (c) { return c.id; }));
    return loadLocal("originations").filter(function (o) { return ids.indexOf(currentId("components", o.component_id)) !== -1; });
}

/* Every submission in a portfolio not yet accepted, as {model, row}. */
function pendingSubmissions(rootId) {
    var all = loadLocal("components").filter(function (c) {
        return c.parent_id !== null && rootOf(c.id) && rootOf(c.id).id === rootId;
    }).map(function (r) { return { model: "components", row: r }; });
    ["positions", "tasks", "investments", "offerings", "forecasts"].forEach(function (m) {
        rowsInPortfolio(m, rootId).forEach(function (r) { all.push({ model: m, row: r }); });
    });
    appointmentsInPortfolio(rootId).forEach(function (r) { all.push({ model: "appointments", row: r }); });
    originationsInPortfolio(rootId).forEach(function (r) { all.push({ model: "originations", row: r }); });
    return all.filter(function (s) { return isSubmitted(s.row); });
}

function pendingIn(rootId) { return pendingSubmissions(rootId).length; }

/* ---- Originators ----
   Any component can have its own originator: the party of its latest
   accepted origination. A component without one is held by the
   nearest originator above it. */

function ownOriginatorOf(componentId) {
    var mine = loadLocal("originations").filter(function (o) {
        return currentId("components", o.component_id) === componentId && isAccepted(o);
    }).sort(function (a, b) { return a.accepted_at < b.accepted_at ? 1 : -1; });
    return mine.length ? mine[0].party_id : null;
}

/* Whoever first originated a component (earliest accepted
   origination): its originator task goes to them, and stays theirs
   when someone else takes the component over. */
function firstOriginatorOf(componentId) {
    var mine = loadLocal("originations").filter(function (o) {
        return currentId("components", o.component_id) === componentId && isAccepted(o);
    }).sort(function (a, b) { return a.accepted_at < b.accepted_at ? -1 : 1; });
    return mine.length ? mine[0].party_id : null;
}

/* The originator holding a component: its own, else the nearest above. */
function originatorOf(componentId) {
    var c = componentById(componentId), guard = 0;
    while (c && guard++ < 100) {
        var own = ownOriginatorOf(c.id);
        if (own) return own;
        if (c.parent_id === null) return null;
        c = componentById(currentId("components", c.parent_id));
    }
    return null;
}

/* ---- Seams ----
   Mechanisms are separate concerns, connected later. The domain calls
   only these functions; replace their bodies to plug one in. */

/* Who decides on a component: for now the originator holding it. */
function authorityOf(componentId) {
    return originatorOf(componentId);
}

/* Who accepts a submission on a component: the first originator up
   the tree — its own, then each own originator above — who isn't the
   submitter. The originator at the top stays in control: with no one
   above them, they accept their own (see docs/edge-cases.md). */
function approverOf(componentId, submitterId) {
    var chain = [], c = componentById(componentId), guard = 0;
    while (c && guard++ < 100) {
        var own = ownOriginatorOf(c.id);
        if (own && chain.indexOf(own) === -1) chain.push(own);
        if (c.parent_id === null) break;
        c = componentById(currentId("components", c.parent_id));
    }
    var other = chain.filter(function (p) { return p !== submitterId; })[0];
    return other || (chain.indexOf(submitterId) !== -1 ? submitterId : null);
}

/* A submission's combined score from all of its individual scores
   (every score is kept in `scores`). Placeholder: the sum. */
function combineScores(scores) {
    return scores.length ? scores.reduce(function (sum, s) { return sum + s.value; }, 0) : null;
}

/* The part of revenue a component pays the company. */
function levyRate(companyId) {
    return 0.15;
}

var SCORE_SCALE = [1, 2, 3, 4, 5];   // what the score buttons offer

/* The stake of a component's originator task, in percent of the
   component's: created accepted and completed with every new
   component, so no one else can take it. */
var ORIGINATOR_STAKE = 2;

/* ---- Ownership ----
   A company is owned through holdings (percent of the company). An
   owner allocates part of their holding to a portfolio as its root
   stake; every component's stake is a percent of its parent's, and a
   task's or offering's stake a percent of its component's. All
   percentages here are converted to percent *of the company*.

   Within a component's stake: an offering reserves the stake it opens: what is bought is the
   buyers', the rest is held; children and tasks take
   their parts; the rest is held by the originator. A completed task's
   stake is earned by whoever did it — unless they held a paid position
   on the component then, when it stays with the originator. The
   originator task is always earned, by the component's creator until
   it moves to the first originator. Only accepted rows count. */

function directHolding(companyId, partyId) {
    return loadLocal("holdings").filter(function (h) { return h.company_id === companyId && h.party_id === partyId; })
        .reduce(function (sum, h) { return sum + h.percent; }, 0);
}

/* What an owner has given to portfolios (the roots they started). */
function allocatedBy(companyId, partyId) {
    return portfolios(companyId).filter(function (r) { return isAccepted(r) && r.submitted_by === partyId; })
        .reduce(function (sum, r) { return sum + r.stake; }, 0);
}

/* Direct holding still free: not allocated, sold or up for sale. */
function availableHolding(companyId, partyId) {
    return sellable(companyId, partyId, "direct");
}

/* A component's stake as percent of the company. */
function companyStake(componentId) {
    var c = componentById(componentId), pct = 100, guard = 0;
    while (c && guard++ < 100) {
        pct = pct * c.stake / 100;
        if (c.parent_id === null) return pct;
        c = componentById(currentId("components", c.parent_id));
    }
    return 0;
}

/* The accepted rows that take a part of a component's stake. */
function stakeTakers(componentId) {
    return {
        components: childrenOf(componentId).filter(isAccepted),
        tasks: rowsOn("tasks", componentId).filter(isAccepted),
        offerings: rowsOn("offerings", componentId).filter(isAccepted)
    };
}

/* Room left in a component's stake (percent of it), leaving out one
   row (the one a replacement would supersede). */
function stakeLeft(componentId, exceptModel, exceptId) {
    var takers = stakeTakers(componentId), used = 0;
    Object.keys(takers).forEach(function (m) {
        takers[m].forEach(function (r) { if (!(m === exceptModel && r.id === exceptId)) used += r.stake || 0; });
    });
    return Math.max(0, 100 - used);
}

/* Did a party hold a paid position on a component on a date? */
function heldPositionOn(partyId, componentId, date) {
    var day = String(date).slice(0, 10);
    return loadLocal("appointments").some(function (a) {
        var p = rowById("positions", currentId("positions", a.position_id));
        return a.party_id === partyId && isAccepted(a) && p && currentId("components", p.component_id) === componentId &&
               a.starts_on <= day && (!a.ends_on || a.ends_on >= day);
    });
}

/* Whoever earns a completed task's stake, or null (not completed, or
   done in a paid position — then it stays with the originator). The
   originator task is earned whatever position its party holds. */
function earnerOf(t) {
    if (!t.completed_at || !t.assignee_id) return null;
    if (isOriginatorTask(t)) return t.assignee_id;
    return heldPositionOn(t.assignee_id, currentId("components", t.component_id), t.completed_at) ? null : t.assignee_id;
}

/* ---- The originator task ----
   Every new component gets one: accepted and completed at once, its
   stake earned by whoever created the component. It moves once, to the
   first originator accepted, and never again. */

function isOriginatorTask(t) { return t.kind === "originator"; }

function originatorTaskOf(componentId) {
    return rowsOn("tasks", componentId).filter(function (t) { return isOriginatorTask(t) && isAccepted(t); })[0] || null;
}

function createOriginatorTask(component, at) {
    var rows = loadLocal("tasks");
    rows.push({ id: nextLocalId("tasks"), component_id: component.id, parent_id: null, kind: "originator",
                title: "Originate " + component.name, description: "", assignee_id: component.submitted_by,
                progress: "done", stake: ORIGINATOR_STAKE, hours: null, completed_at: at, position: 0,
                created_at: at, submitted_by: component.submitted_by, replaces_id: null, score: null,
                status: "accepted", accepted_at: at, accepted_by: component.accepted_by });
    saveLocal("tasks", rows);
}

/* What a party earned from originator tasks that can still move to a
   first originator (percent of the company): not theirs to sell yet. */
function movableOriginatorStake(companyId, partyId) {
    return loadLocal("tasks").filter(function (t) {
        if (!isOriginatorTask(t) || t.assignee_id !== partyId) return false;
        var c = currentId("components", t.component_id), root = rootOf(c);
        return root && root.company_id === companyId && !firstOriginatorOf(c);
    }).reduce(function (sum, t) { return sum + companyStake(currentId("components", t.component_id)) * t.stake / 100; }, 0);
}

/* A component's open offering (accepted, current), or null. */
function offeringOf(componentId) {
    return rowsOn("offerings", componentId).filter(isAccepted)[0] || null;
}

/* Hand out a component's stake (pct, percent of the company) to its
   owners by calling add(partyId, "held" | "earned" | "bought", pct). */
function spreadStake(c, pct, add) {
    var holder = originatorOf(c.id), takers = stakeTakers(c.id), left = 100;
    takers.components.forEach(function (k) {
        left -= k.stake;
        spreadStake(k, pct * k.stake / 100, add);
    });
    takers.tasks.forEach(function (t) {
        if (!t.stake) return;
        left -= t.stake;
        var earner = earnerOf(t);
        add(earner || holder, earner ? "earned" : "held", pct * t.stake / 100);
    });
    takers.offerings.forEach(function (o) { left -= o.stake; });   /* sold part bought, the rest held */
    rowsOn("purchases", c.id).forEach(function (pu) { add(pu.party_id, "bought", pct * pu.stake / 100); });
    var unsold = takers.offerings.reduce(function (sum, o) { return sum + o.stake; }, 0) -
                 rowsOn("purchases", c.id).reduce(function (sum, pu) { return sum + pu.stake; }, 0);
    add(holder, "held", pct * Math.max(0, unsold) / 100);
    add(holder, "held", pct * Math.max(0, left) / 100);
}

function ownershipTally() {
    var out = {};
    function add(partyId, key, pct) {
        if (!partyId || !pct) return;
        out[partyId] = out[partyId] || { direct: 0, held: 0, earned: 0, bought: 0 };
        out[partyId][key] += pct;
    }
    return { out: out, add: add };
}

/* Who owns what of a company: { partyId: { direct, held, earned,
   bought } }, all in percent of the company, plus "company" for what
   it bought back. Direct is the holding left after allocating to
   portfolios. Sales then move what was sold to the buyer: a direct
   holding stays direct, an earned or bought stake becomes bought. */
function ownershipOf(companyId) {
    var t = ownershipTally();
    loadLocal("holdings").filter(function (h) { return h.company_id === companyId; }).forEach(function (h) {
        t.add(h.party_id, "direct", h.percent);
    });
    portfolios(companyId).filter(isAccepted).forEach(function (root) {
        t.add(root.submitted_by, "direct", -root.stake);
        spreadStake(root, root.stake, t.add);
    });
    salesOf(companyId).forEach(function (sa) {
        if (sa.status !== "sold" && sa.status !== "bought_back") return;
        t.add(sa.seller_id, sa.kind, -sa.percent);
        t.add(sa.status === "sold" ? sa.buyer_id : "company", sa.kind === "direct" ? "direct" : "bought", sa.percent);
    });
    return t.out;
}

/* ---- Selling stakes ----
   An owner may sell what they own outright — direct holding, earned
   or bought stakes (held stakes are sold through offerings) — to
   anyone. No one names a price: a sale goes at the company value. If no
   one buys, the company buys it back at that value, when its budget can
   pay. */

var SALE_KINDS = { direct: "Direct holding", earned: "Earned stake", bought: "Bought stake" };

function salesOf(companyId) {
    return loadLocal("sales").filter(function (sa) { return sa.company_id === companyId; });
}

/* How much of a kind a party may still put up for sale. */
function sellable(companyId, partyId, kind) {
    var own = (ownershipOf(companyId)[partyId] || {})[kind] || 0;
    var listed = salesOf(companyId).filter(function (sa) {
        return sa.status === "open" && sa.seller_id === partyId && sa.kind === kind;
    }).reduce(function (sum, sa) { return sum + sa.percent; }, 0);
    var movable = kind === "earned" ? movableOriginatorStake(companyId, partyId) : 0;
    return Math.max(0, Math.round((own - listed - movable) * 1e6) / 1e6);
}

function listSale(companyId, kind, percent) {
    var me = actingPartyId();
    if (!SALE_KINDS[kind] || !(percent > 0) || percent > sellable(companyId, me, kind)) return;
    var rows = loadLocal("sales");
    rows.push({ id: nextLocalId("sales"), company_id: companyId, seller_id: me, kind: kind, percent: percent,
                status: "open", buyer_id: null, paid: null, closed_at: null, created_at: nowIso() });
    saveLocal("sales", rows);
    refresh();
}

function buySale(id) {
    var sa = rowById("sales", id), me = actingPartyId();
    if (!sa || sa.status !== "open" || sa.seller_id === me) return;
    updateRow("sales", id, { status: "sold", buyer_id: me, paid: salePrice(sa), closed_at: nowIso() });
    refresh();
}

function withdrawSale(id) {
    var sa = rowById("sales", id);
    if (!sa || sa.status !== "open" || sa.seller_id !== actingPartyId()) return;
    updateRow("sales", id, { status: "withdrawn", closed_at: nowIso() });
    refresh();
}

/* What a sale costs now: its worth at the company value. A buyer pays it;
   so does the company buying it back. */
function salePrice(sa) {
    return Math.round(worth(sa.company_id, sa.percent) * 100) / 100;
}

function buyBackAmount(sa) { return salePrice(sa); }

/* Why the company can't buy a sale back, or null. */
function buyBackBlocker(sa) {
    var amount = buyBackAmount(sa);
    if (budgetOf(sa.company_id, null) < amount) return "The company budget can't pay " + money(amount) + " yet";
    return null;
}

function sellToCompany(id) {
    var sa = rowById("sales", id);
    if (!sa || sa.status !== "open" || sa.seller_id !== actingPartyId() || buyBackBlocker(sa)) return;
    var amount = buyBackAmount(sa), at = nowIso();
    updateRow("sales", id, { status: "bought_back", paid: amount, closed_at: at });
    recordTransfer({ company_id: sa.company_id, kind: "buyback", amount: amount, from_component_id: null,
                     to_component_id: null, party_id: sa.seller_id, source_model: "sales", source_id: sa.id,
                     on: at.slice(0, 10), description: pct(sa.percent) + " of the company, " + SALE_KINDS[sa.kind].toLowerCase() });
    refresh();
}

/* The same, within one component's stake. */
function ownershipWithin(componentId) {
    var t = ownershipTally();
    spreadStake(componentById(componentId), companyStake(componentId), t.add);
    return t.out;
}

/* Percentages to show: 2 decimals at most, no trailing zeros. */
function pct(value) {
    return (Math.round(value * 100) / 100) + "%";
}

/* ---- Value ----
   No one names a price. A company starts at an estimate
   (`estimateValue`). Each component open to investors prices its stake
   at the company value × its own demand multiplier (`demandMultiplier`):
   1 when opened, it falls a little every day no one buys and steps up
   with each purchase. The company's first purchase is ground truth: its
   price becomes the value, and that component's multiplier restarts at
   DEMAND_STEP. After that every component keeps its multiplier, and
   each purchase moves the value toward its multiplier, as far as its
   size warrants (`valueAfter`). One purchase takes at most a third of
   what is open (`maxPurchase`). */

var REVENUE_MULTIPLE = 3;       /* estimate: × the last 12 months' revenue */
var ESTIMATE_FLOOR = 100000;    /* estimate: never below this, in rand */
var DEMAND_DECAY = 0.99;        /* multiplier × this for every day without a purchase */
var DEMAND_STEP = 1.1;          /* multiplier × this with each purchase (= this after the first sale) */
var DEMAND_FLOOR = 0.25;
var VALUE_WEIGHT_PERCENT = 1;   /* a purchase of this % of the company moves the value all the way to its multiplier */
var PURCHASE_SHARE = 1 / 3;     /* one purchase takes at most this of what is open */

var HOURS_PER_MONTH = 40 * 52 / 12;   /* a full-time month, for turning pay into an hourly rate */
var DEFAULT_HOURLY_RATE = 200;        /* rand per hour while a company has no paid positions */

/* What an hour of work is worth in a company — the seam for a better
   rate. Now: the average monthly pay of its accepted positions ÷
   HOURS_PER_MONTH; DEFAULT_HOURLY_RATE while it has none. */
function hourlyRate(companyId) {
    var pays = loadLocal("positions").filter(function (p) {
        var c = componentById(currentId("components", p.component_id));
        return isAccepted(p) && c && rootOf(c.id) && rootOf(c.id).company_id === companyId;
    }).map(monthlyPay);
    if (!pays.length) return DEFAULT_HOURLY_RATE;
    return pays.reduce(function (sum, v) { return sum + v; }, 0) / pays.length / HOURS_PER_MONTH;
}

/* The system's estimate of a company's value before any purchase, as
   of a moment (default now) — the seam for a better estimate. Now:
   - money put in at risk (money investments, from the ledger);
   - time put in (accepted time investments, at their stated value);
   - unpaid work done (completed tasks' hours × hourlyRate; work done
     in a paid position is left out — its pay came from money already
     counted);
   - the last 12 months' revenue × REVENUE_MULTIPLE;
   never below ESTIMATE_FLOOR. Once any part has an accepted forecast,
   the estimate is the likely case of the projected value instead
   (`projectValue`), still never below ESTIMATE_FLOOR; the cost-based
   parts are returned for reference either way. */
function estimateValue(companyId, atIso) {
    var at = atIso || nowIso(), day = at.slice(0, 10);
    var since = new Date(new Date(at) - 365 * 864e5).toISOString().slice(0, 10), invested = 0, revenue = 0;
    transfersOf(companyId).forEach(function (t) {
        if (!recordedBy(t, at)) return;
        if (t.kind === "investment") invested += t.amount;
        if (t.kind === "revenue" && t.on >= since) revenue += t.amount;
    });
    var inCompany = function (r) { var root = rootOf(currentId("components", r.component_id)); return root && root.company_id === companyId; };
    var time = loadLocal("investments").filter(function (i) {
        return i.kind === "time" && isAccepted(i) && i.accepted_at <= at && inCompany(i);
    }).reduce(function (sum, i) { return sum + (i.value || 0); }, 0);
    var hours = loadLocal("tasks").filter(function (t) {
        return isAccepted(t) && t.completed_at && t.completed_at <= at && t.hours && inCompany(t) &&
               !heldPositionOn(t.assignee_id, currentId("components", t.component_id), t.completed_at);
    }).reduce(function (sum, t) { return sum + t.hours; }, 0);
    var rate = hourlyRate(companyId), work = hours * rate;
    var cost = invested + time + work + revenue * REVENUE_MULTIPLE;
    var projected = projectValue(companyId, { at: at }), total = projected ? projected.likely : cost;
    return { invested: invested, time: time, hours: hours, rate: rate, work: work, revenue: revenue, cost: cost,
             projected: projected, method: projected ? "projected" : "cost",
             value: Math.max(ESTIMATE_FLOOR, total), floored: total < ESTIMATE_FLOOR };
}

function days(fromIso, toIso) {
    return Math.max(0, (new Date(toIso) - new Date(fromIso)) / 864e5);
}

/* When a component was first opened to investors (or null). */
function openedAt(componentId) {
    var opened = rowsOn("offerings", componentId).filter(function (o) { return o.status === "accepted" || o.status === "superseded"; })
        .map(function (o) { return o.accepted_at; }).sort();
    return opened[0] || null;
}

function companyOf(componentId) { return rootOf(componentId).company_id; }

/* A company's purchases, oldest first. */
function purchasesOf(companyId) {
    return loadLocal("purchases").filter(function (pu) {
        var r = rootOf(currentId("components", pu.component_id));
        return r && r.company_id === companyId;
    }).sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; });
}

/* A component's demand multiplier at a moment (default now) — the seam
   for a demand mechanism. 1 when opened; × DEMAND_DECAY per day without
   a purchase (never below DEMAND_FLOOR); each purchase multiplies it by
   DEMAND_STEP — except the company's first purchase, after which it
   restarts at DEMAND_STEP (that purchase set the value itself). */
function demandMultiplier(componentId, atIso) {
    var at = atIso || nowIso(), start = openedAt(componentId);
    if (!start) return null;
    var first = purchasesOf(companyOf(componentId))[0], m = 1, from = start;
    rowsOn("purchases", componentId).filter(function (pu) { return pu.created_at <= at; })
        .sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; })
        .forEach(function (pu) {
            m = (first && pu.id === first.id ? 1 : pu.multiplier) * DEMAND_STEP;
            from = pu.created_at;
        });
    return Math.max(DEMAND_FLOOR, m * Math.pow(DEMAND_DECAY, days(from, at)));
}

/* The company value after a purchase. The first is ground truth: its
   price × 100 ÷ its percent. Later ones move the value by their
   multiplier, weighted by size: value × multiplier ^ (percent ÷
   VALUE_WEIGHT_PERCENT, at most 1) — so a small purchase moves it a
   little, and a part in demand lifts it. */
function valueAfter(valueBefore, multiplier, percent, isFirst) {
    if (isFirst) return valueBefore * multiplier;
    return valueBefore * Math.pow(multiplier, Math.min(1, percent / VALUE_WEIGHT_PERCENT));
}

/* The most of a component's stake one purchase may take now. */
function maxPurchase(componentId) {
    return Math.round(openStake(componentId) * PURCHASE_SHARE * 1e6) / 1e6;
}

/* What is open on a component and not yet bought (percent of its stake). */
function openStake(componentId) {
    var o = offeringOf(componentId);
    if (!o) return 0;
    var sold = rowsOn("purchases", componentId).reduce(function (sum, pu) { return sum + pu.stake; }, 0);
    return Math.max(0, Math.round((o.stake - sold) * 1e6) / 1e6);
}

/* Rand per 1% of the company a component sells at now. */
function pricePerPercent(componentId) {
    var m = demandMultiplier(componentId);
    return m === null ? null : shareValue(rootOf(componentId).company_id) / 100 * m;
}

/* What buying stake (percent of the component's stake) costs now. */
function quote(componentId, stake) {
    var percent = companyStake(componentId) * stake / 100, per = pricePerPercent(componentId);
    return { stake: stake, percent: percent, price: per === null ? null : Math.round(per * percent * 100) / 100 };
}

/* The latest purchase in a company, as { at, buyer, seller, percent,
   price, what, value (after it), first }, or null. Sales between
   owners and buy-backs go at the value, so they don't move it. */
function latestSale(companyId) {
    var all = purchasesOf(companyId), pu = all[all.length - 1];
    if (!pu) return null;
    var c = currentId("components", pu.component_id);
    return { at: pu.created_at, buyer: pu.party_id, seller: originatorOf(c), percent: pu.percent, price: pu.price,
             what: pct(pu.stake) + " of " + componentById(c).name + " at ×" + multiplierText(pu.multiplier),
             value: pu.value_after, first: all.length === 1 };
}

/* The company's value: set by its latest purchase and moved since by
   the revenue and expenses recorded (`ledgerMove`), else estimated. Worked out once
   per change to storage (it is read for every stake shown). */
var shareValueCache = {};

function shareValue(companyId) {
    if (companyId in shareValueCache) return shareValueCache[companyId];
    var sale = latestSale(companyId);
    return (shareValueCache[companyId] = sale ? ledgerMove(companyId, sale).value : estimateValue(companyId).value);
}

function companyValue(companyId) { return shareValue(companyId); }

function multiplierText(m) { return (Math.round(m * 100) / 100).toFixed(2); }

/* What a percent of a company is worth at its latest sale. */
function worth(companyId, pct) {
    return shareValue(companyId) * pct / 100;
}

/* ---- Projections ----
   Any component may carry a forecast: its own revenue and cost for
   each coming year, in a low, likely and high case — guessed bottom-up,
   part by part, and replaced by better guesses as real figures come in.
   Each future year's profit (revenue − cost) is discounted back to
   today at the company's discount rate, so far-off and uncertain profit
   counts for less. A component's projected value is its own plus
   everything below it; the company's is the sum of its portfolios'. */

var SCENARIOS = ["low", "likely", "high"];
var SCENARIO_LABELS = { low: "Low", likely: "Likely", high: "High" };
var DEFAULT_DISCOUNT_RATE = 40;   /* percent a year; early-stage projections carry a lot of risk */
var FORECAST_YEARS = 5;           /* rows the forecast form offers */

/* How much a year's wait marks future money down, in percent — the
   seam for a better rate. Now: the company's own, else the default. */
function discountRate(companyId) {
    var co = companyById(companyId);
    return co && typeof co.discount_rate === "number" ? co.discount_rate : DEFAULT_DISCOUNT_RATE;
}

/* A component's forecast as of a moment (default now): the accepted
   one, or at a past moment the latest accepted by then. */
function forecastOf(componentId, atIso) {
    var mine = rowsOn("forecasts", componentId);
    if (!atIso) return mine.filter(isAccepted)[0] || null;
    return mine.filter(function (f) { return (f.status === "accepted" || f.status === "superseded") && f.accepted_at <= atIso; })
        .sort(function (a, b) { return a.accepted_at < b.accepted_at ? 1 : -1; })[0] || null;
}

function yearProfit(y, scenario) {
    return (y["revenue_" + scenario] || 0) - (y["cost_" + scenario] || 0);
}

function yearOf(iso) { return Number(String(iso).slice(0, 4)); }

/* Was a ledger line in the ledger at a moment? Its date (`on`) must
   have come, and it must have been recorded (`created_at`) by then — so
   revenue recorded later the same day as a purchase counts after it. */
function recordedBy(t, atIso) {
    return t.on <= atIso.slice(0, 10) && t.created_at <= atIso;
}

/* When a ledger line first counts: the later of its date and when it
   was recorded. */
function recordedAt(t) {
    var on = t.on + "T00:00:00Z";
    return t.created_at > on ? t.created_at : on;
}

/* Money recorded on a component, per calendar year, up to a moment:
   `revenue` (in from outside) or `expense` (out to outside). Service
   payments between parts are left out: they move money inside the
   company, and count for neither side. */
function recordedByYear(componentId, kind, atIso) {
    var day = atIso.slice(0, 10), out = {};
    transfersOf(rootOf(componentId).company_id).forEach(function (t) {
        var on = kind === "revenue" ? t.to_component_id : t.from_component_id;
        if (t.kind !== kind || !recordedBy(t, atIso) || currentId("components", on) !== componentId) return;
        out[yearOf(t.on)] = (out[yearOf(t.on)] || 0) + t.amount;
    });
    return out;
}

/* Pay on a component's positions, per calendar year, up to a moment:
   each accepted appointment's monthly pay (its position's current
   version) for the days it was held — from starts_on to ends_on, or to
   the moment while it is open. Pay isn't in the ledger yet, so it is
   worked out from the appointments. */
function payByYear(componentId, atIso) {
    var out = {}, until = new Date(atIso.slice(0, 10) + "T00:00:00Z");
    loadLocal("appointments").filter(isAccepted).forEach(function (a) {
        var p = rowById("positions", currentId("positions", a.position_id));
        if (!p || currentId("components", p.component_id) !== componentId) return;
        var from = new Date(a.starts_on + "T00:00:00Z"), to = a.ends_on ? new Date(a.ends_on + "T00:00:00Z") : until;
        if (to > until) to = until;
        var perDay = monthlyPay(p) * 12 / 365;
        for (var y = from.getUTCFullYear(); y <= to.getUTCFullYear(); y++) {
            var start = Math.max(from, Date.UTC(y, 0, 1)), end = Math.min(to, Date.UTC(y + 1, 0, 1));
            if (end > start) out[y] = (out[y] || 0) + (end - start) / 864e5 * perDay;
        }
    });
    return out;
}

/* A component's years as they stand at a moment: its forecast, with
   the revenue and expenses recorded in the ledger — and the pay of its
   positions — in place of the forecast's revenue and cost. A year that is over counts what was
   recorded, in every case (nothing recorded is nothing earned, or
   spent); the current year counts at least what is recorded so far. A
   year with records but no forecast counts just those. Each row has
   `recorded_revenue` and `recorded_cost` (expenses and pay), or null
   when it has none, and `recorded_pay`, the pay within that cost. */
function actualYears(componentId, forecast, atIso) {
    var now = yearOf(atIso), rows = {};
    var pay = payByYear(componentId, atIso);
    var actual = { revenue: recordedByYear(componentId, "revenue", atIso), cost: recordedByYear(componentId, "expense", atIso) };
    Object.keys(pay).forEach(function (y) { actual.cost[y] = (actual.cost[y] || 0) + pay[y]; });
    ((forecast && forecast.years) || []).forEach(function (y) {
        var r = {};
        Object.keys(y).forEach(function (k) { r[k] = y[k]; });
        rows[y.year] = r;
    });
    Object.keys(actual.revenue).concat(Object.keys(actual.cost)).forEach(function (k) {
        var y = Number(k);
        if (!rows[y]) rows[y] = { year: y, revenue_low: 0, revenue_likely: 0, revenue_high: 0, cost_low: 0, cost_likely: 0, cost_high: 0 };
    });
    return Object.keys(rows).map(Number).sort().map(function (y) {
        var r = rows[y];
        ["revenue", "cost"].forEach(function (k) {
            var a = actual[k][y] || 0;
            SCENARIOS.forEach(function (s) { r[k + "_" + s] = y < now ? a : Math.max(r[k + "_" + s], a); });
            r["recorded_" + k] = actual[k][y] === undefined ? null : a;
        });
        r.recorded_pay = pay[y] || 0;
        return r;
    });
}

/* Years' profit, discounted to a base year: { low, likely, high }. The
   base year counts in full, the next ÷ (1 + rate), the one after
   ÷ (1 + rate)², …; years before it are left out. Takes a forecast (or
   anything with `years`); the base year defaults to this one. */
function presentValue(forecast, rate, baseYear) {
    var base = baseYear || yearOf(nowIso()), out = { low: 0, likely: 0, high: 0 };
    (forecast.years || []).forEach(function (y) {
        if (y.year < base) return;
        var factor = Math.pow(1 + rate / 100, y.year - base);
        SCENARIOS.forEach(function (s) { out[s] += yearProfit(y, s) / factor; });
    });
    return out;
}

/* How a projection is taken: revenue and expenses recorded up to `at`
   (default now), the forecasts accepted as of `forecastsAt` (default
   `at`; null for the current ones), discounted to `baseYear` (default
   the year of `at`). */
function projectionOpts(opts) {
    opts = opts || {};
    var at = opts.at || nowIso();
    return { at: at, forecastsAt: "forecastsAt" in opts ? opts.forecastsAt : at, baseYear: opts.baseYear || yearOf(at) };
}

/* A component's projected value: its own years' present value (forecast
   with recorded revenue in place) plus its accepted children's, as
   { low, likely, high, own, years, forecasts } — own and years are its
   own part, or null with neither a forecast nor revenue; forecasts:
   how many forecasts count. */
function projectComponent(componentId, opts) {
    var o = projectionOpts(opts), rate = discountRate(rootOf(componentId).company_id);
    var f = forecastOf(componentId, o.forecastsAt), years = actualYears(componentId, f, o.at);
    var own = years.length ? presentValue({ years: years }, rate, o.baseYear) : null;
    var out = { low: 0, likely: 0, high: 0, own: own, years: years.length ? years : null, forecasts: f ? 1 : 0 };
    if (own) SCENARIOS.forEach(function (s) { out[s] += own[s]; });
    childrenOf(componentId).filter(isAccepted).forEach(function (k) {
        var sub = projectComponent(k.id, o);
        SCENARIOS.forEach(function (s) { out[s] += sub[s]; });
        out.forecasts += sub.forecasts;
    });
    return out;
}

/* The company's projected value, or null while no part has a forecast
   — the seam for a better projection. Now: the sum of its portfolios'
   projected values. `opts` as for projectionOpts; `all` returns the
   sum even without a forecast (revenue alone). */
function projectValue(companyId, opts, all) {
    var o = projectionOpts(opts), out = { low: 0, likely: 0, high: 0, forecasts: 0, rate: discountRate(companyId) };
    portfolios(companyId).filter(isAccepted).forEach(function (r) {
        var p = projectComponent(r.id, o);
        SCENARIOS.forEach(function (s) { out[s] += p[s]; });
        out.forecasts += p.forecasts;
    });
    return out.forecasts || all ? out : null;
}

/* How revenue, expenses and pay recorded since a company's latest
   purchase move its value — the seam for a better rule. The change is
   the projected value with everything recorded (`after`) less the one
   with only what was recorded up to the purchase (`before`), both with
   today's forecasts and discounted to the purchase's year, so only what
   is recorded moves it — not a changed forecast, nor the passing of
   time (save pay building up). It moves the value in proportion: × the
   purchase's value ÷ the projected value at the purchase (`scale`, with
   the forecasts accepted by then), so a company that sold at half its
   projection moves half as far; 1 while that isn't above zero or there
   were no forecasts yet. Never below the lesser of the purchase's value
   and ESTIMATE_FLOOR. Money investments are not revenue: only purchases
   move the value, at their own price. */
function ledgerMove(companyId, sale, atIso) {
    var year = yearOf(sale.at);
    var then = projectValue(companyId, { at: sale.at, forecastsAt: sale.at, baseYear: year }, true);
    var scale = then.forecasts && then.likely > 0 ? sale.value / then.likely : 1;
    var before = projectValue(companyId, { at: sale.at, forecastsAt: null, baseYear: year }, true).likely;
    var after = projectValue(companyId, { at: atIso || nowIso(), forecastsAt: null, baseYear: year }, true).likely;
    return { before: before, after: after, scale: scale, proportional: scale !== 1,
             value: Math.max(Math.min(sale.value, ESTIMATE_FLOOR), sale.value + scale * (after - before)) };
}

/* ---- Value over time ----
   Nothing stores the value: it is worked out from what happened. So
   its history is worked out the same way, at each moment something
   could have moved it. */

/* The company's value at a moment: the latest purchase by then, moved
   by what was recorded since (`ledgerMove`), else the estimate then. */
function valueAt(companyId, atIso) {
    var bought = purchasesOf(companyId).filter(function (pu) { return pu.created_at <= atIso; });
    var last = bought[bought.length - 1];
    return last ? ledgerMove(companyId, { at: last.created_at, value: last.value_after }, atIso).value
                : estimateValue(companyId, atIso).value;
}

/* Every moment that could move a company's value, oldest first, as
   { at, kind, what }: its start, money put in, forecasts accepted,
   purchases, revenue and expenses recorded — and today. */
function valueEvents(companyId) {
    var co = companyById(companyId), out = [{ at: co.created_at, kind: "start", what: "Company started" }];
    var inCompany = function (r) { var root = rootOf(currentId("components", r.component_id)); return root && root.company_id === companyId; };
    loadLocal("forecasts").filter(function (f) { return f.accepted_at && inCompany(f); }).forEach(function (f) {
        out.push({ at: f.accepted_at, kind: "forecast", what: "Forecast accepted for " + componentById(currentId("components", f.component_id)).name });
    });
    purchasesOf(companyId).forEach(function (pu) {
        out.push({ at: pu.created_at, kind: "purchase", what: partyName(pu.party_id) + " bought " + pct(pu.stake) + " of " +
                   componentById(currentId("components", pu.component_id)).name + " at ×" + multiplierText(pu.multiplier) });
    });
    transfersOf(companyId).forEach(function (t) {
        if (["investment", "revenue", "expense"].indexOf(t.kind) === -1) return;
        out.push({ at: recordedAt(t), kind: t.kind, what: TRANSFER_LABELS[t.kind] + " " + money(t.amount) + ": " + t.description });
    });
    out.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
    out.push({ at: nowIso(), kind: "today", what: "Today" });
    return out;
}

/* The value after each event, as { at, kind, what, value, change,
   projected, projectedLow, projectedHigh } — the projected value then
   in each case (likely, low, high), from the
   forecasts accepted by then and what was recorded by then, or null
   before any forecast — leaving out events that moved neither (today
   always stays). */
function valueHistory(companyId) {
    var prev = null, prevProjected = null;
    return valueEvents(companyId).map(function (e) {
        var v = valueAt(companyId, e.at), p = projectValue(companyId, { at: e.at });
        var out = { at: e.at, kind: e.kind, what: e.what, value: v, change: prev === null ? null : v - prev,
                    projected: p ? p.likely : null, projectedLow: p ? p.low : null, projectedHigh: p ? p.high : null, projectedMoved: (p ? p.likely : null) !== prevProjected &&
                        !(p && prevProjected !== null && Math.abs(p.likely - prevProjected) < 1) };
        prev = v;
        prevProjected = out.projected;
        return out;
    }).filter(function (e, i) { return i === 0 || e.kind === "today" || Math.abs(e.change) >= 1 || e.projectedMoved; });
}

/* An owner sets the company's discount rate. Not a submission: the
   company isn't in any portfolio's approver chain. */
function setDiscountRate(companyId, rate) {
    var own = (ownershipOf(companyId)[actingPartyId()] || {}).direct || 0;
    if (!(own > 0.00001) || !(rate >= 0) || rate > 1000) return;
    updateRow("companies", companyId, { discount_rate: rate });
    refresh();
}

/* ---- Budgets ----
   One ledger, `transfers`, for the whole company. Every component has
   a budget, and so does the company itself (component null). Money
   comes in from outside (revenue, investment, purchase), moves inside
   (levy, grant, service) and goes out (expense). */

var TRANSFER_IN = ["revenue", "investment", "purchase"];
var TRANSFER_OUT = ["expense", "buyback"];
var TRANSFER_LABELS = { revenue: "Revenue", investment: "Investment", purchase: "Stake bought", levy: "Levy",
                        grant: "Grant", service: "Service", expense: "Expense", buyback: "Buy-back" };

function transfersOf(companyId) {
    return loadLocal("transfers").filter(function (t) { return t.company_id === companyId; });
}

/* Money into (+) and out of (−) a budget: componentId, or null for
   the company's own. */
function budgetLines(companyId, componentId) {
    return transfersOf(companyId).map(function (t) {
        var into = TRANSFER_OUT.indexOf(t.kind) === -1 && currentId("components", t.to_component_id) === componentId;
        var out = TRANSFER_IN.indexOf(t.kind) === -1 && currentId("components", t.from_component_id) === componentId;
        return into ? { t: t, amount: t.amount } : out ? { t: t, amount: -t.amount } : null;
    }).filter(Boolean).sort(function (a, b) { return a.t.on < b.t.on ? 1 : a.t.on > b.t.on ? -1 : b.t.id - a.t.id; });
}

function budgetOf(companyId, componentId) {
    return budgetLines(companyId, componentId).reduce(function (sum, l) { return sum + l.amount; }, 0);
}

function recordTransfer(fields) {
    var rows = loadLocal("transfers");
    var row = { id: nextLocalId("transfers"), company_id: fields.company_id, kind: fields.kind, amount: fields.amount,
                from_component_id: fields.from_component_id === undefined ? null : fields.from_component_id,
                to_component_id: fields.to_component_id === undefined ? null : fields.to_component_id,
                party_id: fields.party_id || null, source_model: fields.source_model || null, source_id: fields.source_id || null,
                description: fields.description || "", on: fields.on || nowIso().slice(0, 10),
                recorded_by: actingPartyId(), created_at: nowIso() };
    rows.push(row);
    saveLocal("transfers", rows);
    return row;
}

/* Revenue lands on the component that earned it; the levy goes on to
   the company straight away. */
function recordRevenue(companyId, componentId, amount, on, description) {
    var rev = recordTransfer({ company_id: companyId, kind: "revenue", amount: amount, to_component_id: componentId,
                               on: on, description: description });
    var levy = Math.round(amount * levyRate(companyId) * 100) / 100;
    if (levy > 0) {
        recordTransfer({ company_id: companyId, kind: "levy", amount: levy, from_component_id: componentId,
                         to_component_id: null, source_model: "transfers", source_id: rev.id, on: on,
                         description: Math.round(levyRate(companyId) * 100) + "% of " + description });
    }
}

/* ---- Acting party ----
   Offline there is no sign-in: the header picks which party you act
   as. Kept in localStorage `acting_party` (UI state, not a model). */

function actingPartyId() {
    var id = Number(localStorage.getItem("acting_party"));
    return partyById(id) ? id : (parties()[0] || {}).id;
}

function setActingParty(id) {
    try { localStorage.setItem("acting_party", String(id)); } catch (e) { /* blocked */ }
    refresh();
}

/* ---- Changing things ---- */

function nowIso() { return new Date().toISOString(); }

function slugify(text) {
    return String(text).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "item";
}

function uniqueSlug(text) {
    var base = slugify(text), slug = base, n = 2;
    var taken = loadLocal("components").map(function (c) { return c.slug; });
    while (taken.indexOf(slug) !== -1 || slug === "submissions") slug = base + "-" + n++;
    return slug;
}

/* Add a row as a submission by the acting party. */
function submitRow(model, fields) {
    var rows = loadLocal(model);
    var row = { id: nextLocalId(model) };
    Object.keys(fields).forEach(function (k) { row[k] = fields[k]; });
    row.created_at = nowIso();
    row.submitted_by = actingPartyId();
    row.replaces_id = fields.replaces_id || null;
    row.score = null;
    row.status = "submitted";
    row.accepted_at = null;
    row.accepted_by = null;
    rows.push(row);
    saveLocal(model, rows);
    refresh();
    return row;
}

function updateRow(model, id, fields) {
    saveLocal(model, loadLocal(model).map(function (r) {
        if (r.id === id) Object.keys(fields).forEach(function (k) { r[k] = fields[k]; });
        return r;
    }));
}

/* One score per party per submission: scoring again replaces it. */
function scoreSubmission(model, id, value) {
    var me = actingPartyId(), row = rowById(model, id);
    if (!row || row.submitted_by === me || !isSubmitted(row)) return;
    var scores = loadLocal("scores").filter(function (s) {
        return !(s.submission_model === model && s.submission_id === id && s.party_id === me);
    });
    scores.push({ id: nextLocalId("scores"), submission_model: model, submission_id: id,
                  party_id: me, value: value, created_at: nowIso() });
    saveLocal("scores", scores);
    updateRow(model, id, { score: combineScores(scoresOf(model, id)) });
    refresh();
}

function scoresOf(model, id) {
    return loadLocal("scores").filter(function (s) { return s.submission_model === model && s.submission_id === id; });
}

function myScore(model, id) {
    var me = actingPartyId();
    var mine = scoresOf(model, id).filter(function (s) { return s.party_id === me; })[0];
    return mine ? mine.value : null;
}

/* Where a submission sits, for the authority check. */
function componentOfSubmission(model, row) {
    if (model === "components") return row.parent_id === null ? row.id : currentId("components", row.parent_id);
    if (model === "originations") return currentId("components", row.component_id);
    if (model === "appointments") {
        var p = rowById("positions", currentId("positions", row.position_id));
        return p ? currentId("components", p.component_id) : null;
    }
    return currentId("components", row.component_id);
}

function approverOfSubmission(model, row) {
    return approverOf(componentOfSubmission(model, row), row.submitted_by);
}

function canAccept(model, row) {
    return isSubmitted(row) && approverOfSubmission(model, row) === actingPartyId() && !acceptBlocker(model, row);
}

/* Why a submission can't be accepted yet, or null. */
function acceptBlocker(model, row) {
    var holder = model === "components" ? (row.parent_id === null ? null : currentId("components", row.parent_id))
               : (model === "tasks" || model === "offerings") ? currentId("components", row.component_id) : null;
    if (holder !== null) {
        var left = stakeLeft(holder, model, row.replaces_id);
        if ((row.stake || 0) > left) return "Only " + pct(left) + " of the stake is left";
    }
    if (model === "offerings" && originatorOf(currentId("components", row.component_id)) !== row.submitted_by) {
        return "Only the originator holding it can open it to investors";
    }
    if (model === "forecasts") {
        var current = forecastOf(currentId("components", row.component_id));
        if (current && current.id !== row.replaces_id) return "Already has a forecast: suggest a change to it instead";
    }
    if (model === "offerings") {
        var open = offeringOf(currentId("components", row.component_id));
        if (open && open.id !== row.replaces_id) return "Already open to investors: suggest a change to how much is open instead";
        var sold = rowsOn("purchases", currentId("components", row.component_id)).reduce(function (sum, pu) { return sum + pu.stake; }, 0);
        if (row.stake < sold) return pct(sold) + " is already bought: open at least that";
    }
    return null;
}

function acceptSubmission(model, id) {
    var row = rowById(model, id);
    if (!row || !canAccept(model, row)) return;
    var at = nowIso();
    var originated = model === "originations" ? currentId("components", row.component_id) : null;
    var firstOriginator = originated !== null && !firstOriginatorOf(originated);
    if (row.replaces_id) updateRow(model, row.replaces_id, { status: "superseded" });
    updateRow(model, id, { status: "accepted", accepted_at: at, accepted_by: actingPartyId() });
    if (model === "components" && !row.replaces_id) createOriginatorTask(rowById(model, id), at);
    if (firstOriginator) {
        var task = originatorTaskOf(originated);
        if (task) updateRow("tasks", task.id, { assignee_id: row.party_id });
    }
    /* Accepted money comes in through the ledger. */
    if (model === "investments" && row.kind === "money") {
        var c = currentId("components", row.component_id);
        recordTransfer({ company_id: rootOf(c).company_id, kind: "investment", amount: row.value, to_component_id: c,
                         party_id: row.party_id, source_model: "investments", source_id: row.id,
                         on: at.slice(0, 10), description: row.description });
    }
    refresh();
}

/* An investor buys stake (percent of the component's stake, up to
   what is open) at the system's price. Not a submission: the offering
   was accepted, the choice is theirs, up to a third of what is open.
   The money goes into the component's budget, and the purchase moves
   the company's value (see valueAfter). */
function buyStake(componentId, stake) {
    var c = currentId("components", componentId), o = offeringOf(c), me = actingPartyId();
    stake = Math.min(stake, maxPurchase(c));
    if (!o || !(stake > 0) || originatorOf(c) === me) return;
    var q = quote(c, stake), at = nowIso(), rows = loadLocal("purchases"), co = companyOf(c);
    var m = Math.round(demandMultiplier(c) * 1e4) / 1e4, before = shareValue(co);
    var pu = { id: nextLocalId("purchases"), component_id: c, offering_id: o.id, party_id: me, stake: stake, percent: q.percent,
               multiplier: m, value_before: before, price: q.price,
               value_after: Math.round(valueAfter(before, m, q.percent, !purchasesOf(co).length)), created_at: at };
    rows.push(pu);
    saveLocal("purchases", rows);
    recordTransfer({ company_id: rootOf(c).company_id, kind: "purchase", amount: q.price, to_component_id: c,
                     party_id: me, source_model: "purchases", source_id: pu.id, on: at.slice(0, 10),
                     description: pct(stake) + " of " + componentById(c).name });
    refresh();
}

/* Task working state — assignee and progress — is updated directly by
   the party doing the work, not through submissions. */
function takeTask(id) {
    updateRow("tasks", id, { assignee_id: actingPartyId() });
    refresh();
}

/* Who confirms a task done: the approver above the one who did it. */
function confirmerOf(t) {
    return approverOf(currentId("components", t.component_id), t.assignee_id);
}

/* Confirming a done task makes it final; its stake is then earned by
   whoever did it (unless they did it in a paid position). */
function completeTask(id) {
    var t = rowById("tasks", id);
    if (!t || t.progress !== "done" || !t.assignee_id || confirmerOf(t) !== actingPartyId()) return;
    updateRow("tasks", id, { completed_at: nowIso() });
    refresh();
}

function advanceTask(id) {
    var t = rowById("tasks", id), next = { open: "in_progress", in_progress: "done", done: "open" };
    if (!t || t.assignee_id !== actingPartyId() || t.completed_at) return;   // completed is final
    updateRow("tasks", id, { progress: next[t.progress], completed_at: null });
    refresh();
}

/* Re-render every view after a change to storage. */
function refresh() {
    header.rev++;
    home.rev++;
    company.rev++;
    portfolio.rev++;
    queue.rev++;
}

/* ---- Shared helpers ---- */

var CURRENCY = "R";  /* South African rand */

/* R250,000: thousands grouped, cents only when there are some; −R5,000 below zero. */
function money(amount) {
    var n = Number(amount);
    return (n < 0 ? "−" : "") + CURRENCY + Math.abs(n).toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ",").replace(/\.00$/, "");
}

var KIND_LABELS = { portfolio: "Portfolio", program: "Program", project: "Project", product: "Product",
                    service: "Service", capability: "Business capability" };
var MODEL_LABELS = { components: "Component", originations: "Originator", offerings: "Offering", positions: "Position", appointments: "Appointment",
                     tasks: "Task", investments: "Investment", forecasts: "Forecast" };
var RETURN_LABELS = { none: "No return", repayment: "Repayment", revenue_share: "Revenue share",
                      in_kind: "In kind" };
var PROGRESS_LABELS = { open: "Open", in_progress: "In progress", done: "Done" };

function partyName(id) {
    if (id === "company") return "The company (bought back)";
    var p = partyById(id);
    return p ? p.name : "—";
}

/* Pay per month, for adding weekly and monthly pay together. */
function monthlyPay(position) {
    return position.pay_period === "week" ? position.pay * 52 / 12 : position.pay;
}

/* "Submitted · score 11" — the tag on anything not yet accepted. */
function statusTag(row) {
    if (isAccepted(row)) return "";
    return '<span class="tag tag--submitted">Submitted' +
           (row.score !== null && row.score !== undefined ? ' · ' + esc(row.score) : '') + '</span>';
}

/* Who is on the other side of a ledger line, seen from `amount`'s
   budget. */
function counterpart(t, incoming) {
    var name = function (id) { return id === null ? "the company" : componentById(currentId("components", id)).name; };
    if (t.party_id && (t.kind === "investment" || t.kind === "purchase")) return "from " + partyName(t.party_id);
    if (t.kind === "revenue") return "from outside";
    if (t.kind === "expense") return "paid out";
    if (t.kind === "buyback") return "paid to " + partyName(t.party_id);
    return incoming ? "from " + name(t.from_component_id) : "to " + name(t.to_component_id);
}

/* A budget's ledger lines, newest first. */
function ledgerList(lines) {
    if (!lines.length) return '<p class="block__empty">Nothing in or out yet.</p>';
    return '<ul class="rows">' + lines.map(function (l) {
        var t = l.t, incoming = l.amount > 0;
        return '<li class="row">' +
                   '<div class="row__main">' +
                       '<p class="row__title"><span class="tag tag--' + esc(t.kind) + '">' + esc(TRANSFER_LABELS[t.kind]) + '</span> ' + esc(t.description) + '</p>' +
                       '<p class="row__meta">' + esc(t.on) + ' · ' + esc(counterpart(t, incoming)) + '</p>' +
                   '</div>' +
                   '<div class="row__side"><span class="figure ' + (incoming ? 'figure--in' : 'figure--out') + '">' +
                       (incoming ? '+' : '−') + esc(money(Math.abs(l.amount))) + '</span></div>' +
               '</li>';
    }).join("") + '</ul>';
}

function returnLine(inv) {
    return RETURN_LABELS[inv.return_kind] + (inv.return_rate !== null ? " " + inv.return_rate + "%" : "");
}

/* ---- Addresses ----
   Every view has a path under the site's base (the <base href> the
   build writes):  ""  home · "c/<company>"  a company ·
   "p/<portfolio>"  a portfolio ·
   "p/<portfolio>/<component>"  one of its components ·
   "p/<portfolio>/submissions"  its submissions. GitHub Pages has no
   routing, so the build also publishes the page as 404.html: any deep
   path loads it and applyRoute() reads the path (an unknown one falls
   back to home). Opened from disk (file://) there are no paths, only
   views. */

var BASE = new URL(document.baseURI).pathname;
var ROUTING = location.protocol !== "file:";
var SITE_TITLE = document.title;
var applyingRoute = false;

/* Record a view's path in the address bar — unless the view is being
   shown *because of* the address bar. */
function go(path, replace) {
    if (ROUTING && !applyingRoute && BASE + path !== location.pathname) {
        history[replace ? "replaceState" : "pushState"](null, "", BASE + path);
    }
}

function setTitle(title) {
    document.title = title ? title + " — Lead Portfolio" : SITE_TITLE;
}

/* An <a> into the site: a real href (so new-tab and copy-link work)
   whose plain click navigates in place. `call` is the JS to run. */
function linkAttrs(path, call) {
    return 'href="' + esc(path || "./") + '" onclick="return follow(event, function () { ' + call + '; })"';
}

function follow(event, view) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button === 1) return true;
    event.preventDefault();
    view();
    return false;
}

function portfolioPath(rootId, componentId, tab) {
    var root = componentById(rootId);
    if (tab === "submissions") return "p/" + root.slug + "/submissions";
    if (componentId && componentId !== rootId) return "p/" + root.slug + "/" + componentById(componentId).slug;
    return "p/" + root.slug;
}

/* Show whatever the address bar names. Runs on load and on
   back/forward. */
function applyRoute() {
    var path = "";
    if (ROUTING) {
        path = decodeURIComponent(location.pathname.indexOf(BASE) === 0
            ? location.pathname.slice(BASE.length) : location.pathname);
    }
    var parts = path.replace(/^\/+|\/+$/g, "").replace(/^index\.html$/, "").split("/").filter(Boolean);

    applyingRoute = true;
    try {
        var co = parts[0] === "c" && parts[1] && companyBySlug(parts[1]);
        if (co) return showCompany(co.id);
        var root = parts[0] === "p" && parts[1] && componentBySlug(parts[1]);
        if (root && root.parent_id === null) {
            if (parts[2] === "submissions") return showPortfolio(root.id, root.id, "submissions");
            var c = parts[2] && componentBySlug(parts[2]);
            var inside = c && rootOf(c.id) && rootOf(c.id).id === root.id;
            return showPortfolio(root.id, inside ? c.id : root.id, "structure");
        }
        showHome();
    } finally {
        applyingRoute = false;
    }
}

window.addEventListener("popstate", applyRoute);

/* ---- Views ----
   Each view is a mount in <main> that renders nothing unless it is
   current. show*() switch the view; open*() also move the address
   bar and the scroll. */

function hideViews() {
    home.visible = false;
    company.id = null;
    portfolio.rootId = null;
    queue.rootId = null;
    closeSubmit();
}

function showHome() {
    hideViews();
    home.visible = true;
    setTitle(null);
}

function showCompany(id) {
    hideViews();
    company.id = id;
    setTitle(companyById(id).name);
}

function openCompany(id) {
    showCompany(id);
    go("c/" + companyById(id).slug);
    window.scrollTo({ top: 0 });
}

function showPortfolio(rootId, componentId, tab) {
    hideViews();
    portfolio.rootId = rootId;
    portfolio.selectedId = componentId || rootId;
    portfolio.tab = tab || "structure";
    queue.rootId = portfolio.tab === "submissions" ? rootId : null;
    setTitle(componentById(rootId).name);
}

function openHome() {
    showHome();
    go("");
    window.scrollTo({ top: 0 });
}

function openPortfolio(rootId, componentId, tab) {
    var keepScroll = portfolio.rootId === rootId;
    showPortfolio(rootId, componentId, tab);
    go(portfolioPath(rootId, componentId, tab));
    if (!keepScroll) window.scrollTo({ top: 0 });
}

/* {{header-js}} */
/* {{home-js}} */
/* {{company-js}} */
/* {{portfolio-js}} */
/* {{queue-js}} */
/* {{submit-js}} */

/* ---- Keys ----  Escape closes the submission form. */

window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeSubmit();
});

/* ---- Start ---- */

function start() {
    seedDemo();
    header.rev++;                   // mounted before the seed ran
    applyRoute();
}

start();
