/* ---- submit — the one form for every kind of submission ----
   A dialog opened with openSubmit({ kind, componentId, parentId,
   positionId, replacesId }). It renders once per opening and is read
   with FormData on submit, so typing never triggers a re-render.
   Five kinds are not submissions: a new company (its starter owns all
   of it), a new portfolio (an owner allocates part of their holding;
   accepted at once, its starter the originator), a new party, a
   valuation (an owner records it) and revenue (a record the authority
   keeps). */

var SUBMIT_TITLES = {
    company: "Start a company", valuation: "Record a valuation", origination: "Apply to originate",
    portfolio: "Start a portfolio", party: "New party", component: "Submit a component",
    position: "Submit a position", appointment: "Apply for a position", task: "Submit a task",
    investment: "Submit an investment", revenue: "Record revenue"
};

function submitTemplate(state) {
    if (!state.kind) return "";
    var was = state.replacesId ? rowById(submitModel(state.kind), state.replacesId) : null;
    var title = was ? "Suggest a change" : SUBMIT_TITLES[state.kind];
    return '<div class="dialog" onclick="closeSubmit()">' +
               '<form class="dialog__panel" role="dialog" aria-label="' + esc(title) + '" onclick="event.stopPropagation()" onsubmit="return sendSubmit(event)">' +
                   '<div class="dialog__head"><h2>' + esc(title) + '</h2>' +
                       '<button class="dialog__close" type="button" onclick="closeSubmit()" aria-label="Close">ESC</button></div>' +
                   '<p class="dialog__context">' + esc(submitContext(state, was)) + '</p>' +
                   submitFields(state.kind, was || {}, state) +
                   '<div class="dialog__foot">' +
                       '<button class="btn btn--ghost" type="button" onclick="closeSubmit()">Cancel</button>' +
                       '<button class="btn" type="submit">' + (submitIsDirect(state.kind) ? 'Save' : 'Submit') + '</button>' +
                   '</div>' +
               '</form>' +
           '</div>';
}

function submitModel(kind) {
    return { company: "companies", valuation: "valuations", origination: "originations",
             portfolio: "components", component: "components", position: "positions", appointment: "appointments",
             task: "tasks", investment: "investments", revenue: "revenues", party: "parties" }[kind];
}

function submitIsDirect(kind) {
    return ["company", "valuation", "portfolio", "party", "revenue"].indexOf(kind) !== -1;
}

function submitContext(state, was) {
    var who = partyName(actingPartyId());
    if (state.kind === "party") return "Adds a party and switches to acting as them.";
    if (state.kind === "company") return who + " will own all of it.";
    if (state.kind === "valuation") return "What " + companyById(state.companyId).name + " is worth now. Every stake is priced at the latest valuation.";
    if (state.kind === "portfolio") return who + " allocates part of their holding in " + companyById(state.companyId).name +
        " (" + pct(availableHolding(state.companyId, actingPartyId())) + " free) and becomes its originator.";
    if (state.kind === "origination") {
        var oc = componentById(state.componentId);
        return "As " + who + ", to originate " + oc.name + " — hold its stake (" + pct(companyStake(oc.id)) + " of the company) " +
               "and accept submissions in it. Now held by " + partyName(originatorOf(oc.id)) + ", who decides.";
    }
    if (state.kind === "revenue") return "On " + componentById(state.componentId).name + ". Recorded at once.";
    if (was) return "As " + who + ". The accepted version stays until this change is scored and accepted.";
    var where = state.positionId ? rowById("positions", state.positionId).title
              : state.kind === "component" ? "under " + componentById(state.parentId).name
              : "on " + componentById(state.componentId).name;
    var parentTask = state.kind === "task" && state.parentId ? " · sub-task of " + rowById("tasks", state.parentId).title : "";
    return "As " + who + ", " + where + parentTask + ". It is scored by others and accepted by the authority.";
}

function field(label, control, hint) {
    return '<label class="field"><span class="field__label">' + esc(label) + '</span>' + control +
           (hint ? '<span class="field__hint">' + esc(hint) + '</span>' : '') + '</label>';
}

function input(name, value, attrs) {
    return '<input class="field__input" name="' + name + '" value="' + esc(value === undefined || value === null ? "" : value) + '" ' + (attrs || "") + '>';
}

function textarea(name, value) {
    return '<textarea class="field__input" name="' + name + '" rows="3">' + esc(value || "") + '</textarea>';
}

function select(name, options, value) {
    return '<select class="field__input" name="' + name + '">' + Object.keys(options).map(function (k) {
        return '<option value="' + esc(k) + '"' + (k === value ? ' selected' : '') + '>' + esc(options[k]) + '</option>';
    }).join("") + '</select>';
}

/* The stake field, capped by what is left in the holder. */
function stakeField(holderId, model, was) {
    var left = stakeLeft(holderId, model, was.id);
    return field("Stake (% of " + componentById(holderId).name + "'s stake)",
                 input("stake", was.stake === undefined ? "" : was.stake,
                       "required type=\"number\" min=\"0\" max=\"" + left + "\" step=\"any\""),
                 pct(left) + " left to give out. The parent's originator holds whatever is not given out.");
}

