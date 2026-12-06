/*
 * <onm-flow>: a diagram of boxes and the lines between them, to read and to edit.
 * From Oinam UI at https://oinam.dev/ui/, under the MIT license.
 *
 *   <onm-flow label="How a request is served">
 *     <onm-flow-zone id="edge" x="0" y="0" width="420" height="200">
 *       <h3>Edge</h3>
 *       <onm-flow-node id="browser" x="24" y="64">
 *         <strong>Browser</strong>
 *         <p>Asks for the page.</p>
 *       </onm-flow-node>
 *       <onm-flow-node id="cdn" x="224" y="64">
 *         <strong>CDN</strong>
 *         <p>Serves what it has.</p>
 *       </onm-flow-node>
 *     </onm-flow-zone>
 *     <h3>Connections</h3>
 *     <ul>
 *       <li><onm-flow-edge from="browser" to="cdn" label="HTTPS">Browser to CDN, over HTTPS</onm-flow-edge></li>
 *     </ul>
 *   </onm-flow>
 *
 * The markup is the diagram. Each <onm-flow-node> is a box of ordinary HTML
 * at x and y; an <onm-flow-zone> is an area that holds the nodes written
 * inside it; each <onm-flow-edge> joins one node to another. Without this
 * script, all of it reads as what it is: the boxes under their zones'
 * headings, then a list of the connections.
 *
 * With the script, it becomes a canvas. The nodes stand where they are
 * placed, lines are drawn between them, and a reader can pan and zoom, drag
 * nodes, draw new connections from a node's ports, select, delete, undo, and
 * redo. Every change goes through one function, reduce(), over one plain
 * object, { nodes, edges, viewport }; that object is what save() writes and
 * load() reads, and what is kept in localStorage under the name in `store`.
 *
 * The keyboard does everything the pointer does. Tab moves through the nodes
 * in the order they were written, zone by zone; the arrow keys move the
 * selected nodes; C starts a connection and Enter ends it on another node;
 * Delete removes; Ctrl or Cmd and Z undoes. Each change is said aloud through
 * a live region, and the list of connections stays below the canvas, kept up
 * to date, with a button to remove each one.
 *
 * Fires "change" after every change; `event.detail.action` is what was done.
 */

/* The pure part: state, and what can be done to it. No DOM. Tested on its own. */

/** A copy of a node, in no zone. */
const unzoned = (node) => {
  const copy = { ...node };
  delete copy.parent;
  return copy;
};

/**
 * @typedef {object} FlowNode
 * @property {string} id
 * @property {"node" | "zone"} type
 * @property {number} x
 * @property {number} y
 * @property {number} [width] A zone's size. A node takes the size of its content.
 * @property {number} [height]
 * @property {string} label
 * @property {string} [parent] The zone a node sits inside.
 * @property {"horizontal" | "vertical"} [ports] Where a node's ports are: in on the left and out on the right, or in on top and out below.
 *
 * @typedef {object} FlowEdge
 * @property {string} id
 * @property {string} from
 * @property {string} to
 * @property {string} [label]
 * @property {"bezier" | "straight" | "step"} [path]
 * @property {"end" | "both" | "none"} [arrow]
 *
 * @typedef {{ x: number, y: number, zoom: number }} Viewport
 * @typedef {{ nodes: FlowNode[], edges: FlowEdge[], viewport: Viewport }} FlowState
 * @typedef {{ width: number, height: number }} Size
 */

export const PATHS = ["bezier", "straight", "step"];
export const ARROWS = ["end", "both", "none"];
export const ZOOM = { min: 0.25, max: 2 };

/* What a node is taken to measure when it cannot be measured, as in a test or before layout. */
export const NODE_SIZE = { width: 160, height: 64 };

/** @returns {FlowState} */
export const empty = () => ({ nodes: [], edges: [], viewport: { x: 0, y: 0, zoom: 1 } });

/**
 * Round a value to the nearest line of the grid. A grid of 0 or less is no grid.
 *
 * @param {number} value
 * @param {number} grid
 */
export function snap(value, grid) {
  return grid > 0 ? Math.round(value / grid) * grid : Math.round(value);
}

/** @param {number} zoom */
export const clampZoom = (zoom) => Math.min(ZOOM.max, Math.max(ZOOM.min, zoom));

/**
 * The size of a node or a zone: a zone's own, else what was measured, else the default.
 *
 * @param {FlowNode} node
 * @param {Record<string, Size>} [sizes]
 * @returns {Size}
 */
export function sizeOf(node, sizes = {}) {
  if (node.type === "zone") return { width: node.width ?? 320, height: node.height ?? 200 };
  return sizes[node.id] ?? NODE_SIZE;
}

/**
 * The zone a node's center falls in, if any. Of two that overlap, the one written later wins,
 * since it is drawn on top.
 *
 * @param {FlowState} state
 * @param {FlowNode} node
 * @param {Record<string, Size>} [sizes]
 * @returns {string | undefined}
 */
export function zoneAt(state, node, sizes) {
  const { width, height } = sizeOf(node, sizes);
  const cx = node.x + width / 2;
  const cy = node.y + height / 2;
  const zones = state.nodes.filter((one) => one.type === "zone");
  for (let at = zones.length - 1; at >= 0; at--) {
    const zone = zones[at];
    if (
      cx >= zone.x &&
      cx <= zone.x + (zone.width ?? 0) &&
      cy >= zone.y &&
      cy <= zone.y + (zone.height ?? 0)
    )
      return zone.id;
  }
  return undefined;
}

/**
 * A new id, not yet used in the state, nor by anything else the caller says is taken.
 *
 * @param {FlowState} state
 * @param {string} prefix
 * @param {(id: string) => boolean} [taken]
 */
export function freshId(state, prefix, taken = () => false) {
  const used = new Set([...state.nodes, ...state.edges].map((one) => one.id));
  for (let count = 1; ; count++) {
    const id = `${prefix}-${count}`;
    if (!used.has(id) && !taken(id)) return id;
  }
}

/**
 * Every change to a diagram, as one function: the state before, and what was done, make the
 * state after. The state is never changed in place, so the one before can be kept for undo.
 *
 * Actions:
 *   { type: "add", node }                        a node or a zone
 *   { type: "move", ids, dx, dy, grid, sizes }   nodes and zones; a zone takes its nodes along
 *   { type: "rename", id, label }
 *   { type: "connect", edge }                    ignored if it joins a node to itself, or repeats one
 *   { type: "remove", ids }                      nodes, zones, and edges; a node takes its edges
 *   { type: "viewport", viewport }
 *   { type: "load", state }
 *
 * @param {FlowState} state
 * @param {object} action
 * @returns {FlowState}
 */
