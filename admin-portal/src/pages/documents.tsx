import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel, NotConnectedPanel } from "@/components/common/state-panels";
import { WebsiteTabs } from "@/components/common/website-tabs";
import { createDocument, deleteDocument, listAdminDocuments, updateDocument } from "@/features/website/api";
import type { WebsiteDocument } from "@/features/website/types";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { useLocale } from "@/lib/locale-context";

const documentSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Tumia herufi ndogo na dash pekee"),
  title: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(10).max(4000),
  format: z.enum(["PDF", "MD"]),
  sections: z.string(),
  fileUrl: z.string().trim().url("Ingiza URL halali").or(z.literal("")),
  published: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});

type DocumentFormValues = z.infer<typeof documentSchema>;

function toFormValues(document: WebsiteDocument | null): DocumentFormValues {
  return {
    slug: document?.slug ?? "",
    title: document?.title ?? "",
    category: document?.category ?? "",
    description: document?.description ?? "",
    format: document?.format ?? "PDF",
    sections: document?.sections.join("\n") ?? "",
    fileUrl: document?.fileUrl ?? "",
    published: document?.published ?? false,
    sortOrder: document?.sortOrder ?? 0,
  };
}

export function DocumentsPage() {
  const { t, locale } = useLocale();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<WebsiteDocument | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const documents = useQuery({
    queryKey: ["website", "documents"],
    queryFn: listAdminDocuments,
    enabled: isApiConfigured,
  });

  const form = useForm<DocumentFormValues>({
    resolver: zodResolver(documentSchema),
    defaultValues: toFormValues(null),
  });

  function openCreate() {
    form.reset(toFormValues(null));
    setEditing(null);
    setMutationError(null);
    setDialogOpen(true);
  }

  function openEdit(document: WebsiteDocument) {
    form.reset(toFormValues(document));
    setEditing(document);
    setMutationError(null);
    setDialogOpen(true);
  }

  const save = useMutation({
    mutationFn: (values: DocumentFormValues) => {
      const input = {
        slug: values.slug,
        title: values.title,
        category: values.category,
        description: values.description,
        format: values.format,
        sections: values.sections.split("\n").map((section) => section.trim()).filter(Boolean),
        fileUrl: values.fileUrl.trim() || null,
        published: values.published,
        sortOrder: values.sortOrder,
      };
      return editing ? updateDocument(editing.id, input) : createDocument(input);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["website", "documents"] });
      setDialogOpen(false);
    },
    onError: (error) => setMutationError(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteDocument(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["website", "documents"] });
    },
    onError: (error) => setMutationError(errorMessage(error)),
  });

  const toggle = useMutation({
    mutationFn: (document: WebsiteDocument) => updateDocument(document.id, { published: !document.published }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["website", "documents"] });
    },
    onError: (error) => setMutationError(errorMessage(error)),
  });

  if (!isApiConfigured) {
    return (
      <div className="grid gap-6">
        <PageHeader eyebrow={t.website} title={t.documents} description={t.previewMode} />
        <WebsiteTabs />
        <NotConnectedPanel title={t.documents} />
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={t.website}
        title={t.documents}
        description={
          locale === "sw"
            ? "Simamia nyaraka za tovuti ya Remori, ikijumuisha rasimu na vilivyochapishwa."
            : "Manage Remori website documents, including drafts and published items."
        }
        action={
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            {t.create}
          </Button>
        }
      />

      <WebsiteTabs />

      {mutationError ? <ErrorPanel message={mutationError} /> : null}
      {documents.isPending ? <LoadingPanel /> : null}
      {documents.isError ? <ErrorPanel message={errorMessage(documents.error)} onRetry={() => documents.refetch()} /> : null}
      {documents.isSuccess && documents.data.length === 0 ? (
        <EmptyPanel
          title={locale === "sw" ? "Hakuna nyaraka bado" : "No documents yet"}
          description={locale === "sw" ? "Unda nyaraka ya kwanza kwa kutumia kitufe cha Unda." : "Create the first document with the Create button."}
        />
      ) : null}

      {documents.isSuccess && documents.data.length > 0 ? (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>{locale === "sw" ? "Jina" : "Title"}</TableHead>
                <TableHead>{locale === "sw" ? "Aina" : "Category"}</TableHead>
                <TableHead>Format</TableHead>
                <TableHead>{locale === "sw" ? "Hali" : "Status"}</TableHead>
                <TableHead className="text-right">{locale === "sw" ? "Vitendo" : "Actions"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.data.map((document) => (
                <TableRow key={document.id}>
                  <TableCell className="font-medium">{document.title}</TableCell>
                  <TableCell className="text-muted-foreground">{document.category}</TableCell>
                  <TableCell className="text-muted-foreground">{document.format}</TableCell>
                  <TableCell>
                    <Badge variant={document.published ? "default" : "secondary"}>
                      {document.published ? (locale === "sw" ? "Imeshapishwa" : "Published") : (locale === "sw" ? "Rasimu" : "Draft")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => toggle.mutate(document)}
                        aria-label={document.published ? t.unpublish : t.publish}
                      >
                        {document.published ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(document)} aria-label={t.edit}>
                        <Pencil className="size-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={t.remove}>
                            <Trash2 className="size-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>{locale === "sw" ? "Futa nyaraka?" : "Delete document?"}</AlertDialogTitle>
                            <AlertDialogDescription>
                              {locale === "sw"
                                ? `Nyaraka "${document.title}" itaondolewa kwenye tovuti. Kitendo hiki kinaandikwa kwenye kumbukumbu.`
                                : `Document "${document.title}" will be removed from the website. This action is audited.`}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>{t.cancel}</AlertDialogCancel>
                            <AlertDialogAction onClick={() => remove.mutate(document.id)}>{t.remove}</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? t.edit : t.create}</DialogTitle>
            <DialogDescription>
              {locale === "sw" ? "Jaza taarifa za nyaraka kisha uhifadhi." : "Fill in the document details and save."}
            </DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
            <FieldGroup>
              <Controller name="title" control={form.control} render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="doc-title">{locale === "sw" ? "Jina" : "Title"}</FieldLabel>
                  <Input {...field} id="doc-title" aria-invalid={fieldState.invalid} />
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller name="slug" control={form.control} render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="doc-slug">Slug</FieldLabel>
                    <Input {...field} id="doc-slug" aria-invalid={fieldState.invalid} />
                    <FieldDescription>{locale === "sw" ? "Herufi ndogo na dash pekee." : "Lowercase letters and dashes only."}</FieldDescription>
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )} />
                <Controller name="category" control={form.control} render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="doc-category">{locale === "sw" ? "Aina" : "Category"}</FieldLabel>
                    <Input {...field} id="doc-category" aria-invalid={fieldState.invalid} />
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )} />
              </div>
              <Controller name="description" control={form.control} render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="doc-description">{locale === "sw" ? "Maelezo" : "Description"}</FieldLabel>
                  <Textarea {...field} id="doc-description" rows={3} aria-invalid={fieldState.invalid} />
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller name="format" control={form.control} render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="doc-format">Format</FieldLabel>
                    <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="doc-format" aria-invalid={fieldState.invalid}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PDF">PDF</SelectItem>
                        <SelectItem value="MD">MD</SelectItem>
                      </SelectContent>
                    </Select>
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )} />
                <Controller name="sortOrder" control={form.control} render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="doc-order">{locale === "sw" ? "Agizo" : "Sort order"}</FieldLabel>
                    <Input
                      id="doc-order"
                      name={field.name}
                      type="number"
                      value={field.value}
                      onChange={(event) => field.onChange(event.target.valueAsNumber)}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )} />
              </div>
              <Controller name="sections" control={form.control} render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="doc-sections">{locale === "sw" ? "Sehemu (moja kwa kila mstari)" : "Sections (one per line)"}</FieldLabel>
                  <Textarea {...field} id="doc-sections" rows={3} aria-invalid={fieldState.invalid} />
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )} />
              <Controller name="fileUrl" control={form.control} render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="doc-url">File URL</FieldLabel>
                  <Input {...field} id="doc-url" placeholder="https://..." aria-invalid={fieldState.invalid} />
                  <FieldDescription>{locale === "sw" ? "Hiari. Acha wazi kama hakuna faili." : "Optional. Leave empty when there is no file."}</FieldDescription>
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )} />
              <Controller name="published" control={form.control} render={({ field, fieldState }) => (
                <Field orientation="horizontal" data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="doc-published">{locale === "sw" ? "Chapisha kwenye tovuti" : "Publish on website"}</FieldLabel>
                  <Switch
                    name={field.name}
                    id="doc-published"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )} />
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>{t.cancel}</Button>
              <Button type="submit" disabled={save.isPending || remove.isPending || toggle.isPending}>{t.save}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
