/* ---- submit — the one form for every kind of submission ----
   A dialog opened with openSubmit({ kind, companyId, componentId,
   parentId, positionId, replacesId }). It renders once per
   opening and is read with FormData on submit, so typing never
   triggers a re-render.
   Some kinds are not submissions but records, saved at once: a new
   company (its starter owns all of it), a new portfolio (an owner
   allocates part of their holding and becomes its originator), a new
   party, a purchase (an investor buys from a part open to them), a sale
   (an owner puts what they own up for sale), and the
   ledger lines — revenue, expense, service (kept by the originator
   holding the part) and grant (by an owner), and an owner setting the
   company's discount rate. A forecast is a submission like any other. */

var SUBMIT_TITLES = {
    company: "Start a company", origination: "Apply to originate", offering: "Open to investors",
    purchase: "Buy a stake", expense: "Record an expense", service: "Pay another part for a service",
    grant: "Grant to a part", sale: "Sell a stake",
    portfolio: "Start a portfolio", party: "New party", component: "Submit a component",
    position: "Submit a position", appointment: "Apply for a position", task: "Submit a task",
    investment: "Submit an investment", revenue: "Record revenue",
    forecast: "Submit a forecast", discount: "Set the discount rate"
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
                       '<button class="btn" type="submit">' + (state.kind === "purchase" ? 'Buy' : state.kind === "sale" ? 'Put up for sale' : submitIsDirect(state.kind) ? 'Save' : 'Submit') + '</button>' +
                   '</div>' +
               '</form>' +
           '</div>';
}

function submitModel(kind) {
    return { company: "companies", origination: "originations", offering: "offerings", purchase: "purchases",
             portfolio: "components", component: "components", position: "positions", appointment: "appointments",
             task: "tasks", investment: "investments", party: "parties", forecast: "forecasts", discount: "companies",
             revenue: "transfers", expense: "transfers", service: "transfers", grant: "transfers", sale: "sales" }[kind];
}

function submitIsDirect(kind) {
    return ["company", "portfolio", "party", "purchase", "revenue", "expense", "service", "grant", "sale", "discount"].indexOf(kind) !== -1;
}

