import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Plus, Pencil, Trash2, Search, ChevronsUpDown, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/date-utils";
import { useLanguage } from "@/lib/i18n";

type Child = {
  id: string;
  fullName: string;
  birthDate: string;
  parentId: string;
  isTwin: boolean;
  createdAt: string;
};

type Course = {
  id: string;
  name: string;
  monthlyFee: string;
  createdAt: string;
};

type Payment = {
  id: string;
  childId: string;
  childName: string | null;
  courseId: string | null;
  courseName: string | null;
  month: number;
  year: number;
  amountBGN: string;
  amountEUR: string;
  paymentType: "monthly" | "quarterly" | "yearly" | "textbooks";
  includesTextbooks: boolean;
  paidAt: string;
  notes: string | null;
  createdAt: string;
};

const MONTH_KEYS = [
  "month.1", "month.2", "month.3", "month.4", "month.5", "month.6",
  "month.7", "month.8", "month.9", "month.10", "month.11", "month.12",
];

// Pricing structure
const PRICING = {
  monthly: { bgn: 154, eur: 79 },
  quarterly: { bgn: 416, eur: 213 },
  yearly: { bgn: 1114, eur: 570 },
  textbooks: { bgn: 60, eur: 30 },
  twin1Course: { bgn: 293, eur: 150 },
  twin2Courses: { bgn: 555, eur: 284 },
  twin3Courses: { bgn: 786, eur: 402 },
  threeCourses: { bgn: 400, eur: 205 },
};

type UnpaidFee = {
  childId: string;
  childName: string;
  courseId: string;
  courseName: string;
  isTwin: boolean;
  amountBGN: number;
  amountEUR: number;
};