export function reduce(state, action) {
  switch (action.type) {
    case "add": {
      const node = { type: "node", x: 0, y: 0, label: "", ...action.node };
      if (!node.id || state.nodes.some((one) => one.id === node.id)) return state;
      return { ...state, nodes: [...state.nodes, node] };
    }

    case "move": {
      const ids = new Set(action.ids);
      // A zone carries the nodes inside it, unless they are being moved already.
      for (const one of state.nodes) {
        if (one.parent && ids.has(one.parent)) ids.add(one.id);
      }
      if (ids.size === 0) return state;

      const grid = action.grid ?? 0;
      let nodes = state.nodes.map((one) =>
        ids.has(one.id)
          ? { ...one, x: snap(one.x + action.dx, grid), y: snap(one.y + action.dy, grid) }
          : one,
      );
      // A node that was moved on its own may now sit in another zone, or in none.
      const moved = { ...state, nodes };
      nodes = nodes.map((one) => {
        if (one.type !== "node" || !action.ids.includes(one.id)) return one;
        const parent = zoneAt(moved, one, action.sizes);
        if (parent === one.parent) return one;
        return parent ? { ...one, parent } : unzoned(one);
      });
      return { ...state, nodes };
    }

    case "rename": {
      const label = String(action.label ?? "").trim();
      if (!label) return state;
      return {
        ...state,
        nodes: state.nodes.map((one) => (one.id === action.id ? { ...one, label } : one)),
      };
    }

    case "connect": {
      const edge = { path: "bezier", arrow: "end", ...action.edge };
      const known = new Set(state.nodes.filter((one) => one.type === "node").map((one) => one.id));
      if (!edge.id || !known.has(edge.from) || !known.has(edge.to) || edge.from === edge.to)
        return state;
      if (state.edges.some((one) => one.id === edge.id)) return state;
      if (state.edges.some((one) => one.from === edge.from && one.to === edge.to)) return state;
      return { ...state, edges: [...state.edges, edge] };
    }

    case "remove": {
      const ids = new Set(action.ids);
      if (ids.size === 0) return state;
      const nodes = state.nodes
        .filter((one) => !ids.has(one.id))
        .map((one) => {
          // A zone's nodes outlive it. They stay where they are, in no zone.
          if (!one.parent || !ids.has(one.parent)) return one;
          return unzoned(one);
        });
      const kept = new Set(nodes.map((one) => one.id));
      const edges = state.edges.filter(
        (one) => !ids.has(one.id) && kept.has(one.from) && kept.has(one.to),
      );
      return { ...state, nodes, edges };
    }

    case "viewport": {
      const { x = 0, y = 0, zoom = 1 } = action.viewport ?? {};
      return { ...state, viewport: { x, y, zoom: clampZoom(zoom) } };
    }

    case "load":
      return parse(action.state);

    default:
      return state;
  }
}

/* Undo and redo: the states before and after, kept as they were. */

/**
 * @typedef {{ state: FlowState, past: FlowState[], future: FlowState[], limit: number }} History
 */

/**
 * @param {FlowState} state
 * @param {number} [limit] How many steps back can be taken.
 * @returns {History}
 */
export const history = (state, limit = 100) => ({ state, past: [], future: [], limit });

/**
 * Do something, and remember the state before it. A change of viewport is not remembered: undo
 * takes back what was done to the diagram, not where the reader was looking.
 *
 * @param {History} log
 * @param {object} action
 * @param {FlowState} [before] The state to remember, when it is not the current one: during a
 *   drag, the state is moved many times, and the one to undo to is the one from before it began.
 * @returns {History}
 */
export function commit(log, action, before = log.state) {
  const state = reduce(log.state, action);
  if (action.type === "viewport") return { ...log, state };
  if (state === before) return { ...log, state };
  const past = [...log.past, before].slice(-log.limit);
  return { ...log, state, past, future: [] };
}

/** @param {History} log */
export function undo(log) {
  if (log.past.length === 0) return log;
  const state = { ...log.past.at(-1), viewport: log.state.viewport };
  return {
    ...log,
    state,
    past: log.past.slice(0, -1),
    future: [log.state, ...log.future],
  };
}

/** @param {History} log */
export function redo(log) {
  if (log.future.length === 0) return log;
  const [next, ...future] = log.future;
  return {
    ...log,
    state: { ...next, viewport: log.state.viewport },
    past: [...log.past, log.state],
    future,
  };
}

/* Saving and loading. */

/**
 * The state as JSON, for a file or for localStorage.
 *
 * @param {FlowState} state
 */
export const serialize = (state) => JSON.stringify(state, null, 2);

const number = (value, fallback = 0) => (Number.isFinite(Number(value)) ? Number(value) : fallback);
const text = (value) => (typeof value === "string" ? value : "");

/**
 * Read a state from JSON, or from an object, and keep only what a state may hold. Whatever comes
 * from a file or from storage is not trusted: a node without an id, an edge to a node that is not
 * there, and anything that is not a number where a number should be are dropped or mended.
 *
 * @param {string | object} input
 * @returns {FlowState}
 */
export function parse(input) {
  const raw = typeof input === "string" ? JSON.parse(input) : input;
  if (!raw || typeof raw !== "object") throw new TypeError("A diagram is an object.");

  const nodes = [];
  const seen = new Set();
  for (const one of Array.isArray(raw.nodes) ? raw.nodes : []) {
    const id = text(one?.id);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const node = {
      id,
      type: one.type === "zone" ? "zone" : "node",
      x: number(one.x),
      y: number(one.y),
      label: text(one.label),
    };
    if (node.type === "zone") {
      node.width = Math.max(40, number(one.width, 320));
      node.height = Math.max(40, number(one.height, 200));
    }
    if (text(one.parent)) node.parent = one.parent;
    if (one.ports === "vertical") node.ports = "vertical";
    nodes.push(node);
  }
  const zones = new Set(nodes.filter((one) => one.type === "zone").map((one) => one.id));
  const points = new Set(nodes.filter((one) => one.type === "node").map((one) => one.id));
  for (const node of nodes) {
    if (node.parent && (!zones.has(node.parent) || node.type === "zone")) delete node.parent;
  }

  const edges = [];
  for (const one of Array.isArray(raw.edges) ? raw.edges : []) {
    const id = text(one?.id);
    if (!id || seen.has(id) || !points.has(one.from) || !points.has(one.to)) continue;
    if (one.from === one.to) continue;
    seen.add(id);
    const edge = {
      id,
      from: one.from,
      to: one.to,
      path: PATHS.includes(one.path) ? one.path : "bezier",
      arrow: ARROWS.includes(one.arrow) ? one.arrow : "end",
    };
    if (text(one.label)) edge.label = one.label;
    edges.push(edge);
  }

  const view = raw.viewport ?? {};
  const viewport = { x: number(view.x), y: number(view.y), zoom: clampZoom(number(view.zoom, 1)) };
  return { nodes, edges, viewport };
}

/* Geometry: where a line leaves a node, and the path it takes. */

/**
 * Where a node's port is, and which way it faces.
 *
 * @param {FlowNode} node
 * @param {"in" | "out"} port
 * @param {Record<string, Size>} [sizes]
 * @returns {{ x: number, y: number, side: "left" | "right" | "top" | "bottom" }}
 */
export function portAt(node, port, sizes) {
  const { width, height } = sizeOf(node, sizes);
  if (node.ports === "vertical") {
    return port === "out"
      ? { x: node.x + width / 2, y: node.y + height, side: "bottom" }
      : { x: node.x + width / 2, y: node.y, side: "top" };
  }
  return port === "out"
    ? { x: node.x + width, y: node.y + height / 2, side: "right" }
    : { x: node.x, y: node.y + height / 2, side: "left" };
}

/**
 * Where a line between two nodes leaves the first and arrives at the second: from the sides that
 * face each other, across the wider of the two gaps between them. A node with
 * `ports: "vertical"` always sends from below and takes from above.
 *
 * @param {FlowNode} a
 * @param {FlowNode} b
 * @param {Record<string, Size>} [sizes]
 */
