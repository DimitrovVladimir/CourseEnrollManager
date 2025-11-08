import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Award, Search, Pencil, Check, X } from "lucide-react";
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

export default function Certificates() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "with-cert" | "without-cert">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [certificateNumber, setCertificateNumber] = useState("");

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
    <div className="flex-1 space-y-6 p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2" data-testid="text-certificates-title">
            <Award className="h-8 w-8" />
            Сертификати
          </h1>
          <p className="text-muted-foreground">
            Управление на издадени сертификати за завършени курсове
          </p>
        </div>
        <div className="flex items-center gap-2">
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
        <CardContent className="p-0">
          {filteredEnrollments.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Няма намерени записи</p>
            </div>
          ) : (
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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
