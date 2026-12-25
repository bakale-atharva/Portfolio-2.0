"use client";

import { useId, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ExternalLink } from "lucide-react";
import { revalidatePortfolio } from "@/app/actions";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { useFileUpload } from "../useFileUpload";
import {
  Button,
  Field,
  SaveStatus,
  SectionCard,
  TextArea,
  TextInput,
  UploadButton,
  type SaveState,
} from "../ui";

type Draft = Pick<
  Doc<"caseStudies">,
  | "problem"
  | "audience"
  | "role"
  | "constraints"
  | "diagram"
  | "decisions"
  | "screenshots"
  | "outcome"
  | "nextSteps"
>;

const EMPTY: Draft = {
  problem: "",
  audience: "",
  role: "",
  constraints: [],
  diagram: { caption: "", nodes: [], links: [] },
  decisions: [],
  screenshots: [],
  outcome: "",
  nextSteps: "",
};

const BUTTON = "h-11 sm:h-8";
const SELECT =
  "h-11 sm:h-9 min-w-0 w-full rounded-[2px] border border-input bg-popover px-2.5 text-[16px] sm:text-[14px] text-foreground focus-visible:border-ring focus-visible:outline-none";

function toDraft(doc: Doc<"caseStudies"> | undefined): Draft {
  if (!doc) return EMPTY;
  const { problem, audience, role, constraints, diagram } = doc;
  const { decisions, screenshots, outcome, nextSteps } = doc;
  return {
    problem,
    audience,
    role,
    constraints,
    diagram,
    decisions,
    screenshots,
    outcome,
    nextSteps,
  };
}

