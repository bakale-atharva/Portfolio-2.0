import type { CaseStudyDiagram } from "@/lib/content";

/**
 * Places a diagram's boxes in columns, left to right in the direction things
 * flow, and routes a line for every connection. Horizontal positions are
 * percentages and vertical ones are pixels, so the drawing stretches with the
 * page without distorting its text.
 */

export interface DiagramBox {
  id: string;
  label: string;
  detail: string;
  /** Percent. */
  x: number;
  width: number;
  /** Pixels. */
  y: number;
}

export interface DiagramLine {
  /** Matches the numbered list under the drawing. */
  number: number;
  from: string;
  to: string;
  label: string;
  points: [x: number, y: number][];
  /** Which way the arrow at the last point faces. */
  arrow: "right" | "left";
}

export interface DiagramLayout {
  columns: number;
  height: number;
  boxHeight: number;
  boxes: DiagramBox[];
  lines: DiagramLine[];
}

type Diagram = Pick<CaseStudyDiagram, "nodes" | "links">;

/** Percent of the width between two columns. */
const GAP = 8;
const ROW_GAP = 28;
/** Room for a line that passes a column without stopping. */
const PASS_HEIGHT = 20;

/** Drops unnamed or repeated boxes, and lines that lead nowhere. */
export function cleanDiagram({ nodes, links }: Diagram): Diagram {
  const ids = new Set<string>();
  const kept = nodes.filter((node) => {
    if (!node.id || !node.label.trim() || ids.has(node.id)) return false;
    ids.add(node.id);
    return true;
  });
  return {
    nodes: kept,
    links: links.filter(
      ({ from, to }) => from !== to && ids.has(from) && ids.has(to),
    ),
  };
}

/** Finds the links that close a loop, so the rest can be ordered. */
function findReturns({ nodes, links }: Diagram): Set<number> {
  const returns = new Set<number>();
  const state = new Map<string, "open" | "done">();
  const visit = (id: string) => {
    state.set(id, "open");
    links.forEach((link, index) => {
      if (link.from !== id) return;
      if (state.get(link.to) === "open") returns.add(index);
      else if (!state.has(link.to)) visit(link.to);
    });
    state.set(id, "done");
  };
  for (const { id } of nodes) if (!state.has(id)) visit(id);
  return returns;
}

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Tall enough for the longest text at the narrowest width it is drawn at. */
function measureBox(nodes: Diagram["nodes"], columns: number) {
  const inner = 660 * ((100 - GAP * (columns - 1)) / columns / 100) - 26;
  const lines = (text: string, size: number) =>
    text ? Math.ceil((text.length * size * 0.62) / inner) : 0;
  return Math.max(
    56,
    ...nodes.map(
      ({ label, detail }) => lines(label, 14) * 18 + lines(detail, 12) * 17 + 28,
    ),
  );
}

