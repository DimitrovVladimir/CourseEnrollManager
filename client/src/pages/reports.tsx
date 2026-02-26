import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import type { MonthlyReport, Child, Enrollment, Course } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, RefreshCw, FileText } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Reports() {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<MonthlyReport | null>(null);
  const [formData, setFormData] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    demoLessons: 0,
    demoAttendees: 0,
    certificatesLink: "",
    socialMediaPosts: 0,
    facebookRecommendations: 0,
    googleRating: "",
    positiveReviews: 0,
    eventsParticipation: "",
    surveysSent: 0,
    personalReflection: "",
    futureIdea: "",
  });

  const { data: reports = [], isLoading: reportsLoading } = useQuery<MonthlyReport[]>({ queryKey: ["/api/reports"] });
  const { data: children = [] } = useQuery<Child[]>({ queryKey: ["/api/children"] });
  const { data: enrollments = [] } = useQuery<Enrollment[]>({ queryKey: ["/api/enrollments"] });
  const { data: courses = [] } = useQuery<Course[]>({ queryKey: ["/api/courses"] });

  const resetForm = () => {
    setFormData({ month: new Date().getMonth() + 1, year: new Date().getFullYear(), demoLessons: 0, demoAttendees: 0, certificatesLink: "", socialMediaPosts: 0, facebookRecommendations: 0, googleRating: "", positiveReviews: 0, eventsParticipation: "", surveysSent: 0, personalReflection: "", futureIdea: "" });
  };

  const createReportMutation = useMutation({
    mutationFn: async (data: typeof formData) => await apiRequest("POST", "/api/reports", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
      toast({ title: t("reports.created") });
      setIsDialogOpen(false);
      setSelectedReport(null);
      resetForm();
    },
    onError: (error: any) => {
      toast({ title: t("error.generic"), description: error.message || t("reports.errorCreating"), variant: "destructive" });
    },
  });

  const updateReportMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => await apiRequest("PATCH", `/api/reports/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
      toast({ title: t("reports.updated") });
      setIsDialogOpen(false);
      setSelectedReport(null);
      resetForm();
    },
    onError: (error: any) => {
      toast({ title: t("error.generic"), description: error.message || t("reports.errorUpdating"), variant: "destructive" });
    },
  });

  const normalizeReportPayload = (data: typeof formData) => ({
    month: data.month,
    year: data.year,
    demoLessons: typeof data.demoLessons === 'string' ? (data.demoLessons === '' ? 0 : parseInt(data.demoLessons, 10)) : data.demoLessons,
    demoAttendees: typeof data.demoAttendees === 'string' ? (data.demoAttendees === '' ? 0 : parseInt(data.demoAttendees, 10)) : data.demoAttendees,
    certificatesLink: data.certificatesLink || undefined,
    socialMediaPosts: typeof data.socialMediaPosts === 'string' ? (data.socialMediaPosts === '' ? 0 : parseInt(data.socialMediaPosts, 10)) : data.socialMediaPosts,
    facebookRecommendations: typeof data.facebookRecommendations === 'string' ? (data.facebookRecommendations === '' ? 0 : parseInt(data.facebookRecommendations, 10)) : data.facebookRecommendations,
    googleRating: typeof data.googleRating === 'string' ? (data.googleRating === '' ? undefined : parseFloat(data.googleRating)) : data.googleRating,
    positiveReviews: typeof data.positiveReviews === 'string' ? (data.positiveReviews === '' ? 0 : parseInt(data.positiveReviews, 10)) : data.positiveReviews,
    eventsParticipation: data.eventsParticipation || undefined,
    surveysSent: typeof data.surveysSent === 'string' ? (data.surveysSent === '' ? 0 : parseInt(data.surveysSent, 10)) : data.surveysSent,
    personalReflection: data.personalReflection || undefined,
    futureIdea: data.futureIdea || undefined,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.eventsParticipation && formData.eventsParticipation.length < 256) {
      toast({ title: t("error.generic"), description: t("reports.eventsMinLength"), variant: "destructive" }); return;
    }
    if (formData.personalReflection && formData.personalReflection.length < 256) {
      toast({ title: t("error.generic"), description: t("reports.reflectionMinLength"), variant: "destructive" }); return;
    }
    if (formData.futureIdea && formData.futureIdea.length < 256) {
      toast({ title: t("error.generic"), description: t("reports.ideaMinLength"), variant: "destructive" }); return;
    }
    const normalizedData = normalizeReportPayload(formData) as typeof formData;
    if (selectedReport) {
      updateReportMutation.mutate({ id: selectedReport.id, data: normalizedData });
    } else {
      createReportMutation.mutate(normalizedData);
    }
  };

  const handleAddNew = () => { setSelectedReport(null); resetForm(); setIsDialogOpen(true); };
  const handleEdit = (report: MonthlyReport) => {
    setSelectedReport(report);
    setFormData({ month: report.month, year: report.year, demoLessons: report.demoLessons || 0, demoAttendees: report.demoAttendees || 0, certificatesLink: report.certificatesLink || "", socialMediaPosts: report.socialMediaPosts || 0, facebookRecommendations: report.facebookRecommendations || 0, googleRating: report.googleRating || "", positiveReviews: report.positiveReviews || 0, eventsParticipation: report.eventsParticipation || "", surveysSent: report.surveysSent || 0, personalReflection: report.personalReflection || "", futureIdea: report.futureIdea || "" });
    setIsDialogOpen(true);
  };

  const getActiveEnrollmentsWithDetails = () => {
    return enrollments.filter(e => e.status === 'active').map(e => {
      const child = children.find(c => c.id === e.childId);
      const course = courses.find(c => c.id === e.courseId);
      return { childName: child?.fullName || t("label.unknown"), courseName: course?.name || t("label.unknown") };
    }).sort((a, b) => a.childName.localeCompare(b.childName));
  };

  const activeEnrollments = getActiveEnrollmentsWithDetails();

  const getMonthName = (monthNum: number) => t(`month.${monthNum}`);

  const months = Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: t(`month.${i + 1}`) }));

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold" data-testid="text-reports-title">{t("reports.title")}</h1>
            <p className="text-muted-foreground">{t("reports.subtitle")}</p>
          </div>
          <Button onClick={handleAddNew} data-testid="button-add-report">
            <Plus className="h-4 w-4 mr-2" />{t("reports.createReport")}
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">{t("reports.enrolledChildren")}</CardTitle>
          </CardHeader>
          <CardContent className="p-0 md:p-6">
            <div className="md:hidden space-y-3 p-4">
              {activeEnrollments.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">{t("reports.noEnrollments")}</p>
              ) : (
                activeEnrollments.map((enrollment, index) => (
                  <Card key={index} className="p-4" data-testid={`row-enrollment-${index}`}>
                    <div className="space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-muted-foreground">{t("label.child")}</p>
                          <p className="font-medium truncate">{enrollment.childName}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">{t("label.course")}</p>
                        <p className="text-sm">{enrollment.courseName}</p>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("label.childName")}</TableHead>
                    <TableHead>{t("label.course")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeEnrollments.length === 0 ? (
                    <TableRow><TableCell colSpan={2} className="text-center text-muted-foreground">{t("reports.noEnrollments")}</TableCell></TableRow>
                  ) : (
                    activeEnrollments.map((enrollment, index) => (
                      <TableRow key={index} data-testid={`row-enrollment-${index}`}>
                        <TableCell>{enrollment.childName}</TableCell>
                        <TableCell>{enrollment.courseName}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">{t("reports.savedReports")}</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {reportsLoading ? (
              <div className="text-center py-8 text-muted-foreground">{t("loading")}</div>
            ) : reports.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">{t("reports.noReports")}</div>
            ) : (
              <div className="space-y-4">
                {reports.map((report) => (
                  <Card key={report.id} className="hover-elevate" data-testid={`card-report-${report.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <h3 className="font-semibold text-lg">{getMonthName(report.month)} {report.year}</h3>
                          <p className="text-sm text-muted-foreground">
                            {t("reports.demoLessons")}: {report.demoLessons} | {t("reports.surveysSent")}: {report.surveysSent}
                          </p>
                        </div>
                        <Button size="sm" variant="ghost" onClick={() => handleEdit(report)} data-testid={`button-edit-report-${report.id}`}>
                          <FileText className="h-4 w-4 mr-2" />{t("action.view")}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedReport ? t("reports.editReport") : t("reports.newReport")}</DialogTitle>
              <DialogDescription>
                {selectedReport ? t("reports.editDesc") : t("reports.createDesc")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="month">{t("label.month")} *</Label>
                  <Select value={formData.month.toString()} onValueChange={(value) => setFormData({ ...formData, month: parseInt(value) })}>
                    <SelectTrigger data-testid="select-month"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {months.map((month) => <SelectItem key={month.value} value={month.value.toString()}>{month.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="year">{t("label.year")} *</Label>
                  <Input id="year" type="number" value={formData.year} onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })} data-testid="input-year" required />
                </div>
              </div>
              <Card>
                <CardHeader><CardTitle className="text-base">{t("reports.manualFields")}</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="demoLessons">{t("reports.demoLessons")}</Label>
                    <Input id="demoLessons" type="number" min="0" value={formData.demoLessons} onChange={(e) => setFormData({ ...formData, demoLessons: parseInt(e.target.value) || 0 })} data-testid="input-demo-lessons" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="demoAttendees">{t("reports.demoAttendees")}</Label>
                    <Input id="demoAttendees" type="number" min="0" value={formData.demoAttendees} onChange={(e) => setFormData({ ...formData, demoAttendees: parseInt(e.target.value) || 0 })} data-testid="input-demo-attendees" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="certificatesLink">{t("reports.certificatesLink")}</Label>
                    <Input id="certificatesLink" type="url" value={formData.certificatesLink} onChange={(e) => setFormData({ ...formData, certificatesLink: e.target.value })} placeholder="https://..." data-testid="input-certificates-link" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="socialMediaPosts">{t("reports.socialMediaPosts")}</Label>
                      <Input id="socialMediaPosts" type="number" min="0" value={formData.socialMediaPosts} onChange={(e) => setFormData({ ...formData, socialMediaPosts: parseInt(e.target.value) || 0 })} data-testid="input-social-media-posts" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="facebookRecommendations">{t("reports.facebookRecommendations")}</Label>
                      <Input id="facebookRecommendations" type="number" min="0" value={formData.facebookRecommendations} onChange={(e) => setFormData({ ...formData, facebookRecommendations: parseInt(e.target.value) || 0 })} data-testid="input-facebook-recommendations" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="googleRating">{t("reports.googleRating")}</Label>
                      <Input id="googleRating" type="number" step="0.01" min="0" max="5" value={formData.googleRating} onChange={(e) => setFormData({ ...formData, googleRating: e.target.value })} placeholder="4.50" data-testid="input-google-rating" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="positiveReviews">{t("reports.positiveReviews")}</Label>
                      <Input id="positiveReviews" type="number" min="0" value={formData.positiveReviews} onChange={(e) => setFormData({ ...formData, positiveReviews: parseInt(e.target.value) || 0 })} data-testid="input-positive-reviews" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="surveysSent">{t("reports.surveysSent")}</Label>
                    <Input id="surveysSent" type="number" min="0" value={formData.surveysSent} onChange={(e) => setFormData({ ...formData, surveysSent: parseInt(e.target.value) || 0 })} data-testid="input-surveys-sent" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="eventsParticipation">{t("reports.eventsParticipation")} ({t("reports.minChars")})</Label>
                    <Textarea id="eventsParticipation" value={formData.eventsParticipation} onChange={(e) => setFormData({ ...formData, eventsParticipation: e.target.value })} rows={4} placeholder={t("reports.eventsPlaceholder")} data-testid="textarea-events-participation" />
                    <p className="text-xs text-muted-foreground">{formData.eventsParticipation.length} / 256 {t("reports.chars")}</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="personalReflection">{t("reports.personalReflection")} ({t("reports.minChars")})</Label>
                    <Textarea id="personalReflection" value={formData.personalReflection} onChange={(e) => setFormData({ ...formData, personalReflection: e.target.value })} rows={4} placeholder={t("reports.reflectionPlaceholder")} data-testid="textarea-personal-reflection" />
                    <p className="text-xs text-muted-foreground">{formData.personalReflection.length} / 256 {t("reports.chars")}</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="futureIdea">{t("reports.futureIdea")} ({t("reports.minChars")})</Label>
                    <Textarea id="futureIdea" value={formData.futureIdea} onChange={(e) => setFormData({ ...formData, futureIdea: e.target.value })} rows={4} placeholder={t("reports.ideaPlaceholder")} data-testid="textarea-future-idea" />
                    <p className="text-xs text-muted-foreground">{formData.futureIdea.length} / 256 {t("reports.chars")}</p>
                  </div>
                </CardContent>
              </Card>

              {selectedReport && (
                <Card>
                  <CardHeader><CardTitle className="text-base">{t("reports.autoCalculations")}</CardTitle></CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="col-span-2 pb-2 border-b border-border/50">
                        <span className="text-muted-foreground">{t("reports.totalChildren")}:</span>{" "}
                        <span className="font-semibold text-lg">{selectedReport.totalChildren}</span>
                      </div>
                      {[
                        { label: "S", value: selectedReport.totalCourseS },
                        { label: "M", value: selectedReport.totalCourseM },
                        { label: "A", value: selectedReport.totalCourseA },
                        { label: "R", value: selectedReport.totalCourseR },
                        { label: "Y", value: selectedReport.totalCourseY },
                        { label: "T", value: selectedReport.totalCourseT },
                      ].map(({ label, value }) => (
                        <div key={label}><span className="text-muted-foreground">{t("label.course")} {label}:</span> <span className="font-semibold">{value}</span></div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-4">* {t("reports.autoCalcNote")}</p>
                  </CardContent>
                </Card>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} data-testid="button-cancel">{t("action.cancel")}</Button>
                <Button type="submit" disabled={createReportMutation.isPending || updateReportMutation.isPending} data-testid="button-save-report">
                  {createReportMutation.isPending || updateReportMutation.isPending ? (
                    <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />{t("action.saving")}</>
                  ) : t("action.save")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