function submitFields(kind, was, state) {
    var today = nowIso().slice(0, 10);
    if (kind === "company") {
        return field("Name", input("name", "", "required maxlength=\"120\" autofocus")) +
               field("Summary", textarea("summary", ""));
    }
    if (kind === "valuation") {
        return '<div class="field-row">' +
                   field("Value (R)", input("value", "", "required type=\"number\" min=\"0\" step=\"any\" autofocus")) +
                   field("As of", input("as_of", today, "required type=\"date\"")) +
               '</div>' +
               field("Note", input("note", "", "maxlength=\"160\""), "What changed — e.g. tasks completed, revenue, a raise.");
    }
    if (kind === "origination") {
        return '<p class="dialog__context">Submit to apply. It is scored by others and accepted by the current originator.</p>';
    }
    if (kind === "party") {
        return field("Name", input("name", "", "required maxlength=\"80\" autofocus")) +
               field("Kind", select("kind", { person: "Person", organisation: "Organisation" }, "person"));
    }
    if (kind === "portfolio") {
        var free = availableHolding(state.companyId, actingPartyId());
        return field("Name", input("name", "", "required maxlength=\"120\" autofocus")) +
               field("Summary", textarea("summary", "")) +
               field("Stake (% of the company)", input("stake", Math.min(10, free),
                     "required type=\"number\" min=\"0\" max=\"" + free + "\" step=\"any\""),
                     pct(free) + " of your holding is free to allocate.");
    }
    if (kind === "component") {
        var kinds = {};
        Object.keys(KIND_LABELS).forEach(function (k) { kinds[k] = KIND_LABELS[k]; });
        return field("Kind", select("kind", kinds, was.kind || "project")) +
               field("Name", input("name", was.name, "required maxlength=\"120\" autofocus")) +
               field("Summary", textarea("summary", was.summary)) +
               (was.parent_id === null ? "" : stakeField(was.id ? currentId("components", was.parent_id) : state.parentId, "components", was));
    }
    if (kind === "position") {
        return field("Title", input("title", was.title, "required maxlength=\"80\" autofocus")) +
               field("Description", textarea("description", was.description)) +
               '<div class="field-row">' +
                   field("Pay (R)", input("pay", was.pay, "required type=\"number\" min=\"0\" step=\"any\"")) +
                   field("Per", select("pay_period", { month: "Month", week: "Week" }, was.pay_period || "month")) +
                   field("Openings", input("openings", was.openings || 1, "required type=\"number\" min=\"1\" step=\"1\"")) +
               '</div>';
    }
    if (kind === "appointment") {
        return field("Starting", input("starts_on", today, "required type=\"date\""));
    }
    if (kind === "task") {
        return field("Title", input("title", was.title, "required maxlength=\"120\" autofocus")) +
               field("Description", textarea("description", was.description)) +
               stakeField(was.id ? currentId("components", was.component_id) : state.componentId, "tasks", was);
    }
    if (kind === "investment") {
        return '<div class="field-row">' +
                   field("Kind", select("kind", { money: "Money", time: "Time", asset: "Asset" }, "money")) +
                   field("Value (R)", input("value", "", "required type=\"number\" min=\"0\" step=\"any\""), "For time or an asset, what it is worth.") +
                   field("Hours", input("hours", "", "type=\"number\" min=\"0\" step=\"any\""), "Time only.") +
               '</div>' +
               field("What is put in", input("description", "", "required maxlength=\"160\"")) +
               '<div class="field-row">' +
                   field("Return", select("return_kind", RETURN_LABELS, "none")) +
                   field("Rate (%)", input("return_rate", "", "type=\"number\" min=\"0\" step=\"any\""), "Interest, share or equity.") +
               '</div>' +
               field("Terms", textarea("return_terms", ""));
    }
    if (kind === "revenue") {
        return field("Description", input("description", "", "required maxlength=\"160\" autofocus")) +
               '<div class="field-row">' +
                   field("Amount (R)", input("amount", "", "required type=\"number\" min=\"0\" step=\"any\"")) +
                   field("Received", input("received_on", today, "required type=\"date\"")) +
               '</div>';
    }
    return "";
}

var submit = mount(
    document.getElementById("submit"),
    { kind: null, companyId: null, componentId: null, parentId: null, positionId: null, replacesId: null },
    submitTemplate
);

function openSubmit(opts) {
    submit.companyId = opts.companyId || null;
    submit.componentId = opts.componentId || null;
    submit.parentId = opts.parentId || null;
    submit.positionId = opts.positionId || null;
    submit.replacesId = opts.replacesId || null;
    submit.kind = opts.kind;
    Promise.resolve().then(function () {           // after the render
        var first = document.querySelector("#submit [autofocus], #submit .field__input");
        if (first) first.focus();
    });
}

function closeSubmit() {
    if (submit.kind) submit.kind = null;
}

function uniqueCompanySlug(text) {
    var base = slugify(text), slug = base, n = 2;
    while (companyBySlug(slug)) slug = base + "-" + n++;
    return slug;
}

