import { useState, Fragment } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, Search, Pencil, Trash2, ChevronDown, ChevronRight } from "lucide-react";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { Teacher } from "@shared/schema";

export default function Teachers() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [expandedTeacherId, setExpandedTeacherId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
  });

  const { data: teachers = [], isLoading: teachersLoading } = useQuery<Teacher[]>({
    queryKey: ["/api/teachers"],
  });

  const { data: enrollments = [] } = useQuery<any[]>({
    queryKey: ["/api/enrollments"],
  });

  const { data: children = [] } = useQuery<any[]>({
    queryKey: ["/api/children"],
  });

  const { data: courses = [] } = useQuery<any[]>({
    queryKey: ["/api/courses"],
  });

  const createTeacherMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
      return apiRequest("POST", "/api/teachers", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teachers"] });
      toast({
        title: "Успех",
        description: "Преподавателят беше добавен успешно",
      });
      setIsDialogOpen(false);
      setFormData({ name: "" });
    },
    onError: () => {
      toast({
        title: "Грешка",
        description: "Възникна грешка при добавяне на преподавател",
        variant: "destructive",
      });
    },
  });

  const updateTeacherMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { name: string } }) => {
      return apiRequest("PATCH", `/api/teachers/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teachers"] });
      toast({
        title: "Успех",
        description: "Преподавателят беше редактиран успешно",
      });
      setIsDialogOpen(false);
      setEditingTeacher(null);
      setFormData({ name: "" });
    },
    onError: () => {
      toast({
        title: "Грешка",
        description: "Възникна грешка при редактиране на преподавател",
        variant: "destructive",
      });
    },
  });

  const deleteTeacherMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/teachers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teachers"] });
      toast({
        title: "Успех",
        description: "Преподавателът беше изтрит успешно",
      });
    },
    onError: () => {
      toast({
        title: "Грешка",
        description: "Възникна грешка при изтриване на преподавател",
        variant: "destructive",
      });
    },
  });

  // Calculate enrollments per teacher
  const teachersWithEnrollments = teachers.map(teacher => {
    const teacherEnrollments = enrollments.filter(e => e.teacherId === teacher.id);
    const enrollmentDetails = teacherEnrollments.map(enrollment => {
      const child = children.find(c => c.id === enrollment.childId);
      const course = courses.find(c => c.id === enrollment.courseId);
      return {
        childName: child?.fullName || "Неизвестно",
        courseName: course?.name || "Неизвестен курс",
      };
    });
    
    // Count unique children (not enrollments)
    const uniqueChildIds = new Set(teacherEnrollments.map(e => e.childId));
    const studentCount = uniqueChildIds.size;
    const ratePerChild = teacher.name.toLowerCase().trim() === "детската градина" ? 23 : 50;
    const salary = studentCount * ratePerChild;
    
    return {
      ...teacher,
      studentCount,
      salary,
      enrollments: enrollmentDetails,
    };
  });

  const filteredTeachers = teachersWithEnrollments.filter((teacher) =>
    teacher.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTeacher) {
      updateTeacherMutation.mutate({ id: editingTeacher.id, data: formData });
    } else {
      createTeacherMutation.mutate(formData);
    }
  };

  const handleEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setFormData({ name: teacher.name });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Сигурни ли сте, че искате да изтриете този преподавател?")) {
      deleteTeacherMutation.mutate(id);
    }
  };

  const handleDialogClose = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      setEditingTeacher(null);
      setFormData({ name: "" });
    }
  };

  return (
    <div className="flex-1 space-y-4 sm:space-y-6 p-4 sm:p-6 md:p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" data-testid="text-teachers-title">Преподаватели</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Управление на преподаватели и техните курсове
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add-teacher">
          <Plus className="h-4 w-4 mr-2" />
          Добави Преподавател
        </Button>
      </div>

      <Card className="border-card-border shadow-sm">
        <CardHeader className="border-b border-border/50 bg-card/50">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Търсене по име..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-teachers"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 md:p-6">
          {/* Mobile Card Layout */}
          <div className="md:hidden divide-y">
            {filteredTeachers.map((teacher) => (
              <div key={teacher.id} className="p-4 space-y-3" data-testid={`card-teacher-${teacher.id}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-base truncate">{teacher.name}</h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-xs">{teacher.studentCount} деца</Badge>
                      <Badge variant="outline" className="text-xs font-semibold">{teacher.salary} лв</Badge>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleEdit(teacher)}
                      data-testid={`button-edit-teacher-${teacher.id}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleDelete(teacher.id)}
                      data-testid={`button-delete-teacher-${teacher.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                {teacher.enrollments.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t">
                    <p className="text-xs font-semibold text-muted-foreground">Записани деца:</p>
                    <div className="space-y-1">
                      {teacher.enrollments.slice(0, 3).map((enrollment, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-xs">
                          <span className="font-medium truncate">{enrollment.childName}</span>
                          <span className="text-muted-foreground">—</span>
                          <Badge variant="outline" className="text-xs shrink-0">
                            {enrollment.courseName}
                          </Badge>
                        </div>
                      ))}
                      {teacher.enrollments.length > 3 && (
                        <p className="text-xs text-muted-foreground italic">
                          +{teacher.enrollments.length - 3} още
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table Layout */}
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead className="w-12"></TableHead>
                <TableHead>Име</TableHead>
                <TableHead>Брой Деца</TableHead>
                <TableHead>Заплата</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTeachers.map((teacher) => (
                <Fragment key={teacher.id}>
                  <TableRow data-testid={`row-teacher-${teacher.id}`}>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setExpandedTeacherId(expandedTeacherId === teacher.id ? null : teacher.id)}
                        data-testid={`button-expand-teacher-${teacher.id}`}
                      >
                        {expandedTeacherId === teacher.id ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                      </Button>
                    </TableCell>
                    <TableCell 
                      className="font-medium cursor-pointer hover-elevate"
                      onClick={() => setExpandedTeacherId(expandedTeacherId === teacher.id ? null : teacher.id)}
                    >
                      {teacher.name}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{teacher.studentCount}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-semibold">{teacher.salary} лв</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(teacher)}
                          data-testid={`button-edit-teacher-${teacher.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(teacher.id)}
                          data-testid={`button-delete-teacher-${teacher.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                  {expandedTeacherId === teacher.id && (
                    <TableRow key={`${teacher.id}-details`}>
                      <TableCell colSpan={5} className="bg-muted/30">
                        <div className="py-4 px-6">
                          <h4 className="font-semibold mb-3 text-sm">Записани деца:</h4>
                          <div className="space-y-2">
                            {teacher.enrollments.map((enrollment, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-sm">
                                <span className="font-medium">{enrollment.childName}</span>
                                <span className="text-muted-foreground">—</span>
                                <Badge variant="outline" className="text-xs">
                                  {enrollment.courseName}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingTeacher ? "Редактирай Преподавател" : "Добави Преподавател"}</DialogTitle>
            <DialogDescription>
              {editingTeacher ? "Редактирайте данните на преподавателя" : "Въведете данните на преподавателя"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Име*</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="input-teacher-name"
                />
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleDialogClose(false)}
                data-testid="button-cancel-teacher"
              >
                Отказ
              </Button>
              <Button 
                type="submit" 
                data-testid="button-save-teacher"
                disabled={createTeacherMutation.isPending || updateTeacherMutation.isPending}
              >
                {editingTeacher ? "Редактирай" : "Запази"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
