# Flow

A diagram of nodes, zones, and the connections between them, to read and to edit.

- Use: `<onm-flow>`, with `<onm-flow-zone>`, `<onm-flow-node>`, and `<onm-flow-edge>` inside
- Files: `flow.css`, `flow.js`, and `button.css` for its toolbar. It needs its script; without it,
  the markup still reads correctly.
- Part of Oinam UI. The rules for using it are in `../guide.md`.

Use it for a system, a process, or anything else best shown as boxes and the lines between them,
when the reader may also want to move things about: a map of services, the steps of a review, the
stages of a pipeline. For a sequence with no branches, a numbered list says it better. For a chart
of numbers, it is the wrong thing.

## The markup is the diagram

Write the diagram as content. A node is a box of ordinary HTML; a zone is an area that holds the
nodes written inside it; an edge joins one node to another. With scripts off, all of it reads in
order: each zone under its heading, its nodes as small cards, and then the list of connections.
The script turns the same markup into a canvas, and adds nothing a reader without it would miss.

```html
<onm-flow label="How a request is served" grid="16" path="bezier">
  <onm-flow-zone id="edge" x="0" y="0" width="440" height="176">
    <h3>Edge</h3>
    <onm-flow-node id="browser" x="24" y="64">
      <strong>Browser</strong>
      <p>Asks for the page.</p>
    </onm-flow-node>
    <onm-flow-node id="cdn" x="248" y="64">
      <strong>CDN</strong>
      <p>Serves what it has.</p>
    </onm-flow-node>
  </onm-flow-zone>
  <onm-flow-node id="origin" x="520" y="64">
    <strong>Origin</strong>
    <p>Builds the rest.</p>
  </onm-flow-node>
  <h3>Connections</h3>
  <ul>
    <li>
      <onm-flow-edge from="browser" to="cdn" label="HTTPS"
        >Browser to CDN, over HTTPS</onm-flow-edge
      >
    </li>
    <li>
      <onm-flow-edge from="cdn" to="origin" label="On a miss" path="step"
        >CDN to origin, on a miss</onm-flow-edge
      >
    </li>
  </ul>
</onm-flow>
```

- **`<onm-flow>`** holds the diagram. `label` names it for a screen reader, and is required in
  practice: without it the diagram is called "Diagram". `grid` is the size of a square of the grid
  that nodes snap to, in pixels, 16 by default; `grid="0"` turns snapping off. `path` is the shape
  of a new connection: `"bezier"`, the default, `"straight"`, or `"step"`. `store` names a key in
  `localStorage` to keep the diagram under, so the reader's changes are there when they come back;
  leave it out and every visit begins from the markup.
- **`<onm-flow-zone>`** is an area, drawn under the nodes, at `x` and `y` on the canvas, `width`
  wide and `height` high. Its first heading or `<strong>` names it. Moving a zone moves the nodes
  inside it, and dropping a node in a zone puts it inside.
- **`<onm-flow-node>`** is a box. Write anything in it, but open with a heading or a `<strong>`,
  which is its name: in the list of connections, in what is read aloud, and when it is renamed. Its
  `x` and `y` are its place inside its zone, or on the canvas if it is in none. A line leaves a node from the side that faces the node it goes to. Its ports, the dots to drag a new line from, are on the left and right; `ports="vertical"` puts them on top and below, and makes every line leave from below and arrive from above, for a diagram that runs down the page.
- **`<onm-flow-edge>`** joins two nodes, `from` one `to` another, by their ids. `label` is written
  on the line. `path` is `"bezier"`, `"straight"`, or `"step"`, and `arrow` is `"end"`, the
  default, `"both"`, or `"none"`. Write each edge in a list, as a sentence: that sentence is what a
  reader without the script reads. The linter fails an edge whose `from` or `to` names no element
  on the page.

The script sets two attributes as the reader works: `selected` on what is selected, and
`connecting` on the node a connection is being drawn from. Write `selected` yourself to begin with
something selected. Style a node with the page's own CSS, by its id or a class, using the tokens
like anything else.