export function layoutDiagram(diagram: Diagram): DiagramLayout {
  const { nodes, links } = cleanDiagram(diagram);
  const returns = findReturns({ nodes, links });
  // Every line as drawn from left to right, whichever way its arrow points.
  const spans = links.map(({ from, to }, index) =>
    returns.has(index) ? { left: to, right: from } : { left: from, right: to },
  );

  const column = new Map(nodes.map(({ id }) => [id, 0]));
  for (let pass = 0; pass < nodes.length; pass++) {
    for (const { left, right } of spans) {
      column.set(right, Math.max(column.get(right)!, column.get(left)! + 1));
    }
  }
  const columns = nodes.length ? Math.max(...column.values()) + 1 : 0;
  if (columns === 0) {
    return { columns, height: 0, boxHeight: 0, boxes: [], lines: [] };
  }

  // Slots are boxes, or places for a longer line to pass a column.
  const slots: string[][] = Array.from({ length: columns }, () => []);
  for (const { id } of nodes) slots[column.get(id)!].push(`box:${id}`);
  const paths = spans.map(({ left, right }, index) => {
    const path = [`box:${left}`];
    for (let c = column.get(left)! + 1; c < column.get(right)!; c++) {
      const slot = `pass:${index}:${c}`;
      slots[c].push(slot);
      path.push(slot);
    }
    return [...path, `box:${right}`];
  });

  // Lines cross less when each slot sits level with the ones it joins.
  const joined = new Map<string, string[]>();
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      joined.set(path[i], [...(joined.get(path[i]) ?? []), path[i - 1]]);
      joined.set(path[i - 1], [...(joined.get(path[i - 1]) ?? []), path[i]]);
    }
  }
  for (let pass = 0; pass < 6; pass++) {
    const forwards = pass % 2 === 0;
    for (let step = 1; step < columns; step++) {
      const c = forwards ? step : columns - 1 - step;
      const beside = slots[forwards ? c - 1 : c + 1];
      const rank = new Map(
        slots[c].map((slot, i) => {
          const rows = (joined.get(slot) ?? [])
            .map((other) => beside.indexOf(other))
            .filter((row) => row >= 0);
          const level = (row: number) => (row + 0.5) / beside.length;
          return [
            slot,
            rows.length ? average(rows.map(level)) : (i + 0.5) / slots[c].length,
          ];
        }),
      );
      slots[c].sort((a, b) => rank.get(a)! - rank.get(b)!);
    }
  }

  const boxHeight = measureBox(nodes, columns);
  const heightOf = (slot: string) =>
    slot.startsWith("box:") ? boxHeight : PASS_HEIGHT;
  const stackHeight = (stack: string[]) =>
    stack.reduce((sum, slot) => sum + heightOf(slot), 0) +
    ROW_GAP * (stack.length - 1);
  const height = Math.max(...slots.map(stackHeight));
  const width = (100 - GAP * (columns - 1)) / columns;
  const place = new Map<string, { x: number; y: number }>();
  slots.forEach((stack, c) => {
    let y = (height - stackHeight(stack)) / 2;
    for (const slot of stack) {
      place.set(slot, { x: c * (width + GAP), y });
      y += heightOf(slot) + ROW_GAP;
    }
  });

  // Lines sharing one side of a box are spread along it, in the order of where
  // they are going, so they don't start on top of each other.
  const middle = (slot: string) => place.get(slot)!.y + heightOf(slot) / 2;
  const port = (slot: string, side: "in" | "out", path: number) => {
    if (slot.startsWith("pass:")) return middle(slot);
    const others = paths.flatMap((candidate, index) => {
      const at = candidate.indexOf(slot);
      const other = candidate[side === "out" ? at + 1 : at - 1];
      return at >= 0 && other ? [{ index, y: middle(other) }] : [];
    });
    others.sort((a, b) => a.y - b.y || a.index - b.index);
    const at = others.findIndex(({ index }) => index === path);
    return place.get(slot)!.y + (boxHeight * (at + 1)) / (others.length + 1);
  };

  // Every upright run between two columns gets a lane of its own.
  const lanes: { path: number; step: number; from: number; to: number }[][] =
    Array.from({ length: columns }, () => []);
  paths.forEach((path, index) => {
    const first = column.get(spans[index].left)!;
    for (let step = 1; step < path.length; step++) {
      const from = port(path[step - 1], "out", index);
      const to = port(path[step], "in", index);
      lanes[first + step - 1].push({ path: index, step, from, to });
    }
  });
  const laneX = new Map<string, number>();
  lanes.forEach((gap, c) => {
    // Going down, the lowest start turns first. Going up, the highest does.
    const down = gap.filter(({ from, to }) => to > from).sort((a, b) => b.from - a.from);
    const up = gap.filter(({ from, to }) => to <= from).sort((a, b) => a.from - b.from);
    [...up, ...down].forEach(({ path, step }, lane, all) => {
      // The first third of the gap is kept for the line's number.
      const share = 0.4 + (0.4 * (lane + 0.5)) / all.length;
      laneX.set(`${path}:${step}`, c * (width + GAP) + width + GAP * share);
    });
  });

  const lines = paths.map((path, index): DiagramLine => {
    const points: [number, number][] = [];
    for (let step = 1; step < path.length; step++) {
      const start = place.get(path[step - 1])!.x + width;
      const from = port(path[step - 1], "out", index);
      const to = port(path[step], "in", index);
      const lane = laneX.get(`${index}:${step}`)!;
      points.push([start, from], [lane, from], [lane, to]);
      points.push([place.get(path[step])!.x, to]);
    }
    const back = returns.has(index);
    if (back) points.reverse();
    return {
      number: index + 1,
      ...links[index],
      points,
      arrow: back ? "left" : "right",
    };
  });

  return {
    columns,
    height,
    boxHeight,
    boxes: nodes.map((node) => ({ ...node, ...place.get(`box:${node.id}`)!, width })),
    lines,
  };
}
