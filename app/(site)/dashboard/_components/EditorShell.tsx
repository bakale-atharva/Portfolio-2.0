"use client";

import { useEffect, useState } from "react";
import { SignOutButton } from "@clerk/nextjs";
import {
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  ExternalLink,
  FolderKanban,
  Globe,
  GraduationCap,
  Inbox,
  Layers,
  LayoutTemplate,
  ListOrdered,
  LogOut,
  Menu,
  Share2,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { Mark } from "@/components/datamatics/Marks";
import { ThemeToggle } from "@/components/portfolio/ThemeToggle";
import { AboutSection } from "./sections/AboutSection";
import { CaseStudiesSection } from "./sections/CaseStudiesSection";
import { HeroSection } from "./sections/HeroSection";
import { HistorySection } from "./sections/HistorySection";
import { HowIWorkSection } from "./sections/HowIWorkSection";
import { MessagesSection } from "./sections/MessagesSection";
import { MetricsSection } from "./sections/MetricsSection";
import { ProfileSection } from "./sections/ProfileSection";
import { ProjectsSection } from "./sections/ProjectsSection";
import { SeoSection } from "./sections/SeoSection";
import { ServicesSection } from "./sections/ServicesSection";
import { SkillGroupsSection } from "./sections/SkillGroupsSection";
import { SocialLinksSection } from "./sections/SocialLinksSection";
import { KnowledgeSection } from "./sections/KnowledgeSection";

const TABS = [
  { key: "profile", label: "Profile", shortcut: "1", icon: User, Component: ProfileSection },
  { key: "hero", label: "Hero", shortcut: "2", icon: LayoutTemplate, Component: HeroSection },
  { key: "about", label: "About", shortcut: "3", icon: Sparkles, Component: AboutSection },
  { key: "metrics", label: "Metrics", shortcut: "4", icon: BarChart3, Component: MetricsSection },
  { key: "projects", label: "Projects", shortcut: "5", icon: FolderKanban, Component: ProjectsSection },
  { key: "case-studies", label: "Case studies", shortcut: "c", icon: BookOpen, Component: CaseStudiesSection },
  { key: "services", label: "Services", shortcut: "6", icon: Briefcase, Component: ServicesSection },
  { key: "how-i-work", label: "How I work", shortcut: "h", icon: ListOrdered, Component: HowIWorkSection },
  { key: "skills", label: "Skills", shortcut: "7", icon: Layers, Component: SkillGroupsSection },
  { key: "history", label: "Work and education", shortcut: "w", icon: GraduationCap, Component: HistorySection },
  { key: "social", label: "Social", shortcut: "8", icon: Share2, Component: SocialLinksSection },
  { key: "seo", label: "SEO", shortcut: "9", icon: Globe, Component: SeoSection },
  { key: "knowledge", label: "AI Twin", shortcut: "0", icon: Bot, Component: KnowledgeSection },
  { key: "messages", label: "Messages", shortcut: "m", icon: Inbox, Component: MessagesSection },
] as const;

export function EditorShell() {
  const [active, setActive] = useState<(typeof TABS)[number]["key"]>("profile");
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeTab = TABS.find((t) => t.key === active) ?? TABS[0];
  const ActiveComponent = activeTab.Component;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isInput =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (e.target as HTMLElement | null)?.isContentEditable;
      if (isInput) return;

      const match = TABS.find((t) => t.shortcut === e.key.toLowerCase());
      if (match) {
        e.preventDefault();
        setActive(match.key);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const sidebarContent = (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
      <div className="h-12 px-4 border-b border-sidebar-border flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Mark size={18} />
          <span className="text-[17px] font-semibold tracking-[-0.03em] leading-none">
            Portfolio
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="md:hidden inline-flex items-center justify-center size-7 border border-rule"
          aria-label="Close navigation"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        <div className="signal-label px-2.5 py-2">CONTENT SECTIONS</div>
        <nav aria-label="Dashboard Sections" className="space-y-px">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = active === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActive(tab.key);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 h-8 px-2.5 text-[13.5px] transition-colors cursor-pointer ${
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <Icon
                  className={`size-4 shrink-0 ${
                    isActive
                      ? "text-sidebar-primary-foreground"
                      : "text-muted-foreground"
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{tab.label}</span>
                <kbd
                  className={`data ml-auto text-[11px] pointer-coarse:hidden ${
                    isActive ? "opacity-80" : "opacity-50"
                  }`}
                >
                  {tab.shortcut.toUpperCase()}
                </kbd>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-sidebar-border p-2 space-y-1">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between h-8 px-2.5 text-[13px] text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
        >
          <span>View live site</span>
          <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden="true" />
        </a>
        <SignOutButton>
          <button
            type="button"
            className="w-full flex items-center justify-between h-8 px-2.5 text-[13px] text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors cursor-pointer"
          >
            <span>Sign out</span>
            <LogOut className="size-3.5" aria-hidden="true" />
          </button>
        </SignOutButton>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop 240px Sidebar */}
      <aside className="hidden md:block w-60 shrink-0 border-r border-rule">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Sheet */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-black/60 flex"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-60 h-full border-r border-rule bg-sidebar"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Work Field */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* 48px Top Strip */}
        <header className="@container/top h-12 border-b border-rule px-3 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden inline-flex items-center justify-center size-8 border border-rule text-foreground"
              aria-label="Open navigation"
            >
              <Menu className="size-4" />
            </button>
            <span className="signal-label">WORKSPACE</span>
            <span className="data text-[11px] text-faint">/</span>
            <span className="text-[13.5px] font-medium truncate">
              Portfolio CMS
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </header>

        {/* Edge-to-edge @container/main work field */}
        <main className="@container/main flex-1 pb-16">
          <div className="pt-6 @3xl/main:pt-8 pb-6 border-b border-rule px-3 @3xl/main:px-6">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <div className="flex min-w-0 items-end gap-4">
                <h1 className="min-w-0 truncate text-[36px] leading-[0.95] font-semibold tracking-[-0.04em] @md/main:text-[44px] @3xl/main:text-[64px]">
                  {activeTab.label}
                </h1>
                <span className="inverted data mb-1.5 inline-flex h-6 items-center px-2 text-[12px] font-medium">
                  CMS
                </span>
              </div>
              <div className="data text-[11px] leading-5 tracking-[0.14em] text-muted-foreground uppercase @3xl/main:text-right">
                <div>SECTION {String(TABS.indexOf(activeTab) + 1).padStart(2, "0")} /{" "}
                  {String(TABS.length).padStart(2, "0")}</div>
                <div>LIVE CONVEX SYNC</div>
              </div>
            </div>
          </div>

          <div className="px-3 @3xl/main:px-6">
            <ActiveComponent />
          </div>
        </main>
      </div>
    </div>
  );
}
