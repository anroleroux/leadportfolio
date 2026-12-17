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
   Only `accepted` rows are part of a portfolio; submissions waiting
   for the originator's review are counted separately. */

function byPosition(a, b) { return a.position - b.position; }
function isAccepted(row) { return row.status === "accepted"; }

function findBy(model, key, value) {
    return loadLocal(model).filter(function (row) { return row[key] === value; })[0];
}

function partyById(id) { return findBy("parties", "id", id); }

/* Root components: the portfolios. */
function portfolios() {
    return loadLocal("components").filter(function (c) { return c.parent_id === null; }).sort(byPosition);
}

/* Every component under a root (not the root itself), any depth. */
function descendantsOf(rootId) {
    var all = loadLocal("components"), out = [], frontier = [rootId];
    while (frontier.length) {
        var id = frontier.shift();
        all.forEach(function (c) {
            if (c.parent_id === id) { out.push(c); frontier.push(c.id); }
        });
    }
    return out;
}

/* Rows of a model that hang off a portfolio's components (root included). */
function rowsInPortfolio(model, rootId) {
    var ids = [rootId].concat(descendantsOf(rootId).map(function (c) { return c.id; }));
    return loadLocal(model).filter(function (r) { return ids.indexOf(r.component_id) !== -1; });
}

/* Submissions in a portfolio still waiting for review. */
function pendingIn(rootId) {
    var rows = descendantsOf(rootId)
        .concat(rowsInPortfolio("positions", rootId))
        .concat(rowsInPortfolio("tasks", rootId))
        .concat(rowsInPortfolio("investments", rootId));
    var positionIds = rowsInPortfolio("positions", rootId).map(function (p) { return p.id; });
    rows = rows.concat(loadLocal("appointments").filter(function (a) { return positionIds.indexOf(a.position_id) !== -1; }));
    return rows.filter(function (r) { return r.status === "submitted"; }).length;
}

/* ---- Shared helpers ---- */

var CURRENCY = "R";  /* South African rand */

/* R250,000: thousands grouped, cents only when there are some. */
function money(amount) {
    return CURRENCY + Number(amount).toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ",").replace(/\.00$/, "");
}

/* ---- Addresses ----
   Every view has a path under the site's base (the <base href> the
   build writes). There is one view for now:  ""  home. GitHub Pages
   has no routing, so the build also publishes the page as 404.html:
   any deep path loads it and applyRoute() reads the path (an unknown
   one falls back to home). Opened from disk (file://) there are no
   paths, only views. */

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

/* Show whatever the address bar names. Runs on load and on
   back/forward. */
function applyRoute() {
    applyingRoute = true;
    try {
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
}

function showHome() {
    hideViews();
    home.visible = true;
    setTitle(null);
}

function openHome() {
    showHome();
    go("");
    window.scrollTo({ top: 0 });
}

/* {{header-js}} */
/* {{home-js}} */

/* ---- Start ---- */

function start() {
    seedDemo();
    home.portfolios = portfolios();
    applyRoute();
}

start();
