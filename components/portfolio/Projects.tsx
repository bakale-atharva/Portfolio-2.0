"use client";

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Code, ExternalLink, type LucideIcon } from "lucide-react";
import type { Project, ProjectCategory } from "@/lib/content";
import { SignalBand, StageGauge } from "@/components/datamatics/Marks";
import { Container } from "@/components/portfolio/Container";
import { SectionHeader } from "@/components/portfolio/SectionHeader";
import { ProjectCard } from "@/components/portfolio/ProjectCard";
import {
  arriveAtList,
  leaveList,
  recallView,
  rememberView,
} from "@/lib/projectList";
import { outsideUrl, projectPath } from "@/lib/project";

interface ProjectsProps {
  projects: Project[];
  categories?: ProjectCategory[];
  step: string;
}

const INITIAL_PLATES = 4;
const INITIAL_INDEX = 10;
const STEP_SIZE = 6;

const ROW_COLUMNS =
  "grid-cols-[52px_minmax(0,1fr)_auto] gap-3 md:grid-cols-[84px_64px_minmax(0,1fr)_180px_72px_96px] md:gap-4";

const PRESET_CATEGORIES = ["Featured", "Convex", "Clerk", "Tailwind"];

export function Projects({ projects, categories, step }: ProjectsProps) {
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

  // Only set when coming back from a project's page.
  const [view, setView] = useState(() => recallView()?.view ?? "index");
  const [categoryFilter, setCategoryFilter] = useState<string>(() => {
    const recalled = recallView()?.category;
    if (recalled && categoryOptions.includes(recalled)) return recalled;
    return hasFeatured ? "Featured" : "All";
  });
  const [extraCount, setExtraCount] = useState(
    () => recallView()?.extraCount ?? 0,
  );

  useEffect(() => {
    rememberView({ view, category: categoryFilter, extraCount });
  }, [view, categoryFilter, extraCount]);

  useLayoutEffect(() => {
    const scrollY = arriveAtList();
    if (scrollY !== null) window.scrollTo({ top: scrollY, behavior: "instant" });
  }, []);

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
      onClickCapture={(event) => {
        const link = (event.target as Element).closest("a");
        if (link && !link.target) {
          leaveList(window.location.pathname, window.scrollY);
        }
      }}
      className="py-16 sm:py-24 border-b border-rule bg-background"
    >
      <Container>
        <SectionHeader
          label="SELECTED WORK"
          step={step}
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
                  aria-pressed={active}
                  onClick={() => {
                    setCategoryFilter(category);
                    setExtraCount(0);
                  }}
                  className={`tap data h-7 px-2.5 text-[11px] uppercase border transition-colors cursor-pointer ${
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
            role="group"
            aria-label="Project layout"
            className="flex border border-rule"
          >
            {(["index", "plates"] as const).map((mode) => {
              const active = view === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setView(mode);
                    setExtraCount(0);
                  }}
                  className={`tap data h-8 px-3 text-[11px] uppercase transition-colors cursor-pointer ${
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
            <div className={`data hidden md:grid ${ROW_COLUMNS} h-9 items-center border-b border-rule pl-3 text-[11px] tracking-[0.14em] text-muted-foreground uppercase`}>
              <span>ID</span>
              <span>STATE</span>
              <span>PROJECT</span>
              <span>ROLE</span>
              <span>YEAR</span>
              <span className="pr-3 text-right">LINKS</span>
            </div>

            <div className="flex flex-col">
              {visibleProjects.map((project, index) => {
                const id = `PRJ-${String(index + 1).padStart(2, "0")}`;
                return (
                  <div
                    key={project.slug}
                    data-row="true"
                    className={`relative grid ${ROW_COLUMNS} min-h-11 items-center border-b border-border pl-3 hover:bg-tile focus-within:bg-tile transition-colors`}
                  >
                    <span className="data text-[12px] text-muted-foreground">
                      {id}
                    </span>
                    <span className="hidden md:inline-flex items-center">
                      <StageGauge type="completed" label="Shipped" />
                    </span>
                    {/* The link covers the row. The buttons sit above it. */}
                    <Link
                      href={projectPath(project.slug)}
                      className="truncate text-[14px] font-medium outline-none after:absolute after:inset-0 focus-visible:after:border focus-visible:after:border-foreground"
                    >
                      {project.title}
                    </Link>
                    <span className="hidden md:block data text-[11px] text-muted-foreground truncate uppercase">
                      {project.role}
                    </span>
                    <span className="hidden md:block data text-[12px] text-muted-foreground">
                      {project.year}
                    </span>
                    <span className="relative flex justify-end">
                      <RowLink
                        href={outsideUrl(project.liveUrl)}
                        name={`${project.title} live site`}
                        icon={ExternalLink}
                      />
                      <RowLink
                        href={outsideUrl(project.githubUrl)}
                        name={`${project.title} source code`}
                        icon={Code}
                      />
                    </span>
                  </div>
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
                  className="tap inline-flex items-center h-8 px-3 border border-rule text-[12px] text-foreground hover:border-foreground transition-colors cursor-pointer"
                >
                  Show {Math.min(STEP_SIZE, remainingCount)} more
                </button>
              )}

              {remainingCount > STEP_SIZE && (
                <button
                  type="button"
                  onClick={() => setExtraCount(filteredProjects.length)}
                  className="tap inline-flex items-center h-8 px-3 border border-rule text-[12px] text-muted-foreground hover:border-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Show all ({filteredProjects.length})
                </button>
              )}

              {isExpanded && (
                <button
                  type="button"
                  onClick={() => setExtraCount(0)}
                  className="tap inline-flex items-center h-8 px-3 border border-rule text-[12px] text-muted-foreground hover:border-foreground hover:text-foreground transition-colors cursor-pointer"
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

/** Opens in a new tab. Takes no space when the project has no such link. */
function RowLink({
  href,
  name,
  icon: Icon,
}: {
  href: string | null;
  name: string;
  icon: LucideIcon;
}) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${name}, opens in a new tab`}
      title={name}
      className="inline-flex size-11 items-center justify-center text-muted-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
    >
      <Icon className="size-4" aria-hidden="true" />
    </a>
  );
}
