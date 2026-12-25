"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check, Copy, Mail } from "lucide-react";
import type { Profile, Service, SocialLink } from "@/lib/content";
import { Reveal } from "@/components/motion/Reveal";
import { ContactForm } from "@/components/portfolio/ContactForm";
import { Container } from "@/components/portfolio/Container";
import { SectionHeader } from "@/components/portfolio/SectionHeader";

interface ContactProps {
  profile: Profile;
  socialLinks: SocialLink[];
  services: Service[];
  step: string;
}

export function Contact({ profile, socialLinks, services, step }: ContactProps) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <section
      id="contact"
      data-cta
      className="py-16 sm:py-24 border-b border-rule bg-background"
    >
      <Container>
        <SectionHeader
          label="INITIATE CONTACT"
          step={step}
          title="Start a project."
          blurb="Direct communication for engineering leadership, product builds, and technical advisory."
          meta={<span>{profile.availability}</span>}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-8">
            <Reveal yOffset={4}>
              <div className="border border-rule bg-background">
                <div className="flex items-center border-b border-rule px-5 h-10">
                  <h3 className="signal-label text-foreground">
                    SEND A MESSAGE
                  </h3>
                </div>
                <div className="p-5 sm:p-6">
                  <ContactForm
                    email={profile.email}
                    services={services.map(({ title }) => title)}
                    onSent={() => router.push("/thank-you")}
                  />
                </div>
              </div>
            </Reveal>

            <Reveal yOffset={4}>
              <div className="border border-rule bg-background">
                <div className="flex items-center justify-between border-b border-rule px-5 h-10">
                  <span className="inline-flex items-center gap-2 signal-label text-foreground">
                    <Mail className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span>DIRECT STUDIO EMAIL</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 data text-[11px] text-muted-foreground uppercase">
                    <span
                      aria-hidden="true"
                      className="size-[7px] bg-state-completed inline-block"
                    />
                    <span>READY</span>
                  </span>
                </div>

                <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <span className="data text-[16px] sm:text-[20px] text-foreground select-all break-all">
                    {profile.email}
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="tap inline-flex items-center gap-2 h-9 px-3.5 border border-rule text-foreground hover:border-foreground text-[13px] font-medium transition-colors cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="size-3.5" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="size-3.5" aria-hidden="true" />
                          <span>Copy email</span>
                        </>
                      )}
                    </button>

                    <a
                      href={`mailto:${profile.email}`}
                      className="tap inline-flex items-center justify-center size-9 border border-rule text-foreground hover:border-foreground transition-colors"
                      aria-label="Send email via default client"
                    >
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                {copied && (
                  <div
                    className="border-t border-border px-5 py-2.5 data text-[11px] text-muted-foreground flex items-center gap-2"
                    role="status"
                  >
                    <span
                      aria-hidden="true"
                      className="size-[7px] bg-state-completed inline-block"
                    />
                    <span>COPIED TO CLIPBOARD</span>
                  </div>
                )}
              </div>
            </Reveal>
          </div>

          {/* Social Channels Table */}
          <div className="lg:col-span-4">
            <Reveal yOffset={4} delay={0.05}>
              <div className="border border-rule bg-background">
                <div className="flex items-center justify-between border-b border-rule px-4 h-10">
                  <h3 className="signal-label text-foreground">
                    CONNECT &amp; CHANNELS
                  </h3>
                  <span className="data text-[11px] text-muted-foreground">
                    {String(socialLinks.length).padStart(2, "0")}
                  </span>
                </div>

                <ul className="divide-y divide-border">
                  {socialLinks.map((link) => (
                    <li key={link.name}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between h-11 px-4 text-[13.5px] text-foreground hover:bg-tile focus-visible:bg-foreground focus-visible:text-background focus-visible:outline-none transition-colors"
                      >
                        <span className="font-medium">{link.name}</span>
                        <ArrowUpRight
                          className="size-3.5 text-muted-foreground group-focus-visible:text-background"
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
        </div>
      </Container>
    </section>
  );
}
