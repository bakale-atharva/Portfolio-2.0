import type { CaseStudyDiagram } from "@/lib/content";
import { cleanDiagram, layoutDiagram, type DiagramLayout } from "@/lib/diagram";

/** With more columns the boxes get too narrow to read. */
const MAX_COLUMNS = 5;

/**
 * Boxes and lines on wide screens, a list on phones. The lines are drawn as the
 * visitor scrolls, in CSS alone; without support for that they are just there. The list is what screen
 * readers get at every size, so the drawing itself is hidden from them.
 */
export function ArchitectureDiagram({ diagram }: { diagram: CaseStudyDiagram }) {
  const { nodes, links } = cleanDiagram(diagram);
  if (nodes.length === 0) return null;
  const layout = layoutDiagram({ nodes, links });
  const drawn = layout.columns > 1 && layout.columns <= MAX_COLUMNS;
  const nameOf = new Map(nodes.map(({ id, label }) => [id, label]));

  return (
    <figure className="space-y-6">
      {diagram.caption.trim() && (
        <figcaption className="max-w-[65ch]">{diagram.caption}</figcaption>
      )}
      {drawn && <Drawing layout={layout} nameOf={nameOf} />}
      <ol className={drawn ? "lg:sr-only" : ""}>
        {nodes.map((node, i) => {
          const out = links.filter(({ from }) => from === node.id);
          return (
            <li key={node.id} className="reveal">
              <div className="border border-foreground px-4 py-3">
                <p className="text-[15px] font-semibold leading-6 wrap-break-word">
                  {node.label}
                </p>
                {node.detail && (
                  <p className="text-[14px] leading-6 text-muted-foreground wrap-break-word">
                    {node.detail}
                  </p>
                )}
              </div>
              {(out.length > 0 || i < nodes.length - 1) && (
                <ul className="ml-4 min-h-6 space-y-1.5 border-l border-rule py-3 pl-4 text-[14px] leading-5">
                  {out.map((link, j) => (
                    <li key={j} className="wrap-break-word">
                      <span aria-hidden="true">→ </span>
                      <span className="sr-only">Leads to </span>
                      <span className="font-medium">{nameOf.get(link.to)}</span>
                      {link.label && (
                        <span className="text-muted-foreground">
                          : {link.label}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

function Drawing({
  layout,
  nameOf,
}: {
  layout: DiagramLayout;
  nameOf: Map<string, string>;
}) {
  const { height, boxHeight, boxes, lines } = layout;
  return (
    <div aria-hidden="true" className="hidden lg:block">
      <div className="relative" style={{ height }}>
        <svg
          viewBox={`0 0 100 ${height}`}
          preserveAspectRatio="none"
          className="diagram-lines absolute inset-0 size-full overflow-visible"
        >
          {lines.map(({ number, points }) => (
            <polyline
              key={number}
              points={points.map((point) => point.join(",")).join(" ")}
              fill="none"
              stroke="currentColor"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        {boxes.map((box) => (
          <div
            key={box.id}
            className="absolute flex flex-col justify-center overflow-hidden border border-foreground bg-background px-3 py-2 wrap-break-word"
            style={{
              left: `${box.x}%`,
              top: box.y,
              width: `${box.width}%`,
              height: boxHeight,
            }}
          >
            <p className="text-[14px] font-semibold leading-[18px]">
              {box.label}
            </p>
            {box.detail && (
              <p className="mt-0.5 text-[12px] leading-[17px] text-muted-foreground">
                {box.detail}
              </p>
            )}
          </div>
        ))}
        <div className="diagram-lines absolute inset-0">
          {lines.map(({ number, points, arrow }) => {
            const [startX, startY] = points[0];
            const [endX, endY] = points[points.length - 1];
            const right = arrow === "right";
            return (
              <span key={number}>
                <svg
                  viewBox="0 0 6 8"
                  width="6"
                  height="8"
                  className={`absolute -translate-y-1/2 ${right ? "-translate-x-full" : "rotate-180"}`}
                  style={{ left: `${endX}%`, top: endY }}
                >
                  <path d="M0 0 6 4 0 8Z" fill="currentColor" />
                </svg>
                <Number
                  value={number}
                  className={`absolute -translate-y-1/2 ${right ? "translate-x-1" : "-translate-x-[calc(100%+4px)]"}`}
                  style={{ left: `${startX}%`, top: startY }}
                />
              </span>
            );
          })}
        </div>
      </div>
      {lines.length > 0 && (
        <ol className="mt-8 grid grid-cols-2 gap-x-10 border-t border-border text-[14px] leading-5">
          {lines.map(({ number, from, to, label }) => (
            <li
              key={number}
              className="grid grid-cols-[20px_minmax(0,1fr)] gap-3 border-b border-border py-2.5"
            >
              <Number value={number} />
              <span className="wrap-break-word">
                {nameOf.get(from)} → {nameOf.get(to)}
                {label && (
                  <span className="block text-muted-foreground">{label}</span>
                )}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Number({
  value,
  className = "",
  style,
}: {
  value: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      className={`inverted data inline-flex h-4 min-w-4 items-center justify-center px-0.5 text-[10px] leading-none ${className}`}
      style={style}
    >
      {value}
    </span>
  );
}
