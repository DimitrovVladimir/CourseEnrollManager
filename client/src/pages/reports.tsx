import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { MonthlyReport, Child, Enrollment, Course } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, RefreshCw, FileText } from "lucide-react";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Reports() {
  const { toast } = useToast();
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

  const { data: reports = [], isLoading: reportsLoading } = useQuery<MonthlyReport[]>({
    queryKey: ["/api/reports"],
  });

  const { data: children = [] } = useQuery<Child[]>({
    queryKey: ["/api/children"],
  });

  const { data: enrollments = [] } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments"],
  });

  const { data: courses = [] } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const resetForm = () => {
    setFormData({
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
  };

  const createReportMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return await apiRequest("POST", "/api/reports", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
      toast({
        title: "Месечният отчет е създаден успешно",
      });
      setIsDialogOpen(false);
      setSelectedReport(null);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Възникна грешка при създаване на отчета",
        variant: "destructive",
      });
    },
  });

  const updateReportMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      return await apiRequest("PATCH", `/api/reports/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
      toast({
        title: "Отчетът е актуализиран успешно",
      });
      setIsDialogOpen(false);
      setSelectedReport(null);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Възникна грешка при актуализиране на отчета",
        variant: "destructive",
      });
    },
  });

  // Helper to normalize numeric fields before sending to API
  const normalizeReportPayload = (data: typeof formData) => {
    return {
      month: data.month,
      year: data.year,
      demoLessons: typeof data.demoLessons === 'string' 
        ? (data.demoLessons === '' ? 0 : parseInt(data.demoLessons, 10))
        : data.demoLessons,
      demoAttendees: typeof data.demoAttendees === 'string'
        ? (data.demoAttendees === '' ? 0 : parseInt(data.demoAttendees, 10))
        : data.demoAttendees,
      certificatesLink: data.certificatesLink || undefined,
      socialMediaPosts: typeof data.socialMediaPosts === 'string'
        ? (data.socialMediaPosts === '' ? 0 : parseInt(data.socialMediaPosts, 10))
        : data.socialMediaPosts,
      facebookRecommendations: typeof data.facebookRecommendations === 'string'
        ? (data.facebookRecommendations === '' ? 0 : parseInt(data.facebookRecommendations, 10))
        : data.facebookRecommendations,
      googleRating: typeof data.googleRating === 'string'
        ? (data.googleRating === '' ? undefined : parseFloat(data.googleRating))
        : data.googleRating,
      positiveReviews: typeof data.positiveReviews === 'string'
        ? (data.positiveReviews === '' ? 0 : parseInt(data.positiveReviews, 10))
        : data.positiveReviews,
      eventsParticipation: data.eventsParticipation || undefined,
      surveysSent: typeof data.surveysSent === 'string'
        ? (data.surveysSent === '' ? 0 : parseInt(data.surveysSent, 10))
        : data.surveysSent,
      personalReflection: data.personalReflection || undefined,
      futureIdea: data.futureIdea || undefined,
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate text fields
    if (formData.eventsParticipation && formData.eventsParticipation.length < 256) {
      toast({
        title: "Грешка",
        description: "Участие в събития трябва да е поне 256 символа",
        variant: "destructive",
      });
      return;
    }
    if (formData.personalReflection && formData.personalReflection.length < 256) {
      toast({
        title: "Грешка",
        description: "Лични размисли трябва да е поне 256 символа",
        variant: "destructive",
      });
      return;
    }
    if (formData.futureIdea && formData.futureIdea.length < 256) {
      toast({
        title: "Грешка",
        description: "Бъдеща идея трябва да е поне 256 символа",
        variant: "destructive",
      });
      return;
    }

    // Normalize numeric fields before sending
    const normalizedData = normalizeReportPayload(formData) as typeof formData;

    if (selectedReport) {
      updateReportMutation.mutate({ id: selectedReport.id, data: normalizedData });
    } else {
      createReportMutation.mutate(normalizedData);
    }
  };

  const handleAddNew = () => {
    setSelectedReport(null);
    resetForm();
    setIsDialogOpen(true);
  };

  const handleEdit = (report: MonthlyReport) => {
    setSelectedReport(report);
    setFormData({
      month: report.month,
      year: report.year,
      demoLessons: report.demoLessons || 0,
      demoAttendees: report.demoAttendees || 0,
      certificatesLink: report.certificatesLink || "",
      socialMediaPosts: report.socialMediaPosts || 0,
      facebookRecommendations: report.facebookRecommendations || 0,
      googleRating: report.googleRating || "",
      positiveReviews: report.positiveReviews || 0,
      eventsParticipation: report.eventsParticipation || "",
      surveysSent: report.surveysSent || 0,
      personalReflection: report.personalReflection || "",
      futureIdea: report.futureIdea || "",
    });
    setIsDialogOpen(true);
  };

  // Get all active enrollments with child and course info
  const getActiveEnrollmentsWithDetails = () => {
    return enrollments
      .filter((e) => e.status === 'active')
      .map((e) => {
        const child = children.find((c) => c.id === e.childId);
        const course = courses.find((c) => c.id === e.courseId);
        return {
          childName: child?.fullName || 'Непознато дете',
          courseName: course?.name || 'Непознат курс',
        };
      })
      .sort((a, b) => a.childName.localeCompare(b.childName));
  };

  const activeEnrollments = getActiveEnrollmentsWithDetails();

  const months = [
    { value: 1, label: "Януари" },
    { value: 2, label: "Февруари" },
    { value: 3, label: "Март" },
    { value: 4, label: "Април" },
    { value: 5, label: "Май" },
    { value: 6, label: "Юни" },
    { value: 7, label: "Юли" },
    { value: 8, label: "Август" },
    { value: 9, label: "Септември" },
    { value: 10, label: "Октомври" },
    { value: 11, label: "Ноември" },
    { value: 12, label: "Декември" },
  ];

  const getMonthName = (monthNum: number) => {
    const month = months.find(m => m.value === monthNum);
    return month?.label || monthNum.toString();
  };

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Месечен Отчет</h1>
            <p className="text-muted-foreground">
              Преглед на месечни статистики и отчети
            </p>
          </div>
          <Button onClick={handleAddNew} data-testid="button-add-report">
            <Plus className="h-4 w-4 mr-2" />
            Създай Отчет
          </Button>
        </div>

        {/* List of enrolled children */}
        <Card className="border-card-border shadow-sm">
          <CardHeader className="border-b border-border/50 bg-card/50">
            <CardTitle className="text-lg font-semibold">
              Списък Записани Деца
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 md:p-6">
            {/* Mobile Card View */}
            <div className="md:hidden space-y-3 p-4">
              {activeEnrollments.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Няма активни записвания</p>
              ) : (
                activeEnrollments.map((enrollment, index) => (
                  <Card key={index} className="p-4" data-testid={`row-enrollment-${index}`}>
                    <div className="space-y-2">
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-muted-foreground">Дете</p>
                          <p className="font-medium truncate">{enrollment.childName}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Курс</p>
                        <p className="text-sm">{enrollment.courseName}</p>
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
                    <TableHead>Име на Дете</TableHead>
                    <TableHead>Курс</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeEnrollments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={2} className="text-center text-muted-foreground">
                        Няма активни записвания
                      </TableCell>
                    </TableRow>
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

        {/* Saved Reports */}
        <Card className="border-card-border shadow-sm">
          <CardHeader className="border-b border-border/50 bg-card/50">
            <CardTitle className="text-lg font-semibold">
              Запазени Отчети
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {reportsLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Зареждане...
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Все още няма създадени отчети
              </div>
            ) : (
              <div className="space-y-4">
                {reports.map((report) => (
                  <Card key={report.id} className="hover-elevate" data-testid={`card-report-${report.id}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <h3 className="font-semibold text-lg">
                            {getMonthName(report.month)} {report.year}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Демо уроци: {report.demoLessons} | Изпратени анкети: {report.surveysSent}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEdit(report)}
                          data-testid={`button-edit-report-${report.id}`}
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Преглед
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Report Form Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {selectedReport ? "Редактирай Отчет" : "Създай Нов Отчет"}
              </DialogTitle>
              <DialogDescription>
                {selectedReport 
                  ? "Ръчните полета могат да се променят. Статистиките ще се преизчислят автоматично."
                  : "Попълнете ръчно данните. Статистиките ще се изчислят автоматично."}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Month and Year */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="month">Месец *</Label>
                  <Select
                    value={formData.month.toString()}
                    onValueChange={(value) =>
                      setFormData({ ...formData, month: parseInt(value) })
                    }
                  >
                    <SelectTrigger data-testid="select-month">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {months.map((month) => (
                        <SelectItem key={month.value} value={month.value.toString()}>
                          {month.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="year">Година *</Label>
                  <Input
                    id="year"
                    type="number"
                    value={formData.year}
                    onChange={(e) =>
                      setFormData({ ...formData, year: parseInt(e.target.value) })
                    }
                    data-testid="input-year"
                    required
                  />
                </div>
              </div>

              {/* Manual Fields */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Ръчно Попълване</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="demoLessons">Брой Демо Уроци</Label>
                    <Input
                      id="demoLessons"
                      type="number"
                      min="0"
                      value={formData.demoLessons}
                      onChange={(e) =>
                        setFormData({ ...formData, demoLessons: parseInt(e.target.value) || 0 })
                      }
                      data-testid="input-demo-lessons"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="demoAttendees">Колко деца посетиха демо урока?</Label>
                    <Input
                      id="demoAttendees"
                      type="number"
                      min="0"
                      value={formData.demoAttendees}
                      onChange={(e) =>
                        setFormData({ ...formData, demoAttendees: parseInt(e.target.value) || 0 })
                      }
                      data-testid="input-demo-attendees"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="certificatesLink">Линк за Сертификати</Label>
                    <Input
                      id="certificatesLink"
                      type="url"
                      value={formData.certificatesLink}
                      onChange={(e) =>
                        setFormData({ ...formData, certificatesLink: e.target.value })
                      }
                      placeholder="https://..."
                      data-testid="input-certificates-link"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="socialMediaPosts">Публикации в Социални Мрежи</Label>
                      <Input
                        id="socialMediaPosts"
                        type="number"
                        min="0"
                        value={formData.socialMediaPosts}
                        onChange={(e) =>
                          setFormData({ ...formData, socialMediaPosts: parseInt(e.target.value) || 0 })
                        }
                        data-testid="input-social-media-posts"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="facebookRecommendations">Препоръки във Facebook</Label>
                      <Input
                        id="facebookRecommendations"
                        type="number"
                        min="0"
                        value={formData.facebookRecommendations}
                        onChange={(e) =>
                          setFormData({ ...formData, facebookRecommendations: parseInt(e.target.value) || 0 })
                        }
                        data-testid="input-facebook-recommendations"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="googleRating">Google Рейтинг</Label>
                      <Input
                        id="googleRating"
                        type="number"
                        step="0.01"
                        min="0"
                        max="5"
                        value={formData.googleRating}
                        onChange={(e) =>
                          setFormData({ ...formData, googleRating: e.target.value })
                        }
                        placeholder="4.50"
                        data-testid="input-google-rating"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="positiveReviews">Позитивни Отзиви</Label>
                      <Input
                        id="positiveReviews"
                        type="number"
                        min="0"
                        value={formData.positiveReviews}
                        onChange={(e) =>
                          setFormData({ ...formData, positiveReviews: parseInt(e.target.value) || 0 })
                        }
                        data-testid="input-positive-reviews"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="surveysSent">Брой Изпратени Анкети</Label>
                    <Input
                      id="surveysSent"
                      type="number"
                      min="0"
                      value={formData.surveysSent}
                      onChange={(e) =>
                        setFormData({ ...formData, surveysSent: parseInt(e.target.value) || 0 })
                      }
                      data-testid="input-surveys-sent"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="eventsParticipation">
                      Участие в събития (минимум 256 символа)
                    </Label>
                    <Textarea
                      id="eventsParticipation"
                      value={formData.eventsParticipation}
                      onChange={(e) =>
                        setFormData({ ...formData, eventsParticipation: e.target.value })
                      }
                      rows={4}
                      placeholder="Опишете участието ви в събития през месеца..."
                      data-testid="textarea-events-participation"
                    />
                    <p className="text-xs text-muted-foreground">
                      {formData.eventsParticipation.length} / 256 символа
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="personalReflection">
                      Какво осъзнах за себе си? (минимум 256 символа)
                    </Label>
                    <Textarea
                      id="personalReflection"
                      value={formData.personalReflection}
                      onChange={(e) =>
                        setFormData({ ...formData, personalReflection: e.target.value })
                      }
                      rows={4}
                      placeholder="Споделете вашите размисли..."
                      data-testid="textarea-personal-reflection"
                    />
                    <p className="text-xs text-muted-foreground">
                      {formData.personalReflection.length} / 256 символа
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="futureIdea">
                      Идея която искам да се осъществи (минимум 256 символа)
                    </Label>
                    <Textarea
                      id="futureIdea"
                      value={formData.futureIdea}
                      onChange={(e) =>
                        setFormData({ ...formData, futureIdea: e.target.value })
                      }
                      rows={4}
                      placeholder="Опишете вашата идея..."
                      data-testid="textarea-future-idea"
                    />
                    <p className="text-xs text-muted-foreground">
                      {formData.futureIdea.length} / 256 символа
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Active enrollments list */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Списък Записани Деца</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="max-h-60 overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Име на Дете</TableHead>
                          <TableHead>Курс</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {activeEnrollments.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={2} className="text-center text-muted-foreground">
                              Няма активни записвания
                            </TableCell>
                          </TableRow>
                        ) : (
                          activeEnrollments.map((enrollment, index) => (
                            <TableRow key={index}>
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

              {/* Auto-calculated stats preview (only for edit mode) */}
              {selectedReport && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Автоматични Изчисления</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="col-span-2 pb-2 border-b border-border/50">
                        <span className="text-muted-foreground">Общ брой деца:</span>{" "}
                        <span className="font-semibold text-lg">{selectedReport.totalChildren}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Курс S:</span>{" "}
                        <span className="font-semibold">{selectedReport.totalCourseS}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Курс M:</span>{" "}
                        <span className="font-semibold">{selectedReport.totalCourseM}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Курс A:</span>{" "}
                        <span className="font-semibold">{selectedReport.totalCourseA}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Курс R:</span>{" "}
                        <span className="font-semibold">{selectedReport.totalCourseR}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Курс Y:</span>{" "}
                        <span className="font-semibold">{selectedReport.totalCourseY}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Курс T:</span>{" "}
                        <span className="font-semibold">{selectedReport.totalCourseT}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Бързо четене (общо):</span>{" "}
                        <span className="font-semibold">{selectedReport.totalSpeedReading}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Финансова грамотност (общо):</span>{" "}
                        <span className="font-semibold">{selectedReport.totalFinancialLiteracy}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Красив почерк (общо):</span>{" "}
                        <span className="font-semibold">{selectedReport.totalBeautifulHandwriting}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Увлекателна математика (общо):</span>{" "}
                        <span className="font-semibold">{selectedReport.totalFascinatingMath}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">A1 (общо):</span>{" "}
                        <span className="font-semibold">{selectedReport.totalA1}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">A2 (общо):</span>{" "}
                        <span className="font-semibold">{selectedReport.totalA2}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Четене малки приятели (общо):</span>{" "}
                        <span className="font-semibold">{selectedReport.totalReadingLittleFriends}</span>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-4">
                      * Статистиките ще се преизчислят автоматично при запазване
                    </p>
                  </CardContent>
                </Card>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  data-testid="button-cancel"
                >
                  Отказ
                </Button>
                <Button
                  type="submit"
                  disabled={createReportMutation.isPending || updateReportMutation.isPending}
                  data-testid="button-save-report"
                >
                  {createReportMutation.isPending || updateReportMutation.isPending ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Запазване...
                    </>
                  ) : (
                    "Запази"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
