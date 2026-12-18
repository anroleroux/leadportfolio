/* ---- queue — a portfolio's submissions not yet accepted ----
   Highest score first, so the authority can pick the next best item;
   unscored ones last, oldest first. Anyone but the submitter can score
   (one score each, changeable); only the approver — the authority
   above the submitter, never the submitter — sees Accept.
   Submissions don't necessarily compete — nothing here is rejected. */

/* The fields a replacement may change, per model, for the diff. */
var CHANGEABLE = {
    components: ["kind", "name", "summary", "stake"],
    positions: ["title", "description", "pay", "pay_period", "openings"],
    tasks: ["title", "description", "stake"]
};

function queueTemplate(state) {
    if (!state.rootId) return "";
    var items = pendingSubmissions(state.rootId).sort(function (a, b) {
        var sa = a.row.score === null ? -Infinity : a.row.score, sb = b.row.score === null ? -Infinity : b.row.score;
        return sb - sa || (a.row.created_at < b.row.created_at ? -1 : 1);
    });
    if (!items.length) {
        return '<div class="empty"><p class="empty__title">Nothing waiting</p>' +
               '<p class="empty__text">Every submission in this portfolio has been accepted.</p></div>';
    }
    return '<p class="queue__intro">' + items.length + ' submission' + (items.length === 1 ? '' : 's') +
               ' not yet accepted, highest score first. Scores are anonymous.</p>' +
           '<ol class="queue">' + items.map(queueItem).join("") + '</ol>';
}

function queueItem(item) {
    var model = item.model, row = item.row, me = actingPartyId();
    var where = componentById(componentOfSubmission(model, row));
    var scores = scoresOf(model, row.id);
    var mine = myScore(model, row.id);
    var own = row.submitted_by === me;
    return '<li class="qitem">' +
               '<div class="qitem__score">' +
                   '<span class="qitem__total">' + (row.score === null ? '–' : esc(row.score)) + '</span>' +
                   '<span class="qitem__count">' + scores.length + ' score' + (scores.length === 1 ? '' : 's') + '</span>' +
               '</div>' +
               '<div class="qitem__main">' +
                   '<p class="qitem__kind">' + esc(row.replaces_id ? "Change to " + MODEL_LABELS[model].toLowerCase() : MODEL_LABELS[model]) +
                       (where && ["components", "originations", "offerings"].indexOf(model) === -1 ? ' · on ' + esc(where.name) : '') +
                       (model === "components" && where && !row.replaces_id ? ' · under ' + esc(where.name) : '') + '</p>' +
                   '<p class="qitem__title">' + esc(submissionTitle(model, row)) + '</p>' +
                   (row.replaces_id ? changeList(model, row) : '<p class="qitem__text">' + esc(submissionDetail(model, row)) + '</p>') +
                   '<p class="qitem__meta">Submitted by ' + esc(partyName(row.submitted_by)) + ' · ' + esc(row.created_at.slice(0, 10)) +
                       ' · decided by ' + esc(partyName(approverOfSubmission(model, row))) + '</p>' +
               '</div>' +
               '<div class="qitem__act">' +
                   (own ? '<span class="qitem__own">Your submission</span>'
                        : '<div class="scorer" role="group" aria-label="Your score">' + SCORE_SCALE.map(function (v) {
                              return '<button type="button" class="scorer__btn' + (mine === v ? ' is-on' : '') + '" ' +
                                     'aria-pressed="' + (mine === v) + '" onclick="scoreSubmission(\'' + model + '\', ' + row.id + ', ' + v + ')">' + v + '</button>';
                          }).join("") + '</div>') +
                   (canAccept(model, row) ? '<button class="btn" type="button" onclick="acceptSubmission(\'' + model + '\', ' + row.id + ')">Accept</button>' : '') +
                   (approverOfSubmission(model, row) === me && acceptBlocker(model, row)
                       ? '<span class="qitem__blocked">' + esc(acceptBlocker(model, row)) + '</span>' : '') +
               '</div>' +
           '</li>';
}

function submissionTitle(model, row) {
    if (model === "components") return row.name;
    if (model === "originations") return partyName(row.party_id) + " to originate " + componentById(currentId("components", row.component_id)).name;
    if (model === "offerings") return "Open " + componentById(currentId("components", row.component_id)).name + " to investors";
    if (model === "positions") return row.title;
    if (model === "tasks") return row.title;
    if (model === "appointments") {
        var p = rowById("positions", currentId("positions", row.position_id));
        return partyName(row.party_id) + " → " + (p ? p.title : "position");
    }
    return partyName(row.party_id) + " invests " + money(row.value);
}

function submissionDetail(model, row) {
    if (model === "components") return KIND_LABELS[row.kind] + " · stake " + pct(row.stake) + " — " + row.summary;
    if (model === "offerings") {
        var has = row.price !== null && row.price !== undefined;
        return (has ? money(row.price) + " per 1% of the company, valuing it at " + money(row.price * 100) : "At the share value") +
               "; each buyer takes a third of the free stake" + (row.terms ? " — " + row.terms : "");
    }
    if (model === "originations") {
        var c = currentId("components", row.component_id);
        return "Would hold this part's stake (" + pct(companyStake(c)) + " of the company), now held by " + partyName(originatorOf(c)) + ".";
    }
    if (model === "positions") return money(row.pay) + " per " + row.pay_period + " · " + row.openings + " opening" +
                                      (row.openings === 1 ? "" : "s") + (row.description ? " — " + row.description : "");
    if (model === "tasks") return "Stake " + pct(row.stake || 0) + (row.description ? " — " + row.description : "");
    if (model === "appointments") return "From " + row.starts_on;
    return row.kind + " — " + row.description + " · " + returnLine(row) + (row.return_terms ? " — " + row.return_terms : "");
}

/* What a replacement changes, field by field. */
function changeList(model, row) {
    var was = rowById(model, row.replaces_id) || {};
    var lines = (CHANGEABLE[model] || []).filter(function (k) { return was[k] !== row[k]; }).map(function (k) {
        var show = function (v) { return k === "pay" ? money(v) : k === "kind" ? KIND_LABELS[v] : k === "stake" ? pct(v) : v; };
        return '<li><span class="change__field">' + esc(k.replace("_", " ")) + '</span> ' +
               '<del>' + esc(show(was[k])) + '</del> → <ins>' + esc(show(row[k])) + '</ins></li>';
    });
    return lines.length ? '<ul class="change">' + lines.join("") + '</ul>' : '<p class="qitem__text">No fields changed.</p>';
}

var queue = mount(
    document.getElementById("queue"),
    { rootId: null, rev: 0 },
    queueTemplate
);
