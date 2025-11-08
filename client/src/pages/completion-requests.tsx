import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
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
      toast({
        title: "Успех",
        description: "Заявката е одобрена и задачата е маркирана като завършена",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Грешка при обработка на заявката",
        variant: "destructive",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("PATCH", `/api/task-completion-requests/${id}/reject`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/task-completion-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({
        title: "Успех",
        description: "Заявката е отказана",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Грешка при обработка на заявката",
        variant: "destructive",
      });
    },
  });

  const filteredRequests = requests.filter((req) => {
    if (filter === "all") return true;
    return req.status === filter;
  });

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const approvedCount = requests.filter((r) => r.status === "approved").length;
  const rejectedCount = requests.filter((r) => r.status === "rejected").length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="secondary" data-testid={`badge-status-pending`}>Чакаща</Badge>;
      case "approved":
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200" data-testid={`badge-status-approved`}>Одобрена</Badge>;
      case "rejected":
        return <Badge variant="destructive" data-testid={`badge-status-rejected`}>Отказана</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <p className="text-muted-foreground" data-testid="text-loading">Зареждане...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold" data-testid="text-completion-requests-title">
            Заявки за завършване
          </h1>
          <p className="text-muted-foreground mt-1">
            Преглед и одобрение на заявки за завършване от преподаватели
          </p>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        <Button
          variant={filter === "pending" ? "default" : "outline"}
          onClick={() => setFilter("pending")}
          size="sm"
          data-testid="filter-pending"
        >
          Чакащи ({pendingCount})
        </Button>
        <Button
          variant={filter === "all" ? "default" : "outline"}
          onClick={() => setFilter("all")}
          size="sm"
          data-testid="filter-all"
        >
          Всички ({requests.length})
        </Button>
        <Button
          variant={filter === "approved" ? "default" : "outline"}
          onClick={() => setFilter("approved")}
          size="sm"
          data-testid="filter-approved"
        >
          Одобрени ({approvedCount})
        </Button>
        <Button
          variant={filter === "rejected" ? "default" : "outline"}
          onClick={() => setFilter("rejected")}
          size="sm"
          data-testid="filter-rejected"
        >
          Отказани ({rejectedCount})
        </Button>
      </div>

      <div className="space-y-3">
        {filteredRequests.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <p className="text-center text-muted-foreground" data-testid="text-no-requests">
                Няма налични заявки
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredRequests.map((request) => (
            <Card
              key={request.id}
              className={`${request.status === "pending" ? "border-orange-200 bg-orange-50/30" : ""}`}
              data-testid={`request-card-${request.id}`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-base" data-testid={`request-task-${request.id}`}>
                        {request.taskTitle}
                      </CardTitle>
                      {getStatusBadge(request.status)}
                      <Badge variant="outline" className="text-xs" data-testid={`badge-requested-by-${request.id}`}>
                        От: {request.requestedBy}
                      </Badge>
                    </div>
                  </div>
                  {request.status === "pending" && (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => approveMutation.mutate(request.id)}
                        disabled={approveMutation.isPending || rejectMutation.isPending}
                        data-testid={`button-approve-${request.id}`}
                        className="text-green-600 hover:text-green-700 hover:bg-green-50"
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Одобри
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => rejectMutation.mutate(request.id)}
                        disabled={approveMutation.isPending || rejectMutation.isPending}
                        data-testid={`button-reject-${request.id}`}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <X className="h-4 w-4 mr-1" />
                        Откажи
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Причина:</p>
                    <p className="text-sm" data-testid={`request-reason-${request.id}`}>{request.reason}</p>
                  </div>
                  <div className="flex gap-4 text-xs text-muted-foreground flex-wrap">
                    <span data-testid={`request-date-${request.id}`}>
                      Заявена: {formatDate(request.requestedAt)}
                    </span>
                    {request.resolvedAt && (
                      <>
                        <span data-testid={`resolved-date-${request.id}`}>
                          Решена: {formatDate(request.resolvedAt)}
                        </span>
                        {request.resolvedBy && (
                          <span data-testid={`resolved-by-${request.id}`}>
                            От: {request.resolvedBy}
                          </span>
                        )}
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
