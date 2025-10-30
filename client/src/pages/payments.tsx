import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, CheckCircle2, XCircle } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate } from "@/lib/date-utils";

export default function Payments() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("11");
  const [selectedYear, setSelectedYear] = useState("2025");

  // TODO: remove mock functionality
  const payments = [
    {
      id: "1",
      studentName: "Петър Петров",
      parentName: "Иван Петров",
      course: "Математика",
      amount: "120.00",
      isPaid: true,
      paidAt: "2025-11-05",
    },
    {
      id: "2",
      studentName: "Анна Петрова",
      parentName: "Иван Петров",
      course: "Рисуване",
      amount: "80.00",
      isPaid: false,
      paidAt: null,
    },
    {
      id: "3",
      studentName: "Мария Георгиева",
      parentName: "Мария Георгиева",
      course: "Английски",
      amount: "100.00",
      isPaid: true,
      paidAt: "2025-11-03",
    },
  ];

  const filteredPayments = payments.filter((payment) =>
    payment.studentName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleMarkPaid = (paymentId: string) => {
    console.log("Marking payment as paid:", paymentId);
  };

  const months = [
    { value: "1", label: "Януари" },
    { value: "2", label: "Февруари" },
    { value: "3", label: "Март" },
    { value: "4", label: "Април" },
    { value: "5", label: "Май" },
    { value: "6", label: "Юни" },
    { value: "7", label: "Юли" },
    { value: "8", label: "Август" },
    { value: "9", label: "Септември" },
    { value: "10", label: "Октомври" },
    { value: "11", label: "Ноември" },
    { value: "12", label: "Декември" },
  ];

  const paidCount = payments.filter((p) => p.isPaid).length;
  const unpaidCount = payments.filter((p) => !p.isPaid).length;
  const totalAmount = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
  const paidAmount = payments
    .filter((p) => p.isPaid)
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  return (
    <div className="flex-1 space-y-6 p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-payments-title">Плащания</h1>
        <p className="text-muted-foreground">
          Проследяване на месечни плащания
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        <Card className="hover-elevate border-card-border shadow-sm">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-green-600 dark:text-green-500">{paidCount}</div>
            <p className="text-sm text-muted-foreground">Платени</p>
          </CardContent>
        </Card>
        <Card className="hover-elevate border-card-border shadow-sm">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold text-red-600 dark:text-red-500">{unpaidCount}</div>
            <p className="text-sm text-muted-foreground">Неплатени</p>
          </CardContent>
        </Card>
        <Card className="hover-elevate border-card-border shadow-sm">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{paidAmount.toFixed(2)} лв</div>
            <p className="text-sm text-muted-foreground">Събрани</p>
          </CardContent>
        </Card>
        <Card className="hover-elevate border-card-border shadow-sm">
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{totalAmount.toFixed(2)} лв</div>
            <p className="text-sm text-muted-foreground">Общо Очаквани</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-card-border shadow-sm">
        <CardHeader className="border-b border-border/50 bg-card/50">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Търсене по име на студент..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-payments"
              />
            </div>
            <div className="flex gap-2">
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-[140px]" data-testid="select-month">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {months.map((month) => (
                    <SelectItem key={month.value} value={month.value}>
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[100px]" data-testid="select-year">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2024">2024</SelectItem>
                  <SelectItem value="2025">2025</SelectItem>
                  <SelectItem value="2026">2026</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Студент</TableHead>
                <TableHead>Родител</TableHead>
                <TableHead>Курс</TableHead>
                <TableHead>Сума</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead>Дата на Плащане</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayments.map((payment) => (
                <TableRow key={payment.id} data-testid={`row-payment-${payment.id}`}>
                  <TableCell className="font-medium">{payment.studentName}</TableCell>
                  <TableCell>{payment.parentName}</TableCell>
                  <TableCell>{payment.course}</TableCell>
                  <TableCell>{payment.amount} лв</TableCell>
                  <TableCell>
                    <Badge
                      variant={payment.isPaid ? "default" : "secondary"}
                      data-testid={`badge-payment-status-${payment.id}`}
                    >
                      {payment.isPaid ? (
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Платено
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <XCircle className="h-3 w-3" />
                          Неплатено
                        </span>
                      )}
                    </Badge>
                  </TableCell>
                  <TableCell>{formatDate(payment.paidAt)}</TableCell>
                  <TableCell className="text-right">
                    {!payment.isPaid && (
                      <Button
                        size="sm"
                        onClick={() => handleMarkPaid(payment.id)}
                        data-testid={`button-mark-paid-${payment.id}`}
                      >
                        Маркирай Платено
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
