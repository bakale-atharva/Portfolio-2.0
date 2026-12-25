"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bot,
  Box,
  Copy,
  FileText,
  FolderKanban,
  Layers,
  ListOrdered,
  Mail,
  Moon,
  Search,
  Sun,
  Terminal,
  User,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Project } from "@/lib/content";
import { projectPath } from "@/lib/project";
import type { HomeSection, SectionId } from "@/lib/sections";
import { applyTheme } from "@/lib/theme";
import { enterWorld, exitWorld, useWorld } from "@/lib/world/store";
import { openTwinDrawer } from "@/lib/openTwin";

interface CommandItem {
  id: string;
  group: "NAVIGATION" | "PROJECTS" | "ACTIONS";
  label: string;
  hint?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

const SECTION_ICONS: Record<SectionId, LucideIcon> = {
  services: Wrench,
  work: FolderKanban,
  "how-i-work": ListOrdered,
  about: User,
  skills: Layers,
  contact: Mail,
};

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: Project[];
  sections: HomeSection[];
  email: string;
  /** Empty when there is no PDF. */
  resumeUrl: string;
}

const LIST_ID = "command-list";
const optionId = (index: number) => `command-${index}`;

export function CommandPalette({
  open,
  onOpenChange,
  projects,
  sections,
  email,
  resumeUrl,
}: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const inWorld = useWorld((state) => state.mode === "world");
  const hasWorld = useWorld(
    (state) => state.support === "live" || state.support === "still",
  );

  const items = useMemo<CommandItem[]>(() => {
    const navItems: CommandItem[] = sections.map(({ id, name, step }) => {
      const Icon = SECTION_ICONS[id];
      return {
        id: `nav-${id}`,
        group: "NAVIGATION",
        label: `Go to ${name}`,
        hint: step,
        icon: <Icon className="size-4" />,
        onSelect: () => {
          onOpenChange(false);
          const section = document.getElementById(id);
          if (!section) return;
          section.scrollIntoView({ behavior: "smooth" });
          // Tab then carries on from the section, not from the top.
          section.tabIndex = -1;
          section.style.outline = "none";
          section.focus({ preventScroll: true });
        },
      };
    });

    const projectItems: CommandItem[] = projects.map((project, idx) => ({
      id: `prj-${project.slug}`,
      group: "PROJECTS",
      label: project.title,
      hint: `PRJ-${String(idx + 1).padStart(2, "0")}`,
      icon: <ArrowRight className="size-4" />,
      onSelect: () => {
        onOpenChange(false);
        router.push(projectPath(project.slug));
      },
    }));

    const worldItem: CommandItem = {
      id: "act-world",
      group: "ACTIONS",
      label: inWorld ? "Exit world" : "Enter world",
      hint: "3D",
      icon: <Box className="size-4" />,
      onSelect: () => {
        onOpenChange(false);
        if (inWorld) exitWorld();
        else enterWorld();
      },
    };

    const actionItems: CommandItem[] = [
      ...(hasWorld ? [worldItem] : []),
      {
        id: "act-ai-twin",
        group: "ACTIONS",
        label: "Ask Atharva's AI Twin",
        hint: "AI",
        icon: <Bot className="size-4" />,
        onSelect: () => {
          onOpenChange(false);
          openTwinDrawer();
        },
      },
      {
        id: "act-copy-email",
        group: "ACTIONS",
        label: copied ? "Copied email to clipboard" : `Copy email (${email})`,
        hint: "C",
        icon: <Copy className="size-4" />,
        onSelect: async () => {
          try {
            await navigator.clipboard.writeText(email);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            // ignore
          }
        },
      },
      {
        id: "act-resume",
        group: "ACTIONS",
        label: "Open résumé",
        hint: "CV",
        icon: <FileText className="size-4" />,
        onSelect: () => {
          onOpenChange(false);
          router.push("/resume");
        },
      },
      ...(resumeUrl
        ? [
            {
              id: "act-resume-pdf",
              group: "ACTIONS" as const,
              label: "Open résumé (PDF)",
              hint: "PDF",
              icon: <FileText className="size-4" />,
              onSelect: () => {
                window.open(resumeUrl, "_blank", "noopener,noreferrer");
                onOpenChange(false);
              },
            },
          ]
        : []),
      {
        id: "act-theme-dark",
        group: "ACTIONS",
        label: "Switch theme to Dark",
        hint: "DARK",
        icon: <Moon className="size-4" />,
        onSelect: () => {
          applyTheme("dark");
          onOpenChange(false);
        },
      },
      {
        id: "act-theme-light",
        group: "ACTIONS",
        label: "Switch theme to Light",
        hint: "LIGHT",
        icon: <Sun className="size-4" />,
        onSelect: () => {
          applyTheme("light");
          onOpenChange(false);
        },
      },
      {
        id: "act-dashboard",
        group: "ACTIONS",
        label: "Open CMS Dashboard",
        hint: "/DASHBOARD",
        icon: <Terminal className="size-4" />,
        onSelect: () => {
          window.location.href = "/dashboard";
        },
      },
    ];

    // Page sections are out of reach behind the world.
    return [...(inWorld ? [] : navItems), ...projectItems, ...actionItems];
  }, [projects, sections, email, resumeUrl, copied, onOpenChange, inWorld, hasWorld, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.hint && item.hint.toLowerCase().includes(q)),
    );
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    returnFocusRef.current = document.activeElement as HTMLElement | null;
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document
      .getElementById(optionId(selectedIndex))
      ?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [open, selectedIndex]);

  const closePalette = useCallback(() => {
    setQuery("");
    setSelectedIndex(0);
    onOpenChange(false);
    returnFocusRef.current?.focus({ preventScroll: true });
  }, [onOpenChange]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) closePalette();
        else onOpenChange(true);
        return;
      }

      if (!open) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        const isInput =
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          (e.target as HTMLElement | null)?.isContentEditable;
        if (!isInput && e.key === "/") {
          e.preventDefault();
          onOpenChange(true);
        }
        return;
      }

      // The input is the only stop. Arrow keys move through the list.
      if (e.key === "Tab") {
        e.preventDefault();
      } else if (e.key === "Escape") {
        e.preventDefault();
        closePalette();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0 ? 0 : (prev + 1) % filtered.length,
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0
            ? 0
            : (prev - 1 + filtered.length) % filtered.length,
        );
      } else if (e.key === "Enter") {
        e.preventDefault();
        const item = filtered[selectedIndex];
        if (item) item.onSelect();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange, closePalette, filtered, selectedIndex]);

  if (!open) return null;

  const groups = (["NAVIGATION", "PROJECTS", "ACTIONS"] as const)
    .map((group) => ({
      group,
      entries: filtered
        .map((item, flatIdx) => ({ item, flatIdx }))
        .filter(({ item }) => item.group === group),
    }))
    .filter((g) => g.entries.length > 0);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/60 px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={closePalette}
    >
      <div
        className="w-full max-w-[640px] border border-rule bg-popover text-popover-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-border px-4 h-12">
          <Search className="size-4 text-muted-foreground shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Search commands and projects"
            aria-expanded={filtered.length > 0}
            aria-controls={LIST_ID}
            aria-autocomplete="list"
            aria-activedescendant={
              filtered.length > 0 ? optionId(selectedIndex) : undefined
            }
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a command or search projects…"
            className="w-full bg-transparent text-[16px] sm:text-[15px] h-full text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <kbd className="data text-[11px] text-muted-foreground pointer-coarse:hidden">
            ESC
          </kbd>
        </div>

        <div>
          {filtered.length === 0 ? (
            <p
              role="status"
              className="px-4 py-6 text-[13px] text-muted-foreground"
            >
              No matches for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <div
              id={LIST_ID}
              role="listbox"
              aria-label="Commands"
              className="max-h-[60vh] overflow-y-auto py-2"
            >
              {groups.map(({ group, entries }) => (
                <div
                  key={group}
                  role="group"
                  aria-label={group.toLowerCase()}
                  className="py-1.5"
                >
                  <div className="signal-label px-4 py-2" aria-hidden="true">
                    {group}
                  </div>
                  {entries.map(({ item, flatIdx }) => {
                    const active = flatIdx === selectedIndex;
                    return (
                      <div
                        key={item.id}
                        id={optionId(flatIdx)}
                        role="option"
                        // Keeps the typing cursor in the search box.
                        onMouseDown={(e) => e.preventDefault()}
                        aria-selected={active}
                        onMouseEnter={() => setSelectedIndex(flatIdx)}
                        onClick={item.onSelect}
                        className={`tap w-full flex items-center gap-3 px-4 h-9 text-left text-[13.5px] transition-colors cursor-pointer ${
                          active
                            ? "inverted"
                            : "text-foreground hover:bg-tile"
                        }`}
                      >
                        <span
                          className={
                            active ? "text-background" : "text-muted-foreground"
                          }
                        >
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                        {item.hint && (
                          <kbd
                            aria-hidden="true"
                            className={`data ml-auto text-[11px] pointer-coarse:hidden ${
                              active ? "text-background/80" : "text-muted-foreground"
                            }`}
                          >
                            {item.hint}
                          </kbd>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
