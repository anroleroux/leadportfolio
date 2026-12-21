/* ---- company — its value, who owns it, its own budget and its
   portfolios ----
   Ownership is worked out from the holdings and the stake tree (see
   ownershipOf): direct holding, stakes held as originator, earned by
   completing tasks and bought from parts or owners — all in percent of the
   company. The value is estimated until the first sale, then set by the latest one. */

function companyTemplate(state) {
    if (!state.id) return "";
    var co = companyById(state.id), me = actingPartyId();
    var sale = latestSale(co.id);
    var owned = ownershipOf(co.id);
    var rows = Object.keys(owned).map(function (id) {
        var o = owned[id];
        return { party: id === "company" ? "company" : Number(id), direct: o.direct, held: o.held, earned: o.earned, bought: o.bought,
                 total: o.direct + o.held + o.earned + o.bought };
    }).filter(function (r) { return r.total > 0.00001; }).sort(function (a, b) { return b.total - a.total; });
    var isOwner = ((owned[me] || {}).direct || 0) > 0.00001;
    var canSell = Object.keys(SALE_KINDS).some(function (k) { return sellable(co.id, me, k) > 0; });
    var sales = salesOf(co.id).filter(function (sa) { return sa.status === "open"; });
    var closed = salesOf(co.id).filter(function (sa) { return sa.status === "sold" || sa.status === "bought_back"; })
        .sort(function (a, b) { return a.closed_at < b.closed_at ? 1 : -1; });
    var roots = portfolios(co.id);
    var free = availableHolding(co.id, me);
    var cell = function (v) { return '<td>' + esc(v ? pct(v) : "—") + '</td>'; };
    var projected = projectValue(co.id);

    return '<nav class="crumbs"><a ' + linkAttrs("", "openHome()") + '>Companies</a> / ' + esc(co.name) + '</nav>' +
           '<header class="phead">' +
               '<p class="eyebrow">Company</p>' +
               '<h1 class="phead__title">' + esc(co.name) + '</h1>' +
               '<p class="phead__summary">' + esc(co.summary) + '</p>' +
           '</header>' +
           '<dl class="facts">' +
               '<div><dt>' + (sale ? 'Value' : 'Estimated value') + '</dt><dd>' + esc(money(Math.round(shareValue(co.id)))) + '</dd></div>' +
               '<div><dt>Projected value</dt><dd>' + (projected ? esc(money(Math.round(projected.likely))) : '—') + '</dd></div>' +
               '<div><dt>Company budget</dt><dd>' + esc(money(budgetOf(co.id, null))) + '</dd></div>' +
               '<div><dt>In portfolios</dt><dd>' + esc(pct(roots.filter(isAccepted).reduce(function (s, r) { return s + r.stake; }, 0))) + '</dd></div>' +
               '<div><dt>Owners</dt><dd>' + rows.filter(function (r) { return r.party !== "company"; }).length + '</dd></div>' +
           '</dl>' +
           '<p class="block__note block__note--lead">' + (sale
               ? 'Valued by purchases. Latest: on ' + esc(sale.at.slice(0, 10)) + ' ' + esc(partyName(sale.buyer)) +
                 ' bought ' + esc(pct(sale.percent)) + ' of the company (' + esc(sale.what) + ') for ' + esc(money(sale.price)) +
                 (sale.first ? ' — the first purchase, so its price set the value outright.'
                             : ', moving the value toward ×' + esc(sale.what.split("×")[1]) + ' as far as its size warrants.') +
                 revenueNote(co.id, sale)
               : estimateNote(co.id)) + '</p>' +
           (sale ? '<p class="block__note">For reference, the system\'s estimate today: ' + estimateParts(co.id) + '.</p>' : '') +
           projectionBlock(co.id, projected, isOwner) +
           openTable(co.id) +

           '<section class="block">' +
               '<div class="block__head"><h3>Ownership</h3>' +
                   (canSell ? '<button class="btn btn--small" type="button" onclick="openSubmit({ kind: \'sale\', companyId: ' + co.id + ' })">' +
                       'Sell a stake</button>' : '') +
               '</div>' +
               '<table class="table">' +
                   '<thead><tr><th>Party</th><th>Direct</th><th>Held as originator</th><th>Earned</th><th>Bought</th><th>Total</th><th>Worth</th></tr></thead>' +
                   '<tbody>' + rows.map(function (r) {
                       var w = worth(co.id, r.total);
                       return '<tr' + (r.party === me ? ' class="is-me"' : '') + '><td>' + esc(partyName(r.party)) + '</td>' +
                              cell(r.direct) + cell(r.held) + cell(r.earned) + cell(r.bought) +
                              '<td><strong>' + esc(pct(r.total)) + '</strong></td>' +
                              '<td>' + (w === null ? "—" : esc(money(Math.round(w)))) + '</td></tr>';
                   }).join("") + '</tbody>' +
               '</table>' +
               '<p class="block__note">Held stakes become earned as tasks are completed, or bought as investors buy; ' +
                   'the 2% for breaking a part down is earned by its first originator. ' +
                   'The percentages only move when work is done or stakes are sold; their worth moves with each sale.</p>' +
           '</section>' +

           '<section class="block">' +
               '<div class="block__head"><h3>For sale <span class="count">' + sales.length + '</span></h3></div>' +
               (sales.length ? '<ul class="rows">' + sales.map(function (sa) { return saleRow(sa, me); }).join("") + '</ul>'
                             : '<p class="block__empty">Nothing for sale. Owners can sell what they own outright — a direct holding, ' +
                               'earned or bought stakes — to anyone.</p>') +
               (closed.length ? '<ul class="rows rows--past">' + closed.map(function (sa) {
                   return '<li class="row"><div class="row__main"><p class="row__title">' + esc(pct(sa.percent)) + ' from ' + esc(partyName(sa.seller_id)) +
                          ' to ' + esc(sa.status === "sold" ? partyName(sa.buyer_id) : "the company") + '</p>' +
                          '<p class="row__meta">' + esc(SALE_KINDS[sa.kind]) + ' · ' + esc(sa.closed_at.slice(0, 10)) +
                          (sa.status === "bought_back" ? ' · bought back at the value' : '') + '</p></div>' +
                          '<div class="row__side"><span class="figure">' + esc(money(sa.paid)) + '</span></div></li>';
               }).join("") + '</ul>' : '') +
           '</section>' +

           '<section class="block">' +
               '<div class="block__head"><h3>Company budget <span class="count">' + esc(money(budgetOf(co.id, null))) + '</span></h3>' +
                   (isOwner ? '<button class="btn btn--small" type="button" onclick="openSubmit({ kind: \'grant\', companyId: ' + co.id + ' })">' +
                       'Grant to a part</button>' : '') +
               '</div>' +
               ledgerList(budgetLines(co.id, null)) +
               '<p class="block__note">Every part\'s revenue pays a ' + Math.round(levyRate(co.id) * 100) + '% levy here; owners grant from it to ' +
                   'parts that are not earning yet.</p>' +
           '</section>' +

           '<div class="section-head">' +
               '<h2>Portfolios <span class="count">' + roots.length + '</span></h2>' +
               (free > 0 ? '<button class="btn" type="button" onclick="openSubmit({ kind: \'portfolio\', companyId: ' + co.id + ' })">' +
                   'Start a portfolio</button>' : '') +
           '</div>' +
           (roots.length
               ? '<div class="cards">' + roots.map(portfolioCardTemplate).join("") + '</div>'
               : '<div class="empty"><p class="empty__title">No portfolios yet</p>' +
                     '<p class="empty__text">An owner starts one by allocating part of their holding to it.</p></div>');
}