export function ends(a, b, sizes) {
  if (a.ports === "vertical" || b.ports === "vertical")
    return [
      portAt({ ...a, ports: "vertical" }, "out", sizes),
      portAt({ ...b, ports: "vertical" }, "in", sizes),
    ];

  const sa = sizeOf(a, sizes);
  const sb = sizeOf(b, sizes);
  const ca = { x: a.x + sa.width / 2, y: a.y + sa.height / 2 };
  const cb = { x: b.x + sb.width / 2, y: b.y + sb.height / 2 };
  const dx = cb.x - ca.x;
  const dy = cb.y - ca.y;
  // The room between the two boxes, side to side and top to bottom. Negative is overlap.
  const across = Math.abs(dx) - (sa.width + sb.width) / 2;
  const down = Math.abs(dy) - (sa.height + sb.height) / 2;

  if (across >= down) {
    const right = dx >= 0;
    return [
      { x: right ? a.x + sa.width : a.x, y: ca.y, side: right ? "right" : "left" },
      { x: right ? b.x : b.x + sb.width, y: cb.y, side: right ? "left" : "right" },
    ];
  }
  const below = dy >= 0;
  return [
    { x: ca.x, y: below ? a.y + sa.height : a.y, side: below ? "bottom" : "top" },
    { x: cb.x, y: below ? b.y : b.y + sb.height, side: below ? "top" : "bottom" },
  ];
}

const AWAY = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] };

/**
 * The SVG path from one port to another, and the point halfway along it, for a label.
 *
 * @param {"bezier" | "straight" | "step"} kind
 * @param {{ x: number, y: number, side?: string }} a
 * @param {{ x: number, y: number, side?: string }} b
 * @returns {{ d: string, mid: { x: number, y: number } }}
 */
