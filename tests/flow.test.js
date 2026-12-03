import { mount, press } from "./dom.js";

import assert from "node:assert/strict";
import { test } from "node:test";

const {
  audit,
  bounds,
  commit,
  edgePath,
  empty,
  ends,
  fit,
  history,
  parse,
  redo,
  reduce,
  serialize,
  snap,
  undo,
  zoneAt,
  zoomAt,
} = await import("../public/ui/flow.js");

/* The state, with no page. */

/** A small diagram: a zone holding a, and b outside it. */
function sample() {
  let state = empty();
  state = reduce(state, {
    type: "add",
    node: { id: "z", type: "zone", x: 0, y: 0, width: 400, height: 200, label: "Zone" },
  });
  state = reduce(state, { type: "add", node: { id: "a", x: 16, y: 16, label: "A", parent: "z" } });
  state = reduce(state, { type: "add", node: { id: "b", x: 600, y: 16, label: "B" } });
  return state;
}

test("add puts a node in, and refuses one without an id or with an id already used", () => {
  const state = sample();
  assert.deepEqual(
    state.nodes.map((one) => one.id),
    ["z", "a", "b"],
  );
  assert.equal(reduce(state, { type: "add", node: { label: "No id" } }), state);
  assert.equal(reduce(state, { type: "add", node: { id: "a", label: "Again" } }), state);
});

test("no change is made in place: the state before is left as it was", () => {
  const before = sample();
  const copy = structuredClone(before);
  reduce(before, { type: "move", ids: ["a"], dx: 10, dy: 10 });
  reduce(before, { type: "remove", ids: ["z"] });
  assert.deepEqual(before, copy);
});

test("move moves by a distance, snapped to the grid", () => {
  const state = reduce(sample(), { type: "move", ids: ["b"], dx: 21, dy: -7, grid: 16 });
  const b = state.nodes.find((one) => one.id === "b");
  assert.deepEqual([b.x, b.y], [624, 16]);
  assert.equal(snap(23, 16), 16);
  assert.equal(snap(25, 16), 32);
  assert.equal(snap(25.4, 0), 25);
});

test("moving a zone takes its nodes along", () => {
  const state = reduce(sample(), { type: "move", ids: ["z"], dx: 100, dy: 50 });
  const a = state.nodes.find((one) => one.id === "a");
  assert.deepEqual([a.x, a.y, a.parent], [116, 66, "z"]);
});

test("a node dropped in a zone joins it, and one dragged out leaves it", () => {
  let state = reduce(sample(), { type: "move", ids: ["b"], dx: -500, dy: 0 });
  assert.equal(state.nodes.find((one) => one.id === "b").parent, "z");
  state = reduce(state, { type: "move", ids: ["a"], dx: 0, dy: 400 });
  assert.equal("parent" in state.nodes.find((one) => one.id === "a"), false);
  assert.equal(zoneAt(state, { type: "node", x: 10, y: 10 }), "z");
});

test("connect joins two nodes, and refuses a loop, a repeat, a zone, or a node not there", () => {
  let state = sample();
  state = reduce(state, { type: "connect", edge: { id: "e1", from: "a", to: "b" } });
  assert.deepEqual(state.edges, [{ id: "e1", from: "a", to: "b", path: "bezier", arrow: "end" }]);

  for (const edge of [
    { id: "e2", from: "a", to: "a" },
    { id: "e2", from: "a", to: "b" },
    { id: "e2", from: "a", to: "z" },
    { id: "e2", from: "a", to: "nowhere" },
    { from: "b", to: "a" },
  ]) {
    assert.equal(reduce(state, { type: "connect", edge }), state, JSON.stringify(edge));
  }
});

