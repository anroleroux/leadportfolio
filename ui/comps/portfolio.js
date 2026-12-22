/* ---- portfolio — one portfolio: its component tree and the selected
   component's stake and originator, positions, tasks, investments and
   revenue ----
   Submissions not yet accepted are shown in place, tagged with their
   score; pending changes to accepted rows wait in the queue instead. */

function portfolioTemplate(state) {
    if (!state.rootId) return "";
    var root = componentById(state.rootId);
    var me = actingPartyId();
    var pending = pendingIn(root.id);
    var co = companyById(root.company_id);
    var value = worth(co.id, root.stake);

    return '<nav class="crumbs"><a ' + linkAttrs("", "openHome()") + '>Companies</a> / ' +
               '<a ' + linkAttrs("c/" + co.slug, "openCompany(" + co.id + ")") + '>' + esc(co.name) + '</a> / ' + esc(root.name) + '</nav>' +
           '<header class="phead">' +
               '<p class="eyebrow">' + esc(KIND_LABELS.portfolio) + '</p>' +
               '<h1 class="phead__title">' + esc(root.name) + '</h1>' +
               '<p class="phead__summary">' + esc(root.summary) + '</p>' +
               '<p class="phead__meta"><strong>' + esc(pct(root.stake)) + '</strong> of ' + esc(co.name) +
                   (value === null ? '' : ', worth <strong>' + esc(money(Math.round(value))) + '</strong>') +
                   ' · originated by <strong>' + esc(partyName(originatorOf(root.id))) + '</strong></p>' +
           '</header>' +
           '<div class="tabs" role="tablist">' +
               portfolioTab(state, "structure", "Structure") +
               portfolioTab(state, "submissions", "Submissions <span class=\'tabs__n\'>" + pending + "</span>") +
           '</div>' +
           (state.tab === "structure" ? portfolioStructure(state, root) : "");
}

function portfolioTab(state, tab, label) {
    var on = state.tab === tab;
    return '<a class="tabs__tab' + (on ? ' is-on' : '') + '" role="tab" aria-selected="' + on + '" ' +
           linkAttrs(portfolioPath(state.rootId, state.selectedId, tab),
                     "openPortfolio(" + state.rootId + ", " + state.selectedId + ", '" + tab + "')") + '>' +
           label + '</a>';
}

function portfolioStructure(state, root) {
    var selected = componentById(state.selectedId) || root;
    return '<div class="split">' +
               '<aside class="tree" aria-label="Components">' +
                   '<ul class="tree__list">' + treeNode(state, root, 0) + '</ul>' +
                   '<button class="btn btn--ghost btn--block" type="button" ' +
                       'onclick="openSubmit({ kind: \'component\', parentId: ' + selected.id + ' })">+ Add a component under ' +
                       esc(selected.name) + '</button>' +
               '</aside>' +
               '<section class="detail">' + componentDetail(state, selected) + '</section>' +
           '</div>';
}

function treeNode(state, c, depth) {
    var on = c.id === state.selectedId;
    var kids = childrenOf(c.id);
    return '<li>' +
               '<a class="tree__node' + (on ? ' is-on' : '') + (isAccepted(c) ? '' : ' is-submitted') + '" ' +
                   'style="padding-left:' + (12 + depth * 16) + 'px" ' +
                   linkAttrs(portfolioPath(state.rootId, c.id, "structure"),
                             "openPortfolio(" + state.rootId + ", " + c.id + ", 'structure')") + '>' +
                   '<span class="tree__kind">' + esc(KIND_LABELS[c.kind]) + '</span>' +
                   '<span class="tree__name">' + esc(c.name) + '</span>' +
                   (offeringOf(c.id) && openStake(c.id) > 0 ? '<span class="tree__demand" title="Open to investors: demand multiplier">×' +
                       esc(multiplierText(demandMultiplier(c.id))) + '</span>' : '') +
                   (isAccepted(c) ? '<span class="tree__stake">' + esc(pct(c.stake)) + '</span>'
                                  : '<span class="tree__score">' + (c.score === null ? '–' : esc(c.score)) + '</span>') +
               '</a>' +
               (kids.length ? '<ul class="tree__list">' + kids.map(function (k) { return treeNode(state, k, depth + 1); }).join("") + '</ul>' : '') +
           '</li>';
}

