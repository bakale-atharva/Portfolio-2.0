"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { revalidatePortfolio } from "@/app/actions";
import { Button, Field, SaveStatus, SectionCard, TextArea, TextInput, type SaveState } from "../ui";

type SeoFormState = {
  title: string;
  description: string;
  canonicalUrl: string;
  ogImage: string;
};

function toDraft(doc: Doc<"seo">): SeoFormState {
  return {
    title: doc.title,
    description: doc.description,
    canonicalUrl: doc.canonicalUrl,
    ogImage: doc.ogImage,
  };
}

export function SeoSection() {
  const doc = useQuery(api.admin.getSeoDoc);

  if (!doc) {
    return (
      <SectionCard title="SEO">
        <p className="text-sm text-muted">Loading…</p>
      </SectionCard>
    );
  }

  return <SeoForm key={doc._id} doc={doc} />;
}

function SeoForm({ doc }: { doc: Doc<"seo"> }) {
  const [form, setForm] = useState<SeoFormState>(() => toDraft(doc));
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const upsertSeo = useMutation(api.portfolio.upsertSeo);

  async function handleSave() {
    setSaveState("saving");
    try {
      await upsertSeo(form);
      await revalidatePortfolio();
      setSaveState("saved");
    } catch (error) {
      console.error(error);
      setSaveState("error");
    }
  }

  return (
    <SectionCard
      title="SEO"
      description="The title, description and address search engines see. The address here is only used when NEXT_PUBLIC_SITE_URL isn't set. Share pictures are drawn from your content."
    >
      <Field label="Title">
        <TextInput
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
      </Field>
      <Field label="Description">
        <TextArea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </Field>
      <Field label="Site address">
        <TextInput
          value={form.canonicalUrl}
          onChange={(e) => setForm({ ...form, canonicalUrl: e.target.value })}
        />
      </Field>

      <div className="flex items-center gap-3 pt-2 border-t border-hairline">
        <Button type="button" variant="primary" onClick={handleSave}>
          Save SEO
        </Button>
        <SaveStatus state={saveState} />
      </div>
    </SectionCard>
  );
}
