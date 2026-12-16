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
import { decideIdentityReview, getIdentityReview, listIdentityReviews } from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { labelStatus, useLocale } from "@/lib/locale-context";

export function ReviewsPage() {
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decision, setDecision] = useState<"approve" | "reject" | "request_more_information">("approve");
  const [internalNote, setInternalNote] = useState("");
  const [applicantNote, setApplicantNote] = useState("");
  const [stepUpPassword, setStepUpPassword] = useState("");
  const [mutationError, setMutationError] = useState<string | null>(null);

  const reviews = useQuery({
    queryKey: ["admin", "identity-reviews"],
    queryFn: () => listIdentityReviews(),
    enabled: isApiConfigured,
  });
  const detail = useQuery({
    queryKey: ["admin", "identity-review", selectedId],
    queryFn: () => getIdentityReview(selectedId!),
    enabled: Boolean(selectedId) && isApiConfigured,
  });
  const submit = useMutation({
    mutationFn: () => decideIdentityReview(selectedId!, {
      decision,
      internalNote,
      applicantVisibleNote: applicantNote,
      stepUpPassword,
    }),
    onMutate: () => setMutationError(null),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "identity-reviews"] });
      setSelectedId(null);
      setInternalNote("");
      setApplicantNote("");
      setStepUpPassword("");
    },
    onError: (error) => setMutationError(errorMessage(error)),
  });

  const close = () => {
    setSelectedId(null);
    setMutationError(null);
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={locale === "sw" ? "Usalama na utambulisho" : "Identity and leadership"}
        title={locale === "sw" ? "Foleni ya uhakiki" : "Review queue"}
        description={locale === "sw" ? "Maombi ya uongozi wa kikundi yanakaguliwa na watu. Ushahidi utaonekana tu kupitia njia salama ya uhakiki." : "Leadership applications are reviewed by staff. Evidence is not exposed without the secured evidence workflow."}
      />
      <TransientFeedback
        title={locale === "sw" ? "Uamuzi umeshindikana" : "Decision failed"}
        message={mutationError}
      />
      {reviews.isPending ? <LoadingPanel /> : null}
      {reviews.isError ? <ErrorPanel message={errorMessage(reviews.error)} onRetry={() => reviews.refetch()} /> : null}
      {reviews.isSuccess && reviews.data.length === 0 ? (
        <EmptyPanel
          title={locale === "sw" ? "Hakuna maombi yanayosubiri" : "No applications pending"}
          description={locale === "sw" ? "Foleni ni safi." : "The review queue is clear."}
        />
      ) : null}
      {reviews.isSuccess && reviews.data.length > 0 ? (
        <Card>
          <CardHeader><CardTitle>{locale === "sw" ? "Maombi" : "Applications"}</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{locale === "sw" ? "Mwombaji" : "Applicant"}</TableHead>
                  <TableHead>{locale === "sw" ? "Aina" : "Type"}</TableHead>
                  <TableHead>{locale === "sw" ? "Kikundi" : "Group"}</TableHead>
                  <TableHead>{locale === "sw" ? "Hali" : "Status"}</TableHead>
                  <TableHead className="text-right">{locale === "sw" ? "Kitendo" : "Action"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reviews.data.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className="font-medium">{item.applicant.name}</div>
                      <div className="text-xs text-muted-foreground">{item.applicant.maskedPhone}</div>
                    </TableCell>
                    <TableCell>{item.requestType === "create_group" ? (locale === "sw" ? "Anzisha kikundi" : "Create group") : (locale === "sw" ? "Omba kuwa kiongozi" : "Become leader")}</TableCell>
                    <TableCell>{item.groupName}</TableCell>
                    <TableCell><Badge variant="outline">{labelStatus(locale, item.status)}</Badge></TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => setSelectedId(item.id)}>
                        {locale === "sw" ? "Fungua" : "Open"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      <Dialog open={Boolean(selectedId)} onOpenChange={(open) => !open && close()}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{locale === "sw" ? "Uhakiki wa ombi" : "Application review"}</DialogTitle></DialogHeader>
          {detail.isPending ? <LoadingPanel /> : null}
          {detail.isError ? <ErrorPanel message={errorMessage(detail.error)} /> : null}
          {detail.isSuccess ? (
            <div className="grid gap-5">
              <div className="grid gap-1 text-sm">
                <div><strong>{detail.data.applicant.name}</strong></div>
                <div className="text-muted-foreground">{detail.data.applicant.maskedPhone}</div>
                <div>{detail.data.groupName}</div>
              </div>
              <div className="grid gap-2">
                <Label>{locale === "sw" ? "Uamuzi" : "Decision"}</Label>
                <div className="flex flex-wrap gap-2">
                  {(["approve", "reject", "request_more_information"] as const).map((value) => (
                    <Button key={value} type="button" variant={decision === value ? (value === "reject" ? "destructive" : "default") : "outline"} onClick={() => setDecision(value)}>
                      {value === "approve"
                        ? locale === "sw" ? "Kubali" : "Approve"
                        : value === "reject"
                          ? locale === "sw" ? "Kataa" : "Reject"
                          : locale === "sw" ? "Omba taarifa zaidi" : "Request info"}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="grid gap-2">
                <Label>{locale === "sw" ? "Maelezo ya ndani" : "Internal note"}</Label>
                <Textarea value={internalNote} onChange={(event) => setInternalNote(event.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>{locale === "sw" ? "Maelezo kwa mwombaji" : "Applicant-visible note"}</Label>
                <Textarea value={applicantNote} onChange={(event) => setApplicantNote(event.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>{locale === "sw" ? "Nenosiri kwa uthibitisho wa ziada" : "Password for step-up"}</Label>
                <Input type="password" value={stepUpPassword} onChange={(event) => setStepUpPassword(event.target.value)} />
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={close}>{locale === "sw" ? "Ghairi" : "Cancel"}</Button>
            <Button
              variant={decision === "reject" ? "destructive" : "default"}
              disabled={!selectedId || !internalNote.trim() || !stepUpPassword || submit.isPending}
              onClick={() => submit.mutate()}
            >
              {submit.isPending ? "..." : locale === "sw" ? "Hifadhi uamuzi" : "Submit decision"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