function submitContext(state, was) {
    var who = partyName(actingPartyId());
    if (state.kind === "party") return "Adds a party and switches to acting as them.";
    if (state.kind === "company") return who + " will own all of it.";
    if (state.kind === "purchase") {
        var oc2 = componentById(state.componentId);
        return "As " + who + ", buy part of what is open of " + oc2.name + "'s stake, at " + money(Math.round(pricePerPercent(oc2.id))) +
               " per 1% of the company (its value × demand " + multiplierText(demandMultiplier(oc2.id)) + "). The money goes to " + oc2.name +
               "'s budget, and the purchase moves the company's value toward this part's multiplier, as far as its size warrants. " +
               "You can buy at most a third of what is open at a time.";
    }
    if (state.kind === "sale") {
        return "As " + who + ", put what you own of " + companyById(state.companyId).name + " up for sale; anyone may buy it at the company's " +
               "value (" + money(Math.round(shareValue(state.companyId))) + " for 100%), whatever it is then. If no one does, you can sell it " +
               "to the company at that value whenever its budget can pay.";
    }
    if (state.kind === "offering") {
        var fc = componentById(state.componentId);
        return "As its originator, open part of " + fc.name + "'s free stake to investors. You choose how much; the system sets the price: " +
               "the company's value × a demand multiplier that starts at 1, falls while no one buys and rises when they do. " +
               partyName(approverOf(fc.id, actingPartyId())) + " accepts.";
    }
    if (state.kind === "revenue" || state.kind === "expense" || state.kind === "service") {
        return "From " + componentById(state.componentId).name + "'s budget (" +
               money(budgetOf(rootOf(state.componentId).company_id, state.componentId)) + "). Recorded at once." +
               (state.kind === "revenue" ? " " + Math.round(levyRate(rootOf(state.componentId).company_id) * 100) + "% goes to the company as levy." : "");
    }
    if (state.kind === "discount") {
        return "How much a year's wait marks future profit down, for every forecast in " + companyById(state.companyId).name +
               ". At 40%, a profit of R140 expected next year counts as R100 today. Early-stage companies often use 30–50%. Saved at once.";
    }
    if (state.kind === "forecast") {
        var fc2 = componentById(was ? currentId("components", was.component_id) : state.componentId);
        return "As " + partyName(actingPartyId()) + ", " + fc2.name + "'s own revenue and cost per year — not its parts', they carry their own. " +
               "Low is the pessimistic case, high the optimistic; leave them blank to use the likely figure. Profit is discounted at " +
               discountRate(rootOf(fc2.id).company_id) + "% a year. " +
               (was ? "The accepted forecast stays until this change is accepted." : "Accepted by " + partyName(approverOf(fc2.id, actingPartyId())) + ".");
    }
    if (state.kind === "grant") return "From the company's budget (" + money(budgetOf(state.companyId, null)) + "). Recorded at once.";
    if (state.kind === "portfolio") return who + " allocates part of their holding in " + companyById(state.companyId).name +
        " (" + pct(availableHolding(state.companyId, actingPartyId())) + " free) and becomes its originator.";
    if (state.kind === "origination") {
        var oc = componentById(state.componentId);
        return "As " + who + ", to originate " + oc.name + " — hold its stake (" + pct(companyStake(oc.id)) + " of the company) " +
               "and accept submissions in it. " +
               (firstOriginatorOf(oc.id) ? "" : "Its first originator also gets its " + pct(ORIGINATOR_STAKE) + " originator task. ") + "Now held by " + partyName(originatorOf(oc.id)) + ", who decides.";
    }
    if (was) return "As " + who + ". The accepted version stays until this change is scored and accepted.";
    var where = state.positionId ? rowById("positions", state.positionId).title
              : state.kind === "component" ? "under " + componentById(state.parentId).name
              : "on " + componentById(state.componentId).name;
    var parentTask = state.kind === "task" && state.parentId ? " · sub-task of " + rowById("tasks", state.parentId).title : "";
    var decider = partyName(approverOf(state.positionId ? currentId("components", rowById("positions", state.positionId).component_id)
                                     : state.kind === "component" ? state.parentId : state.componentId, actingPartyId()));
    return "As " + who + ", " + where + parentTask + ". It is scored by others and accepted by " + decider + ".";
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
    if (kind === "origination") return "";
    if (kind === "discount") {
        return field("Discount rate (% a year)", input("discount_rate", discountRate(state.companyId),
                     "required type=\"number\" min=\"0\" max=\"1000\" step=\"any\" autofocus"));
    }
    if (kind === "forecast") return forecastGrid(was);
    if (kind === "purchase") {
        var open = openStake(state.componentId), most = maxPurchase(state.componentId);
        return field("Stake (% of " + componentById(state.componentId).name + "'s stake)",
                     input("stake", most, "required type=\"number\" min=\"0.0001\" max=\"" + most + "\" step=\"any\" autofocus"),
                     pct(open) + " is open; at most a third (" + pct(most) + ") in one purchase. 1% of this stake is " + pct(companyStake(state.componentId) / 100) + " of the company, " +
                     money(Math.round(pricePerPercent(state.componentId) * companyStake(state.componentId) / 100 * 100) / 100) + " now.");
    }
    if (kind === "sale") {
        var me = actingPartyId(), kinds = {}, first = null;
        Object.keys(SALE_KINDS).forEach(function (k) {
            var left = sellable(state.companyId, me, k);
            if (left > 0) { kinds[k] = SALE_KINDS[k] + " — " + pct(left) + " to sell"; first = first || k; }
        });
        return field("What", select("kind", kinds, first), "Held stakes are sold by opening the part to investors.") +
               field("Percent of the company", input("percent", "", "required type=\"number\" min=\"0.0001\" step=\"any\" autofocus"),
                     money(Math.round(shareValue(state.companyId) / 100)) + " per 1% at today's value.");
    }
    if (kind === "offering") {
        return stakeField(was.id ? currentId("components", was.component_id) : state.componentId, "offerings", was) +
               field("Terms", textarea("terms", was.terms));
    }
    if (kind === "revenue" || kind === "expense" || kind === "service" || kind === "grant") {
        var companyId = state.companyId || rootOf(state.componentId).company_id;
        var to = "";
        if (kind === "service" || kind === "grant") {
            var parts = {};
            portfolios(companyId).filter(isAccepted).forEach(function (r) {
                [r].concat(descendantsOf(r.id).filter(isAccepted)).forEach(function (c) {
                    if (c.id !== state.componentId) parts[c.id] = c.name;
                });
            });
            to = field(kind === "grant" ? "To" : "Paid to", select("to", parts, ""));
        }
        return to + field("Description", input("description", "", "required maxlength=\"160\" autofocus")) +
               '<div class="field-row">' +
                   field("Amount (R)", input("amount", "", "required type=\"number\" min=\"0.01\" step=\"any\"")) +
                   field("On", input("on", today, "required type=\"date\"")) +
               '</div>';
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
               stakeField(was.id ? currentId("components", was.component_id) : state.componentId, "tasks", was) +
               field("Hours", input("hours", was.hours, "type=\"number\" min=\"0\" step=\"any\""),
                     "The work it takes. Once done (and not in a paid position), it counts toward the company's estimated value.");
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
                   field("Rate (%)", input("return_rate", "", "type=\"number\" min=\"0\" step=\"any\""), "Interest or revenue share. For ownership, buy an offered stake.") +
               '</div>' +
               field("Terms", textarea("return_terms", ""));
    }
    return "";
}

