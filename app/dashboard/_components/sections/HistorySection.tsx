"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { revalidatePortfolio } from "@/app/actions";
import { api } from "@/convex/_generated/api";
import type { HistoryContent, HistoryEntry } from "@/lib/content";
import {
  Button,
  Field,
  Rows,
  SaveStatus,
  SectionCard,
  TextArea,
  TextInput,
  type SaveState,
} from "../ui";

const BLANK: HistoryEntry = { title: "", place: "", period: "", details: "" };

const LISTS = [
  {
    key: "work",
    title: "Work history",
    name: "job",
    titleLabel: "Job title",
    placeLabel: "Company or client",
  },
  {
    key: "education",
    title: "Education",
    name: "course",
    titleLabel: "Qualification",
    placeLabel: "School or university",
  },
] as const;

export function HistorySection() {
  const doc = useQuery(api.history.get);
  if (doc === undefined) {
    return (
      <SectionCard title="Work and education">
        <p className="text-[13px] text-muted-foreground">Loading…</p>
      </SectionCard>
    );
  }
  return (
    <Editor
      initial={{ work: doc?.work ?? [], education: doc?.education ?? [] }}
    />
  );
}

function Editor({ initial }: { initial: HistoryContent }) {
  const [draft, setDraft] = useState(initial);
  const [state, setState] = useState<SaveState>("idle");
  const save = useMutation(api.history.save);

  function patch(fields: Partial<HistoryContent>) {
    setDraft({ ...draft, ...fields });
    setState("idle");
  }

  async function submit() {
    setState("saving");
    try {
      await save(draft);
      await revalidatePortfolio();
      setState("saved");
    } catch (error) {
      console.error(error);
      setState("error");
    }
  }

  return (
    <>
      {LISTS.map(({ key, title, name, titleLabel, placeLabel }) => (
        <SectionCard
          key={key}
          title={title}
          description="Shown on your résumé page, newest first. Entries without a title stay hidden, and so does an empty list."
        >
          <Rows
            name={name}
            items={draft[key]}
            onChange={(items) => patch({ [key]: items })}
            render={(entry, change) => (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={titleLabel}>
                    <TextInput
                      value={entry.title}
                      onChange={(e) => change({ title: e.target.value })}
                    />
                  </Field>
                  <Field label={placeLabel}>
                    <TextInput
                      value={entry.place}
                      onChange={(e) => change({ place: e.target.value })}
                    />
                  </Field>
                </div>
                <Field label="When">
                  <TextInput
                    placeholder="Jan 2025 to now"
                    value={entry.period}
                    onChange={(e) => change({ period: e.target.value })}
                  />
                </Field>
                <Field label="Details (optional)">
                  <TextArea
                    value={entry.details}
                    onChange={(e) => change({ details: e.target.value })}
                  />
                </Field>
              </>
            )}
          />
          <Button
            type="button"
            className="h-11 sm:h-8"
            onClick={() => patch({ [key]: [...draft[key], BLANK] })}
          >
            Add {name}
          </Button>
        </SectionCard>
      ))}
      <div className="flex items-center gap-3 py-6">
        <Button
          type="button"
          variant="primary"
          className="h-11 sm:h-8"
          disabled={state === "saving"}
          onClick={submit}
        >
          Save work and education
        </Button>
        <SaveStatus state={state} />
      </div>
    </>
  );
}
