"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { revalidatePortfolio } from "@/app/actions";
import { useFileUpload } from "../useFileUpload";
import {
  Button,
  Field,
  ListRowControls,
  SaveStatus,
  SectionCard,
  TextInput,
  type SaveState,
} from "../ui";

type Draft = {
  slug: string;
  title: string;
  summary: string;
  role: string;
  year: string;
  technologies: string[];
  categories: string[];
  image: string;
  liveUrl: string;
  githubUrl: string;
  layout: "standard" | "showcase";
};

function toDraft(row: Doc<"projects">): Draft {
  return {
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    role: row.role,
    year: row.year,
    technologies: row.technologies,
    categories: row.categories ?? [],
    image: row.image,
    liveUrl: row.liveUrl,
    githubUrl: row.githubUrl ?? "",
    layout: row.layout,
  };
}

export function ProjectsSection() {
  const rows = useQuery(api.admin.listProjectsAdmin);
  const categories = useQuery(api.admin.listProjectCategoriesAdmin);
  const createProject = useMutation(api.portfolio.createProject);
  const reorderProjects = useMutation(api.portfolio.reorderProjects);

  if (!rows || !categories) {
    return (
      <SectionCard title="Projects">
        <p className="text-sm text-muted">Loading…</p>
      </SectionCard>
    );
  }

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (!rows || target < 0 || target >= rows.length) return;
    const orderedIds = rows.map((r) => r._id);
    [orderedIds[index], orderedIds[target]] = [orderedIds[target], orderedIds[index]];
    await reorderProjects({ orderedIds });
    await revalidatePortfolio();
  }

  const categoryNames = categories
    .map((c) => c.name.trim())
    .filter((n) => n.length > 0);

  return (
    <div className="space-y-6">
      <CategoriesManager categories={categories} />

      <SectionCard
        title="Projects"
        description="New projects start unpublished — stage them, then publish when ready."
      >
        <div className="space-y-4">
          {rows.map((row, i) => (
            <ProjectRow
              key={row._id}
              row={row}
              availableCategories={categoryNames}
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
            createProject({
              slug: `project-${rows.length + 1}`,
              title: "New Project",
              summary: "",
              role: "",
              year: String(new Date().getFullYear()),
              technologies: [],
              categories: [],
              image: "",
              liveUrl: "",
              githubUrl: null,
              layout: "standard",
            })
          }
        >
          Add project
        </Button>
      </SectionCard>
    </div>
  );
}

function CategoriesManager({
  categories,
}: {
  categories: Doc<"projectCategories">[];
}) {
  const [newCategory, setNewCategory] = useState("");
  const createCategory = useMutation(api.portfolio.createProjectCategory);
  const updateCategory = useMutation(api.portfolio.updateProjectCategory);
  const removeCategory = useMutation(api.portfolio.removeProjectCategory);
  const reorderCategories = useMutation(api.portfolio.reorderProjectCategories);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const name = newCategory.trim();
    if (!name) return;
    setNewCategory("");
    await createCategory({ name });
    await revalidatePortfolio();
  }

  async function moveCategory(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    const orderedIds = categories.map((c) => c._id);
    [orderedIds[index], orderedIds[target]] = [
      orderedIds[target],
      orderedIds[index],
    ];
    await reorderCategories({ orderedIds });
    await revalidatePortfolio();
  }

  return (
    <SectionCard
      title="Project Categories"
      description="Create and order the category filter tabs (e.g. Featured, Convex, Clerk, Tailwind) used in the Projects section."
    >
      <form onSubmit={handleAdd} className="flex gap-2">
        <TextInput
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
          placeholder="New category name (e.g. Featured, Convex, Clerk, Tailwind)"
        />
        <Button type="submit" variant="primary" disabled={!newCategory.trim()}>
          Create category
        </Button>
      </form>

      <div className="space-y-2">
        {categories.map((cat, i) => (
          <CategoryRow
            key={cat._id}
            category={cat}
            canMoveUp={i > 0}
            canMoveDown={i < categories.length - 1}
            onMoveUp={() => moveCategory(i, -1)}
            onMoveDown={() => moveCategory(i, 1)}
            onSave={async (name) => {
              await updateCategory({ id: cat._id, name });
              await revalidatePortfolio();
            }}
            onRemove={async () => {
              await removeCategory({ id: cat._id });
              await revalidatePortfolio();
            }}
          />
        ))}
        {categories.length === 0 && (
          <p className="text-[13px] text-muted-foreground">
            No custom categories created yet. Add one above to manage filter tabs.
          </p>
        )}
      </div>
    </SectionCard>
  );
}

function CategoryRow({
  category,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onSave,
  onRemove,
}: {
  category: Doc<"projectCategories">;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSave: (name: string) => Promise<void>;
  onRemove: () => Promise<void>;
}) {
  const [name, setName] = useState(category.name);
  const [state, setState] = useState<SaveState>("idle");

  async function save() {
    if (!name.trim()) return;
    setState("saving");
    try {
      await onSave(name.trim());
      setState("saved");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="flex items-center gap-2 border border-hairline rounded-md p-2">
      <TextInput
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setState("idle");
        }}
        className="flex-1"
      />
      <Button type="button" onClick={save} disabled={!name.trim()}>
        Save
      </Button>
      <SaveStatus state={state} />
      <ListRowControls
        canMoveUp={canMoveUp}
        canMoveDown={canMoveDown}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        onRemove={onRemove}
      />
    </div>
  );
}