/* The forecast form: one row per year, revenue and cost in each case. */
function forecastGrid(was) {
    var years = was.years || [], first = new Date().getUTCFullYear() + 1, cells = [];
    for (var i = 0; i < FORECAST_YEARS; i++) {
        var y = years[i] || {}, cell = function (key) {
            return '<td>' + input(key + "_" + i, y[key], 'type="number" min="0" step="any" aria-label="' + esc(key.replace("_", " ")) + ' ' + (i + 1) + '"') + '</td>';
        };
        cells.push('<tr><td>' + input("year_" + i, y.year || first + i, 'type="number" min="2000" max="2200" step="1" aria-label="Year ' + (i + 1) + '"') + '</td>' +
                   ["revenue_low", "revenue_likely", "revenue_high", "cost_low", "cost_likely", "cost_high"].map(cell).join("") + '</tr>');
    }
    return '<table class="grid">' +
               '<thead><tr><th rowspan="2">Year</th><th colspan="3">Revenue (R)</th><th colspan="3">Cost (R)</th></tr>' +
               '<tr><th>Low</th><th>Likely</th><th>High</th><th>Low</th><th>Likely</th><th>High</th></tr></thead>' +
               '<tbody>' + cells.join("") + '</tbody>' +
           '</table>' +
           '<p class="field__hint">Low case: the revenue and the cost if things go badly (lower revenue, usually higher cost). Rows left empty are skipped.</p>';
}

/* The forecast form's rows, skipping empty ones; a blank low or high
   takes the likely figure. */
