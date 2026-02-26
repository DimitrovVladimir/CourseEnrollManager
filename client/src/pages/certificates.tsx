import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Award, Search, Pencil, Check, X, Plus } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/date-utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";

export default function Certificates() {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "with-cert" | "without-cert">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [certificateNumber, setCertificateNumber] = useState("");
  const [isIssueDialogOpen, setIsIssueDialogOpen] = useState(false);
  const [selectedChildId, setSelectedChildId] = useState<string>("");
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string>("");
  const [completionDate, setCompletionDate] = useState<Date | undefined>(undefined);

  const { data: enrollmentsData = [], isLoading: enrollmentsLoading } = useQuery<any[]>({ queryKey: ["/api/enrollments"] });
  const { data: childrenData = [] } = useQuery<any[]>({ queryKey: ["/api/children"] });
  const { data: coursesData = [] } = useQuery<any[]>({ queryKey: ["/api/courses"] });
  const { data: teachersData = [] } = useQuery<any[]>({ queryKey: ["/api/teachers"] });

  const updateCertificateMutation = useMutation({
    mutationFn: async ({ id, certificateNumber }: { id: string; certificateNumber: string }) => await apiRequest("PATCH", `/api/enrollments/${id}`, { certificateNumber }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/enrollments"] });
      toast({ title: t("success.generic"), description: t("certificates.numberSaved") });
      setEditingId(null);
      setCertificateNumber("");
    },
    onError: (error: any) => {
      toast({ title: t("error.generic"), description: error.message || t("certificates.errorSaving"), variant: "destructive" });
    },
  });

  const issueCertificateMutation = useMutation({
    mutationFn: async ({ enrollmentId, completedAt, certificateNumber }: { enrollmentId: string; completedAt: Date; certificateNumber: string }) =>
      await apiRequest("PATCH", `/api/enrollments/${enrollmentId}`, { status: "completed", completedAt: completedAt.toISOString(), certificateNumber }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/enrollments"] });
      toast({ title: t("success.generic"), description: t("certificates.issued") });
      setIsIssueDialogOpen(false);
      resetIssueForm();
    },
    onError: (error: any) => {
      toast({ title: t("error.generic"), description: error.message || t("certificates.errorIssuing"), variant: "destructive" });
    },
  });

  const generateCertificateNumber = (coursePrefix: string | null | undefined, childBirthDate: string | Date, completionDate: Date): string => {
    if (!coursePrefix) return "";
    const birthDate = new Date(childBirthDate);
    let age = completionDate.getFullYear() - birthDate.getFullYear();
    const bM = birthDate.getMonth(), bD = birthDate.getDate(), cM = completionDate.getMonth(), cD = completionDate.getDate();
    if (cM < bM || (cM === bM && cD < bD)) age--;
    const month = String(completionDate.getMonth() + 1).padStart(2, '0');
    const year = String(completionDate.getFullYear()).slice(-2);
    const cMN = completionDate.getMonth() + 1, cY = completionDate.getFullYear();
    const certCount = enrollmentsData.filter(e => {
      if (!e.certificateNumber || !e.completedAt) return false;
      const d = new Date(e.completedAt);
      return d.getMonth() + 1 === cMN && d.getFullYear() === cY;
    }).length;
    return `${coursePrefix}/${age}/${certCount + 1}/${month}.${year}/NS`;
  };

  const resetIssueForm = () => { setSelectedChildId(""); setSelectedEnrollmentId(""); setCompletionDate(undefined); };

  const activeEnrollmentsForChild = selectedChildId ? enrollmentsData.filter(e => e.childId === selectedChildId && e.status === 'active') : [];

  const handleIssueCertificate = () => {
    if (!selectedEnrollmentId || !completionDate) {
      toast({ title: t("error.generic"), description: t("error.fillAllFields"), variant: "destructive" }); return;
    }
    const enrollment = enrollmentsData.find(e => e.id === selectedEnrollmentId);
    if (!enrollment) return;
    const child = childrenData.find((c: any) => c.id === enrollment.childId);
    const course = coursesData.find((c: any) => c.id === enrollment.courseId);
    if (!child || !course) return;
    const certificateNum = generateCertificateNumber(course.certificatePrefix, child.birthDate, completionDate);
    issueCertificateMutation.mutate({ enrollmentId: selectedEnrollmentId, completedAt: completionDate, certificateNumber: certificateNum });
  };

  const completedEnrollments = enrollmentsData.filter(e => e.status === "completed").map(enrollment => {
    const child = childrenData.find((c: any) => c.id === enrollment.childId);
    const course = coursesData.find((c: any) => c.id === enrollment.courseId);
    const teacher = teachersData.find((t: any) => t.id === enrollment.teacherId);
    return { ...enrollment, childName: child?.fullName || t("label.unknownChild"), courseName: course?.name || t("label.unknownCourse"), teacherName: teacher?.name || t("label.unknownTeacher") };
  });

  const filteredEnrollments = completedEnrollments.filter(enrollment => {
    const matchesSearch = enrollment.childName.toLowerCase().includes(searchTerm.toLowerCase()) || enrollment.courseName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "all" || (filterStatus === "with-cert" && enrollment.certificateNumber) || (filterStatus === "without-cert" && !enrollment.certificateNumber);
    return matchesSearch && matchesStatus;
  });

  const handleEdit = (enrollment: any) => { setEditingId(enrollment.id); setCertificateNumber(enrollment.certificateNumber || ""); };
  const handleSave = (enrollmentId: string) => { updateCertificateMutation.mutate({ id: enrollmentId, certificateNumber: certificateNumber.trim() }); };
  const handleCancel = () => { setEditingId(null); setCertificateNumber(""); };

  const formatCertificateDisplay = (enrollment: any) => {
    if (!enrollment.completedAt) return "—";
    const courseInitial = enrollment.courseName.charAt(0).toUpperCase();
    return `${courseInitial} - ${formatDate(enrollment.completedAt)} - № ${enrollment.certificateNumber || "—"}`;
  };

  if (enrollmentsLoading) {
    return <div className="flex-1 space-y-6 p-8"><div className="animate-pulse space-y-4"><div className="h-8 bg-muted rounded w-1/4"></div><div className="h-96 bg-muted rounded"></div></div></div>;
  }

  return (
    <div className="flex-1 space-y-4 sm:space-y-6 p-4 sm:p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2" data-testid="text-certificates-title">
            <Award className="h-8 w-8" />{t("certificates.title")}
          </h1>
          <p className="text-muted-foreground">{t("certificates.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setIsIssueDialogOpen(true)} className="gap-2" data-testid="button-issue-certificate">
            <Plus className="h-4 w-4" />{t("certificates.issue")}
          </Button>
          <Badge variant="secondary" className="text-base px-4 py-2">{t("certificates.totalCompleted")}: {completedEnrollments.length}</Badge>
          <Badge variant="outline" className="text-base px-4 py-2">{t("certificates.withCert")}: {completedEnrollments.filter(e => e.certificateNumber).length}</Badge>
        </div>
      </div>

      <Card>
        <CardHeader className="border-b border-border/50">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder={t("certificates.searchPlaceholder")} value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" data-testid="input-search-certificates" />
            </div>
            <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
              <SelectTrigger className="w-[220px]" data-testid="select-filter-status">
                <SelectValue placeholder={t("action.filter")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("label.all")}</SelectItem>
                <SelectItem value="with-cert">{t("certificates.withCert")}</SelectItem>
                <SelectItem value="without-cert">{t("certificates.withoutCert")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0 md:p-6">
          {filteredEnrollments.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>{t("certificates.noCertificates")}</p>
            </div>
          ) : (
            <>
              <div className="md:hidden space-y-3 p-4">
                {filteredEnrollments.map((enrollment) => (
                  <Card key={enrollment.id} className="p-4" data-testid={`row-certificate-${enrollment.id}`}>
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold truncate">{enrollment.childName}</h3>
                          <Badge variant="outline" className="mt-1">{enrollment.courseName}</Badge>
                        </div>
                        <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => handleEdit(enrollment)} data-testid={`button-edit-certificate-${enrollment.id}`}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid gap-2 text-sm">
                        <div>
                          <p className="text-muted-foreground">{t("label.teacher")}:</p>
                          <p className="font-medium truncate">{enrollment.teacherName}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">{t("certificates.completionDate")}:</p>
                          <p className="font-medium">{enrollment.completedAt ? formatDate(enrollment.completedAt) : "—"}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">{t("certificates.certificate")}:</p>
                          {editingId === enrollment.id ? (
                            <div className="flex gap-2 mt-1">
                              <Input value={certificateNumber} onChange={(e) => setCertificateNumber(e.target.value)} placeholder={t("certificates.enterNumber")} className="flex-1" data-testid={`input-certificate-number-${enrollment.id}`} autoFocus />
                              <Button size="icon" variant="ghost" onClick={() => handleSave(enrollment.id)} disabled={updateCertificateMutation.isPending} data-testid={`button-save-certificate-${enrollment.id}`}><Check className="h-4 w-4 text-green-600" /></Button>
                              <Button size="icon" variant="ghost" onClick={handleCancel} disabled={updateCertificateMutation.isPending} data-testid={`button-cancel-certificate-${enrollment.id}`}><X className="h-4 w-4 text-destructive" /></Button>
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
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("label.child")}</TableHead>
                      <TableHead>{t("label.course")}</TableHead>
                      <TableHead>{t("label.teacher")}</TableHead>
                      <TableHead>{t("certificates.completionDate")}</TableHead>
                      <TableHead>{t("certificates.certificate")}</TableHead>
                      <TableHead className="text-right">{t("dashboard.actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEnrollments.map((enrollment) => (
                      <TableRow key={enrollment.id} data-testid={`row-certificate-${enrollment.id}`}>
                        <TableCell className="font-medium">{enrollment.childName}</TableCell>
                        <TableCell><Badge variant="outline">{enrollment.courseName}</Badge></TableCell>
                        <TableCell className="text-muted-foreground">{enrollment.teacherName}</TableCell>
                        <TableCell>{enrollment.completedAt ? formatDate(enrollment.completedAt) : "—"}</TableCell>
                        <TableCell>
                          {editingId === enrollment.id ? (
                            <Input value={certificateNumber} onChange={(e) => setCertificateNumber(e.target.value)} placeholder={t("certificates.enterNumber")} className="w-40" data-testid={`input-certificate-number-${enrollment.id}`} autoFocus />
                          ) : (
                            <div className="font-mono text-sm">{formatCertificateDisplay(enrollment)}</div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {editingId === enrollment.id ? (
                            <div className="flex justify-end gap-2">
                              <Button size="icon" variant="ghost" onClick={() => handleSave(enrollment.id)} disabled={updateCertificateMutation.isPending} data-testid={`button-save-certificate-${enrollment.id}`}><Check className="h-4 w-4 text-green-600" /></Button>
                              <Button size="icon" variant="ghost" onClick={handleCancel} disabled={updateCertificateMutation.isPending} data-testid={`button-cancel-certificate-${enrollment.id}`}><X className="h-4 w-4 text-destructive" /></Button>
                            </div>
                          ) : (
                            <Button size="icon" variant="ghost" onClick={() => handleEdit(enrollment)} data-testid={`button-edit-certificate-${enrollment.id}`}><Pencil className="h-4 w-4" /></Button>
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

      <Dialog open={isIssueDialogOpen} onOpenChange={setIsIssueDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{t("certificates.issue")}</DialogTitle>
            <DialogDescription>{t("certificates.issueDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="child">{t("label.child")} *</Label>
              <Select value={selectedChildId} onValueChange={(value) => { setSelectedChildId(value); setSelectedEnrollmentId(""); }}>
                <SelectTrigger id="child" data-testid="select-child">
                  <SelectValue placeholder={t("action.selectChild")} />
                </SelectTrigger>
                <SelectContent>
                  {childrenData.map((child: any) => <SelectItem key={child.id} value={child.id}>{child.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="enrollment">{t("label.course")} *</Label>
              <Select value={selectedEnrollmentId} onValueChange={setSelectedEnrollmentId} disabled={!selectedChildId}>
                <SelectTrigger id="enrollment" data-testid="select-enrollment">
                  <SelectValue placeholder={t("action.selectCourse")} />
                </SelectTrigger>
                <SelectContent>
                  {activeEnrollmentsForChild.map((enrollment: any) => {
                    const course = coursesData.find((c: any) => c.id === enrollment.courseId);
                    const teacher = teachersData.find((t: any) => t.id === enrollment.teacherId);
                    return <SelectItem key={enrollment.id} value={enrollment.id}>{course?.name} - {teacher?.name}</SelectItem>;
                  })}
                </SelectContent>
              </Select>
              {selectedChildId && activeEnrollmentsForChild.length === 0 && (
                <p className="text-sm text-muted-foreground">{t("certificates.noActiveEnrollments")}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t("certificates.completionDate")} *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal" data-testid="button-completion-date">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {completionDate ? format(completionDate, "dd.MM.yyyy") : t("certificates.selectDate")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={completionDate} onSelect={setCompletionDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
            {selectedEnrollmentId && completionDate && (() => {
              const enrollment = enrollmentsData.find(e => e.id === selectedEnrollmentId);
              const child = enrollment ? childrenData.find((c: any) => c.id === enrollment.childId) : null;
              const course = enrollment ? coursesData.find((c: any) => c.id === enrollment.courseId) : null;
              if (child && course) {
                const previewNumber = generateCertificateNumber(course.certificatePrefix, child.birthDate, completionDate);
                return (
                  <div className="rounded-md bg-accent/50 p-3">
                    <p className="text-sm text-muted-foreground mb-1">{t("certificates.certificateNumber")}:</p>
                    <p className="font-mono text-base font-semibold">{previewNumber}</p>
                  </div>
                );
              }
              return null;
            })()}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsIssueDialogOpen(false); resetIssueForm(); }} disabled={issueCertificateMutation.isPending}>{t("action.cancel")}</Button>
            <Button onClick={handleIssueCertificate} disabled={!selectedEnrollmentId || !completionDate || issueCertificateMutation.isPending} data-testid="button-submit-certificate">
              {issueCertificateMutation.isPending ? t("action.issuing") : t("certificates.issue")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
