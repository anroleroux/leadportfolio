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
               '<div><dt>' + (sale ? 'Value' : projected ? 'Estimated value (from forecasts)' : 'Estimated value') + '</dt><dd>' +
                   esc(money(Math.round(shareValue(co.id)))) + '</dd></div>' +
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
           valueChart(co.id, state.range) +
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
                   'the 2% originator task of a part is earned by whoever created it, until its first originator takes it over. ' +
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
           (m.proportional ? 'in proportion (× ' + esc(Math.round(m.scale * 100)) + '%, its value then ÷ its projected value then)' : 'by the difference') +
           ': ' + esc(money(Math.round(sale.value))) + ' → ' + esc(money(Math.round(m.value))) + '.';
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

/* R1.42m, R850k: short rand for axis labels. */
function moneyShort(v) {
    var a = Math.abs(v), sign = v < 0 ? "−" : "";
    if (a >= 1e6) return sign + CURRENCY + (Math.round(a / 1e4) / 100) + "m";
    if (a >= 1e3) return sign + CURRENCY + Math.round(a / 1e3) + "k";
    return sign + CURRENCY + Math.round(a);
}

var VALUE_KIND_LABELS = { start: "Start", investment: "Money put in", forecast: "Forecast", purchase: "Purchase",
                          revenue: "Revenue", expense: "Expense", today: "Today" };

/* The company's value over time: a step line — the value holds until
   something moves it — with a marker at each event (hover or focus for
   what happened), the latest value labelled at the end, and the same
   events as a table. */
