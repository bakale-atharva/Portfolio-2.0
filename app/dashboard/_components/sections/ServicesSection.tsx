"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { revalidatePortfolio } from "@/app/actions";
import {
  Button,
  Field,
  ListRowControls,
  Rows,
  SaveStatus,
  SectionCard,
  TextArea,
  TextInput,
  type SaveState,
} from "../ui";

type Draft = {
  id: string;
  title: string;
  description: string;
  deliverables: string[];
  ctaText: string;
  videoUrl: string;
  problem: string;
  projectSlugs: string[];
  questions: { question: string; answer: string }[];
};

function toDraft(row: Doc<"services">): Draft {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    deliverables: row.deliverables,
    ctaText: row.ctaText,
    videoUrl: row.videoUrl ?? "",
    problem: row.problem ?? "",
    projectSlugs: row.projectSlugs ?? [],
    questions: row.questions ?? [],
  };
}

export function ServicesSection() {
  const rows = useQuery(api.admin.listServicesAdmin);
  const projects = useQuery(api.admin.listProjectsAdmin);
  const createService = useMutation(api.portfolio.createService);
  const reorderServices = useMutation(api.portfolio.reorderServices);

  if (!rows || !projects) {
    return (
      <SectionCard title="Services">
        <p className="text-sm text-muted">Loading…</p>
      </SectionCard>
    );
  }

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (!rows || target < 0 || target >= rows.length) return;
    const orderedIds = rows.map((r) => r._id);
    [orderedIds[index], orderedIds[target]] = [orderedIds[target], orderedIds[index]];
    await reorderServices({ orderedIds });
    await revalidatePortfolio();
  }

  return (
    <SectionCard title="Services" description="Service offering cards.">
      <div className="space-y-4">
        {rows.map((row, i) => (
          <ServiceRow
            key={row._id}
            row={row}
            projects={projects}
            canMoveUp={i > 0}
            canMoveDown={i < rows.length - 1}
            onMoveUp={() => move(i, -1)}
            onMoveDown={() => move(i, 1)}
          />
        ))}
      </div>
      <Button
        type="button"
        onClick={() =>
          createService({
            id: String(rows.length + 1).padStart(2, "0"),
            title: "New Service",
            description: "",
            deliverables: [],
            ctaText: "",
          })
        }
      >
        Add service
      </Button>
    </SectionCard>
  );
}

function ServiceRow({
  row,
  projects,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
}: {
  row: Doc<"services">;
  projects: Doc<"projects">[];
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(row));
  const [state, setState] = useState<SaveState>("idle");
  const updateService = useMutation(api.portfolio.updateService);
  const removeService = useMutation(api.portfolio.removeService);

  function patch(fields: Partial<Draft>) {
    setDraft({ ...draft, ...fields });
    setState("idle");
  }

  async function save() {
    setState("saving");
    try {
      const deliverables = draft.deliverables
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      const questions = draft.questions
        .map(({ question, answer }) => ({
          question: question.trim(),
          answer: answer.trim(),
        }))
        .filter(({ question, answer }) => question && answer);
      await updateService({
        docId: row._id,
        ...draft,
        videoUrl: draft.videoUrl.trim() || undefined,
        problem: draft.problem.trim(),
        deliverables,
        questions,
      });
      await revalidatePortfolio();
      setState("saved");
    } catch (error) {
      console.error(error);
      setState("error");
    }
  }

  function toggleProject(slug: string, chosen: boolean) {
    patch({
      projectSlugs: chosen
        ? [...draft.projectSlugs, slug]
        : draft.projectSlugs.filter((other) => other !== slug),
    });
  }

  async function remove() {
    await removeService({ docId: row._id });
    await revalidatePortfolio();
  }

  return (
    <div className="flex items-start gap-2 border border-hairline rounded-md p-3">
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <div className="flex gap-2 items-end">
          <Field label="ID">
            <TextInput
              placeholder="01"
              value={draft.id}
              className="w-20"
              onChange={(e) => patch({ id: e.target.value })}
            />
          </Field>
          <div className="flex-1 min-w-0">
            <Field label="Title">
              <TextInput
                placeholder="Title"
                value={draft.title}
                onChange={(e) => patch({ title: e.target.value })}
              />
            </Field>
          </div>
        </div>
        <TextArea
          placeholder="Description"
          value={draft.description}
          onChange={(e) => patch({ description: e.target.value })}
        />
        <TextArea
          placeholder="Deliverables, one per line"
          value={draft.deliverables.join("\n")}
          onChange={(e) => patch({ deliverables: e.target.value.split("\n") })}
        />
        <TextInput
          placeholder="CTA text"
          value={draft.ctaText}
          onChange={(e) => patch({ ctaText: e.target.value })}
        />
        <Field label="Sample video (YouTube link)">
          <TextInput
            placeholder="https://www.youtube.com/watch?v=..."
            value={draft.videoUrl}
            onChange={(e) => patch({ videoUrl: e.target.value })}
          />
        </Field>
        <Field label="The client's problem, in their words">
          <TextArea
            value={draft.problem}
            onChange={(e) => patch({ problem: e.target.value })}
          />
        </Field>
        <fieldset>
          <legend className="signal-label mb-1">Projects that prove it</legend>
          <div className="grid gap-x-4 sm:grid-cols-2">
            {projects.map((project) => (
              <label
                key={project._id}
                className="flex min-h-11 sm:min-h-8 items-center gap-2.5 text-[14px] cursor-pointer"
              >
                <input
                  type="checkbox"
                  className="size-4 shrink-0 accent-foreground"
                  checked={draft.projectSlugs.includes(project.slug)}
                  onChange={(e) => toggleProject(project.slug, e.target.checked)}
                />
                <span className="min-w-0 break-words">
                  {project.title}
                  {!project.published && (
                    <span className="text-muted-foreground"> (unpublished)</span>
                  )}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Rows
          name="question"
          items={draft.questions}
          onChange={(questions) => patch({ questions })}
          render={(item, change) => (
            <>
              <Field label="Question">
                <TextInput
                  value={item.question}
                  onChange={(e) => change({ question: e.target.value })}
                />
              </Field>
              <Field label="Answer">
                <TextArea
                  value={item.answer}
                  onChange={(e) => change({ answer: e.target.value })}
                />
              </Field>
            </>
          )}
        />
        <Button
          type="button"
          className="self-start h-11 sm:h-8"
          onClick={() =>
            patch({
              questions: [...draft.questions, { question: "", answer: "" }],
            })
          }
        >
          Add question
        </Button>
        <div className="flex items-center gap-3">
          <Button type="button" onClick={save}>
            Save
          </Button>
          <SaveStatus state={state} />
        </div>
      </div>
      <ListRowControls
        canMoveUp={canMoveUp}
        canMoveDown={canMoveDown}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        onRemove={remove}
      />
    </div>
  );
}
