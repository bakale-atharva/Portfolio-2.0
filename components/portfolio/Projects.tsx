"use client";

import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { Project, ProjectCategory } from "@/lib/content";
import { SignalBand, StageGauge } from "@/components/datamatics/Marks";
import { Container } from "@/components/portfolio/Container";
import { SectionHeader } from "@/components/portfolio/SectionHeader";
import { ProjectCard } from "@/components/portfolio/ProjectCard";

interface ProjectsProps {
  projects: Project[];
  categories?: ProjectCategory[];
}

const INITIAL_PLATES = 4;
const INITIAL_INDEX = 10;
const STEP_SIZE = 6;

const PRESET_CATEGORIES = ["Featured", "Convex", "Clerk", "Tailwind"];

export function Projects({ projects, categories }: ProjectsProps) {
  const hasFeatured = useMemo(
    () =>
      projects.some((p) =>
        (p.categories ?? []).some((c) => c.toLowerCase() === "featured"),
      ),
    [projects],
  );

  const categoryOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    const add = (cat: string) => {
      const trimmed = cat.trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(trimmed);
      }
    };

    const configured = (categories ?? []).map((c) => c.name).filter((n) => n.trim().length > 0);
    if (configured.length > 0) {
      for (const name of configured) add(name);
    } else {
      for (const preset of PRESET_CATEGORIES) add(preset);
    }
    for (const p of projects) {
      for (const c of p.categories ?? []) add(c);
    }
    add("All");
    return list;
  }, [projects, categories]);

  const [view, setView] = useState<"plates" | "index">("index");
  const [categoryFilter, setCategoryFilter] = useState<string>(() =>
    hasFeatured ? "Featured" : "All",
  );
  const [extraCount, setExtraCount] = useState(0);

  const initialLimit = view === "plates" ? INITIAL_PLATES : INITIAL_INDEX;

  const filteredProjects = useMemo(() => {
    if (categoryFilter === "All") return projects;
    const needle = categoryFilter.toLowerCase();
    return projects.filter((p) =>
      (p.categories ?? []).some((c) => c.toLowerCase() === needle),
    );
  }, [projects, categoryFilter]);

  const visibleLimit = initialLimit + extraCount;
  const visibleProjects = filteredProjects.slice(0, visibleLimit);
  const remainingCount = Math.max(0, filteredProjects.length - visibleProjects.length);
  const isExpanded = visibleProjects.length > initialLimit;

  const signalSeries = useMemo(() => {
    const byYear = new Map<string, { count: number; techs: number }>();
    for (const p of projects) {
      const current = byYear.get(p.year) ?? { count: 0, techs: 0 };
      current.count += 1;
      current.techs += p.technologies.length;
      byYear.set(p.year, current);
    }
    return Array.from(byYear.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([year, stats]) => ({
        label: year,
        primary: stats.count,
        secondary: Math.ceil(stats.techs / 4),
      }));
  }, [projects]);

  const years = signalSeries.map((s) => s.label);
  const yearRange =
    years.length > 1
      ? `${years[0]}–${years[years.length - 1]}`
      : years[0] ?? "PRESENT";

  return (
    <section
      id="work"
      className="py-16 sm:py-24 border-b border-rule bg-background"
    >
      <Container>
        <SectionHeader
          label="// 01 SELECTED WORK"
          title="Projects"
          blurb="Selected production applications, design systems, and creative technology builds."
          meta={
            <>
              <div>{String(projects.length).padStart(2, "0")} PROJECTS</div>
              <div>{yearRange}</div>
            </>
          }
          className="mb-6"
        />

        {signalSeries.length > 0 && (
          <SignalBand
            items={signalSeries}
            ariaLabel={`${projects.length} shipped projects across ${yearRange}`}
            className="mb-8"
          />
        )}

        {/* Controls row: platform filter + segmented view toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-3 mb-8">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter projects by category"
          >
            {categoryOptions.map((category) => {
              const active = categoryFilter === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(category);
                    setExtraCount(0);
                  }}
                  className={`data h-7 px-2.5 text-[11px] uppercase border transition-colors cursor-pointer ${
                    active
                      ? "inverted border-foreground"
                      : "border-rule text-muted-foreground hover:border-foreground hover:text-foreground"
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div
            role="radiogroup"
            aria-label="Project layout"
            className="flex border border-rule"
          >
            {(["index", "plates"] as const).map((mode) => {
              const active = view === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setView(mode);
                    setExtraCount(0);
                  }}
                  className={`data h-8 px-3 text-[11px] uppercase transition-colors cursor-pointer ${
                    active
                      ? "inverted"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>

        {view === "plates" ? (
          <div className="space-y-8">
            {visibleProjects.map((project, index) => (
              <ProjectCard
                key={project.slug}
                project={project}
                index={index}
              />
            ))}
          </div>
        ) : (
          <div className="border-t border-rule">
            <div className="data hidden md:grid grid-cols-[84px_64px_minmax(0,1fr)_180px_72px_96px] gap-4 h-9 items-center border-b border-rule px-3 text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
              <span>ID</span>
              <span>STATE</span>
              <span>PROJECT</span>
              <span>ROLE</span>
              <span>YEAR</span>
              <span className="text-right">LINK</span>
            </div>

            <div className="flex flex-col">
              {visibleProjects.map((project, index) => {
                const id = `PRJ-${String(index + 1).padStart(2, "0")}`;
                return (
                  <a
                    key={project.slug}
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-row="true"
                    className="group relative grid grid-cols-[72px_minmax(0,1fr)_auto] md:grid-cols-[84px_64px_minmax(0,1fr)_180px_72px_96px] gap-3 md:gap-4 h-11 md:h-10 items-center border-b border-border px-3 hover:bg-tile focus-visible:bg-foreground focus-visible:text-background focus-visible:outline-none transition-colors"
                  >
                    <span className="data text-[12px] text-muted-foreground group-focus-visible:text-background">
                      {id}
                    </span>
                    <span className="hidden md:inline-flex items-center">
                      <StageGauge type="completed" label="Shipped" />
                    </span>
                    <span className="text-[14px] font-medium truncate">
                      {project.title}
                    </span>
                    <span className="hidden md:block data text-[11px] text-muted-foreground group-focus-visible:text-background truncate uppercase">
                      {project.role}
                    </span>
                    <span className="hidden md:block data text-[12px] text-muted-foreground group-focus-visible:text-background">
                      {project.year}
                    </span>
                    <span className="data text-[11px] text-muted-foreground group-focus-visible:text-background inline-flex items-center justify-end gap-1 uppercase">
                      <span>OPEN</span>
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {filteredProjects.length > initialLimit && (
          <div className="mt-8 pt-4 border-t border-rule flex flex-wrap items-center justify-between gap-4">
            <span className="data text-[11px] text-muted-foreground uppercase">
              SHOWING {String(visibleProjects.length).padStart(2, "0")} /{" "}
              {String(filteredProjects.length).padStart(2, "0")}
            </span>

            <div className="flex items-center gap-2">
              {remainingCount > 0 && (
                <button
                  type="button"
                  onClick={() => setExtraCount((c) => c + STEP_SIZE)}
                  className="inline-flex items-center h-8 px-3 border border-rule text-[12px] text-foreground hover:border-foreground transition-colors cursor-pointer"
                >
                  Show {Math.min(STEP_SIZE, remainingCount)} more
                </button>
              )}

              {remainingCount > STEP_SIZE && (
                <button
                  type="button"
                  onClick={() => setExtraCount(filteredProjects.length)}
                  className="inline-flex items-center h-8 px-3 border border-rule text-[12px] text-muted-foreground hover:border-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Show all ({filteredProjects.length})
                </button>
              )}

              {isExpanded && (
                <button
                  type="button"
                  onClick={() => setExtraCount(0)}
                  className="inline-flex items-center h-8 px-3 border border-rule text-[12px] text-muted-foreground hover:border-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Collapse
                </button>
              )}
            </div>
          </div>
        )}
      </Container>
    </section>
  );
}
