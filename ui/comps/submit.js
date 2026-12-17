/* ---- submit — the one form for every kind of submission ----
   A dialog opened with openSubmit({ kind, componentId, parentId,
   positionId, replacesId }). It renders once per opening and is read
   with FormData on submit, so typing never triggers a re-render.
   Three kinds are not submissions: a new portfolio (accepted at once,
   its starter the originator), a new party, and revenue (a record the
   authority keeps). */

var SUBMIT_TITLES = {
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
                   submitFields(state.kind, was || {}) +
                   '<div class="dialog__foot">' +
                       '<button class="btn btn--ghost" type="button" onclick="closeSubmit()">Cancel</button>' +
                       '<button class="btn" type="submit">' + (submitIsDirect(state.kind) ? 'Save' : 'Submit') + '</button>' +
                   '</div>' +
               '</form>' +
           '</div>';
}

function submitModel(kind) {
    return { portfolio: "components", component: "components", position: "positions", appointment: "appointments",
             task: "tasks", investment: "investments", revenue: "revenues", party: "parties" }[kind];
}

function submitIsDirect(kind) { return kind === "portfolio" || kind === "party" || kind === "revenue"; }

function submitContext(state, was) {
    var who = partyName(actingPartyId());
    if (state.kind === "party") return "Adds a party and switches to acting as them.";
    if (state.kind === "portfolio") return who + " will be its originator — the authority that accepts submissions in it.";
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

function submitFields(kind, was) {
    var today = nowIso().slice(0, 10);
    if (kind === "party") {
        return field("Name", input("name", "", "required maxlength=\"80\" autofocus")) +
               field("Kind", select("kind", { person: "Person", organisation: "Organisation" }, "person"));
    }
    if (kind === "portfolio") {
        return field("Name", input("name", "", "required maxlength=\"120\" autofocus")) +
               field("Summary", textarea("summary", ""));
    }
    if (kind === "component") {
        var kinds = {};
        Object.keys(KIND_LABELS).forEach(function (k) { kinds[k] = KIND_LABELS[k]; });
        return field("Kind", select("kind", kinds, was.kind || "project")) +
               field("Name", input("name", was.name, "required maxlength=\"120\" autofocus")) +
               field("Summary", textarea("summary", was.summary));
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
               field("Description", textarea("description", was.description));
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
    { kind: null, componentId: null, parentId: null, positionId: null, replacesId: null },
    submitTemplate
);

function openSubmit(opts) {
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
    if (kind === "portfolio") {
        var comps = loadLocal("components");
        var root = { id: nextLocalId("components"), parent_id: null, kind: "portfolio", slug: uniqueSlug(get("name")),
                     name: get("name"), summary: get("summary"), originator_id: me, position: portfolios().length + 1,
                     created_at: at, submitted_by: me, replaces_id: null, score: null, status: "accepted", accepted_at: at };
        comps.push(root);
        saveLocal("components", comps);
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
        fields = was ? { parent_id: was.parent_id, slug: was.slug, originator_id: was.originator_id, position: was.position }
                     : { parent_id: submit.parentId, slug: uniqueSlug(get("name")), originator_id: null,
                         position: childrenOf(submit.parentId).length + 1 };
        fields.kind = get("kind");
        fields.name = get("name");
        fields.summary = get("summary");
    } else if (kind === "position") {
        fields = { component_id: was ? was.component_id : submit.componentId, title: get("title"), description: get("description"),
                   pay: Number(get("pay")), pay_period: get("pay_period"), openings: Number(get("openings")) };
    } else if (kind === "appointment") {
        fields = { position_id: submit.positionId, party_id: me, starts_on: get("starts_on"), ends_on: null };
    } else if (kind === "task") {
        fields = was ? { component_id: was.component_id, parent_id: was.parent_id, assignee_id: was.assignee_id,
                         progress: was.progress, position: was.position }
                     : { component_id: submit.componentId, parent_id: submit.parentId, assignee_id: null, progress: "open",
                         position: rowsOn("tasks", submit.componentId).length + 1 };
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
