import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/common/page-header";
import { EmptyPanel, ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { TransientFeedback } from "@/components/common/transient-feedback";
import {
  activateGroupApplication,
  getGroupApplication,
  listGroupApplications,
  openApplicationDocument,
  reviewGroupApplication,
  verifyApplicationDocument,
  type GroupApplicationDetail,
} from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { labelRole, labelStatus, useLocale } from "@/lib/locale-context";

type Decision = "under_review" | "request_changes" | "approve" | "reject";

export function GroupApplicationsPage() {
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [decision, setDecision] = useState<Decision>("approve");
  const [internalNote, setInternalNote] = useState("");
  const [applicantNote, setApplicantNote] = useState("");
  const [password, setPassword] = useState("");
  const [documentPassword, setDocumentPassword] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "error" | "success"; message: string } | null>(null);

  const applications = useQuery({
    queryKey: ["admin", "group-applications", status],
    queryFn: () => listGroupApplications(status || undefined),
    enabled: isApiConfigured,
  });
  const detail = useQuery({
    queryKey: ["admin", "group-application", selectedId],
    queryFn: () => getGroupApplication(selectedId!),
    enabled: Boolean(selectedId) && isApiConfigured,
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "group-applications"] });
    if (selectedId) await queryClient.invalidateQueries({ queryKey: ["admin", "group-application", selectedId] });
  };

  const review = useMutation({
    mutationFn: () => reviewGroupApplication(reviewId!, {
      decision,
      internalNote,
      applicantVisibleNote: applicantNote,
      stepUpPassword: password,
    }),
    onMutate: () => setFeedback(null),
    onSuccess: async () => {
      setFeedback({ tone: "success", message: locale === "sw" ? "Uamuzi umehifadhiwa." : "Decision saved." });
      setReviewId(null);
      setInternalNote("");
      setApplicantNote("");
      setPassword("");
      await refresh();
    },
    onError: (error) => setFeedback({ tone: "error", message: errorMessage(error) }),
  });

  const activate = useMutation({
    mutationFn: (id: string) => activateGroupApplication(id, password),
    onMutate: () => setFeedback(null),
    onSuccess: async (result) => {
      setFeedback({
        tone: "success",
        message: locale === "sw"
          ? `Kikundi kimeanzishwa (${result.groupId.slice(0, 8)}).`
          : `Group activated (${result.groupId.slice(0, 8)}).`,
      });
      setPassword("");
      await refresh();
    },
    onError: (error) => setFeedback({ tone: "error", message: errorMessage(error) }),
  });

  const verifyDocument = useMutation({
    mutationFn: (input: { documentId: string; decision: "verified" | "rejected" }) =>
      verifyApplicationDocument(selectedId!, input.documentId, {
        decision: input.decision,
        stepUpPassword: documentPassword,
      }),
    onMutate: () => setFeedback(null),
    onSuccess: async () => {
      setFeedback({ tone: "success", message: locale === "sw" ? "Nyaraka zimesasishwa." : "Document updated." });
      setDocumentPassword("");
      await refresh();
    },
    onError: (error) => setFeedback({ tone: "error", message: errorMessage(error) }),
  });

  const openDocument = async (documentId: string) => {
    try {
      await openApplicationDocument(selectedId!, documentId);
    } catch (error) {
      setFeedback({ tone: "error", message: errorMessage(error) });
    }
  };

  const closeDetail = () => {
    setSelectedId(null);
    setDocumentPassword("");
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="VICOBA"
        title={locale === "sw" ? "Maombi ya kuanzisha vikundi" : "Group creation applications"}
        description={locale === "sw"
          ? "Maombi yanakaguliwa na admin. Kikundi hakijaanzishwa wala kusajiliwa kisheria hadi admin athibitishe nyaraka na akaanzishe kikundi."
          : "Applications are reviewed by staff. A group is neither active nor legally registered until documents are verified and staff activate it."}
      />
      <TransientFeedback
        title={feedback?.tone === "success" ? (locale === "sw" ? "Imefanikiwa" : "Saved") : (locale === "sw" ? "Imeshindikana" : "Failed")}
        message={feedback?.message ?? null}
        tone={feedback?.tone ?? "error"}
      />
      <div className="flex flex-wrap gap-2">
        {["", "submitted", "under_review", "changes_required", "approved", "rejected"].map((value) => (
          <Button key={value || "all"} size="sm" variant={status === value ? "default" : "outline"} onClick={() => setStatus(value)}>
            {value || (locale === "sw" ? "Zote" : "All")}
          </Button>
        ))}
      </div>
      {applications.isPending ? <LoadingPanel /> : null}
      {applications.isError ? <ErrorPanel message={errorMessage(applications.error)} onRetry={() => applications.refetch()} /> : null}
      {applications.isSuccess && applications.data.length === 0 ? (
        <EmptyPanel title={locale === "sw" ? "Hakuna maombi" : "No applications"} />
      ) : null}
      {applications.isSuccess && applications.data.length > 0 ? (
        <Card>
          <CardHeader><CardTitle>{locale === "sw" ? "Foleni ya maombi" : "Application queue"}</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{locale === "sw" ? "Kikundi" : "Group"}</TableHead>
                  <TableHead>{locale === "sw" ? "Mwombaji" : "Applicant"}</TableHead>
                  <TableHead>{locale === "sw" ? "Usajili" : "Registration"}</TableHead>
                  <TableHead>{locale === "sw" ? "Hali" : "Status"}</TableHead>
                  <TableHead>{locale === "sw" ? "Hati" : "Docs"}</TableHead>
                  <TableHead className="text-right">{locale === "sw" ? "Kitendo" : "Action"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.data.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.groupName}</TableCell>
                    <TableCell>{item.applicantName}<div className="text-xs text-muted-foreground">{item.applicantPhone}</div></TableCell>
                    <TableCell><Badge variant="outline">{labelStatus(locale, item.registrationStatus)}</Badge></TableCell>
                    <TableCell>
                      <Badge variant={item.status === "approved" ? "default" : item.status === "rejected" ? "destructive" : "secondary"}>
                        {labelStatus(locale, item.status)}
                      </Badge>
                      <div className="text-xs text-muted-foreground">{labelStatus(locale, item.platformActivationStatus)}</div>
                    </TableCell>
                    <TableCell>{item.documentCount}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setSelectedId(item.id)}>
                          {locale === "sw" ? "Fungua" : "Open"}
                        </Button>
                        {item.status !== "rejected" && item.status !== "approved" ? (
                          <Button size="sm" onClick={() => { setReviewId(item.id); setDecision("approve"); }}>
                            {locale === "sw" ? "Kagua" : "Review"}
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      <Dialog open={Boolean(reviewId)} onOpenChange={(open) => !open && setReviewId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{locale === "sw" ? "Uamuzi wa maombi" : "Application decision"}</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="flex flex-wrap gap-2">
              {(["under_review", "request_changes", "approve", "reject"] as Decision[]).map((value) => (
                <Button key={value} type="button" size="sm" variant={decision === value ? "default" : "outline"} onClick={() => setDecision(value)}>
                  {value.replace(/_/g, " ")}
                </Button>
              ))}
            </div>
            <div className="grid gap-2">
              <Label>{locale === "sw" ? "Maelezo ya ndani" : "Internal note"}</Label>
              <Textarea value={internalNote} onChange={(event) => setInternalNote(event.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>{locale === "sw" ? "Ujumbe kwa mwombaji" : "Applicant-visible note"}</Label>
              <Textarea value={applicantNote} onChange={(event) => setApplicantNote(event.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label>{locale === "sw" ? "Nenosiri la uthibitisho" : "Step-up password"}</Label>
              <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewId(null)}>{locale === "sw" ? "Ghairi" : "Cancel"}</Button>
            <Button
              disabled={!internalNote.trim() || !password || review.isPending}
              onClick={() => review.mutate()}
            >
              {review.isPending ? "..." : locale === "sw" ? "Hifadhi uamuzi" : "Submit decision"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DetailDialog
        detail={detail.data}
        loading={detail.isPending}
        error={detail.isError ? errorMessage(detail.error) : null}
        onClose={closeDetail}
        onOpenDocument={(id) => void openDocument(id)}
        verifyDocument={(documentId, decisionValue) => verifyDocument.mutate({ documentId, decision: decisionValue })}
        documentPassword={documentPassword}
        setDocumentPassword={setDocumentPassword}
        activatePassword={password}
        setActivatePassword={setPassword}
        onActivate={() => selectedId && activate.mutate(selectedId)}
        activating={activate.isPending}
        locale={locale}
      />
    </div>
  );
}

function DetailDialog({
  detail,
  loading,
  error,
  onClose,
  onOpenDocument,
  verifyDocument,
  documentPassword,
  setDocumentPassword,
  activatePassword,
  setActivatePassword,
  onActivate,
  activating,
  locale,
}: {
  detail: GroupApplicationDetail | undefined;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onOpenDocument: (documentId: string) => void;
  verifyDocument: (documentId: string, decision: "verified" | "rejected") => void;
  documentPassword: string;
  setDocumentPassword: (value: string) => void;
  activatePassword: string;
  setActivatePassword: (value: string) => void;
  onActivate: () => void;
  activating: boolean;
  locale: "sw" | "en";
}) {
  return (
    <Dialog open={Boolean(detail || loading || error)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{detail?.groupName ?? (locale === "sw" ? "Ombi la kikundi" : "Group application")}</DialogTitle>
        </DialogHeader>
        {loading ? <LoadingPanel /> : null}
        {error ? <ErrorPanel message={error} /> : null}
        {detail ? (
          <div className="grid max-h-[70vh] gap-5 overflow-y-auto pr-1">
            <div className="grid gap-1 text-sm">
              <div><strong>{detail.applicant.name}</strong> · {detail.applicant.maskedPhone}</div>
              <div className="text-muted-foreground">
                {[detail.region, detail.district, detail.ward, detail.village].filter(Boolean).join(", ")}
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">{labelStatus(locale, detail.registrationStatus)}</Badge>
                <Badge variant="outline">{labelStatus(locale, detail.status)}</Badge>
                <Badge variant="outline">{labelStatus(locale, detail.platformActivationStatus)}</Badge>
              </div>
              {detail.registrationNumber ? (
                <div className="text-muted-foreground">
                  {locale === "sw" ? "Namba ya usajili" : "Registration number"}: {detail.registrationNumber} · {detail.registeringAuthority}
                </div>
              ) : null}
            </div>

            <Card>
              <CardHeader><CardTitle>{locale === "sw" ? "Waanzilishi" : "Founding members"}</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow><TableHead>{locale === "sw" ? "Jina" : "Name"}</TableHead><TableHead>{locale === "sw" ? "Simu" : "Phone"}</TableHead><TableHead>{locale === "sw" ? "Nafasi" : "Role"}</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {detail.members.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell>{member.fullName}</TableCell>
                        <TableCell>{member.phone || "—"}</TableCell>
                        <TableCell>{member.role ? labelRole(locale, member.role) : (locale === "sw" ? "Mwanakikundi" : "Member")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>{locale === "sw" ? "Nyaraka" : "Documents"}</CardTitle></CardHeader>
              <CardContent className="grid gap-3">
                {detail.documents.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {locale === "sw" ? "Hakuna nyaraka zilizopakiwa." : "No documents uploaded."}
                  </p>
                ) : null}
                {detail.documents.map((document) => (
                  <div key={document.id} className="flex flex-wrap items-center gap-2 rounded-md border p-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{document.fileName}</div>
                      <div className="text-xs text-muted-foreground">
                        {document.kind} · {document.verificationStatus} · {Math.ceil(document.sizeBytes / 1024)} KB
                      </div>
                      {document.reviewerNote ? <div className="text-xs text-muted-foreground">{document.reviewerNote}</div> : null}
                    </div>
                    {document.hasContent ? (
                      <Button variant="outline" size="sm" onClick={() => onOpenDocument(document.id)}>
                        {locale === "sw" ? "Fungua" : "Open"}
                      </Button>
                    ) : null}
                    <Button variant="secondary" size="sm" disabled={!documentPassword} onClick={() => verifyDocument(document.id, "verified")}>
                      {locale === "sw" ? "Thibitisha" : "Verify"}
                    </Button>
                    <Button variant="destructive" size="sm" disabled={!documentPassword} onClick={() => verifyDocument(document.id, "rejected")}>
                      {locale === "sw" ? "Kataa" : "Reject"}
                    </Button>
                  </div>
                ))}
                <div className="grid gap-2">
                  <Label>{locale === "sw" ? "Nenosiri la uthibitisho wa nyaraka" : "Step-up password for document decisions"}</Label>
                  <Input type="password" value={documentPassword} onChange={(event) => setDocumentPassword(event.target.value)} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>{locale === "sw" ? "Historia ya ukaguzi" : "Review history"}</CardTitle></CardHeader>
              <CardContent className="grid gap-2 text-sm">
                {detail.reviews.length === 0 ? (
                  <span className="text-muted-foreground">{locale === "sw" ? "Hakuna uamuzi bado." : "No decisions yet."}</span>
                ) : null}
                {detail.reviews.map((review) => (
                  <div key={review.id}>
                    <Badge variant="outline">{review.decision}</Badge> · {review.reviewer} · {new Date(review.createdAt).toLocaleString()}
                    <div className="text-muted-foreground">{review.internalNote}</div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {detail.status === "approved" && detail.platformActivationStatus !== "active" ? (
              <Card>
                <CardHeader><CardTitle>{locale === "sw" ? "Anzisha kikundi kwenye mfumo" : "Activate group on platform"}</CardTitle></CardHeader>
                <CardContent className="grid gap-3">
                  <p className="text-sm text-muted-foreground">
                    {locale === "sw"
                      ? "Hatua hii inaunda kikundi halisi, uanachama wa kiongozi na rekodi ya hali ya usajili. Msimbo wa kikundi si usajili wa kisheria."
                      : "This creates the real group, leader membership and registration status record. A group code is not legal registration."}
                  </p>
                  <Input type="password" placeholder={locale === "sw" ? "Nenosiri la uthibitisho" : "Step-up password"} value={activatePassword} onChange={(event) => setActivatePassword(event.target.value)} />
                  <Button disabled={!activatePassword || activating} onClick={onActivate}>
                    {activating ? "..." : locale === "sw" ? "Anzisha kikundi" : "Activate group"}
                  </Button>
                </CardContent>
              </Card>
            ) : null}
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{locale === "sw" ? "Funga" : "Close"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
