import { ArrowRight } from "lucide-react";
import type { Service } from "@/lib/content";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/portfolio/Container";
import { SectionHeader } from "@/components/portfolio/SectionHeader";

interface ServicesProps {
  services: Service[];
}

export function Services({ services }: ServicesProps) {
  return (
    <section
      id="services"
      className="py-16 sm:py-24 border-b border-rule bg-background"
    >
      <Container>
        <SectionHeader
          label="// 02 SERVICES & OFFERS"
          title="Specialized capabilities"
          blurb="Tailored engineering and architecture services for teams demanding precision and speed."
          meta={<span>{String(services.length).padStart(2, "0")} OFFERS</span>}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 border border-rule divide-y lg:divide-y-0 lg:divide-x divide-rule">
          {services.map((service, index) => (
            <Reveal key={service.id} yOffset={4} delay={index * 0.05}>
              <div className="h-full flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between border-b border-border pb-4 mb-5">
                    <span className="inverted data inline-flex h-6 items-center px-2 text-[12px] font-medium">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="signal-label">CAPABILITY</span>
                  </div>

                  <h3 className="text-[20px] leading-7 font-semibold tracking-[-0.02em] text-foreground mb-3">
                    {service.title}
                  </h3>
                  <p className="text-[14px] leading-6 text-muted-foreground mb-6">
                    {service.description}
                  </p>

                  <div className="space-y-3 mb-8 border-t border-border pt-5">
                    <h4 className="signal-label mb-3">KEY DELIVERABLES</h4>
                    <ul className="space-y-2.5">
                      {service.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-[13.5px] leading-5 text-foreground"
                        >
                          <span
                            aria-hidden="true"
                            className="size-[7px] bg-foreground shrink-0 mt-1.5"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-5 border-t border-border">
                  <a
                    href="#contact"
                    className="w-full inline-flex items-center justify-between h-9 px-3.5 border border-rule bg-transparent text-foreground hover:border-foreground text-[13px] font-medium transition-colors"
                  >
                    <span>{service.ctaText}</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