test("remove takes a node's connections with it, and leaves a zone's nodes behind", () => {
  let state = reduce(sample(), { type: "connect", edge: { id: "e1", from: "a", to: "b" } });
  const gone = reduce(state, { type: "remove", ids: ["b"] });
  assert.deepEqual(gone.edges, []);

  state = reduce(state, { type: "remove", ids: ["z"] });
  assert.deepEqual(
    state.nodes.map((one) => one.id),
    ["a", "b"],
  );
  assert.equal("parent" in state.nodes[0], false);
  assert.equal(state.edges.length, 1);
});

test("rename changes a name, but never to nothing", () => {
  const state = reduce(sample(), { type: "rename", id: "a", label: "  Alpha  " });
  assert.equal(state.nodes.find((one) => one.id === "a").label, "Alpha");
  assert.equal(reduce(state, { type: "rename", id: "a", label: "   " }), state);
});

test("undo and redo step back and forth, and a new change forgets what was undone", () => {
  let log = history(sample());
  log = commit(log, { type: "move", ids: ["b"], dx: 16, dy: 0 });
  log = commit(log, { type: "remove", ids: ["a"] });
  assert.equal(log.past.length, 2);

  log = undo(log);
  assert.ok(log.state.nodes.some((one) => one.id === "a"));
  log = undo(log);
  assert.equal(log.state.nodes.find((one) => one.id === "b").x, 600);
  assert.equal(undo(log), log, "nothing left to undo");

  log = redo(log);
  assert.equal(log.state.nodes.find((one) => one.id === "b").x, 616);
  log = commit(log, { type: "rename", id: "a", label: "Alpha" });
  assert.deepEqual(log.future, []);
  assert.equal(redo(log), log, "nothing left to redo");
});

test("a change that changes nothing, or the viewport, is not kept for undo", () => {
  let log = history(sample());
  log = commit(log, { type: "connect", edge: { id: "e", from: "a", to: "a" } });
  log = commit(log, { type: "viewport", viewport: { x: 5, y: 5, zoom: 9 } });
  assert.equal(log.past.length, 0);
  assert.deepEqual(log.state.viewport, { x: 5, y: 5, zoom: 2 }, "zoom is held to its limits");
});

test("undo puts back the diagram, and leaves the reader where they were looking", () => {
  let log = history(sample());
  log = commit(log, { type: "remove", ids: ["b"] });
  log = commit(log, { type: "viewport", viewport: { x: 40, y: 0, zoom: 1 } });
  log = undo(log);
  assert.equal(log.state.nodes.length, 3);
  assert.equal(log.state.viewport.x, 40);
});

test("history keeps only as many steps as its limit", () => {
  let log = history(sample(), 3);
  for (let step = 0; step < 5; step++)
    log = commit(log, { type: "move", ids: ["b"], dx: 1, dy: 0 });
  assert.equal(log.past.length, 3);
});

test("save and load give back the same diagram", () => {
  let state = reduce(sample(), {
    type: "connect",
    edge: { id: "e1", from: "a", to: "b", label: "Over HTTPS", path: "step", arrow: "both" },
  });
  state = reduce(state, { type: "viewport", viewport: { x: 10, y: 20, zoom: 0.5 } });
  assert.deepEqual(parse(serialize(state)), state);
  assert.deepEqual(reduce(empty(), { type: "load", state: serialize(state) }), state);
});

test("load trusts nothing: bad ids, dangling edges, and bad numbers are dropped or mended", () => {
  const state = parse({
    nodes: [
      { id: "a", x: "12", y: "nope", label: "A", parent: "missing" },
      { id: "a", label: "Twice" },
      { x: 1, label: "No id" },
      { id: "b", type: "script", label: "<img src=x onerror=alert(1)>" },
      { id: "z", type: "zone", width: -5, label: "Z" },
    ],
    edges: [
      { id: "e1", from: "a", to: "b", path: "zigzag", arrow: "sideways" },
      { id: "e2", from: "a", to: "gone" },
      { id: "e3", from: "a", to: "a" },
      { id: "e4", from: "a", to: "z" },
    ],
    viewport: { zoom: 100 },
  });

  assert.deepEqual(
    state.nodes.map((one) => [one.id, one.type, one.x, one.y, one.parent]),
    [
      ["a", "node", 12, 0, undefined],
      ["b", "node", 0, 0, undefined],
      ["z", "zone", 0, 0, undefined],
    ],
  );
  assert.equal(state.nodes[2].width, 40);
  assert.deepEqual(state.edges, [{ id: "e1", from: "a", to: "b", path: "bezier", arrow: "end" }]);
  assert.equal(state.viewport.zoom, 2);
  assert.throws(() => parse("not json"));
  assert.throws(() => parse("null"));
});

