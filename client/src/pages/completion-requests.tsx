import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import { Check, X } from "lucide-react";
import { formatDate } from "@/lib/date-utils";

interface CompletionRequest {
  id: string;
  taskId: string;
  taskTitle: string;
  requestedBy: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  requestedAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
}

export default function CompletionRequests() {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");

  const { data: requests = [], isLoading } = useQuery<CompletionRequest[]>({
    queryKey: ["/api/task-completion-requests"],
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("PATCH", `/api/task-completion-requests/${id}/approve`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/task-completion-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: t("success.generic"), description: t("completionReqs.approved") });
    },
    onError: (error: any) => {
      toast({ title: t("error.generic"), description: error.message || t("completionReqs.errorProcessing"), variant: "destructive" });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("PATCH", `/api/task-completion-requests/${id}/reject`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/task-completion-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: t("success.generic"), description: t("completionReqs.rejected") });
    },
    onError: (error: any) => {
      toast({ title: t("error.generic"), description: error.message || t("completionReqs.errorProcessing"), variant: "destructive" });
    },
  });

  const filteredRequests = requests.filter((req) => filter === "all" || req.status === filter);
  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const approvedCount = requests.filter((r) => r.status === "approved").length;
  const rejectedCount = requests.filter((r) => r.status === "rejected").length;

  const getStatusBadge = (status: string) => {
    if (status === "pending") return <Badge variant="secondary" data-testid="badge-status-pending">{t("status.pending")}</Badge>;
    if (status === "approved") return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200" data-testid="badge-status-approved">{t("status.approved")}</Badge>;
    if (status === "rejected") return <Badge variant="destructive" data-testid="badge-status-rejected">{t("status.rejected")}</Badge>;
    return <Badge>{status}</Badge>;
  };

  if (isLoading) return <div className="p-6"><p className="text-muted-foreground">{t("loading")}</p></div>;

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold" data-testid="text-completion-requests-title">{t("completionReqs.title")}</h1>
      </div>

      <div className="flex gap-2 flex-wrap">
        {(["pending", "all", "approved", "rejected"] as const).map((f) => (
          <Button key={f} variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)} size="sm" data-testid={`filter-${f}`}>
            {f === "pending" && `${t("status.pending")} (${pendingCount})`}
            {f === "all" && `${t("label.all")} (${requests.length})`}
            {f === "approved" && `${t("status.approved")} (${approvedCount})`}
            {f === "rejected" && `${t("status.rejected")} (${rejectedCount})`}
          </Button>
        ))}
      </div>

      <div className="space-y-3">
        {filteredRequests.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <p className="text-center text-muted-foreground" data-testid="text-no-requests">{t("completionReqs.noPending")}</p>
            </CardContent>
          </Card>
        ) : (
          filteredRequests.map((request) => (
            <Card key={request.id} className={request.status === "pending" ? "border-orange-200 bg-orange-50/30" : ""} data-testid={`request-card-${request.id}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-base" data-testid={`request-task-${request.id}`}>{request.taskTitle}</CardTitle>
                      {getStatusBadge(request.status)}
                      <Badge variant="outline" className="text-xs" data-testid={`badge-requested-by-${request.id}`}>
                        {t("label.requestedBy")}: {request.requestedBy}
                      </Badge>
                    </div>
                  </div>
                  {request.status === "pending" && (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => approveMutation.mutate(request.id)}
                        disabled={approveMutation.isPending || rejectMutation.isPending} data-testid={`button-approve-${request.id}`}
                        className="text-green-600 hover:text-green-700 hover:bg-green-50">
                        <Check className="h-4 w-4 mr-1" />{t("completionReqs.approve")}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => rejectMutation.mutate(request.id)}
                        disabled={approveMutation.isPending || rejectMutation.isPending} data-testid={`button-reject-${request.id}`}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50">
                        <X className="h-4 w-4 mr-1" />{t("action.reject")}
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">{t("label.reason")}:</p>
                    <p className="text-sm" data-testid={`request-reason-${request.id}`}>{request.reason}</p>
                  </div>
                  <div className="flex gap-4 text-xs text-muted-foreground flex-wrap">
                    <span data-testid={`request-date-${request.id}`}>{t("label.requestedAt")}: {formatDate(request.requestedAt)}</span>
                    {request.resolvedAt && (
                      <>
                        <span data-testid={`resolved-date-${request.id}`}>{t("label.resolvedAt")}: {formatDate(request.resolvedAt)}</span>
                        {request.resolvedBy && <span data-testid={`resolved-by-${request.id}`}>{t("label.resolvedBy")}: {request.resolvedBy}</span>}
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