export function edgePath(kind, a, b) {
  const round = (value) => Math.round(value * 10) / 10;
  const point = (p) => `${round(p.x)} ${round(p.y)}`;
  const [ax, ay] = AWAY[a.side] ?? AWAY.right;
  const [bx, by] = AWAY[b.side] ?? AWAY.left;

  if (kind === "straight") {
    return { d: `M ${point(a)} L ${point(b)}`, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  }

  if (kind === "step") {
    // Out from the first port, across, and in to the second, with square corners.
    const across = ax !== 0;
    if (across) {
      const x = (a.x + b.x) / 2;
      return {
        d: `M ${point(a)} H ${round(x)} V ${round(b.y)} H ${round(b.x)}`,
        mid: { x, y: (a.y + b.y) / 2 },
      };
    }
    const y = (a.y + b.y) / 2;
    return {
      d: `M ${point(a)} V ${round(y)} H ${round(b.x)} V ${round(b.y)}`,
      mid: { x: (a.x + b.x) / 2, y },
    };
  }

  // A bezier leaves each port straight out from its side, further the further apart they are.
  const reach = Math.max(40, Math.hypot(b.x - a.x, b.y - a.y) / 2);
  const c1 = { x: a.x + ax * reach, y: a.y + ay * reach };
  const c2 = { x: b.x + bx * reach, y: b.y + by * reach };
  // The point at t = 0.5 on a cubic bezier.
  const mid = {
    x: (a.x + 3 * c1.x + 3 * c2.x + b.x) / 8,
    y: (a.y + 3 * c1.y + 3 * c2.y + b.y) / 8,
  };
  return { d: `M ${point(a)} C ${point(c1)} ${point(c2)} ${point(b)}`, mid };
}

/**
 * The box around every node and zone, or null for an empty diagram.
 *
 * @param {FlowState} state
 * @param {Record<string, Size>} [sizes]
 */
export function bounds(state, sizes) {
  if (state.nodes.length === 0) return null;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const node of state.nodes) {
    const { width, height } = sizeOf(node, sizes);
    left = Math.min(left, node.x);
    top = Math.min(top, node.y);
    right = Math.max(right, node.x + width);
    bottom = Math.max(bottom, node.y + height);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/**
 * The viewport that shows a box whole, centered, in a frame of a given size. It never zooms in
 * past 1, so a small diagram is shown at its own size rather than blown up.
 *
 * @param {{ x: number, y: number, width: number, height: number } | null} box
 * @param {Size} frame
 * @param {number} [padding]
 * @param {number} [floor] The least zoom to fit at. Below it, the diagram is shown from its top
 *   left, still readable, and the reader pans to the rest.
 * @returns {Viewport}
 */
export function fit(box, frame, padding = 32, floor = ZOOM.min) {
  if (!box || frame.width <= 0 || frame.height <= 0) return { x: 0, y: 0, zoom: 1 };
  const zoom = clampZoom(
    Math.max(
      floor,
      Math.min(
        1,
        (frame.width - padding * 2) / Math.max(box.width, 1),
        (frame.height - padding * 2) / Math.max(box.height, 1),
      ),
    ),
  );
  // Centered on an axis where the diagram fits; from its start, past the padding, where it does not.
  const place = (size, start, room) =>
    size * zoom <= room - padding * 2
      ? Math.round((room - size * zoom) / 2 - start * zoom)
      : Math.round(padding - start * zoom);
  return {
    x: place(box.width, box.x, frame.width),
    y: place(box.height, box.y, frame.height),
    zoom,
  };
}

/**
 * Zoom about a point in the frame, so that what is under the point stays under it.
 *
 * @param {Viewport} viewport
 * @param {number} zoom
 * @param {{ x: number, y: number }} at
 * @returns {Viewport}
 */
export function zoomAt(viewport, zoom, at) {
  const next = clampZoom(zoom);
  const scale = next / viewport.zoom;
  return {
    x: at.x - (at.x - viewport.x) * scale,
    y: at.y - (at.y - viewport.y) * scale,
    zoom: next,
  };
}

/**
 * The words for a connection, read out and listed: "Browser to CDN, HTTPS".
 *
 * @param {FlowState} state
 * @param {FlowEdge} edge
 */
export function describe(state, edge) {
  const name = (id) => state.nodes.find((one) => one.id === id)?.label || id;
  return `${name(edge.from)} to ${name(edge.to)}${edge.label ? `, ${edge.label}` : ""}`;
}

/**
 * What a program can check of a diagram's accessibility: everything has words, and every
 * connection joins two things that are there. Each problem is a sentence; none is an empty list.
 *
 * @param {FlowState} state
 * @returns {string[]}
 */
export function audit(state) {
  const problems = [];
  const ids = new Set();
  for (const one of state.nodes) {
    if (ids.has(one.id)) problems.push(`Two things are called "${one.id}".`);
    ids.add(one.id);
    if (!one.label.trim()) problems.push(`The ${one.type} "${one.id}" has no words to name it.`);
  }
  for (const edge of state.edges) {
    for (const end of [edge.from, edge.to]) {
      if (!state.nodes.some((one) => one.id === end && one.type === "node"))
        problems.push(`The connection "${edge.id}" points at "${end}", which is not a node.`);
    }
  }
  return problems;
}

/* The element. */

/**
 * An SVG element. The namespace is taken from an <svg> the HTML parser made, so that no address
 * is written in this file: a copy of the system names no other site, not even a namespace.
 */
let namespace = null;
function svg(name) {
  if (!namespace) {
    const template = document.createElement("template");
    template.innerHTML = "<svg></svg>";
    namespace = template.content.firstChild.namespaceURI;
  }
  return document.createElementNS(namespace, name);
}

/* The keys, in words, for the help under the toolbar and for a screen reader. */
const KEYS = [
  ["Tab", "moves from node to node, zone by zone."],
  ["Arrow keys", "move the selected nodes. With Shift, further."],
  ["Space", "selects the node, or with Shift adds it to the selection."],
  ["C", "starts a connection from the node. Enter, on another node, ends it; Escape stops it."],
  ["F2", "renames the node."],
  ["Delete", "removes what is selected."],
  ["Ctrl or Cmd and Z", "undoes. With Shift, or Y, redoes."],
  ["Plus and minus", "zoom. 0 fits the diagram to the frame."],
];

/* Each diagram on a page needs ids of its own. */
let diagrams = 0;

/**
 * Read a number from an attribute.
 *
 * @param {Element} element
 * @param {string} name
 * @param {number} fallback
 */
const read = (element, name, fallback) => number(element.getAttribute(name), fallback);

/** The words that name a node or a zone: its first heading or strong, else all its text. */
function titleOf(element) {
  const title = element.querySelector(":scope > :is(h1, h2, h3, h4, h5, h6, strong, b)");
  return title ?? null;
}

const labelOf = (element) =>
  (titleOf(element)?.textContent ?? element.textContent).replace(/\s+/g, " ").trim();

export class Flow extends HTMLElement {
  /** @type {History} */
  #log = history(empty());

  /** @type {Map<string, HTMLElement>} */
  #elements = new Map();

  /** @type {Set<string>} */
  #selected = new Set();

  #built = false;
  #id = "";
  #grid = 16;
  #path = "bezier";

  /* The parts the script builds. */
  #canvas;
  #viewport;
  #svg;
  #labels;
  #status;
  #list;
  #box;
  #buttons = {};

  /* What the pointer is doing, if anything. */
  #gesture = null;
  #pointers = new Map();

  /* A connection begun from the keyboard: the node it starts at. */
  #pending = null;

  #observer = null;

  /** The diagram as it is now. Change it only through dispatch(). */
  get state() {
    return this.#log.state;
  }

  /** The ids of what is selected. */
  get selected() {
    return [...this.#selected];
  }

  get canUndo() {
    return this.#log.past.length > 0;
  }

  get canRedo() {
    return this.#log.future.length > 0;
  }

  connectedCallback() {
    // Moving the element in the page reconnects it. Build only once.
    if (this.#built) return;
    this.#built = true;
    this.#id = this.id || `onm-flow-${++diagrams}`;
    this.#grid = Math.max(0, read(this, "grid", 16));
    this.#path = PATHS.includes(this.getAttribute("path")) ? this.getAttribute("path") : "bezier";

    const state = this.#readMarkup();
    this.#build();

    const stored = this.#restore();
    this.#log = history(stored ?? state);
    this.#render();

    if (!stored) {
      // Fit once the boxes have a size. Before layout they are all the default.
      requestAnimationFrame(() => {
        this.#measure();
        // On a narrow screen a whole diagram would be too small to read. Begin at half size.
        this.fit({ animate: false, floor: 0.5 });
      });
    }

    if (typeof ResizeObserver === "function") {
      this.#observer = new ResizeObserver(() => {
        if (this.#measure()) this.#renderEdges();
      });
      for (const element of this.#elements.values()) this.#observer.observe(element);
    }
  }

  disconnectedCallback() {
    this.#observer?.disconnect();
  }

  /* Reading the markup into a state. */

  #readMarkup() {
    const state = empty();

    for (const zone of this.querySelectorAll("onm-flow-zone")) {
      zone.id ||= freshId(state, `${this.#id}-zone`, (id) => !!document.getElementById(id));
      state.nodes.push({
        id: zone.id,
        type: "zone",
        x: read(zone, "x", 0),
        y: read(zone, "y", 0),
        width: Math.max(40, read(zone, "width", 320)),
        height: Math.max(40, read(zone, "height", 200)),
        label: labelOf(zone),
      });
      this.#elements.set(zone.id, zone);
    }

    for (const node of this.querySelectorAll("onm-flow-node")) {
      node.id ||= freshId(state, `${this.#id}-node`, (id) => !!document.getElementById(id));
      const zone = node.closest("onm-flow-zone");
      const one = {
        id: node.id,
        type: "node",
        x: read(node, "x", 0),
        y: read(node, "y", 0),
        label: labelOf(node),
      };
      // A node's x and y are written inside its zone; the state keeps them on the canvas.
      if (zone && this.contains(zone)) {
        one.parent = zone.id;
        one.x += read(zone, "x", 0);
        one.y += read(zone, "y", 0);
      }
      if (node.getAttribute("ports") === "vertical") one.ports = "vertical";
      state.nodes.push(one);
      this.#elements.set(node.id, node);
      if (node.hasAttribute("selected")) this.#selected.add(node.id);
    }

    for (const edge of this.querySelectorAll("onm-flow-edge")) {
      const action = {
        type: "connect",
        edge: {
          id: edge.id || freshId(state, `${this.#id}-edge`),
          from: edge.getAttribute("from"),
          to: edge.getAttribute("to"),
          path: PATHS.includes(edge.getAttribute("path")) ? edge.getAttribute("path") : this.#path,
          arrow: ARROWS.includes(edge.getAttribute("arrow")) ? edge.getAttribute("arrow") : "end",
        },
      };
      if (edge.getAttribute("label")) action.edge.label = edge.getAttribute("label");
      Object.assign(state, reduce(state, action));
    }

    // The list the edges were written in becomes the list the script keeps.
    this.#list = this.querySelector("onm-flow-edge")?.closest("ul, ol") ?? null;
    return state;
  }

  /* Building the canvas around the nodes. */

  #build() {
    const label = this.getAttribute("label") || "Diagram";
    const help = `${this.#id}-keys`;

    const toolbar = document.createElement("div");
    toolbar.dataset.flow = "toolbar";
    toolbar.setAttribute("role", "toolbar");
    toolbar.setAttribute("aria-label", `${label}: tools`);
    const button = (name, words, title, run) => {
      const one = document.createElement("button");
      one.type = "button";
      one.className = "onm-button";
      one.dataset.variant = "outline";
      one.dataset.size = "small";
      one.textContent = words;
      if (title) one.setAttribute("aria-label", title);
      one.addEventListener("click", run);
      this.#buttons[name] = one;
      return one;
    };
    toolbar.append(
      button("out", "−", "Zoom out", () => this.zoomBy(1 / 1.25)),
      button("in", "+", "Zoom in", () => this.zoomBy(1.25)),
      button("fit", "Fit", "Fit to view", () => this.fit()),
      button("add", "Add node", null, () => this.addNode()),
      button("undo", "Undo", null, () => this.undo()),
      button("redo", "Redo", null, () => this.redo()),
    );

    const keys = document.createElement("details");
    keys.dataset.flow = "keys";
    const summary = document.createElement("summary");
    summary.textContent = "Keyboard";
    const list = document.createElement("dl");
    list.id = help;
    for (const [key, what] of KEYS) {
      const dt = document.createElement("dt");
      dt.textContent = key;
      const dd = document.createElement("dd");
      dd.textContent = what;
      list.append(dt, dd);
    }
    keys.append(summary, list);

    this.#canvas = document.createElement("div");
    this.#canvas.dataset.flow = "canvas";
    this.#canvas.tabIndex = 0;
    this.#canvas.setAttribute("role", "group");
    this.#canvas.setAttribute("aria-roledescription", "diagram");
    this.#canvas.setAttribute("aria-label", label);
    this.#canvas.setAttribute("aria-describedby", help);

    this.#viewport = document.createElement("div");
    this.#viewport.dataset.flow = "viewport";

    this.#svg = svg("svg");
    this.#svg.dataset.flow = "edges";
    this.#svg.setAttribute("aria-hidden", "true");
    this.#svg.innerHTML = `<defs>${["", "-selected"]
      .map(
        (kind) =>
          `<marker id="${this.#id}-arrow${kind}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M 0 1 L 9 5 L 0 9 z" data-flow="arrow${kind}"/></marker>`,
      )
      .join("")}</defs><g data-flow="paths"></g><path data-flow="draft"/>`;

    this.#labels = document.createElement("div");
    this.#labels.dataset.flow = "labels";
    this.#labels.setAttribute("aria-hidden", "true");

    this.#box = document.createElement("div");
    this.#box.dataset.flow = "box";
    this.#box.hidden = true;

    this.#viewport.append(this.#svg, this.#labels);
    this.#canvas.append(this.#viewport, this.#box);

    this.#status = document.createElement("div");
    this.#status.dataset.flow = "status";
    this.#status.setAttribute("role", "status");

    // Zones and nodes leave the markup's nesting for the canvas, in reading order.
    for (const element of this.#elements.values()) {
      element.tabIndex = 0;
      if (element.localName === "onm-flow-node") {
        element.setAttribute("role", "group");
        element.setAttribute("aria-roledescription", "node");
        const title = titleOf(element);
        if (title) {
          title.id ||= `${element.id}-title`;
          element.setAttribute("aria-labelledby", title.id);
        }
        const described = document.createElement("span");
        described.dataset.flow = "described";
        described.id = `${element.id}-links`;
        described.hidden = true;
        element.append(described);
        element.setAttribute("aria-describedby", described.id);
        for (const port of ["in", "out"]) {
          const dot = document.createElement("span");
          dot.dataset.flow = "port";
          dot.dataset.port = port;
          dot.setAttribute("aria-hidden", "true");
          element.append(dot);
        }
      } else {
        element.setAttribute("role", "group");
        element.setAttribute("aria-roledescription", "zone");
        const title = titleOf(element);
        if (title) {
          title.id ||= `${element.id}-title`;
          element.setAttribute("aria-labelledby", title.id);
        }
      }
    }

    this.prepend(toolbar, keys, this.#canvas, this.#status);
    this.#listen();
  }

  /** Make the element for a node that is in the state but not yet in the page. */
  #make(node) {
    const element = document.createElement(
      node.type === "zone" ? "onm-flow-zone" : "onm-flow-node",
    );
    element.id = node.id;
    const title = document.createElement("strong");
    title.id = `${node.id}-title`;
    title.textContent = node.label;
    element.append(title);
    element.tabIndex = 0;
    element.setAttribute("role", "group");
    element.setAttribute("aria-roledescription", node.type);
    element.setAttribute("aria-labelledby", title.id);
    if (node.type === "node") {
      const described = document.createElement("span");
      described.dataset.flow = "described";
      described.id = `${node.id}-links`;
      described.hidden = true;
      element.append(described);
      element.setAttribute("aria-describedby", described.id);
      for (const port of ["in", "out"]) {
        const dot = document.createElement("span");
        dot.dataset.flow = "port";
        dot.dataset.port = port;
        dot.setAttribute("aria-hidden", "true");
        element.append(dot);
      }
    }
    this.#elements.set(node.id, element);
    this.#observer?.observe(element);
    return element;
  }

  /* Changing the diagram. Everything goes through here. */

  /**
   * Do something to the diagram, remember it for undo, draw it, say it, and keep it.
   *
   * @param {object} action See reduce().
   * @param {{ say?: string }} [options] Words for the live region, said once it is done.
   */
  dispatch(action, { say } = {}) {
    const was = this.#log.state;
    this.#log = commit(this.#log, action);
    if (this.#log.state === was) return;
    this.#settle();
    this.#render();
    if (say) this.#say(say);
    this.#store();
    this.dispatchEvent(new CustomEvent("change", { bubbles: true, detail: { action } }));
  }

  undo() {
    if (!this.canUndo) return this.#say("Nothing to undo.");
    this.#log = undo(this.#log);
    this.#settle();
    this.#render();
    this.#say("Undone.");
    this.#store();
    this.dispatchEvent(
      new CustomEvent("change", { bubbles: true, detail: { action: { type: "undo" } } }),
    );
  }

  redo() {
    if (!this.canRedo) return this.#say("Nothing to redo.");
    this.#log = redo(this.#log);
    this.#settle();
    this.#render();
    this.#say("Redone.");
    this.#store();
    this.dispatchEvent(
      new CustomEvent("change", { bubbles: true, detail: { action: { type: "redo" } } }),
    );
  }

  /** The diagram as JSON. */
  save() {
    return serialize(this.state);
  }

  /**
   * Replace the diagram with one read from JSON or an object. It can be undone.
   *
   * @param {string | object} input
   */
  load(input) {
    this.dispatch({ type: "load", state: parse(input) }, { say: "Diagram loaded." });
  }

  /** Add a node in the middle of what is in view, and put the focus on it. */
  addNode(label = "New node") {
    const id = freshId(this.state, `${this.#id}-node`, (one) => !!document.getElementById(one));
    const { x, y, zoom } = this.state.viewport;
    const frame = this.#frame();
    const node = {
      id,
      type: "node",
      label,
      x: snap((frame.width / 2 - x) / zoom - NODE_SIZE.width / 2, this.#grid),
      y: snap((frame.height / 2 - y) / zoom - NODE_SIZE.height / 2, this.#grid),
    };
    const parent = zoneAt(this.state, node);
    if (parent) node.parent = parent;
    this.dispatch({ type: "add", node }, { say: `Added ${label}.` });
    this.#select([id]);
    this.#elements.get(id)?.focus({ preventScroll: true });
    return id;
  }

  /** Remove what is selected. */
  removeSelected() {
    const ids = this.selected;
    if (ids.length === 0) return;
    const names = ids.map((id) => this.#name(id));
    this.dispatch(
      { type: "remove", ids },
      { say: `Removed ${names.length === 1 ? names[0] : `${names.length} things`}.` },
    );
    this.#select([]);
    this.#canvas.focus({ preventScroll: true });
  }

  /**
   * Join two nodes.
   *
   * @param {string} from
   * @param {string} to
   * @param {Partial<FlowEdge>} [extra]
   */
  connect(from, to, extra = {}) {
    const edge = {
      id: freshId(this.state, `${this.#id}-edge`),
      from,
      to,
      path: this.#path,
      arrow: "end",
      ...extra,
    };
    const was = this.state;
    this.dispatch(
      { type: "connect", edge },
      { say: `Connected ${this.#name(from)} to ${this.#name(to)}.` },
    );
    if (this.state === was) {
      this.#say(
        from === to
          ? "A node cannot connect to itself."
          : `${this.#name(from)} already connects to ${this.#name(to)}.`,
      );
      return null;
    }
    return edge.id;
  }

  /** Show the whole diagram. */
  fit({ animate = true, floor = ZOOM.min } = {}) {
    const viewport = fit(bounds(this.state, this.#sizes()), this.#frame(), 32, floor);
    this.#setViewport(viewport, animate);
  }

  /** Zoom in or out by a factor, about the middle of the frame. */
  zoomBy(factor) {
    const frame = this.#frame();
    const viewport = zoomAt(this.state.viewport, this.state.viewport.zoom * factor, {
      x: frame.width / 2,
      y: frame.height / 2,
    });
    this.#setViewport(viewport, true);
    this.#say(`Zoom ${Math.round(viewport.zoom * 100)}%.`);
  }

  #setViewport(viewport, animate) {
    this.#viewport.toggleAttribute("data-animate", animate);
    this.#log = commit(this.#log, { type: "viewport", viewport });
    this.#renderViewport();
    this.#store();
  }

  /* After a change: make or remove elements, and keep the selection to what is still there. */
  #settle() {
    const ids = new Set(this.state.nodes.map((one) => one.id));
    for (const [id, element] of this.#elements) {
      if (!ids.has(id)) {
        element.remove();
        this.#elements.delete(id);
      }
    }
    for (const node of this.state.nodes) {
      if (!this.#elements.has(node.id)) this.#make(node);
    }
    const edges = new Set(this.state.edges.map((one) => one.id));
    for (const id of this.#selected) {
      if (!ids.has(id) && !edges.has(id)) this.#selected.delete(id);
    }
    if (this.#pending && !ids.has(this.#pending)) this.#pending = null;
  }

  /* Drawing. */

  #render() {
    const { nodes } = this.state;

    // Reading order: each zone, then the nodes inside it, then the nodes in no zone.
    const order = [];
    for (const zone of nodes.filter((one) => one.type === "zone")) {
      order.push(zone, ...nodes.filter((one) => one.parent === zone.id));
    }
    order.push(...nodes.filter((one) => one.type === "node" && !one.parent));

    // Put them in that order, moving only what is out of place, so focus is kept where it can be.
    const focused = this.contains(document.activeElement) ? document.activeElement : null;
    let before = this.#labels.nextSibling;
    for (const node of order) {
      const element = this.#elements.get(node.id);
      if (element !== before) this.#viewport.insertBefore(element, before);
      before = element.nextSibling;
    }
    if (focused && document.activeElement !== focused && focused.isConnected)
      focused.focus({ preventScroll: true });

    for (const node of nodes) {
      const element = this.#elements.get(node.id);
      element.style.translate = `${node.x}px ${node.y}px`;
      if (node.type === "zone") {
        element.style.width = `${node.width}px`;
        element.style.height = `${node.height}px`;
      } else {
        if (node.ports === "vertical") element.setAttribute("ports", "vertical");
        else element.removeAttribute("ports");
        const title = titleOf(element);
        if (title && title.textContent !== node.label && !title.isContentEditable)
          title.textContent = node.label;
      }
      element.toggleAttribute("selected", this.#selected.has(node.id));
      element.toggleAttribute("connecting", this.#pending === node.id);
    }

    this.#renderViewport();
    this.#renderEdges();
    this.#renderList();
    this.#buttons.undo.disabled = !this.canUndo;
    this.#buttons.redo.disabled = !this.canRedo;
  }

  #renderViewport() {
    const { x, y, zoom } = this.state.viewport;
    this.#viewport.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
    // The dots of the grid move and grow with the canvas.
    // Zoomed far out, every other dot, and then every fourth, so the grid stays a grid.
    let grid = (this.#grid || 16) * zoom;
    while (grid < 12) grid *= 2;
    this.#canvas.style.setProperty("--flow-grid", `${grid}px`);
    this.#canvas.style.setProperty("--flow-x", `${x}px`);
    this.#canvas.style.setProperty("--flow-y", `${y}px`);
  }

  #renderEdges() {
    const sizes = this.#sizes();
    const byId = new Map(this.state.nodes.map((one) => [one.id, one]));
    const group = this.#svg.querySelector('[data-flow="paths"]');
    const paths = [];
    const labels = [];

    for (const edge of this.state.edges) {
      const a = byId.get(edge.from);
      const b = byId.get(edge.to);
      if (!a || !b) continue;
      const { d, mid } = edgePath(edge.path ?? "bezier", ...ends(a, b, sizes));
      const selected = this.#selected.has(edge.id);

      const g = svg("g");
      g.dataset.edge = edge.id;
      if (selected) g.setAttribute("data-selected", "");
      const hit = svg("path");
      hit.setAttribute("d", d);
      hit.dataset.flow = "hit";
      const line = svg("path");
      line.setAttribute("d", d);
      line.dataset.flow = "line";
      const marker = `url(#${this.#id}-arrow${selected ? "-selected" : ""})`;
      if (edge.arrow !== "none") line.setAttribute("marker-end", marker);
      if (edge.arrow === "both") line.setAttribute("marker-start", marker);
      g.append(hit, line);
      paths.push(g);

      if (edge.label) {
        const label = document.createElement("span");
        label.dataset.flow = "label";
        if (selected) label.setAttribute("data-selected", "");
        label.textContent = edge.label;
        label.style.translate = `${mid.x}px ${mid.y}px`;
        labels.push(label);
      }
    }
    group.replaceChildren(...paths);
    this.#labels.replaceChildren(...labels);

    // Each node says, to a screen reader, what it connects to.
    for (const node of this.state.nodes) {
      if (node.type !== "node") continue;
      const out = this.state.edges
        .filter((one) => one.from === node.id)
        .map((one) => this.#name(one.to));
      const into = this.state.edges
        .filter((one) => one.to === node.id)
        .map((one) => this.#name(one.from));
      const words = [
        out.length ? `Connects to ${out.join(", ")}.` : "",
        into.length ? `From ${into.join(", ")}.` : "",
        this.state.nodes.find((one) => one.id === node.parent)
          ? `In ${this.#name(node.parent)}.`
          : "",
      ]
        .filter(Boolean)
        .join(" ");
      const described = this.#elements.get(node.id)?.querySelector('[data-flow="described"]');
      if (described) described.textContent = words || "No connections.";
    }
  }

  /* The list of connections under the canvas, kept to the state, with a way to remove each. */
  #renderList() {
    if (!this.#list) {
      if (this.state.edges.length === 0) return;
      this.#list = document.createElement("ul");
      this.append(this.#list);
    }
    this.#list.dataset.flow = "list";
    const items = this.state.edges.map((edge) => {
      const item = document.createElement("li");
      const words = document.createElement("onm-flow-edge");
      words.setAttribute("from", edge.from);
      words.setAttribute("to", edge.to);
      if (edge.label) words.setAttribute("label", edge.label);
      words.textContent = describe(this.state, edge);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "onm-button";
      remove.dataset.variant = "ghost";
      remove.dataset.size = "small";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove the connection ${describe(this.state, edge)}`);
      remove.addEventListener("click", () => {
        this.dispatch(
          { type: "remove", ids: [edge.id] },
          { say: `Removed the connection ${describe(this.state, edge)}.` },
        );
        (this.#list.querySelector("button") ?? this.#canvas).focus({ preventScroll: true });
      });
      item.append(words, " ", remove);
      return item;
    });
    if (items.length === 0) {
      const item = document.createElement("li");
      item.textContent = "No connections yet.";
      items.push(item);
    }
    this.#list.replaceChildren(...items);
  }

  /* Measuring. */

  #sizeCache = {};

  /** Measure every node. True if any size changed. */
  #measure() {
    let changed = false;
    for (const node of this.state.nodes) {
      if (node.type !== "node") continue;
      const element = this.#elements.get(node.id);
      const width = element?.offsetWidth ?? 0;
      const height = element?.offsetHeight ?? 0;
      if (width === 0 || height === 0) continue;
      const was = this.#sizeCache[node.id];
      if (!was || was.width !== width || was.height !== height) {
        this.#sizeCache[node.id] = { width, height };
        changed = true;
      }
    }
    return changed;
  }

  #sizes() {
    this.#measure();
    return this.#sizeCache;
  }

  #frame() {
    return {
      width: this.#canvas?.clientWidth || 640,
      height: this.#canvas?.clientHeight || 400,
    };
  }

  /* Selection. */

  #select(ids, { add = false } = {}) {
    if (!add) this.#selected.clear();
    for (const id of ids) this.#selected.add(id);
    for (const [id, element] of this.#elements)
      element.toggleAttribute("selected", this.#selected.has(id));
    this.#renderEdges();
  }

  #toggle(id) {
    if (this.#selected.has(id)) this.#selected.delete(id);
    else this.#selected.add(id);
    this.#select([...this.#selected]);
  }

  /* Speaking. */

  #say(words) {
    // Emptied first, so the same words twice are still read twice.
    this.#status.textContent = "";
    requestAnimationFrame(() => {
      this.#status.textContent = words;
    });
  }

  #name(id) {
    return (
      this.state.nodes.find((one) => one.id === id)?.label ||
      (this.state.edges.find((one) => one.id === id)
        ? `the connection ${describe(
            this.state,
            this.state.edges.find((one) => one.id === id),
          )}`
        : id)
    );
  }

  /* Storage. */

  #restore() {
    const key = this.getAttribute("store");
    if (!key) return null;
    try {
      const saved = localStorage.getItem(key);
      if (!saved) return null;
      const state = parse(saved);
      for (const node of state.nodes) if (!this.#elements.has(node.id)) this.#make(node);
      for (const [id, element] of this.#elements) {
        if (!state.nodes.some((one) => one.id === id)) {
          element.remove();
          this.#elements.delete(id);
        }
      }
      return state;
    } catch {
      // Storage may be blocked or hold something else under the name. Begin from the markup.
      return null;
    }
  }

  #store() {
    const key = this.getAttribute("store");
    if (!key) return;
    try {
      localStorage.setItem(key, JSON.stringify(this.state));
    } catch {
      // Storage may be full or blocked. The diagram still works; it is only not kept.
    }
  }

  /* Listening: the pointer, the wheel, and the keyboard. */

  #listen() {
    this.#canvas.addEventListener("pointerdown", (event) => this.#onPointerDown(event));
    this.#canvas.addEventListener("pointermove", (event) => this.#onPointerMove(event));
    this.#canvas.addEventListener("pointerup", (event) => this.#onPointerUp(event));
    this.#canvas.addEventListener("pointercancel", (event) => this.#onPointerUp(event, true));
    this.#canvas.addEventListener("wheel", (event) => this.#onWheel(event), { passive: false });
    this.#canvas.addEventListener("keydown", (event) => this.#onKey(event));
    this.#canvas.addEventListener("dblclick", (event) => {
      const node = event.target.closest?.("onm-flow-node");
      if (node) this.rename(node.id);
    });
  }

  /** The point in the frame, and on the canvas, under a pointer event. */
  #where(event) {
    const rect = this.#canvas.getBoundingClientRect();
    const frame = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    const { x, y, zoom } = this.state.viewport;
    return { frame, world: { x: (frame.x - x) / zoom, y: (frame.y - y) / zoom } };
  }

  #onPointerDown(event) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const target = event.target;
    if (target.closest?.("[contenteditable]")) return;
    this.#pointers.set(event.pointerId, this.#where(event).frame);

    // A second finger turns whatever was begun into a pinch.
    if (this.#pointers.size === 2) {
      const [a, b] = [...this.#pointers.values()];
      this.#gesture = {
        kind: "pinch",
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        viewport: this.state.viewport,
        before: this.#gesture?.before,
      };
      return;
    }

    const port = target.closest?.('[data-flow="port"]');
    const node = target.closest?.("onm-flow-node, onm-flow-zone");
    const hit = target.closest?.('[data-flow="hit"]');
    const { frame, world } = this.#where(event);
    this.#canvas.setPointerCapture?.(event.pointerId);

    if (port && node) {
      event.preventDefault();
      this.#gesture = { kind: "connect", from: node.id, port: port.dataset.port, start: world };
      node.focus({ preventScroll: true });
      return;
    }

    if (node) {
      // Clicking inside a link or a control in a node is that control's business.
      if (target.closest("a, button, input, select, textarea") && target !== node) return;
      event.preventDefault();
      if (event.shiftKey || event.metaKey || event.ctrlKey) this.#toggle(node.id);
      else if (!this.#selected.has(node.id)) this.#select([node.id]);
      node.focus({ preventScroll: true });
      this.#gesture = {
        kind: "drag",
        start: world,
        before: this.state,
        ids: this.selected.filter((id) => this.state.nodes.some((one) => one.id === id)),
        moved: false,
      };
      return;
    }

    if (hit) {
      const id = hit.parentNode.dataset.edge;
      if (event.shiftKey || event.metaKey || event.ctrlKey) this.#toggle(id);
      else this.#select([id]);
      this.#say(
        `Selected the connection ${describe(
          this.state,
          this.state.edges.find((one) => one.id === id),
        )}.`,
      );
      return;
    }

    // The background: Shift draws a box to select in; otherwise it pans.
    this.#canvas.focus({ preventScroll: true });
    if (event.shiftKey) {
      this.#gesture = { kind: "box", start: frame, add: true };
      this.#box.hidden = false;
      this.#drawBox(frame, frame);
    } else {
      this.#gesture = { kind: "pan", start: frame, viewport: this.state.viewport, moved: false };
    }
  }

  #onPointerMove(event) {
    if (!this.#pointers.has(event.pointerId)) return;
    const { frame, world } = this.#where(event);
    this.#pointers.set(event.pointerId, frame);
    const gesture = this.#gesture;
    if (!gesture) return;

    switch (gesture.kind) {
      case "pinch": {
        if (this.#pointers.size < 2) return;
        const [a, b] = [...this.#pointers.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        const zoom = gesture.viewport.zoom * (distance / Math.max(gesture.distance, 1));
        this.#setViewport(
          zoomAt(gesture.viewport, zoom, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }),
          false,
        );
        return;
      }
      case "pan": {
        const dx = frame.x - gesture.start.x;
        const dy = frame.y - gesture.start.y;
        if (Math.abs(dx) + Math.abs(dy) > 2) gesture.moved = true;
        this.#setViewport(
          { ...gesture.viewport, x: gesture.viewport.x + dx, y: gesture.viewport.y + dy },
          false,
        );
        return;
      }
      case "drag": {
        const dx = world.x - gesture.start.x;
        const dy = world.y - gesture.start.y;
        if (!gesture.moved && Math.abs(dx) + Math.abs(dy) < 3) return;
        gesture.moved = true;
        // While dragging, the state is moved from where it began, and not remembered.
        this.#log = {
          ...this.#log,
          state: reduce(gesture.before, {
            type: "move",
            ids: gesture.ids,
            dx,
            dy,
            grid: this.#grid,
            sizes: this.#sizes(),
          }),
        };
        this.#render();
        return;
      }
      case "connect": {
        const from = this.state.nodes.find((one) => one.id === gesture.from);
        const start = portAt(from, gesture.port === "in" ? "in" : "out", this.#sizes());
        const { d } = edgePath(this.#path, start, {
          ...world,
          side:
            start.side === "right"
              ? "left"
              : start.side === "left"
                ? "right"
                : start.side === "top"
                  ? "bottom"
                  : "top",
        });
        this.#svg.querySelector('[data-flow="draft"]').setAttribute("d", d);
        return;
      }
      case "box": {
        this.#drawBox(gesture.start, frame);
        return;
      }
    }
  }

  #onPointerUp(event, cancelled = false) {
    this.#pointers.delete(event.pointerId);
    const gesture = this.#gesture;
    if (!gesture) return;
    if (gesture.kind === "pinch") {
      if (this.#pointers.size === 0) this.#gesture = null;
      return;
    }
    this.#gesture = null;
    const { frame, world } = this.#where(event);

    switch (gesture.kind) {
      case "pan":
        // A click on the background, not a pan, clears the selection.
        if (!gesture.moved && !cancelled) this.#select([]);
        return;

      case "drag": {
        if (!gesture.moved) return;
        const action = {
          type: "move",
          ids: gesture.ids,
          dx: world.x - gesture.start.x,
          dy: world.y - gesture.start.y,
          grid: this.#grid,
          sizes: this.#sizes(),
        };
        this.#log = { ...this.#log, state: gesture.before };
        if (cancelled) return this.#render();
        this.dispatch(action, { say: `Moved ${this.#names(gesture.ids)}.` });
        return;
      }

      case "connect": {
        this.#svg.querySelector('[data-flow="draft"]').removeAttribute("d");
        if (cancelled) return;
        const over = document
          .elementFromPoint?.(event.clientX, event.clientY)
          ?.closest?.("onm-flow-node");
        if (!over || over.id === gesture.from) return;
        if (gesture.port === "in") this.connect(over.id, gesture.from);
        else this.connect(gesture.from, over.id);
        return;
      }

      case "box": {
        this.#box.hidden = true;
        if (cancelled) return;
        const { x, y, zoom } = this.state.viewport;
        const left = (Math.min(gesture.start.x, frame.x) - x) / zoom;
        const top = (Math.min(gesture.start.y, frame.y) - y) / zoom;
        const right = (Math.max(gesture.start.x, frame.x) - x) / zoom;
        const bottom = (Math.max(gesture.start.y, frame.y) - y) / zoom;
        const sizes = this.#sizes();
        const inside = this.state.nodes
          .filter((one) => one.type === "node")
          .filter((one) => {
            const size = sizeOf(one, sizes);
            return (
              one.x < right &&
              one.x + size.width > left &&
              one.y < bottom &&
              one.y + size.height > top
            );
          })
          .map((one) => one.id);
        this.#select(inside, { add: gesture.add });
        this.#say(`${this.#selected.size} selected.`);
      }
    }
  }

  #drawBox(a, b) {
    this.#box.style.translate = `${Math.min(a.x, b.x)}px ${Math.min(a.y, b.y)}px`;
    this.#box.style.width = `${Math.abs(a.x - b.x)}px`;
    this.#box.style.height = `${Math.abs(a.y - b.y)}px`;
  }

  #onWheel(event) {
    // A plain wheel scrolls the page, as it would anywhere else. Ctrl or Cmd, or a pinch on a
    // trackpad, which the browser reports as the wheel with Ctrl, zooms the diagram.
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const { frame } = this.#where(event);
    const zoom = this.state.viewport.zoom * Math.exp(-event.deltaY / 500);
    this.#setViewport(zoomAt(this.state.viewport, zoom, frame), false);
  }

  #names(ids) {
    return ids.length === 1 ? this.#name(ids[0]) : `${ids.length} things`;
  }

  /** @param {KeyboardEvent} event */
  #onKey(event) {
    const target = event.target;
    if (target.isContentEditable) return;
    // Keys inside a link or a control in a node belong to it.
    if (target.closest("a, button, input, select, textarea, summary")) return;
    const element = target.closest("onm-flow-node, onm-flow-zone");
    const command = event.ctrlKey || event.metaKey;
    const key = event.key;

    if (command && key.toLowerCase() === "z") {
      event.preventDefault();
      return event.shiftKey ? this.redo() : this.undo();
    }
    if (command && key.toLowerCase() === "y") {
      event.preventDefault();
      return this.redo();
    }
    if (command && key.toLowerCase() === "a") {
      event.preventDefault();
      this.#select(this.state.nodes.filter((one) => one.type === "node").map((one) => one.id));
      return this.#say(`${this.#selected.size} selected.`);
    }
    if (command || event.altKey) return;

    const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (key in steps) {
      event.preventDefault();
      const step = (this.#grid || 8) * (event.shiftKey ? 4 : 1);
      const [dx, dy] = steps[key].map((one) => one * step);
      // On the background, the arrows pan.
      if (!element) {
        const view = this.state.viewport;
        return this.#setViewport({ ...view, x: view.x - dx, y: view.y - dy }, false);
      }
      if (!this.#selected.has(element.id)) this.#select([element.id]);
      const ids = this.selected.filter((id) => this.state.nodes.some((one) => one.id === id));
      this.dispatch({ type: "move", ids, dx, dy, grid: this.#grid, sizes: this.#sizes() });
      this.#say(this.#position(ids));
      element.focus({ preventScroll: true });
      return;
    }

    switch (key) {
      case " ":
        if (!element) return;
        event.preventDefault();
        if (event.shiftKey) this.#toggle(element.id);
        else this.#select([element.id]);
        this.#say(
          this.#selected.has(element.id)
            ? `Selected ${this.#name(element.id)}.`
            : `${this.#name(element.id)} not selected.`,
        );
        return;

      case "Enter":
        if (!element) return;
        if (this.#pending) {
          event.preventDefault();
          const from = this.#pending;
          this.#pending = null;
          this.#elements.get(from)?.removeAttribute("connecting");
          if (element.localName === "onm-flow-node") this.connect(from, element.id);
          else this.#say("A connection ends on a node, not a zone.");
        }
        return;

      case "c":
      case "C":
        if (!element || element.localName !== "onm-flow-node") return;
        event.preventDefault();
        if (this.#pending === element.id) {
          this.#pending = null;
          element.removeAttribute("connecting");
          return this.#say("Connection stopped.");
        }
        this.#pending = element.id;
        element.toggleAttribute("connecting", true);
        this.#say(
          `Connecting from ${this.#name(element.id)}. Move to another node and press Enter, or Escape to stop.`,
        );
        return;

      case "Escape":
        if (this.#pending) {
          this.#elements.get(this.#pending)?.removeAttribute("connecting");
          this.#pending = null;
          return this.#say("Connection stopped.");
        }
        if (this.#selected.size) {
          this.#select([]);
          this.#say("Nothing selected.");
        }
        return;

      case "Delete":
      case "Backspace":
        event.preventDefault();
        if (element && !this.#selected.has(element.id)) this.#select([element.id]);
        return this.removeSelected();

      case "F2":
        if (!element || element.localName !== "onm-flow-node") return;
        event.preventDefault();
        return this.rename(element.id);

      case "+":
      case "=":
        event.preventDefault();
        return this.zoomBy(1.25);

      case "-":
      case "_":
        event.preventDefault();
        return this.zoomBy(1 / 1.25);

      case "0":
        event.preventDefault();
        this.fit();
        return this.#say("Fitted to view.");
    }
  }

  /** Where a moved node now is, in words. */
  #position(ids) {
    if (ids.length !== 1) return `Moved ${ids.length} things.`;
    const node = this.state.nodes.find((one) => one.id === ids[0]);
    const zone = node.parent ? `, in ${this.#name(node.parent)}` : "";
    return `${node.label} at ${node.x}, ${node.y}${zone}.`;
  }

  /**
   * Let the reader rename a node in place. Enter keeps the new name; Escape keeps the old.
   *
   * @param {string} id
   */
  rename(id) {
    const element = this.#elements.get(id);
    const title = element && titleOf(element);
    if (!title) return;
    const was = title.textContent;
    title.contentEditable = "plaintext-only";
    // Firefox before 136 has no plaintext-only; true is the next best.
    if (title.contentEditable !== "plaintext-only") title.contentEditable = "true";
    title.focus();
    getSelection?.()?.selectAllChildren?.(title);

    const finish = (keep) => {
      title.removeEventListener("keydown", onKey);
      title.removeEventListener("blur", onBlur);
      title.removeAttribute("contenteditable");
      const label = title.textContent.replace(/\s+/g, " ").trim();
      title.textContent = was;
      if (keep && label && label !== was)
        this.dispatch({ type: "rename", id, label }, { say: `Renamed to ${label}.` });
      element.focus({ preventScroll: true });
    };
    const onKey = (event) => {
      event.stopPropagation();
      if (event.key === "Enter") {
        event.preventDefault();
        finish(true);
      } else if (event.key === "Escape") {
        event.preventDefault();
        finish(false);
      }
    };
    const onBlur = () => finish(true);
    title.addEventListener("keydown", onKey);
    title.addEventListener("blur", onBlur);
    this.#say("Renaming. Enter to keep, Escape to stop.");
  }
}

if (!customElements.get("onm-flow")) customElements.define("onm-flow", Flow);
