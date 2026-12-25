"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { revalidatePortfolio } from "@/app/actions";
import { api } from "@/convex/_generated/api";
import type { HowIWorkContent } from "@/lib/content";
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

const EMPTY: HowIWorkContent = {
  intro: "",
  steps: ["Scope", "Build", "Review", "Handover"].map((title) => ({
    title,
    description: "",
  })),
};

export function HowIWorkSection() {
  const doc = useQuery(api.howIWork.get);
  if (doc === undefined) {
    return (
      <SectionCard title="How I work">
        <p className="text-[13px] text-muted-foreground">Loading…</p>
      </SectionCard>
    );
  }
  return (
    <Editor initial={doc ? { intro: doc.intro, steps: doc.steps } : EMPTY} />
  );
}

function Editor({ initial }: { initial: HowIWorkContent }) {
  const [draft, setDraft] = useState(initial);
  const [state, setState] = useState<SaveState>("idle");
  const save = useMutation(api.howIWork.save);

  function patch(fields: Partial<HowIWorkContent>) {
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
    <SectionCard
      title="How I work"
      description="Visitors see a step once it has both a title and a description. The section stays hidden until one does."
    >
      <Field label="Introduction, in one sentence">
        <TextInput
          value={draft.intro}
          onChange={(e) => patch({ intro: e.target.value })}
        />
      </Field>
      <Rows
        name="step"
        items={draft.steps}
        onChange={(steps) => patch({ steps })}
        render={(step, change) => (
          <>
            <Field label="Title">
              <TextInput
                value={step.title}
                onChange={(e) => change({ title: e.target.value })}
              />
            </Field>
            <Field label="What happens, and what the client gets">
              <TextArea
                value={step.description}
                onChange={(e) => change({ description: e.target.value })}
              />
            </Field>
          </>
        )}
      />
      <Button
        type="button"
        className="h-11 sm:h-8"
        onClick={() =>
          patch({ steps: [...draft.steps, { title: "", description: "" }] })
        }
      >
        Add step
      </Button>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="primary"
          className="h-11 sm:h-8"
          disabled={state === "saving"}
          onClick={submit}
        >
          Save
        </Button>
        <SaveStatus state={state} />
      </div>
    </SectionCard>
  );
}