/* ---- The selected component ---- */

function componentDetail(state, c) {
    var me = actingPartyId();
    var positions = rowsOn("positions", c.id).filter(isShown);
    var tasks = rowsOn("tasks", c.id).filter(isShown);
    var investments = rowsOn("investments", c.id).filter(isShown);
    var offerings = rowsOn("offerings", c.id).filter(isShown);
    var payroll = positions.filter(isAccepted).reduce(function (sum, p) {
        return sum + monthlyPay(p) * holdersOf(p).length;
    }, 0);
    var pendingChange = loadLocal("components").some(function (r) { return r.replaces_id === c.id && isSubmitted(r); });
    var co = rootOf(c.id).company_id;
    var abs = companyStake(c.id), value = worth(co, abs);

    return '<div class="detail__head">' +
               '<p class="eyebrow">' + esc(KIND_LABELS[c.kind]) + ' ' + statusTag(c) + '</p>' +
               '<h2 class="detail__title">' + esc(c.name) + '</h2>' +
               '<p class="detail__summary">' + esc(c.summary) + '</p>' +
               (isAccepted(c) ? originatorLine(c, me) : '<p class="note">Submitted by ' + esc(partyName(c.submitted_by)) +
                   ' with a stake of ' + esc(pct(c.stake)) + ' — not yet accepted.</p>') +
               (pendingChange ? '<p class="note">A change to this component is waiting in Submissions.</p>' : '') +
               (isAccepted(c) ? '<button class="btn btn--ghost btn--small" type="button" ' +
                   'onclick="openSubmit({ kind: \'component\', replacesId: ' + c.id + ' })">Suggest a change</button>' : '') +
           '</div>' +
           '<dl class="facts facts--3">' +
               fact(c.parent_id === null ? "Stake of the company" : "Stake of its parent", pct(c.stake)) +
               fact("Of the company", pct(abs)) +
               fact("Worth", value === null ? "—" : money(Math.round(value))) +
               fact("Not yet given out", pct(stakeLeft(c.id)) + " of it") +
               fact("Budget", money(budgetOf(co, c.id))) +
               fact("Pay / month", money(payroll)) +
           '</dl>' +
           (isAccepted(c) ? ownershipBlock(c, co) : '') +
           (isAccepted(c) ? offeringSection(c, offerings) : '') +
           (isAccepted(c) ? forecastSection(c, co) : '') +
           detailSection("Positions", "position", c.id, positions.map(positionRow).join(""), "No positions yet.") +
           detailSection("Tasks", "task", c.id, taskTree(tasks, null, 0), "No tasks yet.") +
           detailSection("Investments", "investment", c.id, investments.map(investmentRow).join(""), "No investments yet.") +
           (isAccepted(c) ? budgetSection(c, co) : '');
}

/* Who originates this component — its own originator, or the one
   above holding it — and the way to apply. */
function originatorLine(c, me) {
    var own = ownOriginatorOf(c.id), holder = originatorOf(c.id);
    var applied = loadLocal("originations").filter(function (o) {
        return currentId("components", o.component_id) === c.id && isSubmitted(o);
    });
    var mine = applied.some(function (o) { return o.party_id === me; });
    return '<p class="phead__meta">' +
               (own ? 'Originated by <strong>' + esc(partyName(own)) + '</strong>'
                    : 'Held by <strong>' + esc(partyName(holder)) + '</strong>, originator above — no originator of its own yet') +
               (holder === me ? ' <span class="tag tag--you">You accept submissions here</span>' : '') +
               (applied.length ? ' · ' + applied.length + ' applied to originate it' : '') +
           '</p>' +
           (own !== me && !mine ? '<button class="btn btn--small" type="button" onclick="openSubmit({ kind: \'origination\', componentId: ' +
               c.id + ' })">Apply to originate</button> ' : '');
}

