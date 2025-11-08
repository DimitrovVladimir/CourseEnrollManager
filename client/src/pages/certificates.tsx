import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Award, Search, Pencil, Check, X, Plus } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/date-utils";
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
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";

export default function Certificates() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "with-cert" | "without-cert">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [certificateNumber, setCertificateNumber] = useState("");
  
  // Issue certificate dialog state
  const [isIssueDialogOpen, setIsIssueDialogOpen] = useState(false);
  const [selectedChildId, setSelectedChildId] = useState<string>("");
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string>("");
  const [completionDate, setCompletionDate] = useState<Date | undefined>(undefined);

  // Fetch data from API
  const { data: enrollmentsData = [], isLoading: enrollmentsLoading } = useQuery<any[]>({
    queryKey: ["/api/enrollments"],
  });

  const { data: childrenData = [] } = useQuery<any[]>({
    queryKey: ["/api/children"],
  });

  const { data: coursesData = [] } = useQuery<any[]>({
    queryKey: ["/api/courses"],
  });

  const { data: teachersData = [] } = useQuery<any[]>({
    queryKey: ["/api/teachers"],
  });

  const updateCertificateMutation = useMutation({
    mutationFn: async ({ id, certificateNumber }: { id: string; certificateNumber: string }) => {
      return await apiRequest("PATCH", `/api/enrollments/${id}`, { certificateNumber });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/enrollments"] });
      toast({
        title: "Успех",
        description: "Номерът на сертификата беше запазен успешно",
      });
      setEditingId(null);
      setCertificateNumber("");
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Неуспешно запазване на сертификат",
        variant: "destructive",
      });
    },
  });

  // Issue certificate mutation
  const issueCertificateMutation = useMutation({
    mutationFn: async ({ enrollmentId, completedAt, certificateNumber }: { 
      enrollmentId: string; 
      completedAt: Date; 
      certificateNumber: string;
    }) => {
      return await apiRequest("PATCH", `/api/enrollments/${enrollmentId}`, {
        status: "completed",
        completedAt: completedAt.toISOString(),
        certificateNumber,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/enrollments"] });
      toast({
        title: "Успех",
        description: "Сертификатът беше издаден успешно",
      });
      setIsIssueDialogOpen(false);
      resetIssueForm();
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Неуспешно издаване на сертификат",
        variant: "destructive",
      });
    },
  });

  // Generate certificate number
  const generateCertificateNumber = (
    coursePrefix: string | null | undefined,
    childBirthDate: string | Date,
    completionDate: Date
  ): string => {
    if (!coursePrefix) return "";
    
    // Calculate child's age in years (ГД) - properly accounting for birthday
    const birthDate = new Date(childBirthDate);
    let age = completionDate.getFullYear() - birthDate.getFullYear();
    
    // Check if birthday has not occurred yet this year
    const birthMonth = birthDate.getMonth();
    const birthDay = birthDate.getDate();
    const completionMonth = completionDate.getMonth();
    const completionDay = completionDate.getDate();
    
    if (completionMonth < birthMonth || 
        (completionMonth === birthMonth && completionDay < birthDay)) {
      age--;
    }
    
    // Get month and year in MM.YY format
    const month = String(completionDate.getMonth() + 1).padStart(2, '0');
    const year = String(completionDate.getFullYear()).slice(-2);
    
    // Count certificates issued in the same month (ПН - serial number for month)
    const completionMonthNum = completionDate.getMonth() + 1;
    const completionYear = completionDate.getFullYear();
    
    const certificatesInMonth = enrollmentsData.filter(e => {
      if (!e.certificateNumber || !e.completedAt) return false;
      const certDate = new Date(e.completedAt);
      return certDate.getMonth() + 1 === completionMonthNum && 
             certDate.getFullYear() === completionYear;
    }).length;
    
    const serialNumber = certificatesInMonth + 1;
    
    // Format: PREFIX/ГД/ПН/ММ.ГГ/NS
    return `${coursePrefix}/${age}/${serialNumber}/${month}.${year}/NS`;
  };

  const resetIssueForm = () => {
    setSelectedChildId("");
    setSelectedEnrollmentId("");
    setCompletionDate(undefined);
  };

  // Get active enrollments for selected child
  const activeEnrollmentsForChild = selectedChildId
    ? enrollmentsData.filter(e => e.childId === selectedChildId && e.status === 'active')
    : [];

  // Handle certificate issue
  const handleIssueCertificate = () => {
    if (!selectedEnrollmentId || !completionDate) {
      toast({
        title: "Грешка",
        description: "Моля попълнете всички полета",
        variant: "destructive",
      });
      return;
    }

    const enrollment = enrollmentsData.find(e => e.id === selectedEnrollmentId);
    if (!enrollment) return;

    const child = childrenData.find(c => c.id === enrollment.childId);
    const course = coursesData.find(c => c.id === enrollment.courseId);
    
    if (!child || !course) return;

    const certificateNum = generateCertificateNumber(
      course.certificatePrefix,
      child.birthDate,
      completionDate
    );

    issueCertificateMutation.mutate({
      enrollmentId: selectedEnrollmentId,
      completedAt: completionDate,
      certificateNumber: certificateNum,
    });
  };

  // Filter only completed enrollments
  const completedEnrollments = enrollmentsData
    .filter((e) => e.status === "completed")
    .map((enrollment) => {
      const child = childrenData.find((c) => c.id === enrollment.childId);
      const course = coursesData.find((c) => c.id === enrollment.courseId);
      const teacher = teachersData.find((t) => t.id === enrollment.teacherId);
      return {
        ...enrollment,
        childName: child?.fullName || "Непознато дете",
        courseName: course?.name || "Непознат курс",
        teacherName: teacher?.name || "Непознат учител",
      };
    });

  // Apply filters
  const filteredEnrollments = completedEnrollments.filter((enrollment) => {
    const matchesSearch = enrollment.childName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         enrollment.courseName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === "all" ||
                         (filterStatus === "with-cert" && enrollment.certificateNumber) ||
                         (filterStatus === "without-cert" && !enrollment.certificateNumber);
    
    return matchesSearch && matchesStatus;
  });

  const handleEdit = (enrollment: any) => {
    setEditingId(enrollment.id);
    setCertificateNumber(enrollment.certificateNumber || "");
  };

  const handleSave = (enrollmentId: string) => {
    updateCertificateMutation.mutate({
      id: enrollmentId,
      certificateNumber: certificateNumber.trim(),
    });
  };

  const handleCancel = () => {
    setEditingId(null);
    setCertificateNumber("");
  };

  // Format certificate display: S - date - № certificate number
  const formatCertificateDisplay = (enrollment: any) => {
    if (!enrollment.completedAt) return "—";
    
    const courseInitial = enrollment.courseName.charAt(0).toUpperCase();
    const completedDate = formatDate(enrollment.completedAt);
    const certNumber = enrollment.certificateNumber || "—";
    
    return `${courseInitial} - ${completedDate} - № ${certNumber}`;
  };

  if (enrollmentsLoading) {
    return (
      <div className="flex-1 space-y-6 p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 sm:space-y-6 p-4 sm:p-6 md:p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2" data-testid="text-certificates-title">
            <Award className="h-8 w-8" />
            Сертификати
          </h1>
          <p className="text-muted-foreground">
            Управление на издадени сертификати за завършени курсове
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setIsIssueDialogOpen(true)}
            className="gap-2"
            data-testid="button-issue-certificate"
          >
            <Plus className="h-4 w-4" />
            Издай сертификат
          </Button>
          <Badge variant="secondary" className="text-base px-4 py-2">
            Общо завършени: {completedEnrollments.length}
          </Badge>
          <Badge variant="outline" className="text-base px-4 py-2">
            Със сертификат: {completedEnrollments.filter(e => e.certificateNumber).length}
          </Badge>
        </div>
      </div>

      <Card className="border-card-border shadow-sm">
        <CardHeader className="border-b border-border/50 bg-card/50">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Търсене по дете или курс..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-certificates"
              />
            </div>
            <Select
              value={filterStatus}
              onValueChange={(value: any) => setFilterStatus(value)}
            >
              <SelectTrigger className="w-[220px]" data-testid="select-filter-status">
                <SelectValue placeholder="Филтър по статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Всички</SelectItem>
                <SelectItem value="with-cert">Със сертификат</SelectItem>
                <SelectItem value="without-cert">Без сертификат</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0 md:p-6">
          {filteredEnrollments.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Няма намерени записи</p>
            </div>
          ) : (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden space-y-3 p-4">
                {filteredEnrollments.map((enrollment) => (
                  <Card key={enrollment.id} className="p-4" data-testid={`row-certificate-${enrollment.id}`}>
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold truncate">{enrollment.childName}</h3>
                          <Badge variant="outline" className="mt-1">{enrollment.courseName}</Badge>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-9 w-9"
                          onClick={() => handleEdit(enrollment)}
                          data-testid={`button-edit-certificate-${enrollment.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid gap-2 text-sm">
                        <div>
                          <p className="text-muted-foreground">Преподавател:</p>
                          <p className="font-medium truncate">{enrollment.teacherName}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Дата на завършване:</p>
                          <p className="font-medium">{enrollment.completedAt ? formatDate(enrollment.completedAt) : "—"}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Сертификат:</p>
                          {editingId === enrollment.id ? (
                            <div className="flex gap-2 mt-1">
                              <Input
                                value={certificateNumber}
                                onChange={(e) => setCertificateNumber(e.target.value)}
                                placeholder="Въведете номер..."
                                className="flex-1"
                                data-testid={`input-certificate-number-${enrollment.id}`}
                                autoFocus
                              />
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleSave(enrollment.id)}
                                disabled={updateCertificateMutation.isPending}
                                data-testid={`button-save-certificate-${enrollment.id}`}
                              >
                                <Check className="h-4 w-4 text-green-600" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={handleCancel}
                                disabled={updateCertificateMutation.isPending}
                                data-testid={`button-cancel-certificate-${enrollment.id}`}
                              >
                                <X className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          ) : (
                            <p className="font-mono text-sm mt-1">{formatCertificateDisplay(enrollment)}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Дете</TableHead>
                      <TableHead>Курс</TableHead>
                      <TableHead>Преподавател</TableHead>
                      <TableHead>Дата на завършване</TableHead>
                      <TableHead>Сертификат</TableHead>
                      <TableHead className="text-right">Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEnrollments.map((enrollment) => (
                      <TableRow key={enrollment.id} data-testid={`row-certificate-${enrollment.id}`}>
                        <TableCell className="font-medium">{enrollment.childName}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{enrollment.courseName}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{enrollment.teacherName}</TableCell>
                        <TableCell>
                          {enrollment.completedAt ? formatDate(enrollment.completedAt) : "—"}
                        </TableCell>
                        <TableCell>
                          {editingId === enrollment.id ? (
                            <Input
                              value={certificateNumber}
                              onChange={(e) => setCertificateNumber(e.target.value)}
                              placeholder="Въведете номер..."
                              className="w-40"
                              data-testid={`input-certificate-number-${enrollment.id}`}
                              autoFocus
                            />
                          ) : (
                            <div className="font-mono text-sm">
                              {formatCertificateDisplay(enrollment)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {editingId === enrollment.id ? (
                            <div className="flex justify-end gap-2">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleSave(enrollment.id)}
                                disabled={updateCertificateMutation.isPending}
                                data-testid={`button-save-certificate-${enrollment.id}`}
                              >
                                <Check className="h-4 w-4 text-green-600" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={handleCancel}
                                disabled={updateCertificateMutation.isPending}
                                data-testid={`button-cancel-certificate-${enrollment.id}`}
                              >
                                <X className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => handleEdit(enrollment)}
                              data-testid={`button-edit-certificate-${enrollment.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Issue Certificate Dialog */}
      <Dialog open={isIssueDialogOpen} onOpenChange={setIsIssueDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Издай сертификат</DialogTitle>
            <DialogDescription>
              Попълнете информацията за завършен курс и издайте сертификат
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="child">Дете *</Label>
              <Select
                value={selectedChildId}
                onValueChange={(value) => {
                  setSelectedChildId(value);
                  setSelectedEnrollmentId("");
                }}
              >
                <SelectTrigger id="child" data-testid="select-child">
                  <SelectValue placeholder="Изберете дете" />
                </SelectTrigger>
                <SelectContent>
                  {childrenData.map((child: any) => (
                    <SelectItem key={child.id} value={child.id}>
                      {child.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="enrollment">Курс *</Label>
              <Select
                value={selectedEnrollmentId}
                onValueChange={setSelectedEnrollmentId}
                disabled={!selectedChildId}
              >
                <SelectTrigger id="enrollment" data-testid="select-enrollment">
                  <SelectValue placeholder="Изберете курс" />
                </SelectTrigger>
                <SelectContent>
                  {activeEnrollmentsForChild.map((enrollment: any) => {
                    const course = coursesData.find(c => c.id === enrollment.courseId);
                    const teacher = teachersData.find(t => t.id === enrollment.teacherId);
                    return (
                      <SelectItem key={enrollment.id} value={enrollment.id}>
                        {course?.name} - {teacher?.name}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {selectedChildId && activeEnrollmentsForChild.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Няма активни записвания за това дете
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Дата на завършване *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                    data-testid="button-completion-date"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {completionDate ? format(completionDate, "dd.MM.yyyy") : "Изберете дата"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={completionDate}
                    onSelect={setCompletionDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Preview certificate number */}
            {selectedEnrollmentId && completionDate && (() => {
              const enrollment = enrollmentsData.find(e => e.id === selectedEnrollmentId);
              const child = enrollment ? childrenData.find(c => c.id === enrollment.childId) : null;
              const course = enrollment ? coursesData.find(c => c.id === enrollment.courseId) : null;
              
              if (child && course) {
                const previewNumber = generateCertificateNumber(
                  course.certificatePrefix,
                  child.birthDate,
                  completionDate
                );
                return (
                  <div className="rounded-md bg-accent/50 p-3">
                    <p className="text-sm text-muted-foreground mb-1">Номер на сертификат:</p>
                    <p className="font-mono text-base font-semibold">{previewNumber}</p>
                  </div>
                );
              }
              return null;
            })()}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsIssueDialogOpen(false);
                resetIssueForm();
              }}
              disabled={issueCertificateMutation.isPending}
            >
              Откажи
            </Button>
            <Button
              onClick={handleIssueCertificate}
              disabled={!selectedEnrollmentId || !completionDate || issueCertificateMutation.isPending}
              data-testid="button-submit-certificate"
            >
              {issueCertificateMutation.isPending ? "Издаване..." : "Издай"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
