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

var SUBMISSION_MODELS = ["components", "originations", "offerings", "positions", "appointments", "tasks", "investments"];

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
    ["positions", "tasks", "investments", "offerings"].forEach(function (m) {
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
   origination): they earn its ORIGINATOR_STAKE, and keep it when
   someone else takes the component over. */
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

/* Percent of every component's stake reserved for its originator, for
   the effort of expanding it: no one else can take it. */
var ORIGINATOR_STAKE = 2;

/* ---- Ownership ----
   A company is owned through holdings (percent of the company). An
   owner allocates part of their holding to a portfolio as its root
   stake; every component's stake is a percent of its parent's, and a
   task's or offering's stake a percent of its component's. All
   percentages here are converted to percent *of the company*.

   Within a component's stake: ORIGINATOR_STAKE is earned by its first
   originator (held by the originator holding it until it has one);
   purchases are their buyers'; children and tasks take
   their parts; the rest is held by the originator. A completed task's
   stake is earned by whoever did it — unless they held a paid position
   on the component then, when it stays with the originator. Only
   accepted rows count. */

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
        purchases: rowsOn("purchases", componentId)
    };
}

/* Room left in a component's stake (percent of it), leaving out one
   row (the one a replacement would supersede). */
function stakeLeft(componentId, exceptModel, exceptId) {
    var takers = stakeTakers(componentId), used = ORIGINATOR_STAKE;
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
   done in a paid position — then it stays with the originator). */
function earnerOf(t) {
    if (!t.completed_at || !t.assignee_id) return null;
    return heldPositionOn(t.assignee_id, currentId("components", t.component_id), t.completed_at) ? null : t.assignee_id;
}

/* A component's open offering (accepted, current), or null. */
function offeringOf(componentId) {
    return rowsOn("offerings", componentId).filter(isAccepted)[0] || null;
}

/* Hand out a component's stake (pct, percent of the company) to its
   owners by calling add(partyId, "held" | "earned" | "bought", pct). */
function spreadStake(c, pct, add) {
    var holder = originatorOf(c.id), first = firstOriginatorOf(c.id), takers = stakeTakers(c.id), left = 100 - ORIGINATOR_STAKE;
    /* Like a task: earned by its first originator, held until it has one. */
    add(first || holder, first ? "earned" : "held", pct * ORIGINATOR_STAKE / 100);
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
    takers.purchases.forEach(function (pu) {
        left -= pu.stake;
        add(pu.party_id, "bought", pct * pu.stake / 100);
    });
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
   anyone, at a price they ask. If no one buys, the company buys it
   back at its current value, when its budget can pay. */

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
    return Math.max(0, Math.round((own - listed) * 1e6) / 1e6);
}

function listSale(companyId, kind, percent, price) {
    var me = actingPartyId();
    if (!SALE_KINDS[kind] || !(percent > 0) || percent > sellable(companyId, me, kind) || !(price > 0)) return;
    var rows = loadLocal("sales");
    rows.push({ id: nextLocalId("sales"), company_id: companyId, seller_id: me, kind: kind, percent: percent,
                price: price, status: "open", buyer_id: null, paid: null, closed_at: null, created_at: nowIso() });
    saveLocal("sales", rows);
    refresh();
}

function buySale(id) {
    var sa = rowById("sales", id), me = actingPartyId();
    if (!sa || sa.status !== "open" || sa.seller_id === me) return;
    updateRow("sales", id, { status: "sold", buyer_id: me, paid: sa.price, closed_at: nowIso() });
    refresh();
}

function withdrawSale(id) {
    var sa = rowById("sales", id);
    if (!sa || sa.status !== "open" || sa.seller_id !== actingPartyId()) return;
    updateRow("sales", id, { status: "withdrawn", closed_at: nowIso() });
    refresh();
}

/* What the company would pay to buy a sale back: its worth now, or
   null while the company has no value. */
function buyBackAmount(sa) {
    var w = worth(sa.company_id, sa.percent);
    return w === null ? null : Math.round(w * 100) / 100;
}