/* Who owns this component's stake: earned by completed tasks, the
   rest held by originators. */
function ownershipBlock(c, companyId) {
    var owned = ownershipWithin(c.id);
    var rows = Object.keys(owned).map(function (id) {
        return { party: Number(id), held: owned[id].held, earned: owned[id].earned, bought: owned[id].bought };
    }).filter(function (r) { return r.held + r.earned + r.bought > 0.00001; })
      .sort(function (a, b) { return (b.held + b.earned + b.bought) - (a.held + a.earned + a.bought); });
    if (!rows.length) return "";
    return '<section class="block">' +
               '<div class="block__head"><h3>Who owns this stake</h3></div>' +
               '<table class="table">' +
                   '<thead><tr><th>Party</th><th>Held as originator</th><th>Earned</th><th>Bought</th><th>Of the company</th><th>Worth</th></tr></thead>' +
                   '<tbody>' + rows.map(function (r) {
                       var total = r.held + r.earned + r.bought, w = worth(companyId, total);
                       return '<tr' + (r.party === actingPartyId() ? ' class="is-me"' : '') + '><td>' + esc(partyName(r.party)) + '</td>' +
                              '<td>' + esc(r.held ? pct(r.held) : "—") + '</td>' +
                              '<td>' + esc(r.earned ? pct(r.earned) : "—") + '</td>' +
                              '<td>' + esc(r.bought ? pct(r.bought) : "—") + '</td>' +
                              '<td><strong>' + esc(pct(total)) + '</strong></td>' +
                              '<td>' + (w === null ? "—" : esc(money(Math.round(w)))) + '</td></tr>';
                   }).join("") + '</tbody>' +
               '</table>' +
               '<p class="block__note">' + esc(pct(ORIGINATOR_STAKE)) + ' of every part is its originator task: earned by whoever created the part until a first originator is accepted, then theirs for good. ' +
                   'A task done in a paid position earns no stake: it stays with the originator.</p>' +
           '</section>';
}

function fact(label, value) {
    return '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
}

function detailSection(title, kind, componentId, body, empty) {
    return '<section class="block">' +
               '<div class="block__head">' +
                   '<h3>' + esc(title) + '</h3>' +
                   '<button class="btn btn--small" type="button" onclick="openSubmit({ kind: \'' + kind + '\', componentId: ' +
                       componentId + ' })">+ Submit ' + esc(kind) + '</button>' +
               '</div>' +
               (body ? '<ul class="rows">' + body + '</ul>' : '<p class="block__empty">' + esc(empty) + '</p>') +
           '</section>';
}

function holdersOf(position) {
    return loadLocal("appointments").filter(function (a) {
        return currentId("positions", a.position_id) === position.id && isAccepted(a) && !a.ends_on;
    });
}

function positionRow(p) {
    var me = actingPartyId();
    var holders = holdersOf(p);
    var applicants = loadLocal("appointments").filter(function (a) {
        return currentId("positions", a.position_id) === p.id && isSubmitted(a);
    });
    var mine = holders.concat(applicants).some(function (a) { return a.party_id === me; });
    var full = holders.length >= p.openings;
    return '<li class="row' + (isAccepted(p) ? '' : ' is-submitted') + '">' +
               '<div class="row__main">' +
                   '<p class="row__title">' + esc(p.title) + ' ' + statusTag(p) + '</p>' +
                   '<p class="row__text">' + esc(p.description) + '</p>' +
                   '<p class="row__meta">' +
                       (holders.length ? 'Held by ' + holders.map(function (a) { return esc(partyName(a.party_id)); }).join(", ")
                                       : 'Vacant') +
                       ' · ' + holders.length + ' of ' + p.openings + ' filled' +
                       (applicants.length ? ' · ' + applicants.length + ' applied' : '') +
                   '</p>' +
               '</div>' +
               '<div class="row__side">' +
                   '<span class="figure">' + esc(money(p.pay)) + '<small>/' + esc(p.pay_period) + '</small></span>' +
                   (isAccepted(p) && !mine && !full ? '<button class="btn btn--small" type="button" ' +
                       'onclick="openSubmit({ kind: \'appointment\', positionId: ' + p.id + ' })">Apply</button>' : '') +
                   (isAccepted(p) ? '<button class="btn btn--ghost btn--small" type="button" ' +
                       'onclick="openSubmit({ kind: \'position\', replacesId: ' + p.id + ' })">Suggest a change</button>' : '') +
               '</div>' +
           '</li>';
}

