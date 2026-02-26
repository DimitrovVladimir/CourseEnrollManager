import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import { format } from "date-fns";
import { bg } from "date-fns/locale";
import { MessageSquare, Check } from "lucide-react";

type FeedbackMessage = {
  id: string;
  paymentId: string;
  childId: string;
  childName: string;
  courseId: string | null;
  courseName: string | null;
  month: number;
  year: number;
  amountBGN: string;
  amountEUR: string;
  paymentType: "monthly" | "quarterly" | "yearly" | "textbooks";
  paidAt: string;
  status: "pending" | "sent";
  sentAt: string | null;
  createdAt: string;
};

export default function Feedback() {
  const { toast } = useToast();
  const { t } = useLanguage();

  const { data: messages = [], isLoading } = useQuery<FeedbackMessage[]>({
    queryKey: ["/api/feedback-messages"],
  });

  const sendMutation = useMutation({
    mutationFn: async (id: string) => await apiRequest("POST", `/api/feedback-messages/${id}/send`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback-messages"] });
      toast({ title: t("success.generic"), description: t("feedback.sent") });
    },
    onError: () => {
      toast({ title: t("error.generic"), description: t("feedback.errorSending"), variant: "destructive" });
    },
  });

  const getPaymentTypeLabel = (type: string) => {
    if (type === "monthly") return t("payment.monthly");
    if (type === "quarterly") return t("payment.quarterly");
    if (type === "yearly") return t("payment.yearly");
    if (type === "textbooks") return t("payment.textbooks");
    return type;
  };

  const getMonthName = (month: number) => t(`month.${month}`);

  const pendingMessages = messages.filter(m => m.status === "pending");
  const sentMessages = messages.filter(m => m.status === "sent");

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 md:p-8">
        <div className="animate-pulse space-y-4 sm:space-y-6">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold" data-testid="text-feedback-title">{t("feedback.title")}</h1>
        <p className="text-muted-foreground text-sm sm:text-base mt-1">{t("feedback.subtitle")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            {t("feedback.pending")}
            {pendingMessages.length > 0 && <Badge variant="secondary">{pendingMessages.length}</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pendingMessages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">{t("feedback.noPending")}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2 text-sm font-semibold">{t("label.child")}</th>
                    <th className="text-left p-2 text-sm font-semibold">{t("label.course")}</th>
                    <th className="text-left p-2 text-sm font-semibold">{t("label.month")}</th>
                    <th className="text-right p-2 text-sm font-semibold">{t("label.amount")}</th>
                    <th className="text-left p-2 text-sm font-semibold">{t("label.type")}</th>
                    <th className="text-left p-2 text-sm font-semibold">{t("label.date")}</th>
                    <th className="text-center p-2 text-sm font-semibold">{t("dashboard.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingMessages.map((message) => (
                    <tr key={message.id} className="border-b hover-elevate" data-testid={`pending-message-${message.id}`}>
                      <td className="p-2 text-sm" data-testid={`text-child-${message.id}`}>{message.childName}</td>
                      <td className="p-2 text-sm">{message.courseName || "-"}</td>
                      <td className="p-2 text-sm">{getMonthName(message.month)} {message.year}</td>
                      <td className="p-2 text-sm text-right">{message.amountBGN} лв / {message.amountEUR} €</td>
                      <td className="p-2 text-sm">
                        <Badge variant="outline" className="text-xs">{getPaymentTypeLabel(message.paymentType)}</Badge>
                      </td>
                      <td className="p-2 text-sm">{format(new Date(message.paidAt), "dd.MM.yyyy", { locale: bg })}</td>
                      <td className="p-2 text-center">
                        <Button size="sm" onClick={() => sendMutation.mutate(message.id)} disabled={sendMutation.isPending} data-testid={`button-send-${message.id}`}>
                          {t("feedback.sendFeedback")}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Check className="h-5 w-5" />
            {t("feedback.sent")}
            {sentMessages.length > 0 && <Badge variant="secondary">{sentMessages.length}</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {sentMessages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">{t("feedback.noSent")}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2 text-sm font-semibold">{t("label.child")}</th>
                    <th className="text-left p-2 text-sm font-semibold">{t("label.course")}</th>
                    <th className="text-left p-2 text-sm font-semibold">{t("label.month")}</th>
                    <th className="text-right p-2 text-sm font-semibold">{t("label.amount")}</th>
                    <th className="text-left p-2 text-sm font-semibold">{t("label.type")}</th>
                    <th className="text-left p-2 text-sm font-semibold">{t("feedback.paidAt")}</th>
                    <th className="text-left p-2 text-sm font-semibold">{t("feedback.sentAt")}</th>
                  </tr>
                </thead>
                <tbody>
                  {sentMessages.map((message) => (
                    <tr key={message.id} className="border-b hover-elevate" data-testid={`sent-message-${message.id}`}>
                      <td className="p-2 text-sm" data-testid={`text-sent-child-${message.id}`}>{message.childName}</td>
                      <td className="p-2 text-sm">{message.courseName || "-"}</td>
                      <td className="p-2 text-sm">{getMonthName(message.month)} {message.year}</td>
                      <td className="p-2 text-sm text-right">{message.amountBGN} лв / {message.amountEUR} €</td>
                      <td className="p-2 text-sm">
                        <Badge variant="outline" className="text-xs">{getPaymentTypeLabel(message.paymentType)}</Badge>
                      </td>
                      <td className="p-2 text-sm">{format(new Date(message.paidAt), "dd.MM.yyyy", { locale: bg })}</td>
                      <td className="p-2 text-sm">
                        {message.sentAt ? format(new Date(message.sentAt), "dd.MM.yyyy HH:mm", { locale: bg }) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