function valueChart(companyId, showRange) {
    var h = valueHistory(companyId), hasRange = h.some(function (e) { return e.projected !== null; });
    var range = showRange && hasRange;
    if (h.length < 2) return '';
    var W = 760, H = 240, L = 56, R = 120, T = 16, B = 28, iw = W - L - R, ih = H - T - B;
    var t0 = new Date(h[0].at).getTime(), t1 = new Date(h[h.length - 1].at).getTime();
    var all = h.map(function (e) { return e.value; });
    h.forEach(function (e) {
        if (e.projected === null) return;
        all.push(e.projected);
        if (range) all.push(e.projectedLow, e.projectedHigh);
    });
    var top = Math.max.apply(null, all), bottom = Math.min(0, Math.min.apply(null, all));
    var step = Math.pow(10, Math.floor(Math.log10(Math.max(1, top - bottom) / 4)));
    while ((top - bottom) / step > 5) step *= 2;
    var yMax = Math.ceil(top / step) * step, yMin = Math.floor(bottom / step) * step;
    var x = function (iso) { return L + (t1 === t0 ? iw : (new Date(iso).getTime() - t0) / (t1 - t0) * iw); };
    var y = function (v) { return T + ih - (v - yMin) / (yMax - yMin || 1) * ih; };
    var r1 = function (n) { return Math.round(n * 10) / 10; };

    var grid = '', path = 'M' + r1(x(h[0].at)) + ',' + r1(y(h[0].value));
    for (var v = yMin; v <= yMax + 1e-6; v += step) {
        grid += '<line class="vchart__grid" x1="' + L + '" x2="' + (L + iw) + '" y1="' + r1(y(v)) + '" y2="' + r1(y(v)) + '"/>' +
                '<text class="vchart__tick" x="' + (L - 8) + '" y="' + r1(y(v) + 4) + '" text-anchor="end">' + esc(moneyShort(v)) + '</text>';
    }
    /* Weekly ticks over a short span ("9 Nov"), else monthly ("Jan 2027"). */
    var ticks = [], weekly = (t1 - t0) / 864e5 <= 120, d = new Date(t0);
    d = weekly ? new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 7)) : new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
    while (d.getTime() <= t1) {
        ticks.push(new Date(d));
        d = weekly ? new Date(d.getTime() + 7 * 864e5) : new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
    }
    var every = Math.max(1, Math.ceil(ticks.length / 8));
    var axis = ticks.filter(function (m, i) { return i % every === 0; }).map(function (m) {
        var mx = r1(x(m.toISOString()));
        var label = weekly ? m.getUTCDate() + " " + m.toLocaleString("en-ZA", { month: "short", timeZone: "UTC" })
                           : m.toLocaleString("en-ZA", { month: "short", timeZone: "UTC" }) + (m.getUTCMonth() === 0 ? " " + m.getUTCFullYear() : "");
        return '<line class="vchart__grid" x1="' + mx + '" x2="' + mx + '" y1="' + (T + ih) + '" y2="' + (T + ih + 4) + '"/>' +
               '<text class="vchart__tick" x="' + mx + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(label) + '</text>';
    }).join("");
    h.slice(1).forEach(function (e) { path += 'H' + r1(x(e.at)) + 'V' + r1(y(e.value)); });
    /* The projected value: a dashed step line from the first forecast. */
    var ppath = '';
    h.forEach(function (e) {
        if (e.projected === null) return;
        ppath += ppath ? 'H' + r1(x(e.at)) + 'V' + r1(y(e.projected)) : 'M' + r1(x(e.at)) + ',' + r1(y(e.projected));
    });
    /* The low–high range: a shaded step band, out along the high case
       and back along the low. */
    var band = '';
    if (range) {
        var withP = h.filter(function (e) { return e.projected !== null; }), hi = '', lo = [];
        withP.forEach(function (e, i) {
            var ex = r1(x(e.at)), next = withP[i + 1] ? r1(x(withP[i + 1].at)) : ex;
            hi += (i ? 'L' : 'M') + ex + ',' + r1(y(e.projectedHigh)) + 'L' + next + ',' + r1(y(e.projectedHigh));
            lo.unshift('L' + next + ',' + r1(y(e.projectedLow)) + 'L' + ex + ',' + r1(y(e.projectedLow)));
        });
        band = '<path class="vchart__band" d="' + hi + lo.join("") + 'Z"/>';
    }

    var marks = h.map(function (e, i) {
        var cx = r1(x(e.at)), cy = r1(y(e.value));
        var tip = esc(e.at.slice(0, 10)) + ' · ' + esc(VALUE_KIND_LABELS[e.kind]) + '|' + esc(e.what) + '|' + esc(money(Math.round(e.value))) +
                  (e.change !== null && Math.round(e.change) !== 0 ? ' (' + (e.change > 0 ? '+' : '−') + esc(money(Math.round(Math.abs(e.change)))) + ')' : '') +
                  (e.projected !== null ? '|Projected ' + esc(money(Math.round(e.projected))) + ' likely, ' + esc(money(Math.round(e.projectedLow))) +
                      ' low, ' + esc(money(Math.round(e.projectedHigh))) + ' high' : '');
        return (e.kind === "today" && i > 0 ? '' : '<circle class="vchart__dot" cx="' + cx + '" cy="' + cy + '" r="4"/>') +
               '<circle class="vchart__hit" cx="' + cx + '" cy="' + cy + '" r="12" tabindex="0" data-tip="' + tip + '" ' +
                   'onmouseenter="valueTip(this)" onfocus="valueTip(this)" onmouseleave="valueTip(null, this)" onblur="valueTip(null, this)"/>';
    }).join("");
    var last = h[h.length - 1];
    /* End labels, top to bottom, pushed apart where they would touch. */
    var ends = [{ v: last.value, text: moneyShort(last.value) + ' today', cls: '' }];
    if (last.projected !== null) ends.push({ v: last.projected, text: moneyShort(last.projected) + ' projected', cls: ' vchart__end--projected' });
    if (range && last.projected !== null) {
        ends.push({ v: last.projectedHigh, text: moneyShort(last.projectedHigh) + ' high', cls: ' vchart__end--projected' });
        ends.push({ v: last.projectedLow, text: moneyShort(last.projectedLow) + ' low', cls: ' vchart__end--projected' });
    }
    ends.forEach(function (e) { e.y = y(e.v) + 4; });
    ends.sort(function (a, b) { return a.y - b.y || b.v - a.v; });
    for (var k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 15) ends[k].y = ends[k - 1].y + 15;
    var endLabels = ends.map(function (e) {
        return '<text class="vchart__end' + e.cls + '" x="' + (L + iw + 8) + '" y="' + r1(e.y) + '">' + esc(e.text) + '</text>';
    }).join("");

    return '<section class="block">' +
               '<div class="block__head"><h3>Value over time</h3>' +
                   '<div class="vchart__legend" aria-hidden="true"><span class="vchart__key vchart__key--value">Value</span>' +
                       (ppath ? '<span class="vchart__key vchart__key--projected">Projected value (likely)</span>' : '') +
                       (range ? '<span class="vchart__key vchart__key--band">Low – high case</span>' : '') + '</div>' +
                   (hasRange ? '<button class="btn btn--ghost btn--small" type="button" aria-pressed="' + range + '" onclick="toggleValueRange()">' +
                       (range ? 'Hide low – high' : 'Show low – high') + '</button>' : '') +
               '</div>' +
               '<div class="vchart">' +
                   '<svg class="vchart__svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="The company\'s value from ' +
                       esc(h[0].at.slice(0, 10)) + ' (' + esc(money(Math.round(h[0].value))) + ') to today (' + esc(money(Math.round(last.value))) + ')' +
                       (last.projected !== null ? ', beside its projected value (' + esc(money(Math.round(last.projected))) + ' today)' : '') + '">' +
                       band + grid + axis +
                       (ppath ? '<path class="vchart__line vchart__line--projected" d="' + ppath + '"/>' : '') +
                       '<path class="vchart__line" d="' + path + '"/>' + marks +
                       endLabels +
                   '</svg>' +
                   '<div class="vchart__tip" hidden></div>' +
               '</div>' +
               '<details class="vchart__table"><summary>Show as a table</summary>' +
                   '<table class="table"><thead><tr><th>Date</th><th>What happened</th><th>Value</th><th>Change</th><th>Projected low</th><th>Likely</th><th>High</th></tr></thead><tbody>' +
                   h.map(function (e) {
                       return '<tr><td>' + esc(e.at.slice(0, 10)) + '</td><td style="text-align:left">' + esc(e.what) + '</td>' +
                              '<td>' + esc(money(Math.round(e.value))) + '</td>' +
                              '<td>' + (e.change === null ? '—' : esc((e.change > 0 ? '+' : e.change < 0 ? '−' : '') + money(Math.round(Math.abs(e.change))))) + '</td>' +
                              ['projectedLow', 'projected', 'projectedHigh'].map(function (k) {
                                  return '<td>' + (e[k] === null ? '—' : esc(money(Math.round(e[k])))) + '</td>';
                              }).join("") + '</tr>';
                   }).join("") + '</tbody></table>' +
               '</details>' +
               '<p class="block__note">The dashed line is the projected value (likely case) as it stood then, the shading its low – high range: the forecasts accepted by then, ' +
                   'with what was recorded by then in place. The value is the estimate until the first purchase — from the forecasts once there are any — then set by purchases ' +
                   'and moved by revenue, expenses and pay against the forecasts. Money investments don\'t move it once there are forecasts.</p>' +
           '</section>';
}