function taskTree(tasks, parentId, depth) {
    return tasks.filter(function (t) {
        return (t.parent_id === null ? null : currentId("tasks", t.parent_id)) === parentId;
    }).sort(byPosition).map(function (t) {
        return taskRow(t, depth) + taskTree(tasks, t.id, depth + 1);
    }).join("");
}

function taskRow(t, depth) {
    var me = actingPartyId();
    /* Anyone may take an open task: doing it for its stake is an
       investment of time, open to all. */
    var canTake = isAccepted(t) && t.assignee_id === null;
    var mine = isAccepted(t) && t.assignee_id === me && !t.completed_at;
    var component = currentId("components", t.component_id);
    var canComplete = isAccepted(t) && t.progress === "done" && !t.completed_at && t.assignee_id &&
                      confirmerOf(t) === me;
    var paid = t.completed_at && t.assignee_id && !earnerOf(t);
    return '<li class="row' + (isAccepted(t) ? '' : ' is-submitted') + '" style="padding-left:' + (16 + depth * 20) + 'px">' +
               '<div class="row__main">' +
                   '<p class="row__title">' + (depth ? '<span class="row__sub">↳</span> ' : '') + esc(t.title) + ' ' + statusTag(t) + '</p>' +
                   (t.description ? '<p class="row__text">' + esc(t.description) + '</p>' : '') +
                   '<p class="row__meta">' + (t.assignee_id ? esc(partyName(t.assignee_id)) : 'Unassigned') +
                       (t.stake ? ' · stake ' + esc(pct(t.stake)) + ' (' + esc(pct(companyStake(component) * t.stake / 100)) + ' of the company)' : '') +
                       (t.hours ? ' · ' + esc(t.hours) + ' h' : '') +
                       (t.completed_at ? (paid ? ' · completed ' + esc(t.completed_at.slice(0, 10)) + ' in a paid position — no stake earned'
                                               : ' · <strong>earned ' + esc(t.completed_at.slice(0, 10)) + '</strong>') : '') +
                       (isAccepted(t) && t.progress === "done" && !t.completed_at && t.assignee_id
                           ? ' · to be confirmed by ' + esc(partyName(confirmerOf(t))) : '') + '</p>' +
               '</div>' +
               '<div class="row__side">' +
                   (isAccepted(t)
                       ? (t.completed_at ? '<span class="chip chip--earned">Completed</span>'
                          : mine ? '<button class="chip chip--' + t.progress + '" type="button" title="Move on" onclick="advanceTask(' + t.id + ')">' +
                                     esc(PROGRESS_LABELS[t.progress]) + ' →</button>'
                               : '<span class="chip chip--' + t.progress + '">' + esc(PROGRESS_LABELS[t.progress]) + '</span>')
                       : '') +
                   (canTake ? '<button class="btn btn--small" type="button" onclick="takeTask(' + t.id + ')">Take it</button>' : '') +
                   (canComplete ? '<button class="btn btn--small" type="button" onclick="completeTask(' + t.id + ')">Confirm done</button>' : '') +
                   (isAccepted(t) && !isOriginatorTask(t) ? '<button class="btn btn--ghost btn--small" type="button" ' +
                       'onclick="openSubmit({ kind: \'task\', componentId: ' + currentId("components", t.component_id) + ', parentId: ' + t.id + ' })">+ Sub-task</button>' +
                       '<button class="btn btn--ghost btn--small" type="button" ' +
                       'onclick="openSubmit({ kind: \'task\', replacesId: ' + t.id + ' })">Suggest a change</button>' : '') +
               '</div>' +
           '</li>';
}