export function CaseStudiesSection() {
  const projects = useQuery(api.admin.listProjectsAdmin);
  const studies = useQuery(api.caseStudies.list);
  const [chosen, setChosen] = useState<Id<"projects"> | null>(null);
  const [dirty, setDirty] = useState(false);

  if (!projects || !studies) {
    return (
      <SectionCard title="Case studies">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </SectionCard>
    );
  }

  const studyOf = new Map(studies.map((study) => [study.projectId, study]));
  const project = projects.find(({ _id }) => _id === chosen);

  function choose(id: Id<"projects">) {
    if (id === chosen) return;
    if (dirty && !window.confirm("Leave without saving your changes?")) return;
    setDirty(false);
    setChosen(id);
  }

  return (
    <>
      <SectionCard
        title="Case studies"
        description="A project without a published case study keeps its short page. Drafts are visible only to you."
      >
        <ul className="divide-y divide-border border-y border-rule">
          {projects.map(({ _id, title }) => {
            const study = studyOf.get(_id);
            return (
              <li key={_id}>
                <button
                  type="button"
                  aria-pressed={_id === chosen}
                  onClick={() => choose(_id)}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left text-[14px] transition-colors cursor-pointer ${
                    _id === chosen ? "inverted" : "hover:bg-tile"
                  }`}
                >
                  <span className="min-w-0 truncate">{title}</span>
                  <span className="shrink-0 text-[13px] opacity-70">
                    {!study ? "None yet" : study.published ? "Published" : "Draft"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </SectionCard>
      {project && (
        <CaseStudyEditor
          key={project._id}
          project={project}
          study={studyOf.get(project._id)}
          dirty={dirty}
          setDirty={setDirty}
        />
      )}
    </>
  );
}

function CaseStudyEditor({
  project,
  study,
  dirty,
  setDirty,
}: {
  project: Doc<"projects">;
  study: Doc<"caseStudies"> | undefined;
  dirty: boolean;
  setDirty: (dirty: boolean) => void;
}) {
  const [draft, setDraft] = useState(() => toDraft(study));
  const [state, setState] = useState<SaveState>("idle");
  const [uploading, setUploading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const saveStudy = useMutation(api.caseStudies.save);
  const setPublished = useMutation(api.caseStudies.setPublished);
  const uploadFile = useFileUpload();
  const uploads = draft.screenshots.flatMap(({ storageId }) =>
    storageId ? [storageId] : [],
  );
  const urls = useQuery(
    api.files.getUrls,
    uploads.length ? { storageIds: uploads } : "skip",
  );

  function patch(fields: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...fields }));
    setDirty(true);
    setState("idle");
  }
  function patchDiagram(fields: Partial<Draft["diagram"]>) {
    patch({ diagram: { ...draft.diagram, ...fields } });
  }

  async function attempt(run: () => Promise<unknown>) {
    setState("saving");
    setProblem(null);
    try {
      await run();
      await revalidatePortfolio();
      setState("saved");
    } catch (error) {
      console.error(error);
      if (error instanceof ConvexError) setProblem(String(error.data));
      setState("error");
    }
  }

  const save = () =>
    attempt(async () => {
      await saveStudy({
        projectId: project._id,
        ...draft,
        constraints: draft.constraints
          .map((line) => line.trim())
          .filter((line) => line),
      });
      setDirty(false);
    });

  async function addScreenshot(file: File) {
    setUploading(true);
    setProblem(null);
    try {
      const storageId = await uploadFile(file);
      setDraft((current) => ({
        ...current,
        screenshots: [
          ...current.screenshots,
          { image: "", alt: "", caption: "", storageId },
        ],
      }));
      setDirty(true);
      setState("idle");
    } catch (error) {
      console.error(error);
      setProblem("The picture could not be uploaded. Try again.");
    } finally {
      setUploading(false);
    }
  }

  const { diagram } = draft;
  const published = study?.published ?? false;
  const missingAlt = draft.screenshots.some(({ alt }) => !alt.trim());

  return (
    <>
      <SectionCard
        title={project.title}
        description="Only finished parts appear on the page. An empty one leaves no gap. Leave a blank line to start a new paragraph."
      >
        <Field label="Problem">
          <TextArea
            rows={5}
            value={draft.problem}
            onChange={(e) => patch({ problem: e.target.value })}
          />
        </Field>
        <Field label="Who it's for">
          <TextArea
            rows={2}
            value={draft.audience}
            onChange={(e) => patch({ audience: e.target.value })}
          />
        </Field>
        <Field label="Your role">
          <TextArea
            rows={3}
            value={draft.role}
            onChange={(e) => patch({ role: e.target.value })}
          />
        </Field>
        <Field label="Constraints, one per line">
          <TextArea
            rows={4}
            value={draft.constraints.join("\n")}
            onChange={(e) => patch({ constraints: e.target.value.split("\n") })}
          />
        </Field>
        <Field label="Outcome">
          <TextArea
            rows={4}
            value={draft.outcome}
            onChange={(e) => patch({ outcome: e.target.value })}
          />
        </Field>
        <Field label="What you'd change">
          <TextArea
            rows={4}
            value={draft.nextSteps}
            onChange={(e) => patch({ nextSteps: e.target.value })}
          />
        </Field>
      </SectionCard>

      <SectionCard
        title="Decisions"
        description="Two or three, in the order readers should meet them."
      >
        <Rows
          name="decision"
          items={draft.decisions}
          onChange={(decisions) => patch({ decisions })}
          render={(decision, change) => (
            <>
              <Field label="Decision">
                <TextInput
                  value={decision.title}
                  onChange={(e) => change({ title: e.target.value })}
                />
              </Field>
              <Field label="What you chose, and why">
                <TextArea
                  rows={3}
                  value={decision.choice}
                  onChange={(e) => change({ choice: e.target.value })}
                />
              </Field>
              <Field label="What you gave up">
                <TextArea
                  rows={3}
                  value={decision.tradeoff}
                  onChange={(e) => change({ tradeoff: e.target.value })}
                />
              </Field>
            </>
          )}
        />
        <Button
          type="button"
          className={BUTTON}
          onClick={() =>
            patch({
              decisions: [
                ...draft.decisions,
                { title: "", choice: "", tradeoff: "" },
              ],
            })
          }
        >
          Add decision
        </Button>
      </SectionCard>

      <SectionCard
        title="Diagram"
        description="Boxes are placed for you, left to right, following the connections. Four or five steps across is the most that stays readable."
      >
        <Field label="What it shows, in one sentence">
          <TextInput
            value={diagram.caption}
            onChange={(e) => patchDiagram({ caption: e.target.value })}
          />
        </Field>
        <Rows
          name="box"
          items={diagram.nodes}
          onChange={(nodes) => {
            const ids = new Set(nodes.map(({ id }) => id));
            patchDiagram({
              nodes,
              links: diagram.links.filter(
                ({ from, to }) => ids.has(from) && ids.has(to),
              ),
            });
          }}
          render={(node, change) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Box">
                <TextInput
                  value={node.label}
                  onChange={(e) => change({ label: e.target.value })}
                />
              </Field>
              <Field label="What it does">
                <TextInput
                  value={node.detail}
                  onChange={(e) => change({ detail: e.target.value })}
                />
              </Field>
            </div>
          )}
        />
        <Button
          type="button"
          className={`${BUTTON} mr-2`}
          onClick={() =>
            patchDiagram({
              nodes: [
                ...diagram.nodes,
                { id: crypto.randomUUID(), label: "", detail: "" },
              ],
            })
          }
        >
          Add box
        </Button>
        <Rows
          name="connection"
          items={diagram.links}
          onChange={(links) => patchDiagram({ links })}
          render={(link, change) => (
            <div className="grid gap-3 sm:grid-cols-3">
              {(["from", "to"] as const).map((end) => (
                <Field key={end} label={end === "from" ? "From" : "To"}>
                  <select
                    value={link[end]}
                    onChange={(e) => change({ [end]: e.target.value })}
                    className={SELECT}
                  >
                    {diagram.nodes.map((node, i) => (
                      <option key={node.id} value={node.id}>
                        {node.label || `Box ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </Field>
              ))}
              <Field label="What happens">
                <TextInput
                  value={link.label}
                  onChange={(e) => change({ label: e.target.value })}
                />
              </Field>
            </div>
          )}
        />
        <Button
          type="button"
          className={BUTTON}
          disabled={diagram.nodes.length < 2}
          onClick={() =>
            patchDiagram({
              links: [
                ...diagram.links,
                {
                  from: diagram.nodes[0].id,
                  to: diagram.nodes[1].id,
                  label: "",
                },
              ],
            })
          }
        >
          Add connection
        </Button>
      </SectionCard>

      <SectionCard
        title="Screenshots"
        description="Shown at 16:10, from the top. The description is read out to people who can't see the picture."
      >
        <Rows
          name="screenshot"
          items={draft.screenshots}
          onChange={(screenshots) => patch({ screenshots })}
          render={(shot, change) => {
            const src = shot.storageId
              ? urls?.[uploads.indexOf(shot.storageId)]
              : shot.image;
            return (
              <div className="flex flex-col gap-3 sm:flex-row">
                {src && (
                  // eslint-disable-next-line @next/next/no-img-element -- a small preview of a file of unknown size
                  <img
                    src={src}
                    alt=""
                    className="h-24 w-[154px] shrink-0 border border-rule object-cover object-top"
                  />
                )}
                <div className="min-w-0 grow space-y-3">
                  <Field label="Description">
                    <TextInput
                      value={shot.alt}
                      onChange={(e) => change({ alt: e.target.value })}
                    />
                  </Field>
                  <Field label="Caption (optional)">
                    <TextInput
                      value={shot.caption}
                      onChange={(e) => change({ caption: e.target.value })}
                    />
                  </Field>
                </div>
              </div>
            );
          }}
        />
        <UploadButton accept="image/*" disabled={uploading} onFile={addScreenshot}>
          {uploading ? "Uploading…" : "Upload screenshot"}
        </UploadButton>
      </SectionCard>

      {study?.sources && study.sources.length > 0 && (
        <SectionCard
          title="Check these claims"
          description="Where each claim in the first draft came from. Visitors never see this list."
        >
          <ul className="divide-y divide-border border-y border-rule text-[14px] leading-6">
            {study.sources.map((source, i) => (
              <li key={i} className="py-2.5 wrap-break-word">
                {source.claim}
                <span className="data block text-[12px] text-muted-foreground">
                  {source.file}
                </span>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-2 border-t border-foreground bg-background py-3">
        <Button
          type="button"
          variant="primary"
          className={BUTTON}
          disabled={state === "saving"}
          onClick={save}
        >
          {published ? "Save changes" : "Save draft"}
        </Button>
        <Button
          type="button"
          className={BUTTON}
          disabled={!study || dirty || state === "saving"}
          onClick={() =>
            attempt(() =>
              setPublished({ projectId: project._id, published: !published }),
            )
          }
        >
          {published ? "Unpublish" : "Publish"}
        </Button>
        {study && (
          <a
            href={`/dashboard/preview/${encodeURIComponent(project.slug)}`}
            target="_blank"
            className="inline-flex h-11 sm:h-8 items-center gap-1.5 border border-rule px-3 text-[13px] font-medium hover:border-foreground transition-colors"
          >
            Preview
            <span className="sr-only">, opens in a new tab</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        )}
        <SaveStatus state={state} />
        <p className="w-full text-[13px] leading-5 text-muted-foreground">
          {problem ? (
            <span role="alert" className="text-destructive">
              {problem}
            </span>
          ) : dirty ? (
            published
              ? "Unsaved changes. Saving updates the live page straight away."
              : "Unsaved changes. Save before you preview or publish."
          ) : missingAlt ? (
            "A screenshot has no description yet."
          ) : !project.published ? (
            "This project is unpublished, so visitors can't open its page yet."
          ) : published ? (
            "Live on the project's page."
          ) : (
            "Not published. Only you can see it."
          )}
        </p>
      </div>
    </>
  );
}

/** A list whose rows can be edited, moved and removed. */
function Rows<T extends object>({
  name,
  items,
  onChange,
  render,
}: {
  name: string;
  items: T[];
  onChange: (items: T[]) => void;
  render: (item: T, change: (fields: Partial<T>) => void) => ReactNode;
}) {
  const id = useId();
  if (items.length === 0) return null;

  function move(from: number, to: number) {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  }

  return (
    <ol className="space-y-4">
      {items.map((item, i) => (
        <li
          key={i}
          aria-labelledby={`${id}-${i}`}
          className="space-y-3 border border-rule p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span
              id={`${id}-${i}`}
              className="text-[13px] text-muted-foreground first-letter:uppercase"
            >
              {name} {i + 1}
            </span>
            <span className="flex gap-1">
              <Button
                type="button"
                className="size-11 sm:size-8 px-0"
                disabled={i === 0}
                aria-label={`Move ${name} ${i + 1} up`}
                onClick={() => move(i, i - 1)}
              >
                ↑
              </Button>
              <Button
                type="button"
                className="size-11 sm:size-8 px-0"
                disabled={i === items.length - 1}
                aria-label={`Move ${name} ${i + 1} down`}
                onClick={() => move(i, i + 1)}
              >
                ↓
              </Button>
              <Button
                type="button"
                variant="danger"
                className="size-11 sm:size-8 px-0"
                aria-label={`Remove ${name} ${i + 1}`}
                onClick={() => onChange(items.filter((_, at) => at !== i))}
              >
                ✕
              </Button>
            </span>
          </div>
          {render(item, (fields) =>
            onChange(
              items.map((other, at) =>
                at === i ? { ...other, ...fields } : other,
              ),
            ),
          )}
        </li>
      ))}
    </ol>
  );
}