/* Show or hide the low – high band: hiding it zooms back in on the
   value. */
function toggleValueRange() {
    company.range = !company.range;
}

/* Show (or hide) the chart's tooltip by a marker. Plain DOM: hovering
   doesn't re-render the page. */
function valueTip(el, from) {
    var box = (el || from).closest(".vchart"), tip = box.querySelector(".vchart__tip");
    if (!el) { tip.hidden = true; return; }
    var parts = el.getAttribute("data-tip").split("|"), b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
    tip.innerHTML = '<span class="vchart__tip-when">' + esc(parts[0]) + '</span><span>' + esc(parts[1]) + '</span><strong>' + esc(parts[2]) + '</strong>' +
                    (parts[3] ? '<span class="vchart__tip-when">' + esc(parts[3]) + '</span>' : '');
    tip.hidden = false;
    var left = r.left - b.left + r.width / 2, w = tip.offsetWidth;
    tip.style.left = Math.max(0, Math.min(b.width - w, left - w / 2)) + "px";
    tip.style.top = Math.max(0, r.top - b.top - tip.offsetHeight - 6) + "px";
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
               (projected && latestSale(companyId) ? '<p class="block__note block__note--top">The value (' + esc(money(Math.round(market))) + ') is <strong>' +
                   esc(Math.round(market / Math.max(1, projected.likely) * 100)) + '%</strong> of the likely case: how the market prices the company against its own forecasts.</p>' : '') +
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
    { id: null, rev: 0, range: true },
    companyTemplate
);