test("each kind of path runs from one port to the other", () => {
  const a = { x: 0, y: 0, side: "right" };
  const b = { x: 100, y: 50, side: "left" };
  assert.equal(edgePath("straight", a, b).d, "M 0 0 L 100 50");
  assert.equal(edgePath("step", a, b).d, "M 0 0 H 50 V 50 H 100");
  const curve = edgePath("bezier", a, b);
  assert.match(curve.d, /^M 0 0 C .* 100 50$/);
  assert.deepEqual(curve.mid, { x: 50, y: 25 });
});

test("a line leaves from the sides of two nodes that face each other", () => {
  const sizes = { a: { width: 100, height: 50 }, b: { width: 100, height: 50 } };
  const a = { id: "a", type: "node", x: 0, y: 0 };
  const beside = ends(a, { id: "b", type: "node", x: 300, y: 20 }, sizes);
  assert.deepEqual(
    beside.map((one) => one.side),
    ["right", "left"],
  );
  const below = ends(a, { id: "b", type: "node", x: 10, y: 200 }, sizes);
  assert.deepEqual(
    below.map((one) => one.side),
    ["bottom", "top"],
  );
  const vertical = ends(
    { ...a, ports: "vertical" },
    { id: "b", type: "node", x: 300, y: 0 },
    sizes,
  );
  assert.deepEqual(
    vertical.map((one) => one.side),
    ["bottom", "top"],
  );
});

test("fit shows the whole diagram, centered, and never blows a small one up", () => {
  const box = bounds(sample(), {});
  assert.deepEqual(box, { x: 0, y: 0, width: 760, height: 200 });
  const view = fit(box, { width: 444, height: 400 }, 32);
  assert.equal(view.zoom, 0.5);
  assert.equal(view.x, 32);
  assert.equal(fit({ x: 0, y: 0, width: 10, height: 10 }, { width: 400, height: 400 }).zoom, 1);
  assert.deepEqual(fit(null, { width: 400, height: 400 }), { x: 0, y: 0, zoom: 1 });
  const narrow = fit(box, { width: 320, height: 400 }, 32, 0.5);
  assert.deepEqual(narrow, { x: 32, y: 150, zoom: 0.5 }, "below the floor, from the left");
});

test("zooming about a point keeps that point where it was", () => {
  const view = zoomAt({ x: 0, y: 0, zoom: 1 }, 2, { x: 100, y: 100 });
  assert.deepEqual(view, { x: -100, y: -100, zoom: 2 });
});

test("audit finds what a program can check: names, and connections to real nodes", () => {
  assert.deepEqual(audit(sample()), []);
  const bad = {
    ...empty(),
    nodes: [
      { id: "a", type: "node", x: 0, y: 0, label: " " },
      { id: "z", type: "zone", x: 0, y: 0, label: "Z" },
    ],
    edges: [{ id: "e", from: "a", to: "z" }],
  };
  assert.deepEqual(audit(bad), [
    'The node "a" has no words to name it.',
    'The connection "e" points at "z", which is not a node.',
  ]);
});

/* The element, in a page. */

