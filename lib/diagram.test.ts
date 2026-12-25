import { describe, expect, it } from "vitest";
import { cleanDiagram, layoutDiagram } from "./diagram";

const node = (id: string) => ({ id, label: id.toUpperCase(), detail: "" });
const diagram = (ids: string, links: string) => ({
  nodes: [...ids].map(node),
  links: links
    .split(" ")
    .filter(Boolean)
    .map(([from, to]) => ({ from, to, label: "" })),
});

describe("diagram layout", () => {
  it("puts each box to the right of what leads to it", () => {
    const { boxes, columns } = layoutDiagram(diagram("cab", "ab bc ac"));
    const x = Object.fromEntries(boxes.map((box) => [box.id, box.x]));
    expect(columns).toBe(3);
    expect(x.a).toBeLessThan(x.b);
    expect(x.b).toBeLessThan(x.c);
  });

  it("never overlaps boxes or leaves the drawing", () => {
    const { boxes, lines, height, boxHeight } = layoutDiagram(
      diagram("abcdefgh", "ab ac ad ae bf cf df ef ah fg gh ga"),
    );
    for (const a of boxes) {
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.x + a.width).toBeLessThanOrEqual(100.001);
      expect(a.y + boxHeight).toBeLessThanOrEqual(height + 0.001);
      for (const b of boxes) {
        if (a === b || a.x !== b.x) continue;
        expect(Math.abs(a.y - b.y)).toBeGreaterThanOrEqual(boxHeight);
      }
    }
    for (const line of lines) {
      for (const [x, y] of line.points) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(100.001);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(height);
        for (const box of boxes) {
          const inside =
            x > box.x + 0.01 &&
            x < box.x + box.width - 0.01 &&
            y > box.y &&
            y < box.y + boxHeight;
          expect(inside).toBe(false);
        }
      }
    }
  });

  it("points a line that closes a loop back the way it came", () => {
    const { lines, columns } = layoutDiagram(diagram("ab", "ab ba"));
    expect(columns).toBe(2);
    expect(lines.map(({ arrow }) => arrow)).toEqual(["right", "left"]);
    const [there, back] = lines;
    expect(back.points[0][0]).toBeGreaterThan(back.points.at(-1)![0]);
    expect(there.points[0][1]).not.toBe(back.points.at(-1)![1]);
  });

  it("ignores broken data instead of failing", () => {
    const broken = {
      nodes: [node("a"), node("a"), { id: "", label: "x", detail: "" }, { id: "b", label: " ", detail: "" }],
      links: [
        { from: "a", to: "a", label: "" },
        { from: "a", to: "zz", label: "" },
      ],
    };
    expect(cleanDiagram(broken)).toEqual({ nodes: [node("a")], links: [] });
    expect(layoutDiagram(broken).boxes).toHaveLength(1);
    expect(layoutDiagram({ nodes: [], links: [] }).columns).toBe(0);
  });
});
