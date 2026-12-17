/* ---- home — what the platform is for, and the (empty) portfolio list ---- */

var HOME_STEPS = [
    ["Break the work down", "A portfolio holds projects and products, each split into work items small enough to own."],
    ["Back it with time or money", "Anyone can invest capital in a piece of work or commit hours to delivering it."],
    ["Share in the return", "Contributions earn remuneration — paid out, held as a stake, or credited — by the terms set on the work."]
];

function homeStepTemplate(step, i) {
    return '<li class="step">' +
               '<span class="step__n">0' + (i + 1) + '</span>' +
               '<h3 class="step__title">' + esc(step[0]) + '</h3>' +
               '<p class="step__text">' + esc(step[1]) + '</p>' +
           '</li>';
}

function homeTemplate(state) {
    if (!state.visible) return "";
    return '<section class="hero">' +
               '<p class="eyebrow">Project &amp; product portfolios</p>' +
               '<h1 class="display">Back the work. Share the return.</h1>' +
               '<p class="lede">Plan a portfolio as a breakdown of work, let people invest time or money in ' +
                   'the pieces they believe in, and remunerate them in the way that suits each piece.</p>' +
           '</section>' +
           '<ol class="steps">' + HOME_STEPS.map(homeStepTemplate).join("") + '</ol>' +
           '<div class="section-head">' +
               '<h2>Portfolios</h2>' +
               '<span class="count">' + state.portfolios.length + '</span>' +
           '</div>' +
           '<div class="empty">' +
               '<p class="empty__title">Nothing here yet</p>' +
               '<p class="empty__text">The data models are still being defined. Portfolios, their ' +
                   'work breakdown and contributions will appear here once they are.</p>' +
           '</div>';
}

var home = mount(
    document.getElementById("home"),
    { visible: false, portfolios: [] },
    homeTemplate
);
