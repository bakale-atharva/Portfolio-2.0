"use client";

import { useAction, useMutation, useQuery } from "convex/react";
import { RefreshCw, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { Button, Field, SectionCard, TextArea, TextInput } from "../ui";

type RetrievalHit = {
  entryId: string;
  title: string;
  sourceType: string;
  sourceId: string;
  score: number;
  text: string;
};

function LimitsCard() {
  const status = useQuery(api.twinLimits.status);
  const setPaused = useMutation(api.twinLimits.setPaused);
  const [failed, setFailed] = useState(false);

  async function toggle(paused: boolean) {
    setFailed(false);
    try {
      await setPaused({ paused });
    } catch {
      setFailed(true);
    }
  }

  return (
    <SectionCard
      title="On and off"
      description="Switching it off works straight away. Visitors are pointed to the contact form instead."
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border border-rule bg-tile p-3.5">
        <div className="space-y-1">
          <div className="text-[14px] font-medium text-foreground">
            {!status
              ? "Loading…"
              : status.paused
                ? "The Twin is off"
                : "The Twin is on"}
          </div>
          {status && (
            <div className="text-[12px] text-muted-foreground">
              {`${status.messages.toLocaleString()} of ${status.limit.toLocaleString()} messages used this month by the new Twin`}
            </div>
          )}
          {failed && (
            <div role="alert" className="text-[12px] text-destructive">
              That didn&apos;t save. Try again.
            </div>
          )}
        </div>
        {status && (
          <Button type="button" onClick={() => void toggle(!status.paused)}>
            {status.paused ? "Turn on" : "Turn off"}
          </Button>
        )}
      </div>
    </SectionCard>
  );
}

export function KnowledgeSection() {
  const syncState = useQuery(api.twin.getSyncState);
  const notes = useQuery(api.twin.listKnowledgeNotes);
  const triggerFullResync = useAction(api.twin.triggerFullResync);
  const testRetrieval = useAction(api.rag.testRetrieval);
  const createNote = useMutation(api.twin.createKnowledgeNote);
  const updateNote = useMutation(api.twin.updateKnowledgeNote);
  const deleteNote = useMutation(api.twin.deleteKnowledgeNote);

  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Background");
  const [content, setContent] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [hits, setHits] = useState<RetrievalHit[] | null>(null);

  async function handleResync() {
    setSyncError(null);
    setSyncing(true);
    try {
      await triggerFullResync({});
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Sync failed.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleCreateNote(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSavingNote(true);
    try {
      await createNote({
        title: title.trim(),
        category: category.trim() || "General",
        content: content.trim(),
        published: true,
      });
      setTitle("");
      setContent("");
    } finally {
      setSavingNote(false);
    }
  }

  async function handleTestSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await testRetrieval({ query: searchQuery.trim(), limit: 5 });
      setHits(res);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-6">
      <LimitsCard />

      <SectionCard
        title="AI Twin Knowledge Index"
        description="Automatically indexes your profile, about, projects, services, skills, metrics, uploaded resume PDF, and custom notes below."
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border border-rule bg-tile p-3.5">
          <div className="space-y-1">
            <div className="data text-[12px] text-foreground">
              STATUS:{" "}
              <span className="uppercase">
                {syncing ? "syncing" : (syncState?.status ?? "not indexed")}
              </span>
            </div>
            <div className="data text-[11px] text-muted-foreground">
              {syncState
                ? `${syncState.chunkCount} chunks · Last synced ${new Date(syncState.lastSyncedAt).toLocaleString()}`
                : "Click Re-index to populate the RAG vector store."}
            </div>
            {(syncError || syncState?.error) && (
              <div className="text-[12px] text-destructive">
                {syncError ?? syncState?.error}
              </div>
            )}
          </div>

          <Button
            type="button"
            onClick={handleResync}
            disabled={syncing || syncState?.status === "syncing"}
          >
            <RefreshCw
              className={`size-3.5 mr-1.5 inline ${syncing ? "animate-spin" : ""}`}
            />
            {syncing ? "Indexing…" : "Re-index Portfolio & Resume"}
          </Button>
        </div>
      </SectionCard>

      <SectionCard
        title="Custom Knowledge Notes"
        description="Add extra personal context (education, hobbies, interview stories, FAQs) for Atharva's AI Twin."
      >
        <form onSubmit={handleCreateNote} className="space-y-3 border border-rule p-3.5">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Title">
              <TextInput
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Education & Degrees"
              />
            </Field>
            <Field label="Category">
              <TextInput
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Background"
              />
            </Field>
          </div>
          <Field label="Content (Markdown)">
            <TextArea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={4}
              placeholder="Write facts in plain language or first-person..."
            />
          </Field>
          <Button
            type="submit"
            disabled={savingNote || !title.trim() || !content.trim()}
          >
            {savingNote ? "Saving…" : "Add Knowledge Note"}
          </Button>
        </form>

        <div className="space-y-3">
          {notes?.map((note) => (
            <NoteRow
              key={note._id}
              note={note}
              onTogglePublish={() =>
                updateNote({
                  id: note._id,
                  title: note.title,
                  category: note.category,
                  content: note.content,
                  published: !note.published,
                })
              }
              onDelete={() => deleteNote({ id: note._id })}
            />
          ))}
          {notes && notes.length === 0 && (
            <p className="text-[13px] text-muted-foreground">
              No custom notes yet.
            </p>
          )}
        </div>
      </SectionCard>

      <SectionCard
        title="Retrieval Playground"
        description="Test what chunks the RAG vector search retrieves for a visitor question."
      >
        <form onSubmit={handleTestSearch} className="flex gap-2">
          <TextInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="e.g. What did you build with Convex?"
          />
          <Button type="submit" disabled={searching || !searchQuery.trim()}>
            <Search className="size-3.5 mr-1.5 inline" />
            {searching ? "Searching…" : "Test"}
          </Button>
        </form>

        {hits && (
          <div className="space-y-2.5">
            {hits.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">
                No matching chunks found. Try running Re-index first.
              </p>
            ) : (
              hits.map((hit, idx) => (
                <div
                  key={`${hit.entryId}-${idx}`}
                  className="border border-rule bg-tile p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-foreground">
                      {hit.title}
                    </span>
                    <span className="data text-[11px] text-muted-foreground">
                      {hit.sourceType.toUpperCase()} ·{" "}
                      {(hit.score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <p className="text-[12.5px] text-muted-foreground whitespace-pre-wrap line-clamp-4">
                    {hit.text}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function NoteRow({
  note,
  onTogglePublish,
  onDelete,
}: {
  note: Doc<"knowledgeNotes">;
  onTogglePublish: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="border border-rule p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[13.5px] font-medium text-foreground truncate">
            {note.title}
          </span>
          <span className="data text-[10px] px-1.5 py-0.5 border border-rule text-muted-foreground">
            {note.category}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onTogglePublish}
            className={`data text-[11px] px-2 py-1 border cursor-pointer ${
              note.published
                ? "inverted border-foreground"
                : "border-rule text-muted-foreground"
            }`}
          >
            {note.published ? "INDEXED" : "DRAFT"}
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center justify-center size-7 border border-rule text-muted-foreground hover:text-destructive hover:border-destructive cursor-pointer"
            aria-label="Delete note"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
      <p className="text-[13px] text-muted-foreground whitespace-pre-wrap">
        {note.content}
      </p>
    </div>
  );
}
