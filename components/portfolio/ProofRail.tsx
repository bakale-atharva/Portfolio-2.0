import type { Metric } from "@/lib/content";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/portfolio/Container";

interface ProofRailProps {
  metrics: Metric[];
}

const COLUMNS = ["", "md:grid-cols-2", "md:grid-cols-3"];

export function ProofRail({ metrics }: ProofRailProps) {
  if (metrics.length === 0) return null;
  const columns = COLUMNS[Math.min(metrics.length, 3) - 1];

  return (
    <section className="border-b border-rule bg-background">
      <Container className="px-0 sm:px-0 lg:px-0">
        <Reveal yOffset={4}>
          <dl
            className={`grid grid-cols-1 ${columns} divide-y md:divide-y-0 md:divide-x divide-rule`}
          >
            {metrics.map((metric) => (
              <div key={metric.label} className="px-4 sm:px-6 py-5">
                <dt className="signal-label">{metric.label}</dt>
                <dd className="data text-[32px] sm:text-[36px] leading-none tracking-[-0.02em] text-foreground mt-3">
                  {metric.value}
                </dd>
                <dd className="text-[13px] text-muted-foreground mt-2">
                  {metric.description}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </Container>
    </section>
  );
}
