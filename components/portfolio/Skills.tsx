import type { SkillGroup } from "@/lib/content";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/portfolio/Container";
import { SectionHeader } from "@/components/portfolio/SectionHeader";

interface SkillsProps {
  skillGroups: SkillGroup[];
  step: string;
}

export function Skills({ skillGroups, step }: SkillsProps) {
  const totalSkills = skillGroups.reduce(
    (sum, group) => sum + group.skills.length,
    0,
  );

  return (
    <section
      id="skills"
      className="py-16 sm:py-24 border-b border-rule bg-background"
    >
      <Container>
        <SectionHeader
          label="TECHNICAL CAPABILITIES"
          step={step}
          title="Stack & disciplines"
          blurb="Full-spectrum technical execution from front-end design systems to edge backend logic."
          meta={
            <>
              <div>{String(skillGroups.length).padStart(2, "0")} DISCIPLINES</div>
              <div>{String(totalSkills).padStart(2, "0")} TOOLS</div>
            </>
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-rule divide-y sm:divide-y-0 sm:divide-x divide-rule">
          {skillGroups.map((group, index) => (
            <Reveal key={group.category} yOffset={4} delay={index * 0.05}>
              <div className="h-full p-6">
                <div className="flex items-baseline justify-between border-b border-border pb-3 mb-4">
                  <span className="signal-label">
                    DISCIPLINE {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="data text-[11px] text-muted-foreground">
                    / {String(group.skills.length).padStart(2, "0")}
                  </span>
                </div>

                <h3 className="text-[17px] leading-6 font-semibold tracking-[-0.02em] text-foreground mb-4">
                  {group.category}
                </h3>

                <ul className="space-y-2">
                  {group.skills.map((skill) => (
                    <li
                      key={skill}
                      className="text-[13.5px] leading-5 text-muted-foreground flex items-center gap-2.5"
                    >
                      <span
                        aria-hidden="true"
                        className="size-[5px] bg-rule shrink-0"
                      />
                      <span className="text-foreground">{skill}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
