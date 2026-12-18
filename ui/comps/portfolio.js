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
    var revenues = rowsOn("revenues", c.id);
    var moneyIn = investments.filter(function (i) { return isAccepted(i) && i.kind === "money"; })
        .reduce(function (sum, i) { return sum + i.value; }, 0) +
        revenues.reduce(function (sum, r) { return sum + r.amount; }, 0);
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
               fact("Money in", money(moneyIn)) +
               fact("Pay / month", money(payroll)) +
           '</dl>' +
           (isAccepted(c) ? ownershipBlock(c, co) : '') +
           detailSection("Positions", "position", c.id, positions.map(positionRow).join(""), "No positions yet.") +
           detailSection("Tasks", "task", c.id, taskTree(tasks, null, 0), "No tasks yet.") +
           detailSection("Investments", "investment", c.id, investments.map(investmentRow).join(""), "No investments yet.") +
           revenueSection(c, revenues);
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
        return { party: Number(id), held: owned[id].held, earned: owned[id].earned };
    }).filter(function (r) { return r.held + r.earned > 0.00001; })
      .sort(function (a, b) { return (b.held + b.earned) - (a.held + a.earned); });
    if (!rows.length) return "";
    return '<section class="block">' +
               '<div class="block__head"><h3>Who owns this stake</h3></div>' +
               '<table class="table">' +
                   '<thead><tr><th>Party</th><th>Held as originator</th><th>Earned</th><th>Of the company</th><th>Worth</th></tr></thead>' +
                   '<tbody>' + rows.map(function (r) {
                       var total = r.held + r.earned, w = worth(companyId, total);
                       return '<tr' + (r.party === actingPartyId() ? ' class="is-me"' : '') + '><td>' + esc(partyName(r.party)) + '</td>' +
                              '<td>' + esc(r.held ? pct(r.held) : "—") + '</td>' +
                              '<td>' + esc(r.earned ? pct(r.earned) : "—") + '</td>' +
                              '<td><strong>' + esc(pct(total)) + '</strong></td>' +
                              '<td>' + (w === null ? "—" : esc(money(Math.round(w)))) + '</td></tr>';
                   }).join("") + '</tbody>' +
               '</table>' +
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
                      authorityOf(component) === me;
    return '<li class="row' + (isAccepted(t) ? '' : ' is-submitted') + '" style="padding-left:' + (16 + depth * 20) + 'px">' +
               '<div class="row__main">' +
                   '<p class="row__title">' + (depth ? '<span class="row__sub">↳</span> ' : '') + esc(t.title) + ' ' + statusTag(t) + '</p>' +
                   (t.description ? '<p class="row__text">' + esc(t.description) + '</p>' : '') +
                   '<p class="row__meta">' + (t.assignee_id ? esc(partyName(t.assignee_id)) : 'Unassigned') +
                       (t.stake ? ' · stake ' + esc(pct(t.stake)) + ' (' + esc(pct(companyStake(component) * t.stake / 100)) + ' of the company)' : '') +
                       (t.completed_at ? ' · <strong>earned ' + esc(t.completed_at.slice(0, 10)) + '</strong>' : '') + '</p>' +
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
                   (isAccepted(t) ? '<button class="btn btn--ghost btn--small" type="button" ' +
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

/* Revenue is a record, not a submission: only the authority adds it. */
function revenueSection(c, revenues) {
    var isAuthority = authorityOf(c.id) === actingPartyId();
    if (!revenues.length && !isAuthority) return "";
    return '<section class="block">' +
               '<div class="block__head"><h3>Revenue</h3>' +
                   (isAuthority ? '<button class="btn btn--small" type="button" onclick="openSubmit({ kind: \'revenue\', componentId: ' +
                       c.id + ' })">+ Record revenue</button>' : '') +
               '</div>' +
               (revenues.length ? '<ul class="rows">' + revenues.map(function (r) {
                   return '<li class="row"><div class="row__main"><p class="row__title">' + esc(r.description) + '</p>' +
                          '<p class="row__meta">' + esc(r.received_on) + '</p></div>' +
                          '<div class="row__side"><span class="figure">' + esc(money(r.amount)) + '</span></div></li>';
               }).join("") + '</ul>' : '<p class="block__empty">No revenue yet.</p>') +
           '</section>';
}

var portfolio = mount(
    document.getElementById("portfolio"),
    { rootId: null, selectedId: null, tab: "structure", rev: 0 },
    portfolioTemplate
);