/* How revenue and expenses recorded since the latest purchase moved the value
   (escaped), or "" when none has. */
function revenueNote(companyId, sale) {
    var m = ledgerMove(companyId, sale);
    if (Math.round(m.after) === Math.round(m.before)) return ' Nothing recorded since has moved it.';
    return ' Since then, revenue, expenses and pay recorded against the forecasts moved the projected value from ' + esc(money(Math.round(m.before))) +
           ' to ' + esc(money(Math.round(m.after))) + ' (likely case), so the value moved ' +
           (m.proportional ? 'in proportion' : 'by the difference') + ': ' + esc(money(Math.round(sale.value))) + ' → ' +
           esc(money(Math.round(m.value))) + '.';
}

/* How the system estimated the value, before any sale. */
function estimateNote(companyId) {
    return 'Estimated, until the first purchase sets it: ' + estimateParts(companyId) + '.';
}

/* The estimate's parts, in words (escaped). */
function estimateParts(companyId) {
    var e = estimateValue(companyId);
    if (e.method === "projected") {
        return esc(money(Math.round(e.value))) + ', the likely case of its projected value (' + e.projected.forecasts + ' forecast' +
               (e.projected.forecasts === 1 ? '' : 's') + ', profit discounted at ' + esc(e.projected.rate) + '% a year)' +
               (e.floored ? ', raised to the ' + esc(money(ESTIMATE_FLOOR)) + ' minimum' : '') +
               '. By cost, work and income it would be ' + esc(money(Math.round(e.cost)));
    }
    return esc(money(Math.round(e.value))) + ' = ' + esc(money(e.invested)) + ' money put in + ' + esc(money(e.time)) + ' time invested + ' +
           esc(e.hours) + ' h of unpaid task work × ' + esc(money(Math.round(e.rate))) + '/h (' + esc(money(Math.round(e.work))) + ') + ' +
           esc(money(e.revenue)) + ' revenue over the last 12 months × ' + REVENUE_MULTIPLE +
           (e.floored ? ', raised to the ' + esc(money(ESTIMATE_FLOOR)) + ' minimum' : '');
}

