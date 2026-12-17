/* ============================================================
   demo.js — the offline seed.

   Fills the models in localStorage so a visitor lands on a populated
   app. Seeded models are rewritten whenever DEMO_VERSION changes, so
   an edit here reaches browsers that already hold an older copy;
   models a person creates by using the app are never touched.

   There are no models yet, so this seeds nothing — add one guarded
   block per model here as they are defined (and document them in the
   README's Models section in the same change).

   dev-only: once an online build exists it reads the real back end
   and this file stays out of its map.
   ============================================================ */

var DEMO_VERSION = 1;

function seedDemo() {
    var stale = localStorage.getItem("demo_version") !== String(DEMO_VERSION);

    /* e.g.
    if (stale || !localStorage.getItem("portfolios")) {
        saveLocal("portfolios", [ … ]);
    } */
    void stale;

    try { localStorage.setItem("demo_version", String(DEMO_VERSION)); } catch (e) { /* blocked */ }
}
