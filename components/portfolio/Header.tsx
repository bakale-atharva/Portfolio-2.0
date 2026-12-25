"use client";

import { useState } from "react";
import { Menu, X, ArrowUpRight, Search, Bot } from "lucide-react";
import type { Profile, Project } from "@/lib/content";
import type { HomeSection } from "@/lib/sections";
import { Mark } from "@/components/datamatics/Marks";
import { CommandPalette } from "@/components/datamatics/CommandPalette";
import { ThemeToggle } from "@/components/portfolio/ThemeToggle";
import { EnterWorldButton } from "@/components/world/EnterWorldButton";
import { openTwinDrawer } from "@/lib/openTwin";

interface HeaderProps {
  profile: Profile;
  projects: Project[];
  sections: HomeSection[];
}

export function Header({ profile, projects, sections }: HeaderProps) {
  // Contact has its own button.
  const navLinks = sections.filter(({ id }) => id !== "contact");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  return (
    <>
      <a
        href="#top"
        className="fixed left-3 top-1.5 z-50 -translate-y-20 border border-foreground bg-background px-3 py-2 text-[13px] focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 h-12 border-b border-rule bg-background">
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-4">
          {/* Left: Mark + Wordmark + Key Block */}
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="#top"
              className="tap inline-flex min-w-0 items-center gap-2.5 text-foreground hover:opacity-80 transition-opacity"
              aria-label={`${profile.name} Home`}
            >
              <Mark size={18} />
              <span className="text-[17px] font-semibold tracking-[-0.03em] leading-none truncate">
                {profile.name}
              </span>
            </a>
            <span className="hidden sm:inline-flex items-center gap-2 text-faint">
              <span className="data text-[11px]">/</span>
              <span className="inverted data inline-flex h-5 items-center px-1.5 text-[11px] font-medium">
                {profile.monogram}
              </span>
            </span>
          </div>

          {/* Center: Desktop Navigation */}
          <nav
            className="hidden lg:flex items-center gap-5"
            aria-label="Main Navigation"
          >
            {navLinks.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                className="group inline-flex items-center gap-1.5 whitespace-nowrap text-[13.5px] text-muted-foreground hover:text-foreground transition-colors"
              >
                <span className="data hidden text-[11px] text-faint xl:inline group-hover:text-foreground transition-colors">
                  {link.step}
                </span>
                <span>{link.name}</span>
              </a>
            ))}
          </nav>

          {/* Right: Theme segmented toggle + Commands + Primary CTA */}
          <div className="flex items-center gap-2">
            <EnterWorldButton
              variant="compact"
              onEnter={() => setMobileMenuOpen(false)}
            />
            <ThemeToggle className="max-sm:hidden" />

            <button
              type="button"
              onClick={() => openTwinDrawer()}
              className="tap hidden sm:inline-flex items-center justify-center gap-1.5 h-8 border border-rule bg-transparent px-2.5 text-[13px] text-muted-foreground hover:border-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label="Ask AI Twin"
            >
              <Bot className="size-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">AI Twin</span>
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="tap hidden sm:inline-flex items-center justify-center gap-2 h-8 border border-rule bg-transparent px-2.5 text-[13px] text-muted-foreground hover:border-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label="Commands ⌘K"
            >
              <Search className="size-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Commands</span>
              <kbd
                className="data text-[11px] pointer-coarse:hidden"
                aria-hidden="true"
              >
                ⌘K
              </kbd>
            </button>

            <a
              href="#contact"
              className="tap hidden sm:inline-flex items-center gap-1.5 h-8 px-3 bg-primary text-primary-foreground hover:bg-primary/85 text-[13px] font-medium transition-colors"
            >
              <span>Contact</span>
              <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="tap lg:hidden inline-flex items-center justify-center size-8 border border-rule text-foreground hover:border-foreground transition-colors"
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <X className="size-4" />
              ) : (
                <Menu className="size-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-rule bg-background px-3 py-4 space-y-4">
            <nav
              className="flex flex-col divide-y divide-border border-y border-border"
              aria-label="Mobile Navigation"
            >
              {navLinks.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between h-11 px-1 text-[14px] text-foreground hover:bg-tile transition-colors"
                >
                  <span>{link.name}</span>
                  <span className="data text-[11px] text-muted-foreground">
                    {link.step}
                  </span>
                </a>
              ))}
            </nav>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <ThemeToggle />
              <div className="flex items-center gap-2 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openTwinDrawer();
                  }}
                  className="tap inline-flex items-center gap-1.5 h-8 border border-rule px-2.5 text-[13px] text-foreground"
                >
                  <Bot className="size-3.5" />
                  <span>AI Twin</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setPaletteOpen(true);
                  }}
                  className="tap inline-flex items-center gap-1.5 h-8 border border-rule px-2.5 text-[13px] text-foreground"
                >
                  <Search className="size-3.5" />
                  <span>Commands</span>
                </button>
                <a
                  href="#contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="tap inline-flex items-center gap-1.5 h-8 px-3 bg-primary text-primary-foreground text-[13px] font-medium"
                >
                  <span>Contact</span>
                  <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </header>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        projects={projects}
        sections={sections}
        email={profile.email}
        resumeUrl={profile.resumeUrl}
      />
    </>
  );
}
