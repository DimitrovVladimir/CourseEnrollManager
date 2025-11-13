import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, TrendingUp, TrendingDown, Lock, Unlock, CheckCircle2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import type { Expense } from "@shared/schema";

export default function Statistics() {
  const { toast } = useToast();
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [isExpenseDialogOpen, setIsExpenseDialogOpen] = useState(false);
  const [isCloseMonthDialogOpen, setIsCloseMonthDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    description: "",
    amount: "",
    category: "",
    expenseDate: new Date().toISOString().split('T')[0],
  });

  const { data: statistics, isLoading: statsLoading } = useQuery<any>({
    queryKey: ["/api/statistics", selectedMonth, selectedYear],
    queryFn: async () => {
      const response = await fetch(`/api/statistics?month=${selectedMonth}&year=${selectedYear}`, {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    },
    enabled: !!selectedMonth && !!selectedYear,
  });

  const { data: expenses = [] } = useQuery<Expense[]>({
    queryKey: ["/api/expenses", selectedMonth, selectedYear],
    queryFn: async () => {
      const response = await fetch(`/api/expenses?month=${selectedMonth}&year=${selectedYear}`, {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      return response.json();
    },
    enabled: !!selectedMonth && !!selectedYear,
  });

  const createExpenseMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return apiRequest("POST", "/api/expenses", {
        ...data,
        month: selectedMonth,
        year: selectedYear,
        amount: parseFloat(data.amount),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/statistics"] });
      toast({
        title: "Успех",
        description: "Разходът беше добавен успешно",
      });
      setIsExpenseDialogOpen(false);
      setFormData({
        description: "",
        amount: "",
        category: "",
        expenseDate: new Date().toISOString().split('T')[0],
      });
    },
    onError: () => {
      toast({
        title: "Грешка",
        description: "Възникна грешка при добавяне на разход",
        variant: "destructive",
      });
    },
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/expenses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/statistics"] });
      toast({
        title: "Успех",
        description: "Разходът беше изтрит успешно",
      });
    },
    onError: () => {
      toast({
        title: "Грешка",
        description: "Възникна грешка при изтриване на разход",
        variant: "destructive",
      });
    },
  });

  const closeMonthMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/close-month", {
        month: selectedMonth,
        year: selectedYear,
      });
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/statistics"] });
      toast({
        title: "Успех",
        description: data.message || "Месецът беше успешно затворен",
      });
      setIsCloseMonthDialogOpen(false);
    },
    onError: () => {
      toast({
        title: "Грешка",
        description: "Възникна грешка при затваряне на месец",
        variant: "destructive",
      });
    },
  });

  const reopenMonthMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("DELETE", `/api/closed-statistics/${selectedMonth}/${selectedYear}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/statistics"] });
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      toast({
        title: "Успех",
        description: "Месецът беше успешно отворен за редакция",
      });
    },
    onError: () => {
      toast({
        title: "Грешка",
        description: "Възникна грешка при отваряне на месец",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createExpenseMutation.mutate(formData);
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Сигурни ли сте, че искате да изтриете този разход?")) {
      deleteExpenseMutation.mutate(id);
    }
  };

  const monthNames = [
    "Януари", "Февруари", "Март", "Април", "Май", "Юни",
    "Юли", "Август", "Септември", "Октомври", "Ноември", "Декември"
  ];

  // Expenses are already filtered by server
  const currentMonthExpenses = expenses;

  return (
    <div className="flex-1 space-y-4 sm:space-y-6 p-4 sm:p-6 md:p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" data-testid="text-statistics-title">
              Статистика
            </h1>
            {statistics?.isClosed && (
              <div className="flex items-center gap-2 px-3 py-1 bg-green-100 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-md text-sm font-medium">
                <CheckCircle2 className="h-4 w-4" />
                Затворен
              </div>
            )}
          </div>
          <p className="text-sm sm:text-base text-muted-foreground">
            {statistics?.isClosed ? 
              `Архивна статистика - ${statistics.monthName}` :
              "Приходи и разходи по месеци"
            }
          </p>
        </div>
        <div className="flex gap-2">
          <Select
            value={selectedMonth.toString()}
            onValueChange={(v) => setSelectedMonth(parseInt(v))}
          >
            <SelectTrigger className="w-[140px]" data-testid="select-month">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {monthNames.map((month, index) => (
                <SelectItem key={index} value={(index + 1).toString()}>
                  {month}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={selectedYear.toString()}
            onValueChange={(v) => setSelectedYear(parseInt(v))}
          >
            <SelectTrigger className="w-[100px]" data-testid="select-year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[2024, 2025, 2026].map((year) => (
                <SelectItem key={year} value={year.toString()}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {!statistics?.isClosed ? (
            <Button 
              onClick={() => setIsCloseMonthDialogOpen(true)} 
              variant="default"
              size="sm"
              data-testid="button-close-month"
            >
              <Lock className="h-4 w-4 mr-2" />
              Затвори месеца
            </Button>
          ) : (
            <Button 
              onClick={() => {
                if (window.confirm("Сигурни ли сте, че искате да отворите този месец за редакция?")) {
                  reopenMonthMutation.mutate();
                }
              }}
              variant="outline"
              size="sm"
              data-testid="button-reopen-month"
            >
              <Unlock className="h-4 w-4 mr-2" />
              Отвори за редакция
            </Button>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-card-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Приходи</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {statistics?.income.total.toFixed(2) || "0.00"} лв
            </div>
            <p className="text-xs text-muted-foreground">
              {statistics?.income.payments || 0} плащания
            </p>
          </CardContent>
        </Card>

        <Card className="border-card-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Разходи</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {statistics?.expenses.total.toFixed(2) || "0.00"} лв
            </div>
            <p className="text-xs text-muted-foreground">
              Общо разходи
            </p>
          </CardContent>
        </Card>

        <Card className="border-card-border">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Нетна Печалба</CardTitle>
            {(statistics?.netProfit || 0) >= 0 ? (
              <TrendingUp className="h-4 w-4 text-green-600" />
            ) : (
              <TrendingDown className="h-4 w-4 text-red-600" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${
              (statistics?.netProfit || 0) >= 0 ? "text-green-600" : "text-red-600"
            }`}>
              {statistics?.netProfit.toFixed(2) || "0.00"} лв
            </div>
            <p className="text-xs text-muted-foreground">
              {(statistics?.netProfit || 0) >= 0 ? "Печалба" : "Загуба"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Expenses Breakdown */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Fixed Expenses */}
        <Card className="border-card-border shadow-sm">
          <CardHeader className="border-b border-border/50 bg-card/50">
            <CardTitle>Постоянни Разходи</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Наем</span>
                <span className="font-semibold">{statistics?.expenses.fixed.rent || 0} лв</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Франчайз</span>
                <span className="font-semibold">{statistics?.expenses.fixed.franchise || 0} лв</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">
                  Осигуровки + счет. ({statistics?.expenses.fixed.teacherCount || 0} учители)
                </span>
                <span className="font-semibold">{statistics?.expenses.fixed.socialSecurity || 0} лв</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Счетоводство</span>
                <span className="font-semibold">{statistics?.expenses.fixed.accounting || 0} лв</span>
              </div>
              <div className="border-t pt-3 mt-3 flex justify-between items-center">
                <span className="font-semibold">Общо Постоянни</span>
                <span className="text-lg font-bold">{statistics?.expenses.fixed.total.toFixed(2) || "0.00"} лв</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Salaries */}
        <Card className="border-card-border shadow-sm">
          <CardHeader className="border-b border-border/50 bg-card/50">
            <CardTitle>Заплати</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Заплати преподаватели</span>
                <span className="text-lg font-bold">{statistics?.expenses.salaries.toFixed(2) || "0.00"} лв</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Автоматично изчислени на база уникални деца × ставка (50 лв или 23 лв)
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Manual Expenses */}
      <Card className="border-card-border shadow-sm">
        <CardHeader className="border-b border-border/50 bg-card/50 flex flex-row items-center justify-between">
          <CardTitle>Ръчни Разходи</CardTitle>
          <Button 
            onClick={() => setIsExpenseDialogOpen(true)} 
            size="sm" 
            data-testid="button-add-expense"
            disabled={statistics?.isClosed}
          >
            <Plus className="h-4 w-4 mr-2" />
            Добави Разход
          </Button>
        </CardHeader>
        <CardContent className="p-0 md:p-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Описание</TableHead>
                <TableHead>Категория</TableHead>
                <TableHead>Дата</TableHead>
                <TableHead className="text-right">Сума</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentMonthExpenses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    Няма добавени ръчни разходи за този месец
                  </TableCell>
                </TableRow>
              ) : (
                currentMonthExpenses.map((expense) => (
                  <TableRow key={expense.id} data-testid={`row-expense-${expense.id}`}>
                    <TableCell className="font-medium">{expense.description}</TableCell>
                    <TableCell>{expense.category || "-"}</TableCell>
                    <TableCell>{new Date(expense.expenseDate).toLocaleDateString('bg-BG')}</TableCell>
                    <TableCell className="text-right font-semibold">{parseFloat(expense.amount).toFixed(2)} лв</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(expense.id)}
                        data-testid={`button-delete-expense-${expense.id}`}
                        disabled={statistics?.isClosed}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {currentMonthExpenses.length > 0 && (
            <div className="px-6 py-4 border-t">
              <div className="flex justify-between items-center">
                <span className="font-semibold">Общо Ръчни Разходи</span>
                <span className="text-lg font-bold">{statistics?.expenses.manual.total.toFixed(2) || "0.00"} лв</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Expense Dialog */}
      <Dialog open={isExpenseDialogOpen} onOpenChange={setIsExpenseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добави Разход</DialogTitle>
            <DialogDescription>
              Добавете нов ръчен разход за {monthNames[selectedMonth - 1]} {selectedYear}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="description">Описание*</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                  data-testid="input-expense-description"
                />
              </div>
              <div>
                <Label htmlFor="amount">Сума (лв)*</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  required
                  data-testid="input-expense-amount"
                />
              </div>
              <div>
                <Label htmlFor="category">Категория*</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                  required
                >
                  <SelectTrigger data-testid="select-expense-category">
                    <SelectValue placeholder="Изберете категория" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Електричество">Електричество</SelectItem>
                    <SelectItem value="Вода">Вода</SelectItem>
                    <SelectItem value="Реклама">Реклама</SelectItem>
                    <SelectItem value="Гориво">Гориво</SelectItem>
                    <SelectItem value="Учебници">Учебници</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="expenseDate">Дата*</Label>
                <Input
                  id="expenseDate"
                  type="date"
                  value={formData.expenseDate}
                  onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })}
                  required
                  data-testid="input-expense-date"
                />
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsExpenseDialogOpen(false)}
                data-testid="button-cancel-expense"
              >
                Отказ
              </Button>
              <Button
                type="submit"
                data-testid="button-save-expense"
                disabled={createExpenseMutation.isPending}
              >
                Запази
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Close Month Confirmation Dialog */}
      <Dialog open={isCloseMonthDialogOpen} onOpenChange={setIsCloseMonthDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Затвори месеца</DialogTitle>
            <DialogDescription>
              Сигурни ли сте, че искате да затворите {monthNames[selectedMonth - 1]} {selectedYear}?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-accent/10 border border-accent/20 rounded-md p-4">
              <p className="text-sm">
                След затваряне на месеца:
              </p>
              <ul className="text-sm mt-2 space-y-1 list-disc list-inside">
                <li>Всички данни ще бъдат съхранени</li>
                <li>Ще може да отворите месеца отново ако е необходимо</li>
                <li>Статистиката ще бъде достъпна като архив</li>
              </ul>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium">Приходи:</p>
                <p className="text-lg font-bold text-green-600">{statistics?.income.total.toFixed(2) || "0.00"} лв</p>
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium">Разходи:</p>
                <p className="text-lg font-bold text-red-600">{statistics?.expenses.total.toFixed(2) || "0.00"} лв</p>
              </div>
              <div className="space-y-1 col-span-2">
                <p className="text-sm font-medium">Нетна Печалба:</p>
                <p className={`text-xl font-bold ${(statistics?.netProfit || 0) >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {statistics?.netProfit.toFixed(2) || "0.00"} лв
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCloseMonthDialogOpen(false)}
              data-testid="button-cancel-close-month"
            >
              Отказ
            </Button>
            <Button
              onClick={() => closeMonthMutation.mutate()}
              disabled={closeMonthMutation.isPending}
              data-testid="button-confirm-close-month"
            >
              <Lock className="h-4 w-4 mr-2" />
              Затвори месеца
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