/* The projected value: every part's forecast profit (with recorded
   revenue in place of the forecast's), discounted to today and added
   up, in three cases — beside the value purchases set. Owners set the
   discount rate. */
function projectionBlock(companyId, projected, isOwner) {
    var rate = discountRate(companyId), market = shareValue(companyId);
    var rows = [];
    portfolios(companyId).filter(isAccepted).forEach(function (r) {
        [r].concat(descendantsOf(r.id).filter(isAccepted)).forEach(function (c) {
            var own = projectComponent(c.id).own;
            if (own) rows.push({ c: c, root: r, pv: own });
        });
    });
    return '<section class="block">' +
               '<div class="block__head"><h3>Projected value</h3>' +
                   (isOwner ? '<button class="btn btn--small btn--ghost" type="button" onclick="openSubmit({ kind: \'discount\', companyId: ' + companyId + ' })">' +
                       'Discount rate ' + esc(rate) + '%</button>' : '') +
               '</div>' +
               (projected ? '<dl class="facts facts--3">' +
                   '<div><dt>Low case</dt><dd>' + esc(money(Math.round(projected.low))) + '</dd></div>' +
                   '<div><dt>Likely</dt><dd>' + esc(money(Math.round(projected.likely))) + '</dd></div>' +
                   '<div><dt>High case</dt><dd>' + esc(money(Math.round(projected.high))) + '</dd></div>' +
               '</dl>' +
               '<table class="table">' +
                   '<thead><tr><th>Part</th><th>Low</th><th>Likely</th><th>High</th></tr></thead>' +
                   '<tbody>' + rows.map(function (x) {
                       return '<tr><td><a ' + linkAttrs("p/" + x.root.slug + (x.c.id === x.root.id ? "" : "/" + x.c.slug),
                                  "openPortfolio(" + x.root.id + ", " + x.c.id + ", 'structure')") + '>' + esc(x.c.name) + '</a></td>' +
                              SCENARIOS.map(function (sc) { return '<td>' + esc(money(Math.round(x.pv[sc]))) + '</td>'; }).join("") + '</tr>';
                   }).join("") + '</tbody>' +
               '</table>' : '<p class="block__empty">No part has a forecast yet. Each product, service or project can carry its own ' +
                   'revenue and cost per year; they add up here.</p>') +
               '<p class="block__note">Each part\'s own profit per year (revenue − cost), discounted to today at ' + esc(rate) +
                   '% a year — the further off, the less it counts — and added up. Revenue and expenses recorded in the ledger, and positions\' pay, replace the ' +
                   'forecast\'s revenue and cost: a year that is over counts what was recorded, this year at least what is recorded so far. ' +
                   (projected ? (latestSale(companyId)
                       ? 'It set the estimate until the first purchase; now purchases set the value (' + esc(money(Math.round(market))) +
                         ', ' + esc(Math.round(market / Math.max(1, projected.likely) * 100)) + '% of the likely case), and revenue, expenses and pay ' +
                         'recorded since the latest one move it in proportion to the projected value.'
                       : 'It is the system\'s estimate of the company\'s value until the first purchase.')
                     : '') + '</p>' +
           '</section>';
}

