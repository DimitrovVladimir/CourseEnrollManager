import { StatCard } from "@/components/stat-card";
import { Users, GraduationCap, BookOpen, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  // TODO: remove mock functionality
  const stats = {
    totalStudents: 156,
    activeCourses: 8,
    activeTeachers: 12,
    paidThisMonth: 142,
  };

  const recentPayments = [
    { id: "1", student: "Иван Петров", course: "Математика", amount: "120 лв", status: "paid" },
    { id: "2", student: "Мария Георгиева", course: "Английски", amount: "100 лв", status: "paid" },
    { id: "3", student: "Георги Димитров", course: "Програмиране", amount: "150 лв", status: "unpaid" },
  ];

  return (
    <div className="flex-1 space-y-8 p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-dashboard-title">Табло</h1>
        <p className="text-muted-foreground">
          Преглед на системата за управление на курсове
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Общо Студенти"
          value={stats.totalStudents}
          icon={GraduationCap}
          testId="text-total-students"
        />
        <StatCard
          title="Активни Курсове"
          value={stats.activeCourses}
          icon={BookOpen}
          testId="text-active-courses"
        />
        <StatCard
          title="Активни Преподаватели"
          value={stats.activeTeachers}
          icon={Users}
          testId="text-active-teachers"
        />
        <StatCard
          title="Платени Този Месец"
          value={stats.paidThisMonth}
          icon={CheckCircle2}
          testId="text-paid-this-month"
        />
      </div>

      <Card className="border-card-border shadow-sm">
        <CardHeader className="border-b border-border/50 bg-card/50">
          <CardTitle>Последни Плащания</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="space-y-4">
            {recentPayments.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between gap-4"
                data-testid={`row-payment-${payment.id}`}
              >
                <div className="flex-1">
                  <p className="font-medium">{payment.student}</p>
                  <p className="text-sm text-muted-foreground">{payment.course}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">{payment.amount}</p>
                  <Badge
                    variant={payment.status === "paid" ? "default" : "secondary"}
                    className="mt-1"
                    data-testid={`badge-payment-status-${payment.id}`}
                  >
                    {payment.status === "paid" ? "Платено" : "Неплатено"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
