/* ---- home — what the platform is for, and the portfolios ---- */

var HOME_STEPS = [
    ["Break the work down", "A portfolio holds programs, projects, products, services and capabilities, broken down into tasks."],
    ["Invest in it", "Put money, time or assets into any part of it, on terms that set what comes back — if anything."],
    ["Work on it", "Hold a paid position on any part of it, settled weekly or monthly like a salary."]
];

function homeStepTemplate(step, i) {
    return '<li class="step">' +
               '<span class="step__n">0' + (i + 1) + '</span>' +
               '<h3 class="step__title">' + esc(step[0]) + '</h3>' +
               '<p class="step__text">' + esc(step[1]) + '</p>' +
           '</li>';
}

/* A portfolio's card: what it is, who started it, what it holds. */
function portfolioCardTemplate(root) {
    var parts = descendantsOf(root.id).filter(isAccepted);
    var invested = rowsInPortfolio("investments", root.id).filter(isAccepted)
        .reduce(function (sum, i) { return sum + i.value; }, 0);
    var tasks = rowsInPortfolio("tasks", root.id).filter(isAccepted).length;
    var pending = pendingIn(root.id);
    var originator = partyById(root.originator_id);
    return '<a class="card" ' + linkAttrs("p/" + root.slug, "openPortfolio(" + root.id + ", " + root.id + ", 'structure')") + '>' +
               '<p class="card__kind">Portfolio</p>' +
               '<h3 class="card__title">' + esc(root.name) + '</h3>' +
               '<p class="card__text">' + esc(root.summary) + '</p>' +
               '<dl class="card__facts">' +
                   '<div><dt>Originator</dt><dd>' + esc(originator ? originator.name : "—") + '</dd></div>' +
                   '<div><dt>Components</dt><dd>' + parts.length + '</dd></div>' +
                   '<div><dt>Tasks</dt><dd>' + tasks + '</dd></div>' +
                   '<div><dt>Invested</dt><dd>' + esc(money(invested)) + '</dd></div>' +
                   '<div><dt>Not yet accepted</dt><dd>' + pending + '</dd></div>' +
               '</dl>' +
           '</a>';
}

function homeTemplate(state) {
    if (!state.visible) return "";
    return '<section class="hero">' +
               '<p class="eyebrow">Project &amp; product portfolios</p>' +
               '<h1 class="display">Back the work. Share the return.</h1>' +
               '<p class="lede">Plan a portfolio as a breakdown of work. Anyone can flesh it out, invest in ' +
                   'any part of it, or be employed to work on it — with the originator who started it accepting the best-scored submissions.</p>' +
           '</section>' +
           '<ol class="steps">' + HOME_STEPS.map(homeStepTemplate).join("") + '</ol>' +
           '<div class="section-head">' +
               '<h2>Portfolios <span class="count">' + state.portfolios.length + '</span></h2>' +
               '<button class="btn" type="button" onclick="openSubmit({ kind: \'portfolio\' })">Start a portfolio</button>' +
           '</div>' +
           (state.portfolios.length
               ? '<div class="cards">' + state.portfolios.map(portfolioCardTemplate).join("") + '</div>'
               : '<div class="empty">' +
                     '<p class="empty__title">No portfolios yet</p>' +
                     '<p class="empty__text">An originator starts a portfolio; anyone can then flesh it out ' +
                         'and submit to it.</p>' +
                 '</div>');
}

var home = mount(
    document.getElementById("home"),
    { visible: false, portfolios: [] },
    homeTemplate
);