function numberOrNull(v) { return v === "" || v === null ? null : Number(v); }

function sendSubmit(event) {
    event.preventDefault();
    var f = new FormData(event.target), get = function (k) { return String(f.get(k) || "").trim(); };
    var kind = submit.kind, was = submit.replacesId ? rowById(submitModel(kind), submit.replacesId) : null;
    var me = actingPartyId(), at = nowIso();

    if (kind === "party") {
        var rows = loadLocal("parties"), party = { id: nextLocalId("parties"), name: get("name"), kind: get("kind"), created_at: at };
        rows.push(party);
        saveLocal("parties", rows);
        closeSubmit();
        setActingParty(party.id);
        return false;
    }
    if (kind === "company") {
        var cos = loadLocal("companies"), holds = loadLocal("holdings");
        var co = { id: nextLocalId("companies"), slug: uniqueCompanySlug(get("name")), name: get("name"),
                   summary: get("summary"), created_at: at };
        cos.push(co);
        holds.push({ id: nextLocalId("holdings"), company_id: co.id, party_id: me, percent: 100, created_at: at });
        saveLocal("companies", cos);
        saveLocal("holdings", holds);
        closeSubmit();
        openCompany(co.id);
        return false;
    }
    if (kind === "valuation") {
        var vals = loadLocal("valuations");
        vals.push({ id: nextLocalId("valuations"), company_id: submit.companyId, value: Number(get("value")),
                    as_of: get("as_of"), note: get("note"), recorded_by: me, created_at: at });
        saveLocal("valuations", vals);
        closeSubmit();
        refresh();
        return false;
    }
    if (kind === "portfolio") {
        var comps = loadLocal("components"), origs = loadLocal("originations");
        var accepted = { submitted_by: me, replaces_id: null, score: null, status: "accepted", accepted_at: at };
        var root = { id: nextLocalId("components"), parent_id: null, kind: "portfolio", slug: uniqueSlug(get("name")),
                     name: get("name"), summary: get("summary"), company_id: submit.companyId,
                     stake: Math.min(Number(get("stake")), availableHolding(submit.companyId, me)),
                     position: portfolios(submit.companyId).length + 1, created_at: at };
        Object.keys(accepted).forEach(function (k) { root[k] = accepted[k]; });
        var orig = { id: nextLocalId("originations"), component_id: root.id, party_id: me, created_at: at };
        Object.keys(accepted).forEach(function (k) { orig[k] = accepted[k]; });
        comps.push(root);
        origs.push(orig);
        saveLocal("components", comps);
        saveLocal("originations", origs);
        closeSubmit();
        openPortfolio(root.id, root.id, "structure");
        return false;
    }
    if (kind === "revenue") {
        var revs = loadLocal("revenues");
        revs.push({ id: nextLocalId("revenues"), component_id: submit.componentId, amount: Number(get("amount")),
                    received_on: get("received_on"), description: get("description") });
        saveLocal("revenues", revs);
        closeSubmit();
        refresh();
        return false;
    }

    var fields;
    if (kind === "component") {
        fields = was ? { parent_id: was.parent_id, slug: was.slug, company_id: was.company_id, position: was.position }
                     : { parent_id: submit.parentId, slug: uniqueSlug(get("name")), company_id: null,
                         position: childrenOf(submit.parentId).length + 1 };
        fields.stake = was && was.parent_id === null ? was.stake : Number(get("stake"));
        fields.kind = get("kind");
        fields.name = get("name");
        fields.summary = get("summary");
    } else if (kind === "position") {
        fields = { component_id: was ? was.component_id : submit.componentId, title: get("title"), description: get("description"),
                   pay: Number(get("pay")), pay_period: get("pay_period"), openings: Number(get("openings")) };
    } else if (kind === "origination") {
        fields = { component_id: submit.componentId, party_id: me };
    } else if (kind === "appointment") {
        fields = { position_id: submit.positionId, party_id: me, starts_on: get("starts_on"), ends_on: null };
    } else if (kind === "task") {
        fields = was ? { component_id: was.component_id, parent_id: was.parent_id, assignee_id: was.assignee_id,
                         progress: was.progress, completed_at: was.completed_at, position: was.position }
                     : { component_id: submit.componentId, parent_id: submit.parentId, assignee_id: null, progress: "open",
                         completed_at: null, position: rowsOn("tasks", submit.componentId).length + 1 };
        fields.stake = Number(get("stake"));
        fields.title = get("title");
        fields.description = get("description");
    } else if (kind === "investment") {
        fields = { component_id: submit.componentId, party_id: me, kind: get("kind"), description: get("description"),
                   value: Number(get("value")), hours: get("kind") === "time" ? numberOrNull(get("hours")) : null,
                   return_kind: get("return_kind"),
                   return_rate: get("return_kind") === "none" || get("return_kind") === "in_kind" ? null : numberOrNull(get("return_rate")),
                   return_terms: get("return_terms") };
    }
    if (was) fields.replaces_id = was.id;
    var model = submitModel(kind);
    closeSubmit();
    submitRow(model, fields);
    return false;
}
