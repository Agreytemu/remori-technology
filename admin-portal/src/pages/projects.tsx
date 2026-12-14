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
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel, NotConnectedPanel } from "@/components/common/state-panels";
import { WebsiteTabs } from "@/components/common/website-tabs";
import { createProject, deleteProject, listAdminProjects, updateProject } from "@/features/website/api";
import type { Project } from "@/features/website/types";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { useLocale } from "@/lib/locale-context";

const projectSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Tumia herufi ndogo na dash pekee"),
  title: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().min(10).max(4000),
  tags: z.string(),
  year: z.string().regex(/^\d{4}$/, "Mwaka lazima uwe na tarakimu 4"),
  published: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});

type ProjectFormValues = z.infer<typeof projectSchema>;

function toFormValues(project: Project | null): ProjectFormValues {
  return {
    slug: project?.slug ?? "",
    title: project?.title ?? "",
    category: project?.category ?? "",
    description: project?.description ?? "",
    tags: project?.tags.join(", ") ?? "",
    year: project?.year ?? String(new Date().getFullYear()),
    published: project?.published ?? false,
    sortOrder: project?.sortOrder ?? 0,
  };
}

export function ProjectsPage() {
  const { t, locale } = useLocale();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Project | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const projects = useQuery({
    queryKey: ["website", "projects"],
    queryFn: listAdminProjects,
    enabled: isApiConfigured,
  });

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: toFormValues(null),
  });

  function openCreate() {
    form.reset(toFormValues(null));
    setEditing(null);
    setMutationError(null);
    setDialogOpen(true);
  }

  function openEdit(project: Project) {
    form.reset(toFormValues(project));
    setEditing(project);
    setMutationError(null);
    setDialogOpen(true);
  }

  const save = useMutation({
    mutationFn: (values: ProjectFormValues) => {
      const input = {
        ...values,
        tags: values.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      };
      return editing ? updateProject(editing.id, input) : createProject(input);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["website", "projects"] });
      setDialogOpen(false);
    },
    onError: (error) => setMutationError(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteProject(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["website", "projects"] });
    },
    onError: (error) => setMutationError(errorMessage(error)),
  });

  const toggle = useMutation({
    mutationFn: (project: Project) => updateProject(project.id, { published: !project.published }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["website", "projects"] });
    },
    onError: (error) => setMutationError(errorMessage(error)),
  });

  if (!isApiConfigured) {
    return (
      <div className="grid gap-6">
        <PageHeader eyebrow={t.website} title={t.projects} description={t.previewMode} />
        <WebsiteTabs />
        <NotConnectedPanel title={t.projects} />
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={t.website}
        title={t.projects}
        description={
          locale === "sw"
            ? "Simamia miradi ya tovuti ya Remori, ikijumuisha rasimu na vilivyochapishwa."
            : "Manage Remori website projects, including drafts and published items."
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
      {projects.isPending ? <LoadingPanel /> : null}
      {projects.isError ? <ErrorPanel message={errorMessage(projects.error)} onRetry={() => projects.refetch()} /> : null}
      {projects.isSuccess && projects.data.length === 0 ? (
        <EmptyPanel
          title={locale === "sw" ? "Hakuna miradi bado" : "No projects yet"}
          description={locale === "sw" ? "Unda mradi wa kwanza kwa kutumia kitufe cha Unda." : "Create the first project with the Create button."}
        />
      ) : null}

      {projects.isSuccess && projects.data.length > 0 ? (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>{locale === "sw" ? "Jina" : "Title"}</TableHead>
                <TableHead>{locale === "sw" ? "Aina" : "Category"}</TableHead>
                <TableHead>{locale === "sw" ? "Mwaka" : "Year"}</TableHead>
                <TableHead>{locale === "sw" ? "Hali" : "Status"}</TableHead>
                <TableHead className="text-right">{locale === "sw" ? "Vitendo" : "Actions"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.data.map((project) => (
                <TableRow key={project.id}>
                  <TableCell className="font-medium">{project.title}</TableCell>
                  <TableCell className="text-muted-foreground">{project.category}</TableCell>
                  <TableCell className="text-muted-foreground">{project.year}</TableCell>
                  <TableCell>
                    <Badge variant={project.published ? "default" : "secondary"}>
                      {project.published ? (locale === "sw" ? "Imeshapishwa" : "Published") : (locale === "sw" ? "Rasimu" : "Draft")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => toggle.mutate(project)}
                        aria-label={project.published ? t.unpublish : t.publish}
                      >
                        {project.published ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(project)} aria-label={t.edit}>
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
                            <AlertDialogTitle>{locale === "sw" ? "Futa mradi?" : "Delete project?"}</AlertDialogTitle>
                            <AlertDialogDescription>
                              {locale === "sw"
                                ? `Mradi "${project.title}" utaondolewa kwenye tovuti. Kitendo hiki kinaandikwa kwenye kumbukumbu.`
                                : `Project "${project.title}" will be removed from the website. This action is audited.`}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>{t.cancel}</AlertDialogCancel>
                            <AlertDialogAction onClick={() => remove.mutate(project.id)}>{t.remove}</AlertDialogAction>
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
              {locale === "sw" ? "Jaza taarifa za mradi kisha uhifadhi." : "Fill in the project details and save."}
            </DialogDescription>
          </DialogHeader>
          <form className="grid gap-4" onSubmit={form.handleSubmit((values) => save.mutate(values))}>
            <FieldGroup>
              <Controller name="title" control={form.control} render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="project-title">{locale === "sw" ? "Jina" : "Title"}</FieldLabel>
                  <Input {...field} id="project-title" aria-invalid={fieldState.invalid} />
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller name="slug" control={form.control} render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="project-slug">Slug</FieldLabel>
                    <Input {...field} id="project-slug" aria-invalid={fieldState.invalid} />
                    <FieldDescription>{locale === "sw" ? "Herufi ndogo na dash pekee." : "Lowercase letters and dashes only."}</FieldDescription>
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )} />
                <Controller name="category" control={form.control} render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="project-category">{locale === "sw" ? "Aina" : "Category"}</FieldLabel>
                    <Input {...field} id="project-category" aria-invalid={fieldState.invalid} />
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )} />
              </div>
              <Controller name="description" control={form.control} render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="project-description">{locale === "sw" ? "Maelezo" : "Description"}</FieldLabel>
                  <Textarea {...field} id="project-description" rows={4} aria-invalid={fieldState.invalid} />
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )} />
              <Controller name="tags" control={form.control} render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="project-tags">{locale === "sw" ? "Vitambulisho (vitengwa na comma)" : "Tags (comma separated)"}</FieldLabel>
                  <Input {...field} id="project-tags" aria-invalid={fieldState.invalid} />
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Controller name="year" control={form.control} render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="project-year">{locale === "sw" ? "Mwaka" : "Year"}</FieldLabel>
                    <Input {...field} id="project-year" inputMode="numeric" aria-invalid={fieldState.invalid} />
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )} />
                <Controller name="sortOrder" control={form.control} render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="project-order">{locale === "sw" ? "Agizo" : "Sort order"}</FieldLabel>
                    <Input
                      id="project-order"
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
              <Controller name="published" control={form.control} render={({ field, fieldState }) => (
                <Field orientation="horizontal" data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="project-published">{locale === "sw" ? "Chapisha kwenye tovuti" : "Publish on website"}</FieldLabel>
                  <Switch
                    name={field.name}
                    id="project-published"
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
