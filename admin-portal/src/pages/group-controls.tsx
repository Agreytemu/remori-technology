import { useState } from "react";
import { useSearchParams } from "react-router-dom";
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
import { ErrorPanel, LoadingPanel } from "@/components/common/state-panels";
import { TransientFeedback } from "@/components/common/transient-feedback";
import {
  createGroupCode,
  createGroupInvitation,
  getAdminGroupMember,
  listAdminGroupMembers,
  listDisputes,
  listGroupCodes,
  listGroupInvitations,
  listGroups,
  listUsers,
  revokeGroupCode,
  revokeGroupInvitation,
  setGroupStatus,
  setUserStatus,
  updateDispute,
  type AdminMemberDetail,
  type MemberTransaction,
} from "@/features/admin/api";
import { errorMessage, isApiConfigured } from "@/lib/api";
import { labelRole, labelStatus, useLocale } from "@/lib/locale-context";

export function GroupControlsPage() {
  const { locale } = useLocale();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [groupId, setGroupId] = useState(() => searchParams.get("groupId") ?? "");
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [selectedMember, setSelectedMember] = useState<{ id: string; name: string } | null>(null);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "error" | "success"; message: string } | null>(null);

  const groups = useQuery({ queryKey: ["admin", "groups"], queryFn: listGroups, enabled: isApiConfigured });
  const users = useQuery({ queryKey: ["admin", "users"], queryFn: () => listUsers(), enabled: isApiConfigured });
  const members = useQuery({
    queryKey: ["admin", "group-members", groupId],
    queryFn: () => listAdminGroupMembers(groupId),
    enabled: Boolean(groupId) && isApiConfigured,
  });
  const invitations = useQuery({
    queryKey: ["admin", "group-invitations", groupId],
    queryFn: () => listGroupInvitations(groupId),
    enabled: Boolean(groupId) && isApiConfigured,
  });
  const codes = useQuery({
    queryKey: ["admin", "group-codes", groupId],
    queryFn: () => listGroupCodes(groupId),
    enabled: Boolean(groupId) && isApiConfigured,
  });
  const disputes = useQuery({ queryKey: ["admin", "disputes"], queryFn: () => listDisputes(), enabled: isApiConfigured });
  const memberDetail = useQuery({
    queryKey: ["admin", "group-member-detail", groupId, selectedMember?.id],
    queryFn: () => getAdminGroupMember(groupId, selectedMember!.id),
    enabled: Boolean(groupId && selectedMember) && isApiConfigured,
  });

  const refreshGroup = async () => {
    await queryClient.invalidateQueries({ queryKey: ["admin", "group-invitations", groupId] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "group-codes", groupId] });
    await queryClient.invalidateQueries({ queryKey: ["admin", "groups"] });
  };

  const statusMutation = useMutation({
    mutationFn: (status: "active" | "suspended" | "closed") => setGroupStatus(groupId, { status, reason, stepUpPassword: password }),
    onMutate: () => setFeedback(null),
    onSuccess: async () => {
      setFeedback({ tone: "success", message: locale === "sw" ? "Hali ya kikundi imesasishwa." : "Group status updated." });
      setPassword("");
      setReason("");
      await refreshGroup();
    },
    onError: (error) => setFeedback({ tone: "error", message: errorMessage(error) }),
  });

  const userMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "active" | "suspended" }) =>
      setUserStatus(id, { status, reason, stepUpPassword: password }),
    onMutate: () => setFeedback(null),
    onSuccess: async () => {
      setFeedback({ tone: "success", message: locale === "sw" ? "Hali ya mwanakikundi imesasishwa." : "Member status updated." });
      setPassword("");
      setReason("");
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (error) => setFeedback({ tone: "error", message: errorMessage(error) }),
  });

  const disputeMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "resolved" | "dismissed" | "under_review" }) =>
      updateDispute(id, { status, resolutionNote: reason }),
    onMutate: () => setFeedback(null),
    onSuccess: async () => {
      setFeedback({ tone: "success", message: locale === "sw" ? "Mgogoro umesasishwa." : "Dispute updated." });
      setReason("");
      await queryClient.invalidateQueries({ queryKey: ["admin", "disputes"] });
    },
    onError: (error) => setFeedback({ tone: "error", message: errorMessage(error) }),
  });

  const createCode = useMutation({
    mutationFn: () => createGroupCode(groupId),
    onSuccess: async (result) => {
      setFeedback({ tone: "success", message: `${locale === "sw" ? "Msimbo mpya" : "New code"}: ${result.code}` });
      await refreshGroup();
    },
    onError: (error) => setFeedback({ tone: "error", message: errorMessage(error) }),
  });

  const createInvitation = useMutation({
    mutationFn: () => createGroupInvitation(groupId, { maxUses: 1, expiresInDays: 7 }),
    onSuccess: async (result) => {
      setFeedback({ tone: "success", message: `${locale === "sw" ? "Mwaliko mpya" : "New invitation"}: ${result.code}` });
      await refreshGroup();
    },
    onError: (error) => setFeedback({ tone: "error", message: errorMessage(error) }),
  });

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="VICOBA"
        title={locale === "sw" ? "Udhibiti wa vikundi na wanakikundi" : "Group and member controls"}
        description={locale === "sw"
          ? "Simamia hali ya kikundi, misimbo, mialiko, wanakikundi na migogoro. Kila kitendo kinaandikwa kwenye kumbukumbu."
          : "Manage group status, codes, invitations, members and disputes. Every action is recorded in the audit log."}
      />
      <TransientFeedback
        title={feedback?.tone === "success" ? (locale === "sw" ? "Imefanikiwa" : "Saved") : (locale === "sw" ? "Imeshindikana" : "Failed")}
        message={feedback?.message ?? null}
        tone={feedback?.tone ?? "error"}
      />

      <Card>
        <CardHeader><CardTitle>{locale === "sw" ? "Chagua kikundi" : "Select group"}</CardTitle></CardHeader>
        <CardContent>
          {groups.isPending ? <LoadingPanel /> : null}
          {groups.isError ? <ErrorPanel message={errorMessage(groups.error)} onRetry={() => groups.refetch()} /> : null}
          <select
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
            value={groupId}
            onChange={(event) => setGroupId(event.target.value)}
          >
            <option value="">{locale === "sw" ? "— Chagua kikundi —" : "— Select a group —"}</option>
            {groups.data?.map((group) => <option key={group.id} value={group.id}>{group.name} · {labelStatus(locale, group.status)}</option>)}
          </select>
        </CardContent>
      </Card>

      {groupId ? (
        <>
          <Card>
            <CardHeader><CardTitle>{locale === "sw" ? "Hali na usimamizi" : "Status and management"}</CardTitle></CardHeader>
            <CardContent className="grid gap-3 md:grid-cols-2">
              <div className="grid gap-2">
                <Label>{locale === "sw" ? "Sababu" : "Reason"}</Label>
                <Textarea value={reason} onChange={(event) => setReason(event.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>{locale === "sw" ? "Nenosiri la uthibitisho" : "Step-up password"}</Label>
                <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2 md:col-span-2">
                {(["active", "suspended", "closed"] as const).map((status) => (
                  <Button
                    key={status}
                    variant={status === "suspended" ? "destructive" : "outline"}
                    size="sm"
                    disabled={!reason.trim() || !password || statusMutation.isPending}
                    onClick={() => statusMutation.mutate(status)}
                  >
                    {labelStatus(locale, status)}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {locale === "sw" ? "Msimbo wa kikundi" : "Group codes"}
                  <Button size="sm" disabled={createCode.isPending} onClick={() => createCode.mutate()}>
                    {locale === "sw" ? "Unda" : "Create"}
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {codes.isPending ? <LoadingPanel /> : null}
                <Table>
                  <TableHeader><TableRow><TableHead>{locale === "sw" ? "Msimbo" : "Code"}</TableHead><TableHead>{locale === "sw" ? "Hali" : "Status"}</TableHead><TableHead /></TableRow></TableHeader>
                  <TableBody>
                    {codes.data?.map((code) => (
                      <TableRow key={code.id}>
                        <TableCell className="font-mono font-medium">{code.code}</TableCell>
                        <TableCell><Badge variant={code.active ? "default" : "secondary"}>{labelStatus(locale, code.active ? "active" : "revoked")}</Badge></TableCell>
                        <TableCell className="text-right">
                          {code.active ? <Button size="sm" variant="destructive" onClick={() => revokeGroupCode(groupId, code.id).then(refreshGroup)}>{locale === "sw" ? "Simamisha" : "Revoke"}</Button> : null}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  {locale === "sw" ? "Mialiko" : "Invitations"}
                  <Button size="sm" disabled={createInvitation.isPending} onClick={() => createInvitation.mutate()}>
                    {locale === "sw" ? "Unda" : "Create"}
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {invitations.isPending ? <LoadingPanel /> : null}
                <Table>
                  <TableHeader><TableRow><TableHead>ID</TableHead><TableHead>{locale === "sw" ? "Matumizi" : "Uses"}</TableHead><TableHead>{locale === "sw" ? "Muda" : "Expiry"}</TableHead><TableHead /></TableRow></TableHeader>
                  <TableBody>
                    {invitations.data?.map((invitation) => (
                      <TableRow key={invitation.id}>
                        <TableCell className="font-mono text-xs">{invitation.id.slice(0, 8)}</TableCell>
                        <TableCell>{invitation.useCount}/{invitation.maxUses}</TableCell>
                        <TableCell>{new Date(invitation.expiresAt).toLocaleDateString()}</TableCell>
                        <TableCell className="text-right">
                          {!invitation.revokedAt ? (
                            <Button size="sm" variant="destructive" onClick={() => revokeGroupInvitation(groupId, invitation.id).then(refreshGroup)}>
                              {locale === "sw" ? "Simamisha" : "Revoke"}
                            </Button>
                          ) : <Badge variant="secondary">revoked</Badge>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>{locale === "sw" ? "Wanakikundi" : "Group members"}</CardTitle></CardHeader>
            <CardContent>
              {members.isPending ? <LoadingPanel /> : null}
              {members.isError ? <ErrorPanel message={errorMessage(members.error)} onRetry={() => members.refetch()} /> : null}
              <Table>
                <TableHeader><TableRow><TableHead>{locale === "sw" ? "Jina" : "Name"}</TableHead><TableHead>{locale === "sw" ? "Uthibiti" : "Verification"}</TableHead><TableHead>{locale === "sw" ? "Nafasi" : "Role"}</TableHead><TableHead /></TableRow></TableHeader>
                <TableBody>
                  {members.data?.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">{member.fullName}</TableCell>
                      <TableCell><Badge variant="outline">{member.verificationStatus}</Badge></TableCell>
                      <TableCell>{member.role}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" onClick={() => setSelectedMember({ id: member.id, name: member.fullName })}>
                          {locale === "sw" ? "Taarifa zake" : "Details"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      ) : null}

      <Card>
        <CardHeader><CardTitle>{locale === "sw" ? "Kumsimamisha mwanakikundi" : "Suspend a member"}</CardTitle></CardHeader>
        <CardContent>
          {users.isPending ? <LoadingPanel /> : null}
          <div className="grid gap-3 md:grid-cols-[1fr_auto]">
            <select
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              value={selectedUser ?? ""}
              onChange={(event) => setSelectedUser(event.target.value || null)}
            >
              <option value="">{locale === "sw" ? "— Chagua mwanakikundi —" : "— Select member —"}</option>
              {users.data?.map((user) => <option key={user.id} value={user.id}>{user.fullName} · {user.maskedPhone}</option>)}
            </select>
            <div className="flex gap-2">
              <Button size="sm" variant="destructive" disabled={!selectedUser || !reason.trim() || !password} onClick={() => userMutation.mutate({ id: selectedUser!, status: "suspended" })}>
                {locale === "sw" ? "Simamisha" : "Suspend"}
              </Button>
              <Button size="sm" variant="outline" disabled={!selectedUser || !reason.trim() || !password} onClick={() => userMutation.mutate({ id: selectedUser!, status: "active" })}>
                {locale === "sw" ? "Rudisha" : "Restore"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>{locale === "sw" ? "Migogoro" : "Disputes"}</CardTitle></CardHeader>
        <CardContent>
          {disputes.isPending ? <LoadingPanel /> : null}
          {disputes.isError ? <ErrorPanel message={errorMessage(disputes.error)} onRetry={() => disputes.refetch()} /> : null}
          <Table>
            <TableHeader><TableRow><TableHead>{locale === "sw" ? "Mada" : "Subject"}</TableHead><TableHead>{locale === "sw" ? "Kikundi" : "Group"}</TableHead><TableHead>{locale === "sw" ? "Hali" : "Status"}</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {disputes.data?.map((dispute) => (
                <TableRow key={dispute.id}>
                  <TableCell className="font-medium">{dispute.subject}</TableCell>
                  <TableCell>{dispute.groupName ?? "—"}</TableCell>
                  <TableCell><Badge variant="outline">{labelStatus(locale, dispute.status)}</Badge></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="outline" onClick={() => disputeMutation.mutate({ id: dispute.id, status: "under_review" })}>{locale === "sw" ? "Kagua" : "Review"}</Button>
                      <Button size="sm" variant="secondary" disabled={!reason.trim()} onClick={() => disputeMutation.mutate({ id: dispute.id, status: "resolved" })}>{locale === "sw" ? "Tatua" : "Resolve"}</Button>
                      <Button size="sm" variant="destructive" onClick={() => disputeMutation.mutate({ id: dispute.id, status: "dismissed" })}>{locale === "sw" ? "Funga" : "Dismiss"}</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(selectedMember)} onOpenChange={(open) => !open && setSelectedMember(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>{selectedMember?.name}</DialogTitle></DialogHeader>
          {memberDetail.isPending ? <LoadingPanel /> : null}
          {memberDetail.isError ? <ErrorPanel message={errorMessage(memberDetail.error)} /> : null}
          {memberDetail.data ? (
            <MemberDetailContent detail={memberDetail.data.member} transactions={memberDetail.data.transactions} locale={locale} />
          ) : null}
          <DialogFooter><Button variant="outline" onClick={() => setSelectedMember(null)}>{locale === "sw" ? "Funga" : "Close"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MemberDetailContent({
  detail,
  transactions,
  locale,
}: {
  detail: AdminMemberDetail;
  transactions: MemberTransaction[];
  locale: "sw" | "en";
}) {
  return (
    <div className="grid max-h-[70vh] gap-4 overflow-y-auto pr-1">
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">{locale === "sw" ? "Uthibitisho" : "Verification"}: {labelStatus(locale, detail.verificationStatus)}</Badge>
        <Badge variant="outline">{labelRole(locale, detail.role)}</Badge>
        <Badge variant="outline">{labelStatus(locale, detail.membershipStatus)}</Badge>
        <Badge variant="outline">{locale === "sw" ? "Hisa" : "Shares"}: {detail.totals.shares}</Badge>
        <Badge variant="outline">{locale === "sw" ? "Michango" : "Contributions"}: {detail.totals.contributions.toLocaleString()}</Badge>
        <Badge variant="outline">{locale === "sw" ? "Gawio" : "Dividends"}: {detail.totals.dividends.toLocaleString()}</Badge>
      </div>
      <div className="text-sm text-muted-foreground">
        {detail.memberNumber ? `${locale === "sw" ? "Namba ya mwanakikundi" : "Member number"}: ${detail.memberNumber} · ` : ""}
        {new Date(detail.joinedAt).toLocaleDateString()}
      </div>
      <Card>
        <CardHeader><CardTitle>{locale === "sw" ? "Miamala ya kikundi ya mwanakikundi" : "Member group transactions"}</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>{locale === "sw" ? "Tarehe" : "Date"}</TableHead><TableHead>{locale === "sw" ? "Muamala" : "Transaction"}</TableHead><TableHead>{locale === "sw" ? "Kiasi" : "Amount"}</TableHead><TableHead>{locale === "sw" ? "Hali" : "Status"}</TableHead></TableRow></TableHeader>
            <TableBody>
              {transactions.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-muted-foreground">{locale === "sw" ? "Hakuna miamala bado." : "No transactions yet."}</TableCell></TableRow>
              ) : null}
              {transactions.map((transaction, index) => (
                <TableRow key={`${transaction.createdAt}-${index}`}>
                  <TableCell>{new Date(transaction.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>{transaction.label}</TableCell>
                  <TableCell>{transaction.amount.toLocaleString()}</TableCell>
                  <TableCell><Badge variant="outline">{labelStatus(locale, transaction.status)}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
