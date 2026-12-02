import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "@/components/DataTable";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/forms";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Loading, ErrorState, Empty } from "@/components/feedback";
import { useRows, useSave } from "@/lib/data";
import { Localized, useLocale } from "@/lib/locale";
import type { Announcement } from "@/lib/types";
import { PageHeading } from "./WorkerPages";
const languages: Record<string, string> = {
  en: "English",
  zh: "Traditional Chinese",
  vi: "Vietnamese",
  id: "Indonesian",
  th: "Thai",
};
export function AnnouncementCard({
  announcement: a,
}: {
  announcement: Announcement;
}) {
  const { language } = useLocale();
  const [selected, setSelected] = useState(language as string);
  useEffect(() => setSelected(language), [language]);
  const translations = a.translations ?? {};
  const translated = selected !== "en" ? translations[selected] : undefined;
  // Mock: image_path holds a direct image URL (no storage service).
  const photo = a.image_path;
  return (
    <Card className="overflow-hidden">
      {photo && (
        <img
          src={photo}
          alt="Announcement attachment"
          className="max-h-64 w-full object-contain bg-muted/20"
          loading="lazy"
        />
      )}
      <div className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="rounded bg-primary/10 px-2 py-1 text-xs text-primary">
            {a.category}
            {a.is_pinned ? " · Pinned" : ""}
          </span>
          {Object.keys(translations).length > 0 && (
            <Select
              label={`Language for ${a.title}`}
              value={
                selected in translations || selected === "en" ? selected : "en"
              }
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="en">Original / English</option>
              {Object.keys(translations).map((code) => (
                <option key={code} value={code}>
                  {languages[code] ?? code}
                </option>
              ))}
            </Select>
          )}
        </div>
        <h2 className="text-lg font-semibold">
          {translated?.title || a.title}
        </h2>
        <p className="my-4 whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
          {translated?.content || a.content}
        </p>
        <p className="text-[11px] text-muted-foreground">
          {new Date(a.created_at).toLocaleDateString()}
        </p>
      </div>
    </Card>
  );
}
export function AnnouncementBoard() {
  const [category, setCategory] = useState(""),
    [page, setPage] = useState(0);
  const result = useRows("announcements", {
    size: 20,
    page,
    eq: category ? { category } : {},
    order: "created_at",
    ascending: false,
  });
  return (
    <Localized>
      <>
        <PageHeading
          eyebrow="STAY IN THE KNOW"
          title="The noticeboard"
          description="Company news, shift updates, and a little extra motivation."
        />
        <div className="mb-6 flex flex-wrap gap-2">
          {["", "Important", "Shift", "Bonus", "Safety"].map((c) => (
            <Button
              key={c}
              size="sm"
              variant={category === c ? "default" : "outline"}
              onClick={() => {
                setCategory(c);
                setPage(0);
              }}
            >
              {c || "All updates"}
            </Button>
          ))}
        </div>
        {result.isPending ? (
          <Loading />
        ) : result.error ? (
          <ErrorState error={result.error} retry={result.refetch} />
        ) : result.data?.rows.length ? (
          <div className="grid gap-5 md:grid-cols-2">
            {result.data.rows.map((a) => (
              <AnnouncementCard key={a.id} announcement={a} />
            ))}
          </div>
        ) : (
          <Empty title="No announcements yet" />
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={!page}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            disabled={(page + 1) * 20 >= (result.data?.count ?? 0)}
            onClick={() => setPage(page + 1)}
          >
            Next
          </Button>
        </div>
      </>
    </Localized>
  );
}
export function AnnouncementsAdminPage() {
  const result = useRows("announcements", {
      size: 1000,
      order: "created_at",
      ascending: false,
    }),
    save = useSave("announcements");
  const [editing, setEditing] = useState<Partial<Announcement> | null>(null),
    [file, setFile] = useState<File | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  function open(row?: Announcement) {
    setEditing(
      row
        ? { ...row, translations: { ...row.translations } }
        : {
            title: "",
            content: "",
            category: "Important",
            is_pinned: false,
            translations: {},
            image_path: null,
          },
    );
    setFile(null);
    setError("");
  }
  async function submit() {
    if (!editing) return;
    setError("");
    setBusy(true);
    let uploaded: string | null = null;
    try {
      if (!editing.title?.trim() || !editing.content?.trim())
        throw new Error("Title and content are required.");
      if (editing.title.length > 200 || editing.content.length > 20000)
        throw new Error(
          "Use a title under 200 characters and content under 20,000 characters.",
        );
      const translations = editing.translations ?? {};
      if (file) {
        if (
          !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
          file.size > 5 * 1024 * 1024
        )
          throw new Error("Choose a JPG, PNG, or WebP photo under 5 MB.");
        // Mock: keep the photo in this browser session only.
        uploaded = URL.createObjectURL(file);
      }
      const values = {
        title: editing.title.trim(),
        content: editing.content.trim(),
        category: editing.category,
        is_pinned: editing.is_pinned ?? false,
        translations,
        image_path: uploaded ?? editing.image_path ?? null,
      };
      await save.mutateAsync({ id: editing.id, values });
      setEditing(null);
      toast.success("Announcement saved.");
    } catch (e) {
      if (uploaded) URL.revokeObjectURL(uploaded);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove(a: Announcement) {
    if (!window.confirm(`Delete “${a.title}”?`)) return;
    try {
      await save.mutateAsync({ id: a.id, remove: true });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="COMMUNICATE WITH YOUR TEAM"
        title="Announcements"
        description="Publish a title, content, translated versions, and an optional photo."
      >
        <Button onClick={() => open()}>
          <Plus size={15} />
          New announcement
        </Button>
      </PageHeading>
      {result.isPending ? (
        <Loading />
      ) : result.error ? (
        <ErrorState error={result.error} retry={result.refetch} />
      ) : (
        <DataTable
          title="Announcements"
          rowKey={(a) => a.id}
          rows={result.data?.rows ?? []}
          exportName="announcements"
          columns={[
            { key: "title", label: "Title", value: (a) => a.title },
            {
              key: "content",
              label: "Content",
              value: (a) => a.content,
              render: (a) => (
                <p className="max-w-md whitespace-pre-wrap line-clamp-3">
                  {a.content}
                </p>
              ),
            },
            {
              key: "languages",
              label: "Translations",
              value: (a) =>
                Object.keys(a.translations ?? {})
                  .map((c) => languages[c] ?? c)
                  .join(", ") || "Original only",
            },
            {
              key: "photo",
              label: "Photo",
              value: (a) => (a.image_path ? "Attached" : "None"),
            },
            {
              key: "actions",
              label: "Actions",
              value: (a) => a.id,
              render: (a) => (
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`Edit ${a.title}`}
                    onClick={() => open(a)}
                  >
                    <Pencil size={14} />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${a.title}`}
                    onClick={() => void remove(a)}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}
      <Dialog
        open={!!editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogTitle className="text-xl font-semibold">
            {editing?.id ? "Edit announcement" : "New announcement"}
          </DialogTitle>
          <DialogDescription className="mb-5 text-sm text-muted-foreground">
            Write the announcement in English. Content is displayed as plain text.
          </DialogDescription>
          {editing && (
            <div className="space-y-4">
              <label className="block text-sm">
                Title
                <Input
                  aria-label="Announcement title"
                  maxLength={200}
                  value={editing.title ?? ""}
                  onChange={(e) =>
                    setEditing({ ...editing, title: e.target.value })
                  }
                />
              </label>
              <label className="block text-sm">
                Content
                <Textarea
                  className="min-h-36"
                  aria-label="Announcement content"
                  maxLength={20000}
                  value={editing.content ?? ""}
                  onChange={(e) =>
                    setEditing({ ...editing, content: e.target.value })
                  }
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label="Announcement category"
                  value={editing.category ?? "Important"}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      category: e.target.value as Announcement["category"],
                    })
                  }
                >
                  {["Important", "Shift", "Bonus", "Safety"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={editing.is_pinned ?? false}
                    onChange={(e) =>
                      setEditing({ ...editing, is_pinned: e.target.checked })
                    }
                  />
                  Pin this announcement
                </label>
              </div>

              <label className="block text-sm">
                Photo (optional)
                <Input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Announcement photo"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
                <span className="text-xs text-muted-foreground">
                  JPG, PNG, or WebP · Maximum 5 MB
                </span>
              </label>
              {editing.image_path && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditing({ ...editing, image_path: null })}
                >
                  Remove existing photo
                </Button>
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button disabled={busy} onClick={() => void submit()}>
                {busy ? "Saving…" : "Save announcement"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
