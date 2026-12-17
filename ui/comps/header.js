/* ---- header — the wordmark and who you are acting as ----
   Offline there is no sign-in, so any party can be picked; "New
   party…" opens the submission form to add one. */

function headerTemplate(state) {
    var me = actingPartyId();
    var options = parties().map(function (p) {
        return '<option value="' + p.id + '"' + (p.id === me ? ' selected' : '') + '>' + esc(p.name) + '</option>';
    }).join("");
    return '<div class="bar">' +
               '<a class="logo" ' + linkAttrs("", "openHome()") + ' aria-label="Lead Portfolio — home">' +
                   'Lead<span class="logo__mark">Portfolio</span></a>' +
               '<label class="acting">' +
                   '<span class="acting__label">Acting as</span>' +
                   '<select class="acting__select" onchange="pickActingParty(this.value)">' + options +
                       '<option value="new">New party…</option>' +
                   '</select>' +
               '</label>' +
           '</div>';
}

var header = mount(
    document.getElementById("site-header"),
    { rev: 0 },
    headerTemplate
);

function pickActingParty(value) {
    if (value === "new") {
        header.rev++;                       // put the select back on the current party
        openSubmit({ kind: "party" });
        return;
    }
    setActingParty(Number(value));
}
