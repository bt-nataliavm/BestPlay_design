/* The app inside a page of the website: the web-app page (prototype/webapp.html?flow=referral, the First cash out, Cash out, Referral,
   Treasure Trove and Help entries of the Flows tab) frames it at ?flow=referral. It starts that flow on the Home (as its feature says:
   firstCashFeature, which the onboarding plays in, cashoutFeature, referralFeature, troveFeature, helpFeature, next to each one's
   screens), with no launch animation, no "who is playing" sheet, no debug button and no update checks. &scenario=limit starts one of the
   flow's scenarios instead of the first; &state=H3 opens one state of the flow (its show()), and postMessage({ type: "flow-show",
   state: "H4" }) another: a way to screenshot or test a single state.

   The page knows nothing about the flow. Beside the phone it shows the app's own debug menu (core/debug.js): the flow's part of it on the
   screen that is open, its groups being those whose id is the flow's or starts with it ("referral", "referral-act"), and the flow's
   "Suggested next". So a scenario, an action or a code added to the debug menu is on the page too, with nothing else to change. The app
   tells the page what is there as the player moves on ("flow-state"): the flow's state, whether a page with a Back of its own is on top
   (back: the page's phone player then hides its own Back), and the menu, as words and which buttons are lit (no functions cross).
   The page (it is on the same site) presses them with window.flowPlay: run(group, i) presses a button of the menu, runNext() the one of
   "Suggested next", start() restarts the flow at the scenario it is on, and next() says which control a player would tap now (the flow's
   story, from its screen module), which the page's Play then taps with its finger marker (tools/src/kit.js).
   Not framed that way (no ?flow=), this is null and nothing here runs. */
import { debug } from "./debug.js";

const q = new URLSearchParams(location.search);
export const embed = q.get("flow") ? { flow: q.get("flow"), state: q.get("state"), scenario: q.get("scenario") } : null;

/** start the app at the flow it was opened with, and keep the page told. flows: [{ id, name, machine, scenario, setup, story }], what the
    features return (the xxxFeature(nav) next to each flow's screens, listed in main.js), where machine has start(scenario) (none: its first), show(id), stateId() and subscribe(f), scenario() is the
    one it is on, setup() makes the app the player that flow needs, and story() makes a fresh "what to tap next" for a run (null: wait,
    "done": the end). nav is the app's navigation (core/nav.js). */
export function startEmbed(flows, nav) {
  const id = embed.flow, f = flows.find((x) => x.id === id);
  if (!f) { console.warn(`the app has no flow "${id}"`); return; }
  document.body.classList.add("embed");
  // in a drawn phone the page puts the iPhone's status bar over the top (?top=54): the app keeps clear of it, as of a real one's
  const top = parseFloat(q.get("top"));
  if (top > 0) document.documentElement.style.setProperty("--safe-t", top + "px");
  let next = () => null;
  // the player the flow needs, on the Home: where every flow starts
  const setup = () => { f.setup(); if (nav.path !== "/") nav.replace("/"); };
  const show = (s) => { setup(); if (!f.machine.show(s)) console.warn(`flow "${id}" has no state "${s}" the app can show`); next = f.story(); };
  const start = (s) => {
    setup();
    try { f.machine.start(s || undefined); } catch (e) { console.warn(`flow "${id}" has no scenario "${s}"`); f.machine.start(); }
    next = f.story();
  };
  if (embed.state) show(embed.state); else start(embed.scenario);

  // the flow's part of the debug menu on this screen
  const ours = (from) => from === id || (typeof from === "string" && from.startsWith(id + "-"));
  const menu = () => {
    const m = debug.menu(nav.route && nav.route.pattern);
    return { groups: m.groups.filter((g) => ours(g.id)), next: m.next && ours(m.next.from) ? m.next : null };
  };
  // told once things settle: a restart takes the menu away and puts it back in one go, and the page sees only the end of it
  let last = null, queued = false;
  const tell = () => { if (!queued) { queued = true; queueMicrotask(send); } };
  const send = () => {
    queued = false;
    const m = menu();
    const msg = {
      type: "flow-state", flow: id, state: f.machine.stateId(), back: nav.depth > 1 && !(nav.route && nav.route.home),
      menu: {
        groups: m.groups.map((g) => ({ id: g.id, title: g.title, items: g.items.map((it) => ({ label: it.label, pick: !!it.pick })) })),
        next: m.next ? { text: m.next.text, label: m.next.label || "" } : null,
      },
    };
    const key = JSON.stringify(msg);
    if (key === last) return;
    last = key;
    parent.postMessage(msg, "*");   // nothing secret in it: where the app is and what its menu says
  };
  f.machine.subscribe(tell);
  nav.subscribe(tell);
  debug.subscribe(tell);
  tell();
  addEventListener("message", (e) => {
    if (e.source !== parent || !e.data || e.data.type !== "flow-show") return;
    last = null; show(e.data.state); tell();
  });
  // a button pressed beside the phone does what it does in the debug menu, and the story starts over from where that leaves the app
  const press = (run) => { if (run) { run(); next = f.story(); } };
  window.flowPlay = {
    start: () => { last = null; start(f.scenario()); tell(); },
    next: () => next(),
    run: (group, i) => { const g = menu().groups.find((x) => x.id === group); press(g && g.items[i] && g.items[i].run); },
    runNext: () => { const n = menu().next; press(n && n.run); },
  };
  parent.postMessage({ type: "flow-ready", flow: id, name: f.name }, "*");
}