export default function Payments() {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [childComboboxOpen, setChildComboboxOpen] = useState(false);
  const [childSearchTerm, setChildSearchTerm] = useState("");
  const [courseComboboxOpen, setCourseComboboxOpen] = useState(false);
  const [courseSearchTerm, setCourseSearchTerm] = useState("");
  const [unpaidDialogOpen, setUnpaidDialogOpen] = useState(false);
  const [selectedMonthForUnpaid, setSelectedMonthForUnpaid] = useState<{ month: number; year: number } | null>(null);

  const [formData, setFormData] = useState({
    childId: "",
    courseId: "",
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    amountBGN: "",
    amountEUR: "",
    paymentType: "monthly" as "monthly" | "quarterly" | "yearly" | "textbooks",
    includesTextbooks: false,
    paidAt: new Date().toISOString().split("T")[0],
    notes: "",
  });

  const { data: payments = [], isLoading: paymentsLoading } = useQuery<Payment[]>({
    queryKey: ["/api/payments"],
  });

  const { data: children = [] } = useQuery<Child[]>({
    queryKey: ["/api/children"],
  });

  const { data: courses = [] } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const { data: enrollments = [] } = useQuery<any[]>({
    queryKey: ["/api/enrollments"],
  });

  const childCourses = formData.childId
    ? enrollments
        .filter(e => e.childId === formData.childId && e.status === 'active')
        .map(e => courses.find(c => c.id === e.courseId))
        .filter(Boolean)
    : [];

  useEffect(() => {
    if (formData.childId && formData.paymentType) {
      const child = children.find(c => c.id === formData.childId);
      if (!child) return;
      
      let bgn = 0;
      let eur = 0;
      
      if (formData.paymentType === 'textbooks') {
        bgn = PRICING.textbooks.bgn;
        eur = PRICING.textbooks.eur;
      } else if (formData.paymentType === 'quarterly') {
        bgn = PRICING.quarterly.bgn;
        eur = PRICING.quarterly.eur;
      } else if (formData.paymentType === 'yearly') {
        bgn = PRICING.yearly.bgn;
        eur = PRICING.yearly.eur;
      } else {
        if (child.isTwin) {
          bgn = PRICING.twin1Course.bgn;
          eur = PRICING.twin1Course.eur;
        } else {
          bgn = PRICING.monthly.bgn;
          eur = PRICING.monthly.eur;
        }
      }
      
      setFormData(prev => ({
        ...prev,
        amountBGN: bgn.toString(),
        amountEUR: eur.toString(),
      }));
    }
  }, [formData.childId, formData.courseId, formData.paymentType, children, enrollments, courses]);

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return await apiRequest("POST", "/api/payments", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
      toast({ title: t("payment.addedSuccess") });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: t("error.generic"),
        description: error.message || t("payment.errorAdding"),
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<typeof formData> }) => {
      return await apiRequest("PATCH", `/api/payments/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
      toast({ title: t("payment.editedSuccess") });
      setEditingPayment(null);
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: t("error.generic"),
        description: error.message || t("payment.errorEditing"),
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/payments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payments"] });
      toast({ title: t("payment.deletedSuccess") });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: t("error.generic"),
        description: error.message || t("payment.errorDeleting"),
      });
    },
  });

  const resetForm = () => {
    setFormData({
      childId: "",
      courseId: "",
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
      amountBGN: "",
      amountEUR: "",
      paymentType: "monthly",
      includesTextbooks: false,
      paidAt: new Date().toISOString().split("T")[0],
      notes: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingPayment) {
      updateMutation.mutate({ id: editingPayment.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (payment: Payment) => {
    setEditingPayment(payment);
    setFormData({
      childId: payment.childId,
      courseId: payment.courseId || "",
      month: payment.month,
      year: payment.year,
      amountBGN: payment.amountBGN,
      amountEUR: payment.amountEUR,
      paymentType: payment.paymentType,
      includesTextbooks: payment.includesTextbooks,
      paidAt: payment.paidAt,
      notes: payment.notes || "",
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm(t("payment.deleteConfirm"))) {
      deleteMutation.mutate(id);
    }
  };

  const filteredPayments = payments.filter((payment) => {
    const searchLower = searchTerm.toLowerCase();
    const monthLabel = t(MONTH_KEYS[payment.month - 1] as any).toLowerCase();
    return (
      payment.childName?.toLowerCase().includes(searchLower) ||
      payment.courseName?.toLowerCase().includes(searchLower) ||
      monthLabel.includes(searchLower)
    );
  });

  const filteredChildren = children.filter((child) =>
    child.fullName.toLowerCase().includes(childSearchTerm.toLowerCase())
  );

  const filteredChildCourses = childCourses.filter((course: any) =>
    course?.name.toLowerCase().includes(courseSearchTerm.toLowerCase())
  );

  const paymentCoversMonth = (payment: Payment, targetMonth: number, targetYear: number): boolean => {
    const paymentMonth = payment.month;
    const paymentYear = payment.year;
    
    if (payment.paymentType === 'monthly') {
      return paymentMonth === targetMonth && paymentYear === targetYear;
    }
    
    if (payment.paymentType === 'quarterly') {
      for (let i = 0; i < 3; i++) {
        let coveredMonth = paymentMonth + i;
        let coveredYear = paymentYear;
        if (coveredMonth > 12) { coveredMonth -= 12; coveredYear += 1; }
        if (coveredMonth === targetMonth && coveredYear === targetYear) return true;
      }
      return false;
    }
    
    if (payment.paymentType === 'yearly') {
      for (let i = 0; i < 12; i++) {
        let coveredMonth = paymentMonth + i;
        let coveredYear = paymentYear;
        if (coveredMonth > 12) { coveredMonth -= 12; coveredYear += 1; }
        if (coveredMonth === targetMonth && coveredYear === targetYear) return true;
      }
      return false;
    }
    
    return false;
  };

  const getUnpaidFees = (month: number, year: number): UnpaidFee[] => {
    const unpaidFees: UnpaidFee[] = [];
    const activeEnrollments = enrollments.filter(e => e.status === 'active');
    
    activeEnrollments.forEach((enrollment: any) => {
      const child = children.find(c => c.id === enrollment.childId);
      const course = courses.find(c => c.id === enrollment.courseId);
      if (!child || !course) return;
      
      const hasPaid = payments.some(
        p => p.childId === enrollment.childId && p.courseId === enrollment.courseId && paymentCoversMonth(p, month, year)
      );
      
      if (!hasPaid) {
        const amountBGN = child.isTwin ? PRICING.twin1Course.bgn : PRICING.monthly.bgn;
        const amountEUR = child.isTwin ? PRICING.twin1Course.eur : PRICING.monthly.eur;
        unpaidFees.push({
          childId: child.id,
          childName: child.fullName,
          courseId: course.id,
          courseName: course.name,
          isTwin: child.isTwin,
          amountBGN,
          amountEUR,
        });
      }
    });
    
    return unpaidFees;
  };

  const calculateMonthStats = (month: number, year: number) => {
    const totalEnrollments = enrollments.filter(e => e.status === 'active').length;
    let paidCount = 0;
    enrollments.filter(e => e.status === 'active').forEach((enrollment: any) => {
      const hasPaid = payments.some(
        p => p.childId === enrollment.childId && p.courseId === enrollment.courseId && paymentCoversMonth(p, month, year)
      );
      if (hasPaid) paidCount++;
    });
    const remaining = totalEnrollments - paidCount;
    const percentage = totalEnrollments > 0 ? Math.round((paidCount / totalEnrollments) * 100) : 0;
    return { totalEnrollments, paidCount, remaining, percentage };
  };

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const previousMonth = currentMonth === 1 ? 12 : currentMonth - 1;
  const previousYear = currentMonth === 1 ? currentYear - 1 : currentYear;
  const nextMonth = currentMonth === 12 ? 1 : currentMonth + 1;
  const nextYear = currentMonth === 12 ? currentYear + 1 : currentYear;

  const previousStats = calculateMonthStats(previousMonth, previousYear);
  const currentStats = calculateMonthStats(currentMonth, currentYear);
  const nextStats = calculateMonthStats(nextMonth, nextYear);

  if (paymentsLoading) {
    return <div className="p-6">{t("label.loading")}</div>;
  }

  const getPaymentTypeLabel = (type: string) => {
    const typeMap: Record<string, string> = {
      monthly: t("payment.monthly"),
      quarterly: t("payment.quarterly"),
      yearly: t("payment.yearly"),
      textbooks: t("payment.textbooks"),
    };
    return typeMap[type] || type;
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold">{t("payment.title")}</h1>
          <p className="text-muted-foreground mt-1">
            {t("payment.subtitle")}
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingPayment(null);
            resetForm();
            setIsDialogOpen(true);
          }}
          data-testid="button-add-payment"
        >
          <Plus className="h-4 w-4 mr-2" />
          {t("payment.addPayment")}
        </Button>
      </div>

      {/* Monthly Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Previous Month */}
        <Card className="border-card-border">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium text-muted-foreground">
                {t(MONTH_KEYS[previousMonth - 1] as any)} {previousYear}
              </h3>
              <Badge variant={previousStats.percentage >= 80 ? "default" : previousStats.percentage >= 50 ? "secondary" : "destructive"}>
                {previousStats.percentage}%
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("payment.paid")}:</span>
                <span className="font-semibold text-green-600 dark:text-green-400">{previousStats.paidCount}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("payment.remaining")}:</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-1 px-2 font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 underline decoration-dashed underline-offset-2 hover:decoration-solid cursor-pointer"
                  onClick={() => {
                    setSelectedMonthForUnpaid({ month: previousMonth, year: previousYear });
                    setUnpaidDialogOpen(true);
                  }}
                  disabled={previousStats.remaining === 0}
                  data-testid="button-unpaid-previous"
                >
                  {previousStats.remaining}
                </Button>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("label.total")}:</span>
                <span className="font-semibold">{previousStats.totalEnrollments}</span>
              </div>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${previousStats.percentage}%` }} />
            </div>
          </CardContent>
        </Card>

        {/* Current Month */}
        <Card className="border-primary/50 shadow-md">
          <CardHeader className="pb-3 bg-primary/5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                {t(MONTH_KEYS[currentMonth - 1] as any)} {currentYear}
              </h3>
              <Badge variant={currentStats.percentage >= 80 ? "default" : currentStats.percentage >= 50 ? "secondary" : "destructive"}>
                {currentStats.percentage}%
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("payment.paid")}:</span>
                <span className="font-semibold text-green-600 dark:text-green-400">{currentStats.paidCount}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("payment.remaining")}:</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-1 px-2 font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 underline decoration-dashed underline-offset-2 hover:decoration-solid cursor-pointer"
                  onClick={() => {
                    setSelectedMonthForUnpaid({ month: currentMonth, year: currentYear });
                    setUnpaidDialogOpen(true);
                  }}
                  disabled={currentStats.remaining === 0}
                  data-testid="button-unpaid-current"
                >
                  {currentStats.remaining}
                </Button>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("label.total")}:</span>
                <span className="font-semibold">{currentStats.totalEnrollments}</span>
              </div>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${currentStats.percentage}%` }} />
            </div>
          </CardContent>
        </Card>

        {/* Next Month */}
        <Card className="border-card-border">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium text-muted-foreground">
                {t(MONTH_KEYS[nextMonth - 1] as any)} {nextYear}
              </h3>
              <Badge variant={nextStats.percentage >= 80 ? "default" : nextStats.percentage >= 50 ? "secondary" : "destructive"}>
                {nextStats.percentage}%
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("payment.paid")}:</span>
                <span className="font-semibold text-green-600 dark:text-green-400">{nextStats.paidCount}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("payment.remaining")}:</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-1 px-2 font-semibold text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 underline decoration-dashed underline-offset-2 hover:decoration-solid cursor-pointer"
                  onClick={() => {
                    setSelectedMonthForUnpaid({ month: nextMonth, year: nextYear });
                    setUnpaidDialogOpen(true);
                  }}
                  disabled={nextStats.remaining === 0}
                  data-testid="button-unpaid-next"
                >
                  {nextStats.remaining}
                </Button>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("label.total")}:</span>
                <span className="font-semibold">{nextStats.totalEnrollments}</span>
              </div>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${nextStats.percentage}%` }} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-card-border shadow-sm">
        <CardHeader className="border-b border-border/50 bg-card/50">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("payment.searchPlaceholder")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-payments"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 md:p-6">
          {/* Mobile Card View */}
          <div className="md:hidden space-y-3 p-4">
            {filteredPayments.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">{t("payment.noPayments")}</p>
            ) : (
              filteredPayments.map((payment) => (
                <Card key={payment.id} className="p-4" data-testid={`row-payment-${payment.id}`}>
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold truncate">{payment.childName}</h3>
                        <p className="text-sm text-muted-foreground truncate">
                          {payment.courseName || "—"}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9"
                          onClick={() => handleEdit(payment)}
                          data-testid={`button-edit-payment-${payment.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9"
                          onClick={() => handleDelete(payment.id)}
                          data-testid={`button-delete-payment-${payment.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <p className="text-muted-foreground">{t("label.month")}:</p>
                        <p className="font-medium">{t(MONTH_KEYS[payment.month - 1] as any)} {payment.year}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{t("label.amount")}:</p>
                        <p className="font-medium">{payment.amountBGN} {t("label.bgn")} / {payment.amountEUR} €</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{t("label.type")}:</p>
                        <p className="font-medium">{getPaymentTypeLabel(payment.paymentType)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">{t("label.paidAt")}:</p>
                        <p className="font-medium">{formatDate(payment.paidAt)}</p>
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("label.child")}</TableHead>
                  <TableHead>{t("label.course")}</TableHead>
                  <TableHead>{t("label.month")}</TableHead>
                  <TableHead>{t("label.year")}</TableHead>
                  <TableHead>{t("label.amount")}</TableHead>
                  <TableHead>{t("label.type")}</TableHead>
                  <TableHead>{t("label.paidAt")}</TableHead>
                  <TableHead className="text-right">{t("label.actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPayments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground">
                      {t("payment.noPayments")}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPayments.map((payment) => (
                    <TableRow key={payment.id} data-testid={`row-payment-${payment.id}`}>
                      <TableCell className="font-medium">{payment.childName}</TableCell>
                      <TableCell>{payment.courseName || "—"}</TableCell>
                      <TableCell>{t(MONTH_KEYS[payment.month - 1] as any)}</TableCell>
                      <TableCell>{payment.year}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{payment.amountBGN} {t("label.bgn")}</span>
                          <span className="text-sm text-muted-foreground">{payment.amountEUR} €</span>
                        </div>
                      </TableCell>
                      <TableCell>{getPaymentTypeLabel(payment.paymentType)}</TableCell>
                      <TableCell>{formatDate(payment.paidAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(payment)}
                            data-testid={`button-edit-payment-${payment.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(payment.id)}
                            data-testid={`button-delete-payment-${payment.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingPayment ? t("payment.editPayment") : t("payment.addPayment")}
            </DialogTitle>
            <DialogDescription>
              {t("payment.enterData")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="child">{t("label.child")}*</Label>
                  <Popover
                    open={childComboboxOpen}
                    onOpenChange={(open) => {
                      setChildComboboxOpen(open);
                      if (!open) setChildSearchTerm("");
                    }}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={childComboboxOpen}
                        className="w-full justify-between"
                        data-testid="select-child"
                      >
                        {formData.childId
                          ? children.find((child) => child.id === formData.childId)?.fullName
                          : t("action.selectChild")}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0">
                      <Command>
                        <CommandInput
                          placeholder={t("action.search")}
                          value={childSearchTerm}
                          onValueChange={setChildSearchTerm}
                        />
                        <CommandEmpty>{t("payment.noChildFound")}</CommandEmpty>
                        <CommandGroup className="max-h-64 overflow-auto">
                          {filteredChildren.map((child) => (
                            <CommandItem
                              key={child.id}
                              value={child.fullName}
                              onSelect={() => {
                                setFormData({ ...formData, childId: child.id });
                                setChildComboboxOpen(false);
                                setChildSearchTerm("");
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.childId === child.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {child.fullName}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                <div>
                  <Label htmlFor="course">{t("label.course")}*</Label>
                  <Popover
                    open={courseComboboxOpen}
                    onOpenChange={(open) => {
                      setCourseComboboxOpen(open);
                      if (!open) setCourseSearchTerm("");
                    }}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={courseComboboxOpen}
                        className="w-full justify-between"
                        data-testid="select-course"
                        disabled={!formData.childId}
                      >
                        {formData.courseId
                          ? childCourses.find((course: any) => course?.id === formData.courseId)?.name
                          : formData.childId 
                            ? childCourses.length > 0 
                              ? t("action.selectCourse")
                              : t("children.noActiveEnrollments")
                            : t("payment.selectChildFirst")}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0">
                      <Command>
                        <CommandInput
                          placeholder={t("action.search")}
                          value={courseSearchTerm}
                          onValueChange={setCourseSearchTerm}
                        />
                        <CommandEmpty>{t("payment.noCourseFound")}</CommandEmpty>
                        <CommandGroup className="max-h-64 overflow-auto">
                          {filteredChildCourses.map((course: any) => (
                            <CommandItem
                              key={course.id}
                              value={course.name}
                              onSelect={() => {
                                setFormData({ ...formData, courseId: course.id });
                                setCourseComboboxOpen(false);
                                setCourseSearchTerm("");
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.courseId === course.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {course.name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="month">{t("label.month")}*</Label>
                  <Select
                    value={String(formData.month)}
                    onValueChange={(value) => setFormData({ ...formData, month: parseInt(value) })}
                  >
                    <SelectTrigger data-testid="select-month">
                      <SelectValue placeholder={t("action.selectMonth")} />
                    </SelectTrigger>
                    <SelectContent>
                      {MONTH_KEYS.map((key, idx) => (
                        <SelectItem key={idx + 1} value={String(idx + 1)}>
                          {t(key as any)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="year">{t("label.year")}*</Label>
                  <Input
                    id="year"
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                    min={2020}
                    max={2100}
                    required
                    data-testid="input-year"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="amountBGN">{t("payment.amountBGN")}*</Label>
                  <Input
                    id="amountBGN"
                    type="number"
                    step="0.01"
                    value={formData.amountBGN}
                    onChange={(e) => setFormData({ ...formData, amountBGN: e.target.value })}
                    placeholder="0.00"
                    required
                    data-testid="input-amount-bgn"
                  />
                </div>

                <div>
                  <Label htmlFor="amountEUR">{t("payment.amountEUR")}*</Label>
                  <Input
                    id="amountEUR"
                    type="number"
                    step="0.01"
                    value={formData.amountEUR}
                    onChange={(e) => setFormData({ ...formData, amountEUR: e.target.value })}
                    placeholder="0.00"
                    required
                    data-testid="input-amount-eur"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="paymentType">{t("label.paymentType")}*</Label>
                  <Select
                    value={formData.paymentType}
                    onValueChange={(value: any) => setFormData({ ...formData, paymentType: value })}
                  >
                    <SelectTrigger data-testid="select-payment-type">
                      <SelectValue placeholder={t("action.selectType")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">{t("payment.monthly")}</SelectItem>
                      <SelectItem value="quarterly">{t("payment.quarterly")}</SelectItem>
                      <SelectItem value="yearly">{t("payment.yearly")}</SelectItem>
                      <SelectItem value="textbooks">{t("payment.textbooks")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="paidAt">{t("payment.paidAt")}*</Label>
                  <Input
                    id="paidAt"
                    type="date"
                    value={formData.paidAt}
                    onChange={(e) => setFormData({ ...formData, paidAt: e.target.value })}
                    required
                    data-testid="input-paid-at"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="notes">{t("label.notes")}</Label>
                <Input
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder={t("label.notes.placeholder")}
                  data-testid="input-notes"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsDialogOpen(false);
                    setEditingPayment(null);
                    resetForm();
                  }}
                  data-testid="button-cancel"
                >
                  {t("action.cancel")}
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-submit"
                >
                  {editingPayment ? t("payment.saveChanges") : t("action.add")}
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Unpaid Fees Dialog */}
      <Dialog open={unpaidDialogOpen} onOpenChange={setUnpaidDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("payment.unpaidFees")}</DialogTitle>
            <DialogDescription>
              {selectedMonthForUnpaid && (
                <>{t(MONTH_KEYS[selectedMonthForUnpaid.month - 1] as any)} {selectedMonthForUnpaid.year}</>
              )}
            </DialogDescription>
          </DialogHeader>
          {selectedMonthForUnpaid && (() => {
            const unpaidFees = getUnpaidFees(selectedMonthForUnpaid.month, selectedMonthForUnpaid.year);
            const totalBGN = unpaidFees.reduce((sum, fee) => sum + fee.amountBGN, 0);
            const totalEUR = unpaidFees.reduce((sum, fee) => sum + fee.amountEUR, 0);
            
            return (
              <div className="space-y-4">
                {unpaidFees.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    {t("payment.allPaid")}
                  </p>
                ) : (
                  <>
                    <div className="border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>{t("label.child")}</TableHead>
                            <TableHead>{t("label.course")}</TableHead>
                            <TableHead>{t("label.status")}</TableHead>
                            <TableHead className="text-right">{t("payment.amountOwedBGN")}</TableHead>
                            <TableHead className="text-right">{t("payment.amountOwedEUR")}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {unpaidFees.map((fee, index) => (
                            <TableRow key={`${fee.childId}-${fee.courseId}-${index}`}>
                              <TableCell className="font-medium">{fee.childName}</TableCell>
                              <TableCell>{fee.courseName}</TableCell>
                              <TableCell>
                                {fee.isTwin && (
                                  <Badge variant="secondary">{t("label.twin")}</Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                {fee.amountBGN} {t("label.bgn")}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                {fee.amountEUR} €
                              </TableCell>
                            </TableRow>
                          ))}
                          <TableRow className="bg-muted/50 font-semibold">
                            <TableCell colSpan={3}>{t("label.total")}</TableCell>
                            <TableCell className="text-right">{totalBGN} {t("label.bgn")}</TableCell>
                            <TableCell className="text-right">{totalEUR} €</TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {t("label.total")} {unpaidFees.length} {unpaidFees.length === 1 ? t("payment.unpaidCount") : t("payment.unpaidCountPlural")}
                    </p>
                  </>
                )}
                <div className="flex justify-end">
                  <Button
                    onClick={() => setUnpaidDialogOpen(false)}
                    data-testid="button-close-unpaid"
                  >
                    {t("action.close")}
                  </Button>
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