## What the reader can do

| To                | With the pointer                                      | With the keyboard                                     |
| ----------------- | ----------------------------------------------------- | ----------------------------------------------------- |
| Move about        | Drag the background                                   | Arrow keys on the canvas                              |
| Zoom              | The + and − buttons; Ctrl or Cmd and the wheel; pinch | + and −; 0 fits the diagram to the frame              |
| Select            | Click; Shift-click to add; Shift-drag a box           | Tab to a node and press Space; Shift and Space to add |
| Move nodes        | Drag them; they snap to the grid                      | Arrow keys; with Shift, four squares at a time        |
| Connect two nodes | Drag from a port to another node                      | C on one node, Tab to the other, Enter                |
| Rename a node     | Double-click it                                       | F2, then Enter to keep or Escape to stop              |
| Add a node        | Add node                                              | Add node, in the toolbar                              |
| Remove            | Select, then Delete                                   | Delete; each connection has its own Remove button     |
| Undo and redo     | Undo and Redo                                         | Ctrl or Cmd and Z; with Shift, or Ctrl and Y, redo    |

A plain wheel scrolls the page, as it does everywhere else; only Ctrl or Cmd with it zooms. On a
touch screen the canvas takes every touch, so a finger drags and two pinch; give the page room to
scroll past it.

## Accessible from the start

- Every node and zone is in the tab order, in the order they were written, zone by zone, and
  stays in it however they are moved. The ring of focus shows on each.
- The canvas is a group named by `label`, described by the list of keys under the toolbar.
- Each node is a group named by its heading, and describes itself: what it connects to, what
  connects to it, and the zone it is in.
- Every change is said aloud in a polite live region: "Browser at 48, 96, in Edge.", "Connected
  CDN to Origin.", "Undone."
- The list of connections stays under the canvas, kept up to date, with a Remove button on each.
  It is the diagram in words, for a screen reader and for anyone who would rather read it.
- The fit and zoom buttons glide, unless the reader asks for less motion; nothing else moves on
  its own.
- Lines and labels use steps 7 and 8, ports are 24-pixel targets, and a selected node is outlined
  in ink, never told by color alone.

## From a script

```js
const flow = document.querySelector("onm-flow");

flow.state; // { nodes, edges, viewport }, the diagram as it is now
flow.dispatch({ type: "move", ids: ["cdn"], dx: 16, dy: 0 }); // every change goes through here
flow.connect("browser", "origin", { label: "Direct" });
flow.addNode("Cache");
flow.undo();
flow.redo();
flow.fit();

const json = flow.save(); // the state, as JSON
flow.load(json); // and back; it can be undone

flow.addEventListener("change", (event) => console.log(event.detail.action));
```

`dispatch()` takes one action at a time: `add`, `move`, `rename`, `connect`, `remove`,
`viewport`, or `load`. Each is a plain object; their shapes are in the comment above `reduce()` in
`flow.js`. The same module exports `reduce()`, `history()`, `commit()`, `undo()`, `redo()`,
`parse()`, `serialize()`, and `audit()`, which need no page, for a project's own tests or a
server that keeps diagrams. `parse()` takes nothing on trust: whatever comes from a file or from
storage is checked, and a node's name is set as text, never as HTML.

In a saved diagram, each node's place is on the canvas, not inside its zone, and a node that came
from the markup keeps its markup; one added by the reader is its name alone.

## Not yet

These are for later, and each would be its own piece of work:

- Laying a diagram out by itself. It would need a layout engine such as ELK or dagre, and the
  system takes no dependencies.
- Lines that route around the nodes in their way.
- A minimap.
- Drawing only what is in view, for diagrams of thousands of nodes. Up to a few hundred, it draws
  everything.
- More than one person editing at once.
- Resizing a zone by hand. Its size is set in the markup, or in a saved diagram.