const MARKUP = `
  <onm-flow label="Request path" grid="16">
    <onm-flow-zone id="edge" x="0" y="0" width="400" height="200">
      <h3>Edge</h3>
      <onm-flow-node id="browser" x="16" y="48"><strong>Browser</strong><p>Asks.</p></onm-flow-node>
      <onm-flow-node id="cdn" x="208" y="48"><strong>CDN</strong></onm-flow-node>
    </onm-flow-zone>
    <onm-flow-node id="origin" x="480" y="48"><strong>Origin</strong></onm-flow-node>
    <h3>Connections</h3>
    <ul>
      <li><onm-flow-edge from="browser" to="cdn" label="HTTPS">Browser to CDN</onm-flow-edge></li>
    </ul>
  </onm-flow>`;

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

function build(markup = MARKUP) {
  const flow = mount(markup);
  return {
    flow,
    canvas: flow.querySelector('[data-flow="canvas"]'),
    node: (id) => flow.querySelector(`#${id}`),
    status: flow.querySelector('[role="status"]'),
    list: flow.querySelector('[data-flow="list"]'),
  };
}

test("the markup becomes the state, with nodes placed on the canvas", () => {
  const { flow } = build();
  assert.deepEqual(
    flow.state.nodes.map((one) => [one.id, one.type, one.x, one.y, one.parent]),
    [
      ["edge", "zone", 0, 0, undefined],
      ["browser", "node", 16, 48, "edge"],
      ["cdn", "node", 208, 48, "edge"],
      ["origin", "node", 480, 48, undefined],
    ],
  );
  assert.deepEqual(
    flow.state.edges.map((one) => [one.from, one.to, one.label]),
    [["browser", "cdn", "HTTPS"]],
  );
  assert.deepEqual(audit(flow.state), []);
});

test("every node and zone is focusable, in reading order, zone by zone", () => {
  const { flow } = build();
  const order = [...flow.querySelectorAll('[data-flow="viewport"] > [tabindex]')];
  assert.deepEqual(
    order.map((one) => one.id),
    ["edge", "browser", "cdn", "origin"],
  );
  assert.ok(order.every((one) => one.tabIndex === 0));
  assert.equal(
    flow.querySelectorAll("[tabindex]:not([tabindex='0']):not([tabindex='-1'])").length,
    0,
  );
});

test("the canvas and each node have a name and a role a screen reader can say", () => {
  const { canvas, node } = build();
  assert.equal(canvas.getAttribute("role"), "group");
  assert.equal(canvas.getAttribute("aria-roledescription"), "diagram");
  assert.equal(canvas.getAttribute("aria-label"), "Request path");
  assert.ok(document.getElementById(canvas.getAttribute("aria-describedby")));

  const browser = node("browser");
  assert.equal(browser.getAttribute("aria-roledescription"), "node");
  const name = document.getElementById(browser.getAttribute("aria-labelledby"));
  assert.equal(name.textContent, "Browser");
  const described = document.getElementById(browser.getAttribute("aria-describedby"));
  assert.equal(described.textContent, "Connects to CDN. In Edge.");
});

test("every button in the toolbar has a name, and the drawing is hidden from screen readers", () => {
  const { flow } = build();
  const buttons = [...flow.querySelectorAll('[data-flow="toolbar"] button')];
  assert.ok(buttons.length >= 6);
  for (const button of buttons) {
    assert.ok((button.getAttribute("aria-label") ?? button.textContent).trim().length > 1);
  }
  assert.equal(flow.querySelector('[data-flow="edges"]').getAttribute("aria-hidden"), "true");
  assert.equal(flow.querySelector('[data-flow="labels"]').getAttribute("aria-hidden"), "true");
  for (const port of flow.querySelectorAll('[data-flow="port"]')) {
    assert.equal(port.getAttribute("aria-hidden"), "true");
  }
});

test("the list of connections stays in words, with a named button to remove each", () => {
  const { list } = build();
  const items = [...list.querySelectorAll("li")];
  assert.equal(items.length, 1);
  assert.equal(items[0].querySelector("onm-flow-edge").textContent, "Browser to CDN, HTTPS");
  assert.equal(
    items[0].querySelector("button").getAttribute("aria-label"),
    "Remove the connection Browser to CDN, HTTPS",
  );
});

