import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Course, Enrollment, Teacher } from "@shared/schema";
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

export default function Courses() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isNewStudentsDialogOpen, setIsNewStudentsDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<{ id: string; name: string } | null>(null);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    monthlyFee: "",
  });

  const { data: coursesData = [], isLoading: coursesLoading } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const { data: enrollmentsData = [] } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments"],
  });

  const { data: teachersData = [] } = useQuery<Teacher[]>({
    queryKey: ["/api/teachers"],
  });

  // Calculate enrolled students per course
  const getEnrolledStudentsCount = (courseId: string) => {
    return enrollmentsData.filter(e => e.courseId === courseId).length;
  };

  const filteredCourses = coursesData.filter((course) =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const createCourseMutation = useMutation({
    mutationFn: async (data: { name: string; monthlyFee: string }) => {
      const res = await apiRequest("POST", "/api/courses", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      toast({ title: "Успех", description: "Курсът беше създаден" });
      setIsDialogOpen(false);
      setFormData({ name: "", monthlyFee: "" });
    },
    onError: () => {
      toast({ title: "Грешка", description: "Възникна грешка при създаване", variant: "destructive" });
    },
  });

  const updateCourseMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { name: string; monthlyFee: string } }) => {
      const res = await apiRequest("PATCH", `/api/courses/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      toast({ title: "Успех", description: "Курсът беше обновен" });
      setIsDialogOpen(false);
      setFormData({ name: "", monthlyFee: "" });
      setEditingCourse(null);
    },
    onError: () => {
      toast({ title: "Грешка", description: "Възникна грешка при обновяване", variant: "destructive" });
    },
  });

  const deleteCourseMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/courses/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/courses"] });
      toast({ title: "Успех", description: "Курсът беше изтрит" });
    },
    onError: () => {
      toast({ title: "Грешка", description: "Възникна грешка при изтриване", variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCourse) {
      updateCourseMutation.mutate({
        id: editingCourse.id,
        data: { name: formData.name, monthlyFee: formData.monthlyFee },
      });
    } else {
      createCourseMutation.mutate({
        name: formData.name,
        monthlyFee: formData.monthlyFee,
      });
    }
  };

  const handleEdit = (course: Course) => {
    setEditingCourse(course);
    setFormData({
      name: course.name,
      monthlyFee: String(course.monthlyFee),
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (courseId: string) => {
    if (confirm("Сигурни ли сте, че искате да изтриете този курс?")) {
      deleteCourseMutation.mutate(courseId);
    }
  };

  const handleAddNew = () => {
    setEditingCourse(null);
    setFormData({ name: "", monthlyFee: "" });
    setIsDialogOpen(true);
  };

  return (
    <div className="flex-1 space-y-4 sm:space-y-6 p-4 sm:p-6 md:p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" data-testid="text-courses-title">Курсове</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Управление на курсове и такси
          </p>
        </div>
        <Button onClick={handleAddNew} data-testid="button-add-course">
          <Plus className="h-4 w-4 mr-2" />
          Добави Курс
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
                data-testid="input-search-courses"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 md:p-6">
          {/* Mobile Card Layout */}
          <div className="md:hidden divide-y">
            {filteredCourses.map((course) => (
              <div key={course.id} className="p-4 space-y-3" data-testid={`card-course-${course.id}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-base truncate">{course.name}</h3>
                    <p className="text-sm text-muted-foreground">{course.monthlyFee} лв/месец</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleEdit(course)}
                      data-testid={`button-edit-course-${course.id}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleDelete(course.id)}
                      data-testid={`button-delete-course-${course.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="flex gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Записани: </span>
                    <span className="font-medium">{getEnrolledStudentsCount(course.id)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table Layout */}
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead>Име на Курса</TableHead>
                <TableHead>Записани деца</TableHead>
                <TableHead>Месечна Такса</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCourses.map((course) => (
                <TableRow key={course.id} data-testid={`row-course-${course.id}`}>
                  <TableCell className="font-medium">{course.name}</TableCell>
                  <TableCell>{getEnrolledStudentsCount(course.id)}</TableCell>
                  <TableCell>{course.monthlyFee} лв</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(course)}
                        data-testid={`button-edit-course-${course.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(course.id)}
                        data-testid={`button-delete-course-${course.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        setIsDialogOpen(open);
        if (!open) {
          setEditingCourse(null);
          setFormData({ name: "", monthlyFee: "" });
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingCourse ? "Редактирай Курс" : "Добави Курс"}</DialogTitle>
            <DialogDescription>
              Въведете данните за курса
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Име на Курса*</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="input-course-name"
                />
              </div>
              <div>
                <Label htmlFor="monthlyFee">Месечна Такса (лв)*</Label>
                <Input
                  id="monthlyFee"
                  type="number"
                  step="0.01"
                  value={formData.monthlyFee}
                  onChange={(e) => setFormData({ ...formData, monthlyFee: e.target.value })}
                  required
                  data-testid="input-course-fee"
                />
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                data-testid="button-cancel-course"
              >
                Отказ
              </Button>
              <Button type="submit" data-testid="button-save-course">
                Запази
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    </div>
  );
}