function investmentRow(i) {
    return '<li class="row' + (isAccepted(i) ? '' : ' is-submitted') + '">' +
               '<div class="row__main">' +
                   '<p class="row__title">' + esc(partyName(i.party_id)) + ' <span class="tag">' + esc(i.kind) + '</span> ' + statusTag(i) + '</p>' +
                   '<p class="row__text">' + esc(i.description) + (i.hours ? ' · ' + esc(i.hours) + ' h' : '') + '</p>' +
                   '<p class="row__meta">' + esc(returnLine(i)) + ' — ' + esc(i.return_terms) + '</p>' +
               '</div>' +
               '<div class="row__side"><span class="figure">' + esc(money(i.value)) + '</span></div>' +
           '</li>';
}

/* Investors: the originator holding a component opens part of its
   stake to them; the system prices it — the company's value × the
   component's demand multiplier — and investors buy what they want of
   what is open. */
function offeringSection(c, offerings) {
    var me = actingPartyId(), isHolder = originatorOf(c.id) === me;
    var open = offeringOf(c.id), pending = offerings.filter(isSubmitted), bought = rowsOn("purchases", c.id);
    if (!open && !pending.length && !bought.length && !isHolder) return "";
    var free = stakeLeft(c.id), left = openStake(c.id), m = demandMultiplier(c.id);
    var co = rootOf(c.id).company_id, per = pricePerPercent(c.id), canBuy = open && left > 0 && !isHolder;
    var last = bought.slice().sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; })[0];
    return '<section class="block">' +
               '<div class="block__head"><h3>Investors</h3>' +
                   (isHolder && !open && !pending.length ? '<button class="btn btn--small" type="button" onclick="openSubmit({ kind: \'offering\', componentId: ' +
                       c.id + ' })">+ Open to investors</button>' : '') +
               '</div>' +
               (open || pending.length ? '<ul class="rows">' : '') +
               (open ? '<li class="row">' +
                   '<div class="row__main">' +
                       '<p class="row__title">' + esc(pct(left)) + ' of this stake open <span class="row__sub">(' +
                           esc(pct(companyStake(c.id) * left / 100)) + ' of the company) of ' + esc(pct(open.stake)) + ' opened</span></p>' +
                       '<p class="row__meta"><span class="demand">Demand ×' + esc(multiplierText(m)) + '</span> · ' +
                           esc(money(Math.round(per))) + ' per 1% of the company — its value ' + esc(money(Math.round(shareValue(co)))) + ' × ' +
                           esc(multiplierText(m)) + ' · ' + esc(last ? "last bought " + last.created_at.slice(0, 10) : "opened " + openedAt(c.id).slice(0, 10)) +
                           ', falls ' + Math.round((1 - DEMAND_DECAY) * 100) + '% a day until someone buys, ×' + DEMAND_STEP + ' with each purchase · ' +
                           'one purchase takes at most a third of what is open (' + esc(pct(maxPurchase(c.id))) + ' now)</p>' +
                       (open.terms ? '<p class="row__text">' + esc(open.terms) + '</p>' : '') +
                   '</div>' +
                   '<div class="row__side">' +
                       (canBuy ? '<button class="btn btn--small" type="button" onclick="openSubmit({ kind: \'purchase\', componentId: ' + c.id + ' })">Buy</button>' : '') +
                       (isHolder ? '<button class="btn btn--small btn--ghost" type="button" onclick="openSubmit({ kind: \'offering\', componentId: ' + c.id +
                           ', replacesId: ' + open.id + ' })">Open more</button>' : '') +
                   '</div></li>' : '') +
               pending.map(function (o) {
                   return '<li class="row is-submitted"><div class="row__main"><p class="row__title">' +
                              esc(open ? "Open " + pct(o.stake) + " in all" : "Open " + pct(o.stake) + " to investors") + ' ' + statusTag(o) + '</p>' +
                              '<p class="row__meta">by ' + esc(partyName(o.submitted_by)) + ' · accepted by ' +
                              esc(partyName(approverOfSubmission("offerings", o))) + '</p></div></li>';
               }).join("") +
               (open || pending.length ? '</ul>' : '') +
               (bought.length ? '<ul class="rows rows--past">' + bought.slice().reverse().map(function (pu) {
                   return '<li class="row"><div class="row__main"><p class="row__title">' + esc(partyName(pu.party_id)) + ' bought ' + esc(pct(pu.stake)) +
                              ' <span class="row__sub">(' + esc(pct(pu.percent)) + ' of the company) at ×' + esc(multiplierText(pu.multiplier)) + '</span></p>' +
                              '<p class="row__meta">' + esc(pu.created_at.slice(0, 10)) + ' · company value ' + esc(money(pu.value_before)) + ' → ' +
                              esc(money(pu.value_after)) + '</p></div>' +
                              '<div class="row__side"><span class="figure">' + esc(money(pu.price)) + '</span></div></li>';
               }).join("") + '</ul>' : '') +
               (!open && !pending.length ? '<p class="block__empty">Not open to investors. As its originator you can open part of its free stake (' +
                   esc(pct(free)) + ') to them; the system sets the price.</p>' : '') +
           '</section>';
}