test("the arrow keys move the focused node by the grid, and say where it went", async () => {
  const { flow, node, status } = build();
  node("origin").focus();
  press(node("origin"), "ArrowRight");
  assert.equal(flow.state.nodes.find((one) => one.id === "origin").x, 496);
  assert.equal(node("origin").style.translate, "496px 48px");
  await nextFrame();
  assert.equal(status.textContent, "Origin at 496, 48.");
});

test("C on one node and Enter on another connects them, and the list grows", async () => {
  const { flow, node, list, status } = build();
  node("cdn").focus();
  press(node("cdn"), "c");
  assert.ok(node("cdn").hasAttribute("connecting"));
  node("origin").focus();
  press(node("origin"), "Enter");

  assert.ok(flow.state.edges.some((one) => one.from === "cdn" && one.to === "origin"));
  assert.equal(list.querySelectorAll("li").length, 2);
  assert.ok(!node("cdn").hasAttribute("connecting"));
  await nextFrame();
  assert.equal(status.textContent, "Connected CDN to Origin.");
});

test("Delete removes the focused node and its connections; Ctrl and Z puts them back", () => {
  const { flow, node, canvas } = build();
  node("browser").focus();
  press(node("browser"), "Delete");
  assert.equal(node("browser"), null);
  assert.equal(flow.state.edges.length, 0);
  assert.equal(document.activeElement, canvas, "focus is not lost");

  canvas.dispatchEvent(
    new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true }),
  );
  assert.ok(node("browser"));
  assert.equal(flow.state.edges.length, 1);

  canvas.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "z",
      ctrlKey: true,
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    }),
  );
  assert.equal(node("browser"), null);
});

test("Space with Shift adds to the selection, and Escape clears it", () => {
  const { flow, node } = build();
  node("browser").focus();
  node("cdn").focus();
  press(node("cdn"), " ");
  node("origin").focus();
  node("origin").dispatchEvent(
    new KeyboardEvent("keydown", { key: " ", shiftKey: true, bubbles: true, cancelable: true }),
  );
  assert.deepEqual(flow.selected.toSorted(), ["cdn", "origin"]);
  assert.ok(node("cdn").hasAttribute("selected"));
  press(node("origin"), "Escape");
  assert.deepEqual(flow.selected, []);
});

test("save and load from the element, and a change fires change", () => {
  const { flow } = build();
  const saved = flow.save();
  let changes = 0;
  flow.addEventListener("change", () => changes++);
  flow.dispatch({ type: "remove", ids: ["origin"] });
  assert.equal(flow.state.nodes.length, 3);
  flow.load(saved);
  assert.equal(flow.state.nodes.length, 4);
  assert.ok(flow.querySelector("#origin"));
  assert.equal(changes, 2);
  flow.undo();
  assert.equal(flow.state.nodes.length, 3);
});

test("a node added from the toolbar is named, focused, and can be renamed", () => {
  const { flow } = build();
  flow.querySelector('[data-flow="toolbar"] button:nth-child(4)').click();
  const added = flow.state.nodes.at(-1);
  assert.equal(added.label, "New node");
  assert.equal(document.activeElement.id, added.id);
  flow.dispatch({ type: "rename", id: added.id, label: "Cache" });
  assert.equal(document.getElementById(added.id).querySelector("strong").textContent, "Cache");
});

test("with a store named, changes are kept in localStorage and read back", () => {
  localStorage.clear();
  const markup = MARKUP.replace('grid="16"', 'grid="16" store="flow-test"');
  const first = build(markup).flow;
  first.dispatch({ type: "remove", ids: ["origin"] });
  assert.equal(parse(localStorage.getItem("flow-test")).nodes.length, 3);

  const second = build(markup).flow;
  assert.equal(second.state.nodes.length, 3);
  assert.equal(second.querySelector("#origin"), null);

  localStorage.setItem("flow-test", "{ not json");
  assert.equal(build(markup).flow.state.nodes.length, 4, "a bad store falls back to the markup");
  localStorage.clear();
});