/* The parts open to investors, each with its demand multiplier. */
function openTable(companyId) {
    var open = [];
    portfolios(companyId).filter(isAccepted).forEach(function (r) {
        [r].concat(descendantsOf(r.id).filter(isAccepted)).forEach(function (c) {
            if (offeringOf(c.id) && openStake(c.id) > 0) open.push(c);
        });
    });
    if (!open.length) return '';
    return '<section class="block">' +
               '<div class="block__head"><h3>Open to investors <span class="count">' + open.length + '</span></h3></div>' +
               '<table class="table">' +
                   '<thead><tr><th>Part</th><th>Open</th><th>Demand</th><th>Per 1% of the company</th></tr></thead>' +
                   '<tbody>' + open.map(function (c) {
                       var root = rootOf(c.id);
                       return '<tr><td><a ' + linkAttrs("p/" + root.slug + (c.id === root.id ? "" : "/" + c.slug),
                                  "openPortfolio(" + root.id + ", " + c.id + ", 'structure')") + '>' + esc(c.name) + '</a></td>' +
                              '<td>' + esc(pct(companyStake(c.id) * openStake(c.id) / 100)) + '</td>' +
                              '<td><span class="demand">×' + esc(multiplierText(demandMultiplier(c.id))) + '</span></td>' +
                              '<td>' + esc(money(Math.round(pricePerPercent(c.id)))) + '</td></tr>';
                   }).join("") + '</tbody>' +
               '</table>' +
               '<p class="block__note">Each part sells at the company value × its demand multiplier, which shows how much the part is wanted: ' +
                   '1 when opened, down ' + Math.round((1 - DEMAND_DECAY) * 100) + '% a day while no one buys, ×' + DEMAND_STEP + ' with each purchase. ' +
                   'The first purchase sets the company value; each later one moves it toward its multiplier — a purchase of ' +
                   VALUE_WEIGHT_PERCENT + '% of the company or more all the way, a smaller one part of the way. One purchase takes at most a third of what is open.</p>' +
           '</section>';
}

/* A stake for sale: buy it, or — for its seller — withdraw it or
   sell it to the company. */
function saleRow(sa, me) {
    var mine = sa.seller_id === me, blocker = buyBackBlocker(sa), back = buyBackAmount(sa);
    return '<li class="row"><div class="row__main">' +
               '<p class="row__title">' + esc(pct(sa.percent)) + ' of the company from ' + esc(partyName(sa.seller_id)) + '</p>' +
               '<p class="row__meta">' + esc(SALE_KINDS[sa.kind]) + ' · listed ' + esc(sa.created_at.slice(0, 10)) +
                   ' · at the company value' +
                   (mine ? ' · ' + (blocker ? esc(blocker) : 'the company would pay ' + esc(money(back))) : '') + '</p>' +
           '</div><div class="row__side"><span class="figure">' + esc(money(salePrice(sa))) + '</span>' +
               (mine ? '<button class="btn btn--small btn--ghost" type="button" onclick="withdrawSale(' + sa.id + ')">Withdraw</button>' +
                       '<button class="btn btn--small" type="button" onclick="sellToCompany(' + sa.id + ')"' + (blocker ? ' disabled' : '') +
                           '>Sell to the company</button>'
                     : '<button class="btn btn--small" type="button" onclick="buySale(' + sa.id + ')">Buy</button>') +
           '</div></li>';
}

/* A portfolio's card: its stake, who originates it, what it holds. */
function portfolioCardTemplate(root) {
    var parts = descendantsOf(root.id).filter(isAccepted);
    var tasks = rowsInPortfolio("tasks", root.id).filter(isAccepted);
    var done = tasks.filter(function (t) { return t.completed_at; }).length;
    var value = worth(root.company_id, root.stake), projected = projectComponent(root.id);
    var budget = [root].concat(parts).reduce(function (sum, c) { return sum + budgetOf(root.company_id, c.id); }, 0);
    return '<a class="card" ' + linkAttrs("p/" + root.slug, "openPortfolio(" + root.id + ", " + root.id + ", 'structure')") + '>' +
               '<p class="card__kind">Portfolio · ' + esc(pct(root.stake)) + ' of the company</p>' +
               '<h3 class="card__title">' + esc(root.name) + '</h3>' +
               '<p class="card__text">' + esc(root.summary) + '</p>' +
               '<dl class="card__facts">' +
                   '<div><dt>Originator</dt><dd>' + esc(partyName(originatorOf(root.id))) + '</dd></div>' +
                   '<div><dt>Stake worth</dt><dd>' + (value === null ? "—" : esc(money(Math.round(value)))) + '</dd></div>' +
                   '<div><dt>Budgets</dt><dd>' + esc(money(budget)) + '</dd></div>' +
                   '<div><dt>Projected</dt><dd>' + (projected.forecasts ? esc(money(Math.round(projected.likely))) : "—") + '</dd></div>' +
                   '<div><dt>Components</dt><dd>' + parts.length + '</dd></div>' +
                   '<div><dt>Tasks completed</dt><dd>' + done + ' / ' + tasks.length + '</dd></div>' +
                   '<div><dt>Not yet accepted</dt><dd>' + pendingIn(root.id) + '</dd></div>' +
               '</dl>' +
           '</a>';
}

var company = mount(
    document.getElementById("company"),
    { id: null, rev: 0 },
    companyTemplate
);
