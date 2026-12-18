/* ---- company — its value, who owns it and its portfolios ----
   Ownership is worked out from the holdings and the stake tree (see
   ownershipOf): direct holding, stakes held as originator, and stakes
   earned by completing tasks — all in percent of the company, priced
   at the latest valuation. */

function companyTemplate(state) {
    if (!state.id) return "";
    var co = companyById(state.id), me = actingPartyId();
    var v = latestValuation(co.id);
    var owned = ownershipOf(co.id);
    var rows = Object.keys(owned).map(function (id) {
        var o = owned[id];
        return { party: Number(id), direct: o.direct, held: o.held, earned: o.earned, total: o.direct + o.held + o.earned };
    }).filter(function (r) { return r.total > 0.00001; }).sort(function (a, b) { return b.total - a.total; });
    var isOwner = directHolding(co.id, me) > 0;
    var roots = portfolios(co.id);
    var free = availableHolding(co.id, me);

    return '<nav class="crumbs"><a ' + linkAttrs("", "openHome()") + '>Companies</a> / ' + esc(co.name) + '</nav>' +
           '<header class="phead">' +
               '<p class="eyebrow">Company</p>' +
               '<h1 class="phead__title">' + esc(co.name) + '</h1>' +
               '<p class="phead__summary">' + esc(co.summary) + '</p>' +
           '</header>' +
           '<dl class="facts">' +
               '<div><dt>Value</dt><dd>' + (v ? esc(money(v.value)) : "—") + '</dd></div>' +
               '<div><dt>Valued on</dt><dd>' + (v ? esc(v.as_of) : "—") + '</dd></div>' +
               '<div><dt>In portfolios</dt><dd>' + esc(pct(roots.filter(isAccepted).reduce(function (s, r) { return s + r.stake; }, 0))) + '</dd></div>' +
               '<div><dt>Owners</dt><dd>' + rows.length + '</dd></div>' +
           '</dl>' +

           '<section class="block">' +
               '<div class="block__head"><h3>Ownership</h3>' +
                   (isOwner ? '<button class="btn btn--small" type="button" onclick="openSubmit({ kind: \'valuation\', companyId: ' + co.id + ' })">+ Record valuation</button>' : '') +
               '</div>' +
               '<table class="table">' +
                   '<thead><tr><th>Party</th><th>Direct</th><th>Held as originator</th><th>Earned</th><th>Total</th><th>Worth</th></tr></thead>' +
                   '<tbody>' + rows.map(function (r) {
                       return '<tr' + (r.party === me ? ' class="is-me"' : '') + '><td>' + esc(partyName(r.party)) + '</td>' +
                              '<td>' + esc(r.direct ? pct(r.direct) : "—") + '</td>' +
                              '<td>' + esc(r.held ? pct(r.held) : "—") + '</td>' +
                              '<td>' + esc(r.earned ? pct(r.earned) : "—") + '</td>' +
                              '<td><strong>' + esc(pct(r.total)) + '</strong></td>' +
                              '<td>' + (v ? esc(money(Math.round(worth(co.id, r.total)))) : "—") + '</td></tr>';
                   }).join("") + '</tbody>' +
               '</table>' +
               '<p class="block__note">Held stakes become earned as tasks are completed. ' +
                   'The percentages only move when work is done; their worth moves with the company\'s value.</p>' +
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

/* A portfolio's card: its stake, who originates it, what it holds. */
function portfolioCardTemplate(root) {
    var parts = descendantsOf(root.id).filter(isAccepted);
    var tasks = rowsInPortfolio("tasks", root.id).filter(isAccepted);
    var done = tasks.filter(function (t) { return t.completed_at; }).length;
    var value = worth(root.company_id, root.stake);
    return '<a class="card" ' + linkAttrs("p/" + root.slug, "openPortfolio(" + root.id + ", " + root.id + ", 'structure')") + '>' +
               '<p class="card__kind">Portfolio · ' + esc(pct(root.stake)) + ' of the company</p>' +
               '<h3 class="card__title">' + esc(root.name) + '</h3>' +
               '<p class="card__text">' + esc(root.summary) + '</p>' +
               '<dl class="card__facts">' +
                   '<div><dt>Originator</dt><dd>' + esc(partyName(originatorOf(root.id))) + '</dd></div>' +
                   '<div><dt>Stake worth</dt><dd>' + (value === null ? "—" : esc(money(Math.round(value)))) + '</dd></div>' +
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