function readForecastYears(get) {
    var out = [];
    for (var i = 0; i < FORECAST_YEARS; i++) {
        var row = { year: Number(get("year_" + i)) }, any = false;
        ["revenue", "cost"].forEach(function (k) {
            SCENARIOS.forEach(function (s) { if (get(k + "_" + s + "_" + i) !== "") any = true; });
            var likely = Number(get(k + "_likely_" + i) || 0);
            SCENARIOS.forEach(function (s) {
                var v = get(k + "_" + s + "_" + i);
                row[k + "_" + s] = v === "" ? likely : Number(v);
            });
        });
        if (any && row.year) out.push({ year: row.year, revenue_low: row.revenue_low, revenue_likely: row.revenue_likely,
                                        revenue_high: row.revenue_high, cost_low: row.cost_low, cost_likely: row.cost_likely,
                                        cost_high: row.cost_high });
    }
    return out.sort(function (a, b) { return a.year - b.year; });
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
                   summary: get("summary"), discount_rate: DEFAULT_DISCOUNT_RATE, created_at: at };
        cos.push(co);
        holds.push({ id: nextLocalId("holdings"), company_id: co.id, party_id: me, percent: 100, created_at: at });
        saveLocal("companies", cos);
        saveLocal("holdings", holds);
        closeSubmit();
        openCompany(co.id);
        return false;
    }
    if (kind === "portfolio") {
        var comps = loadLocal("components"), origs = loadLocal("originations");
        var accepted = { submitted_by: me, replaces_id: null, score: null, status: "accepted", accepted_at: at, accepted_by: me };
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
        createOriginatorTask(root, at);
        closeSubmit();
        openPortfolio(root.id, root.id, "structure");
        return false;
    }
    if (kind === "discount") {
        closeSubmit();
        setDiscountRate(submit.companyId, Number(get("discount_rate")));
        return false;
    }
    if (kind === "sale") {
        closeSubmit();
        listSale(submit.companyId, get("kind"), Number(get("percent")));
        return false;
    }
    if (kind === "purchase") {
        closeSubmit();
        buyStake(submit.componentId, Number(get("stake")));
        return false;
    }
    if (kind === "revenue" || kind === "expense" || kind === "service" || kind === "grant") {
        var co = submit.companyId || rootOf(submit.componentId).company_id, amount = Number(get("amount"));
        if (kind === "revenue") recordRevenue(co, submit.componentId, amount, get("on"), get("description"));
        else recordTransfer({ company_id: co, kind: kind, amount: amount, on: get("on"), description: get("description"),
                              from_component_id: kind === "grant" ? null : submit.componentId,
                              to_component_id: kind === "expense" ? null : Number(get("to")) });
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
    } else if (kind === "offering") {
        fields = { component_id: was ? was.component_id : submit.componentId, stake: Number(get("stake")), terms: get("terms") };
    } else if (kind === "appointment") {
        fields = { position_id: submit.positionId, party_id: me, starts_on: get("starts_on"), ends_on: null };
    } else if (kind === "task") {
        fields = was ? { component_id: was.component_id, parent_id: was.parent_id, assignee_id: was.assignee_id,
                         kind: was.kind, progress: was.progress, completed_at: was.completed_at, position: was.position }
                     : { component_id: submit.componentId, parent_id: submit.parentId, assignee_id: null, progress: "open",
                         kind: "work", completed_at: null, position: rowsOn("tasks", submit.componentId).length + 1 };
        fields.stake = Number(get("stake"));
        fields.hours = numberOrNull(get("hours"));
        fields.title = get("title");
        fields.description = get("description");
    } else if (kind === "forecast") {
        fields = { component_id: was ? was.component_id : submit.componentId, years: readForecastYears(get) };
        if (!fields.years.length) return false;
    } else if (kind === "investment") {
        fields = { component_id: submit.componentId, party_id: me, kind: get("kind"), description: get("description"),
                   value: Number(get("value")), hours: get("kind") === "time" ? numberOrNull(get("hours")) : null,
                   return_kind: get("return_kind"),
                   return_rate: get("return_kind") === "repayment" || get("return_kind") === "revenue_share" ? numberOrNull(get("return_rate")) : null,
                   return_terms: get("return_terms") };
    }
    if (was) fields.replaces_id = was.id;
    var model = submitModel(kind);
    closeSubmit();
    submitRow(model, fields);
    return false;
}