function ProjectRow({
  row,
  availableCategories,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
}: {
  row: Doc<"projects">;
  availableCategories: string[];
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(row));
  const [state, setState] = useState<SaveState>("idle");
  const [problem, setProblem] = useState<string | null>(null);
  const [imageState, setImageState] = useState<SaveState>("idle");

  const updateProject = useMutation(api.portfolio.updateProject);
  const removeProject = useMutation(api.portfolio.removeProject);
  const setProjectPublished = useMutation(api.portfolio.setProjectPublished);
  const setProjectImageStorageId = useMutation(api.portfolio.setProjectImageStorageId);
  const uploadFile = useFileUpload();

  function patch(fields: Partial<Draft>) {
    setDraft({ ...draft, ...fields });
    setState("idle");
  }

  async function save() {
    setState("saving");
    setProblem(null);
    try {
      const technologies = draft.technologies
        .map((t) => t.trim())
        .filter((t) => t.length > 0);
      const categories = Array.from(
        new Set(
          draft.categories.map((c) => c.trim()).filter((c) => c.length > 0),
        ),
      );
      await updateProject({
        id: row._id,
        ...draft,
        technologies,
        categories,
        githubUrl: draft.githubUrl.trim() || null,
      });
      await revalidatePortfolio();
      setState("saved");
    } catch (error) {
      console.error(error);
      if (error instanceof ConvexError) setProblem(String(error.data));
      setState("error");
    }
  }

  async function remove() {
    await removeProject({ id: row._id });
    await revalidatePortfolio();
  }

  async function togglePublished() {
    await setProjectPublished({ id: row._id, published: !row.published });
    await revalidatePortfolio();
  }

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImageState("saving");
    try {
      const storageId = await uploadFile(file);
      await setProjectImageStorageId({ id: row._id, storageId });
      await revalidatePortfolio();
      setImageState("saved");
    } catch (error) {
      console.error(error);
      setImageState("error");
    }
  }

  return (
    <div className="flex items-start gap-2 border border-hairline rounded-md p-3">
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant={row.published ? "primary" : "default"}
            onClick={togglePublished}
          >
            {row.published ? "Published" : "Unpublished"}
          </Button>
          <TextInput
            placeholder="Slug"
            value={draft.slug}
            className="w-40"
            onChange={(e) => patch({ slug: e.target.value })}
          />
          <TextInput
            placeholder="Year"
            value={draft.year}
            className="w-20"
            onChange={(e) => patch({ year: e.target.value })}
          />
          <select
            value={draft.layout}
            onChange={(e) => patch({ layout: e.target.value as "standard" | "showcase" })}
            className="h-9 text-sm bg-popover border border-input rounded-[2px] px-2.5 text-foreground focus-visible:border-ring focus-visible:outline-none"
          >
            <option value="standard">Standard</option>
            <option value="showcase">Showcase</option>
          </select>
        </div>
        <Field label="Title">
          <TextInput
            placeholder="Title"
            value={draft.title}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </Field>
        <TextInput
          placeholder="Summary"
          value={draft.summary}
          onChange={(e) => patch({ summary: e.target.value })}
        />
        <div className="flex gap-2">
          <TextInput
            placeholder="Role"
            value={draft.role}
            className="flex-1"
            onChange={(e) => patch({ role: e.target.value })}
          />
          <TextInput
            placeholder="Technologies, comma-separated"
            value={draft.technologies.join(", ")}
            className="flex-1"
            onChange={(e) => patch({ technologies: e.target.value.split(",") })}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-mono uppercase text-muted-foreground mr-1">
              Categories:
            </span>
            {(availableCategories.length > 0
              ? availableCategories
              : ["Featured", "Convex", "Clerk", "Tailwind"]
            ).map((preset) => {
                const active = draft.categories.some(
                  (c) => c.trim().toLowerCase() === preset.toLowerCase(),
                );
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      const next = active
                        ? draft.categories.filter(
                            (c) =>
                              c.trim().toLowerCase() !== preset.toLowerCase(),
                          )
                        : [...draft.categories, preset];
                      patch({ categories: next });
                    }}
                    className={`h-6 px-2 text-[11px] font-mono uppercase border transition-colors cursor-pointer ${
                      active
                        ? "inverted border-foreground"
                        : "border-rule text-muted-foreground hover:border-foreground hover:text-foreground"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
          </div>
          <TextInput
            placeholder="Categories, comma-separated (e.g. Featured, Convex, Clerk, Tailwind)"
            value={draft.categories.join(", ")}
            onChange={(e) => patch({ categories: e.target.value.split(",") })}
          />
        </div>
        <div className="flex gap-2">
          <TextInput
            placeholder="Live URL"
            value={draft.liveUrl}
            className="flex-1"
            onChange={(e) => patch({ liveUrl: e.target.value })}
          />
          <TextInput
            placeholder="GitHub URL (optional)"
            value={draft.githubUrl}
            className="flex-1"
            onChange={(e) => patch({ githubUrl: e.target.value })}
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element -- storage/public-path preview, dimensions unknown */}
          <img
            src={draft.image}
            alt=""
            className="h-12 w-16 object-cover grayscale border border-rule bg-tile"
          />
          <label>
            <Button type="button" className="cursor-pointer">
              Upload image
            </Button>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageChange}
            />
          </label>
          <SaveStatus state={imageState} />
        </div>

        <div className="flex items-center gap-3">
          <Button type="button" variant="primary" onClick={save}>
            Save project
          </Button>
          <SaveStatus state={state} />
        </div>
        {problem && (
          <p role="alert" className="text-[13px] text-destructive">
            {problem}
          </p>
        )}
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