/* The component's forecast: its own revenue and cost per year in each
   case, and its projected value — its own plus its parts'. */
function forecastSection(c, companyId) {
    var f = forecastOf(c.id), p = projectComponent(c.id), rate = discountRate(companyId);
    var pending = rowsOn("forecasts", c.id).filter(isSubmitted);
    var range = function (o) {
        return money(Math.round(o.likely)) + ' <span class="row__sub">(' + money(Math.round(o.low)) + ' – ' + money(Math.round(o.high)) + ')</span>';
    };
    var below = p.forecasts - (f ? 1 : 0);
    return '<section class="block">' +
               '<div class="block__head"><h3>Forecast</h3>' +
                   (f ? '<button class="btn btn--ghost btn--small" type="button" onclick="openSubmit({ kind: \'forecast\', replacesId: ' + f.id + ' })">Suggest a change</button>'
                      : '<button class="btn btn--small" type="button" onclick="openSubmit({ kind: \'forecast\', componentId: ' + c.id + ' })">+ Submit forecast</button>') +
               '</div>' +
               (f || p.years ? forecastTable(f, p.years || []) : '<p class="block__empty">No forecast of its own yet: what revenue and cost do you expect from this part each year?</p>') +
               pending.map(function (pf) {
                   var pv = presentValue(pf, rate);
                   return '<ul class="rows"><li class="row is-submitted"><div class="row__main"><p class="row__title">' +
                              esc(pf.replaces_id ? "A change to this forecast" : "A forecast") + ' ' + statusTag(pf) + '</p>' +
                              '<p class="row__meta">by ' + esc(partyName(pf.submitted_by)) + ' · ' + pf.years.length + ' years · worth ' +
                              esc(money(Math.round(pv.likely))) + ' today (likely) · accepted by ' + esc(partyName(approverOfSubmission("forecasts", pf))) + '</p>' +
                          '</div></li></ul>';
               }).join("") +
               (p.forecasts ? '<dl class="facts facts--3">' +
                   '<div><dt>Projected value, likely</dt><dd>' + esc(money(Math.round(p.likely))) + '</dd></div>' +
                   '<div><dt>Low case</dt><dd>' + esc(money(Math.round(p.low))) + '</dd></div>' +
                   '<div><dt>High case</dt><dd>' + esc(money(Math.round(p.high))) + '</dd></div>' +
               '</dl>' : '') +
               '<p class="block__note">' + (p.forecasts
                   ? 'Each year\'s profit discounted to today at ' + esc(rate) + '% a year' +
                     (f ? ': this part\'s own ' + range(p.own) : '') +
                     (below ? (f ? ', plus ' : ': ') + below + ' forecast' + (below === 1 ? '' : 's') + ' below it' : '') + '. It adds up into the company\'s projected value.'
                   : 'Each part carries its own forecast; they add up, discounted at ' + esc(rate) + '% a year, into the company\'s projected value.') + '</p>' +
           '</section>';
}

