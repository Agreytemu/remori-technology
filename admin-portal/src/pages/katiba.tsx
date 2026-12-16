import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/common/page-header";
import { ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { TransientFeedback } from "@/components/common/transient-feedback";
import {
  defaultDocumentContentUrl,
  getDefaultDocument,
  setDefaultDocumentPublished,
  uploadDefaultDocument,
} from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { useLocale } from "@/lib/locale-context";

export function KatibaPage() {
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("Katiba ya VICOBA Kidigitali");
  const [description, setDescription] = useState("Katiba na kanuni za msingi zinazotumika na vikundi vyote.");
  const [feedback, setFeedback] = useState<{ tone: "error" | "success"; message: string } | null>(null);

  const document = useQuery({
    queryKey: ["admin", "default-document", "default_katiba"],
    queryFn: getDefaultDocument,
    enabled: isApiConfigured,
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "default-document"] });
  };

  const upload = useMutation({
    mutationFn: () => {
      const file = fileRef.current?.files?.[0];
      if (!file) throw new Error(locale === "sw" ? "Chagua faili la PDF kwanza." : "Choose a PDF file first.");
      return uploadDefaultDocument(file, title, description);
    },
    onMutate: () => setFeedback(null),
    onSuccess: async () => {
      setFeedback({
        tone: "success",
        message: locale === "sw" ? "Katiba ya default imehifadhiwa." : "Default constitution saved.",
      });
      if (fileRef.current) fileRef.current.value = "";
      await refresh();
    },
    onError: (error) => setFeedback({ tone: "error", message: errorMessage(error) }),
  });

  const publish = useMutation({
    mutationFn: (published: boolean) => setDefaultDocumentPublished(published),
    onMutate: () => setFeedback(null),
    onSuccess: async () => {
      setFeedback({ tone: "success", message: locale === "sw" ? "Hali imesasishwa." : "Visibility updated." });
      await refresh();
    },
    onError: (error) => setFeedback({ tone: "error", message: errorMessage(error) }),
  });

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="VICOBA"
        title={locale === "sw" ? "Katiba ya VICOBA Kidigitali" : "Default VICOBA constitution"}
        description={locale === "sw"
          ? "PDF hii ndiyo katiba ya msingi inayotumika na vikundi. Ikiwa admin ameichapisha, inaonekana kwenye maeneo yote yaliyotengwa na admin."
          : "This PDF is the default constitution used by groups. When published by admin, it appears everywhere admin has placed it."}
      />
      <TransientFeedback
        title={feedback?.tone === "success" ? (locale === "sw" ? "Imefanikiwa" : "Saved") : (locale === "sw" ? "Imeshindikana" : "Failed")}
        message={feedback?.message ?? null}
        tone={feedback?.tone ?? "error"}
      />
      {document.isPending ? <LoadingPanel /> : null}
      {document.isError ? <ErrorPanel message={errorMessage(document.error)} onRetry={() => document.refetch()} /> : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            {locale === "sw" ? "Katiba iliyopo" : "Current constitution"}
            {document.data ? (
              <Badge variant={document.data.published ? "default" : "secondary"}>
                {document.data.published ? (locale === "sw" ? "Imechapishwa" : "Published") : (locale === "sw" ? "Imefichwa" : "Hidden")}
              </Badge>
            ) : null}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm">
          {document.data ? (
            <>
              <div><strong>{document.data.title}</strong></div>
              <div className="text-muted-foreground">{document.data.description}</div>
              <div className="text-muted-foreground">
                {document.data.fileName} · {Math.ceil(document.data.sizeBytes / 1024)} KB · {new Date(document.data.updatedAt).toLocaleString()}
              </div>
              {document.data.uploadedBy ? <div className="text-muted-foreground">{locale === "sw" ? "Ilipakiwa na" : "Uploaded by"}: {document.data.uploadedBy}</div> : null}
              {document.data.published ? (
                <div>
                  <a className="underline underline-offset-4" href={defaultDocumentContentUrl()} target="_blank" rel="noreferrer">
                    {locale === "sw" ? "Fungua PDF ya katiba" : "Open constitution PDF"}
                  </a>
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={publish.isPending}
                  onClick={() => publish.mutate(!document.data!.published)}
                >
                  {document.data.published
                    ? (locale === "sw" ? "Ficha kwenye programu" : "Hide in app")
                    : (locale === "sw" ? "Chapisha kwenye programu" : "Publish to app")}
                </Button>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">
              {locale === "sw" ? "Hakuna katiba ya default iliyopakiwa bado." : "No default constitution has been uploaded yet."}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{locale === "sw" ? "Pakia / badala na PDF" : "Upload / replace PDF"}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label>{locale === "sw" ? "Kichwa" : "Title"}</Label>
            <Input value={title} onChange={(event) => setTitle(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>{locale === "sw" ? "Maelezo" : "Description"}</Label>
            <Input value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label>{locale === "sw" ? "Faili la PDF (max 12 MB)" : "PDF file (max 12 MB)"}</Label>
            <Input ref={fileRef} type="file" accept="application/pdf,.pdf" />
          </div>
          <div>
            <Button disabled={upload.isPending} onClick={() => upload.mutate()}>
              {upload.isPending ? "..." : locale === "sw" ? "Hifadhi katiba" : "Save constitution"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
