/* ---- header — the wordmark and the build badge ---- */

function headerTemplate(state) {
    return '<div class="bar">' +
               '<a class="logo" ' + linkAttrs("", "openHome()") + ' aria-label="Lead Portfolio — home">' +
                   'Lead<span class="logo__mark">Portfolio</span></a>' +
               '<span class="badge">' + esc(state.badge) + '</span>' +
           '</div>';
}

var header = mount(
    document.getElementById("site-header"),
    { badge: "Offline preview" },
    headerTemplate
);