/* A part's years as they stand — its forecast, with recorded revenue
   in place of the forecast's: revenue, cost and profit in the likely
   case, the low – high range beneath, and what the ledger recorded. */
function forecastTable(f, years) {
    var cell = function (y, key) {
        var v = key === "profit" ? function (s) { return yearProfit(y, s); } : function (s) { return y[key + "_" + s]; };
        return '<td>' + esc(money(Math.round(v("likely")))) +
               (v("low") !== v("likely") || v("high") !== v("likely")
                   ? '<br><small class="row__sub">' + esc(money(Math.round(v("low")))) + ' – ' + esc(money(Math.round(v("high")))) + '</small>' : '') + '</td>';
    };
    return '<table class="table">' +
               '<thead><tr><th>Year</th><th>Revenue</th><th>Cost</th><th>Profit</th></tr></thead>' +
               '<tbody>' + years.map(function (y) {
                   var planned = f && f.years.filter(function (x) { return x.year === y.year; })[0];
                   var rec = function (k, label) {
                       return y["recorded_" + k] === null ? '' : '<br><small class="row__sub">' + esc(money(Math.round(y["recorded_" + k]))) + ' ' + label +
                              (planned ? ' of ' + esc(money(Math.round(planned[k + "_likely"])) ) + ' forecast' : '') + '</small>';
                   };
                   return '<tr><td>' + esc(y.year) + rec("revenue", "earned") + rec("cost", y.recorded_pay ? "spent, " + money(Math.round(y.recorded_pay)) + " of it pay" : "spent") + '</td>' +
                          cell(y, "revenue") + cell(y, "cost") + cell(y, "profit") + '</tr>';
               }).join("") + '</tbody>' +
           '</table>' +
           '<p class="block__note">Likely case, with the low – high range beneath. Revenue and expenses recorded in the ledger, and the pay of its positions, replace the forecast\'s revenue and cost: ' +
               'all of it once a year is over, at least it this year.' + (f ? ' Forecast submitted by ' + esc(partyName(f.submitted_by)) + '.' : ' No forecast: only what is recorded counts.') + '</p>';
}

/* The component's budget: its lines in the company ledger. The
   originator holding it records revenue and expenses and pays other
   parts for services. */
function budgetSection(c, companyId) {
    var lines = budgetLines(companyId, c.id), isHolder = originatorOf(c.id) === actingPartyId();
    return '<section class="block">' +
               '<div class="block__head"><h3>Budget <span class="count">' + esc(money(budgetOf(companyId, c.id))) + '</span></h3>' +
                   (isHolder ? '<div class="block__actions">' +
                       '<button class="btn btn--small" type="button" onclick="openSubmit({ kind: \'revenue\', componentId: ' + c.id + ' })">+ Revenue</button>' +
                       '<button class="btn btn--ghost btn--small" type="button" onclick="openSubmit({ kind: \'expense\', componentId: ' + c.id + ' })">+ Expense</button>' +
                       '<button class="btn btn--ghost btn--small" type="button" onclick="openSubmit({ kind: \'service\', componentId: ' + c.id + ' })">Pay for a service</button>' +
                   '</div>' : '') +
               '</div>' +
               ledgerList(lines) +
               '<p class="block__note">Revenue pays a ' + Math.round(levyRate(companyId) * 100) + '% levy to the company as it comes in.</p>' +
           '</section>';
}

var portfolio = mount(
    document.getElementById("portfolio"),
    { rootId: null, selectedId: null, tab: "structure", rev: 0 },
    portfolioTemplate
);
