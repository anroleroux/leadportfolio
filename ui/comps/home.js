/* ---- home — what the platform is for, and the companies ---- */

var HOME_STEPS = [
    ["Allocate a stake", "A company's owner sets aside a percentage of the company for a portfolio of programs, projects, products and services."],
    ["Break it down", "The originator splits that stake over the parts and their tasks, and hands parts to other originators."],
    ["Earn it", "Completing a task earns its stake; as the company's value grows, so does every stake. Or invest, or work for a salary."]
];

function homeStepTemplate(step, i) {
    return '<li class="step">' +
               '<span class="step__n">0' + (i + 1) + '</span>' +
               '<h3 class="step__title">' + esc(step[0]) + '</h3>' +
               '<p class="step__text">' + esc(step[1]) + '</p>' +
           '</li>';
}

function companyCardTemplate(co) {
    var v = companyValue(co.id);
    var roots = portfolios(co.id).filter(isAccepted);
    var owners = Object.keys(ownershipOf(co.id)).length;
    return '<a class="card" ' + linkAttrs("c/" + co.slug, "openCompany(" + co.id + ")") + '>' +
               '<p class="card__kind">Company</p>' +
               '<h3 class="card__title">' + esc(co.name) + '</h3>' +
               '<p class="card__text">' + esc(co.summary) + '</p>' +
               '<dl class="card__facts">' +
                   '<div><dt>Value</dt><dd>' + (v === null ? "—" : esc(money(Math.round(v)))) + '</dd></div>' +
                   '<div><dt>Portfolios</dt><dd>' + roots.length + '</dd></div>' +
                   '<div><dt>Owners</dt><dd>' + owners + '</dd></div>' +
               '</dl>' +
           '</a>';
}

function homeTemplate(state) {
    if (!state.visible) return "";
    var list = companies();
    return '<section class="hero">' +
               '<p class="eyebrow">Project &amp; product portfolios</p>' +
               '<h1 class="display">Back the work. Share the return.</h1>' +
               '<p class="lede">Owners allocate part of their company to a portfolio of work. Anyone can flesh it out, ' +
                   'originate a part of it, complete its tasks for a stake, invest in it or work on it for a salary.</p>' +
           '</section>' +
           '<ol class="steps">' + HOME_STEPS.map(homeStepTemplate).join("") + '</ol>' +
           '<div class="section-head">' +
               '<h2>Companies <span class="count">' + list.length + '</span></h2>' +
               '<button class="btn" type="button" onclick="openSubmit({ kind: \'company\' })">Start a company</button>' +
           '</div>' +
           (list.length
               ? '<div class="cards">' + list.map(companyCardTemplate).join("") + '</div>'
               : '<div class="empty">' +
                     '<p class="empty__title">No companies yet</p>' +
                     '<p class="empty__text">Whoever starts a company owns all of it, and can allocate part of it to portfolios.</p>' +
                 '</div>');
}

var home = mount(
    document.getElementById("home"),
    { visible: false, rev: 0 },
    homeTemplate
);