/* Why the company can't buy a sale back, or null. */
function buyBackBlocker(sa) {
    var amount = buyBackAmount(sa);
    if (amount === null) return "The company has no value yet";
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
   Shares are valued globally: one value per company, set for now by
   the latest sale (`shareValue` is the seam for a better price
   mechanism, see the README). A component's originator opens its free
   stake to investors with an offering, at the share value or at their
   own price per 1% of the company; each purchase takes a third of what
   is still free (`trancheOf`), so the stake is never used up. */

/* Rand per 1% of the company an offering sells at, or null. */
function offeringPrice(o) {
    if (o.price !== null && o.price !== undefined) return o.price;
    var v = shareValue(rootOf(currentId("components", o.component_id)).company_id);
    return v === null ? null : v / 100;
}

/* How much of a component's free stake one purchase takes. */
function trancheOf(free) {
    return free / 3;
}

/* The next purchase from a component: { stake (% of its stake), percent
   (of the company), price }, or null when it can't be bought. */
function nextTranche(componentId) {
    var o = offeringOf(componentId), free = stakeLeft(componentId);
    if (!o || free <= 0) return null;
    var stake = Math.round(trancheOf(free) * 1e6) / 1e6, percent = companyStake(componentId) * stake / 100;
    var per = offeringPrice(o);
    return { stake: stake, percent: percent, price: per === null ? null : Math.round(per * percent * 100) / 100 };
}

/* The latest sale in a company — a purchase from a component, or a
   stake sold on to another party (a buy-back pays the value, so it
   sets none) — as { at, buyer, seller, percent, price, what, value },
   or null. */
function latestSale(companyId) {
    var sales = loadLocal("purchases").map(function (pu) {
        var c = currentId("components", pu.component_id), root = rootOf(c);
        return root && root.company_id === companyId
            ? { at: pu.created_at, buyer: pu.party_id, seller: originatorOf(c), percent: pu.percent, price: pu.price,
                what: pct(pu.stake) + " of " + componentById(c).name, value: Math.round(pu.price * 100 / pu.percent) }
            : null;
    }).filter(Boolean).concat(salesOf(companyId).filter(function (sa) { return sa.status === "sold"; }).map(function (sa) {
        return { at: sa.closed_at, buyer: sa.buyer_id, seller: sa.seller_id, percent: sa.percent, price: sa.paid,
                 what: SALE_KINDS[sa.kind].toLowerCase() + " sold on", value: sa.paid * 100 / sa.percent };
    })).sort(function (a, b) { return a.at < b.at ? 1 : -1; });
    return sales[0] || null;
}

/* The company's share value — the seam for a price mechanism. Now:
   what the latest sale implies, none before the first. */
function shareValue(companyId) {
    var sale = latestSale(companyId);
    return sale ? sale.value : null;
}

function companyValue(companyId) { return shareValue(companyId); }

/* What a percent of a company is worth at its latest sale. */
function worth(companyId, pct) {
    var v = companyValue(companyId);
    return v === null ? null : v * pct / 100;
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
               : model === "tasks" ? currentId("components", row.component_id) : null;
    if (holder !== null) {
        var left = stakeLeft(holder, model, row.replaces_id);
        if ((row.stake || 0) > left) return "Only " + pct(left) + " of the stake is left";
    }
    if (model === "offerings" && originatorOf(currentId("components", row.component_id)) !== row.submitted_by) {
        return "Only the originator holding it can open it to investors";
    }
    if (model === "offerings") {
        var open = offeringOf(currentId("components", row.component_id));
        if (open && open.id !== row.replaces_id) return "Already open to investors: suggest a change to its price instead";
    }
    return null;
}

function acceptSubmission(model, id) {
    var row = rowById(model, id);
    if (!row || !canAccept(model, row)) return;
    var at = nowIso();
    if (row.replaces_id) updateRow(model, row.replaces_id, { status: "superseded" });
    updateRow(model, id, { status: "accepted", accepted_at: at, accepted_by: actingPartyId() });
    /* Accepted money comes in through the ledger. */
    if (model === "investments" && row.kind === "money") {
        var c = currentId("components", row.component_id);
        recordTransfer({ company_id: rootOf(c).company_id, kind: "investment", amount: row.value, to_component_id: c,
                         party_id: row.party_id, source_model: "investments", source_id: row.id,
                         on: at.slice(0, 10), description: row.description });
    }
    refresh();
}

/* An investor buys the next tranche of a component open to
   investors. Not a submission: the offering was accepted, the choice
   is theirs. The money goes into the component's budget. */
function buyTranche(componentId) {
    var c = currentId("components", componentId), o = offeringOf(c), next = nextTranche(c), me = actingPartyId();
    if (!o || !next || next.price === null || originatorOf(c) === me) return;
    var at = nowIso(), rows = loadLocal("purchases");
    var pu = { id: nextLocalId("purchases"), component_id: c, offering_id: o.id, party_id: me, stake: next.stake,
               percent: next.percent, price: next.price, created_at: at };
    rows.push(pu);
    saveLocal("purchases", rows);
    recordTransfer({ company_id: rootOf(c).company_id, kind: "purchase", amount: next.price, to_component_id: c,
                     party_id: me, source_model: "purchases", source_id: pu.id, on: at.slice(0, 10),
                     description: pct(next.stake) + " of " + componentById(c).name });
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

/* R250,000: thousands grouped, cents only when there are some. */
function money(amount) {
    return CURRENCY + Number(amount).toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ",").replace(/\.00$/, "");
}

var KIND_LABELS = { portfolio: "Portfolio", program: "Program", project: "Project", product: "Product",
                    service: "Service", capability: "Business capability" };
var MODEL_LABELS = { components: "Component", originations: "Originator", offerings: "Offering", positions: "Position", appointments: "Appointment",
                     tasks: "Task", investments: "Investment" };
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
