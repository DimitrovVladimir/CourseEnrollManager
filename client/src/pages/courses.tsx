import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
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
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isNewStudentsDialogOpen, setIsNewStudentsDialogOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<{ id: string; name: string } | null>(null);
  const [editingCourse, setEditingCourse] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    monthlyFee: "",
  });

  // TODO: remove mock functionality - New students data
  const newStudentsByCourse: Record<string, Array<{ id: string; name: string; parentName: string; startDate: string }>> = {
    "1": [
      { id: "1", name: "Иван Петров", parentName: "Мария Петрова", startDate: "15.10.24" },
      { id: "2", name: "Елена Стоянова", parentName: "Георги Стоянов", startDate: "18.10.24" },
      { id: "3", name: "Николай Димитров", parentName: "Ивана Димитрова", startDate: "22.10.24" },
    ],
    "2": [
      { id: "4", name: "София Георгиева", parentName: "Петър Георгиев", startDate: "12.10.24" },
      { id: "5", name: "Александър Иванов", parentName: "Анна Иванова", startDate: "20.10.24" },
    ],
    "3": [
      { id: "6", name: "Виктория Атанасова", parentName: "Красимир Атанасов", startDate: "05.10.24" },
      { id: "7", name: "Даниел Христов", parentName: "Мария Христова", startDate: "10.10.24" },
      { id: "8", name: "Мартин Василев", parentName: "Десислава Василева", startDate: "14.10.24" },
      { id: "9", name: "Теодора Николова", parentName: "Стоян Николов", startDate: "19.10.24" },
      { id: "10", name: "Кристиан Петков", parentName: "Елена Петкова", startDate: "25.10.24" },
    ],
    "4": [
      { id: "11", name: "Симона Тодорова", parentName: "Иван Тодоров", startDate: "08.10.24" },
    ],
    "5": [
      { id: "12", name: "Георги Михайлов", parentName: "Светлана Михайлова", startDate: "03.10.24" },
      { id: "13", name: "Адриана Костова", parentName: "Васил Костов", startDate: "11.10.24" },
      { id: "14", name: "Йордан Ангелов", parentName: "Диана Ангелова", startDate: "16.10.24" },
      { id: "15", name: "Радослава Маринова", parentName: "Христо Маринов", startDate: "23.10.24" },
    ],
    "6": [
      { id: "16", name: "Борис Йорданов", parentName: "Нина Йорданова", startDate: "07.10.24" },
      { id: "17", name: "Калина Славова", parentName: "Димитър Славов", startDate: "21.10.24" },
    ],
    "7": [
      { id: "18", name: "Павел Русев", parentName: "Галина Русева", startDate: "09.10.24" },
    ],
    "9": [
      { id: "19", name: "Моника Иванова", parentName: "Петко Иванов", startDate: "13.10.24" },
    ],
    "10": [
      { id: "20", name: "Виктор Стоев", parentName: "Мая Стоева", startDate: "06.10.24" },
      { id: "21", name: "Ралица Пенева", parentName: "Боян Пенев", startDate: "17.10.24" },
    ],
    "12": [
      { id: "22", name: "Емил Колев", parentName: "Даниела Колева", startDate: "24.10.24" },
    ],
    "13": [
      { id: "23", name: "Станислав Великов", parentName: "Румяна Великова", startDate: "02.10.24" },
      { id: "24", name: "Златка Ненова", parentName: "Тодор Ненов", startDate: "15.10.24" },
      { id: "25", name: "Петя Димова", parentName: "Стефан Димов", startDate: "26.10.24" },
    ],
    "14": [
      { id: "26", name: "Кирил Ташев", parentName: "Елена Ташева", startDate: "04.10.24" },
      { id: "27", name: "Ваня Петрова", parentName: "Николай Петров", startDate: "19.10.24" },
    ],
    "15": [
      { id: "28", name: "Любомир Георгиев", parentName: "Силвия Георгиева", startDate: "27.10.24" },
    ],
  };

  // TODO: remove mock functionality - using useState to make data reactive
  const [courses, setCourses] = useState([
    {
      id: "1",
      name: "S",
      monthlyFee: "80.00",
      teachers: ["Ивка"],
      enrolledStudents: 15,
      newThisMonth: 3,
    },
    {
      id: "2",
      name: "M",
      monthlyFee: "80.00",
      teachers: ["Ивка"],
      enrolledStudents: 12,
      newThisMonth: 2,
    },
    {
      id: "3",
      name: "A",
      monthlyFee: "80.00",
      teachers: ["Ивка"],
      enrolledStudents: 18,
      newThisMonth: 5,
    },
    {
      id: "4",
      name: "R",
      monthlyFee: "80.00",
      teachers: ["Ивка"],
      enrolledStudents: 10,
      newThisMonth: 1,
    },
    {
      id: "5",
      name: "T",
      monthlyFee: "80.00",
      teachers: ["Ивка"],
      enrolledStudents: 14,
      newThisMonth: 4,
    },
    {
      id: "6",
      name: "Y",
      monthlyFee: "80.00",
      teachers: ["Ивка"],
      enrolledStudents: 8,
      newThisMonth: 2,
    },
    {
      id: "7",
      name: "A1",
      monthlyFee: "85.00",
      teachers: [],
      enrolledStudents: 5,
      newThisMonth: 1,
    },
    {
      id: "8",
      name: "Sm1",
      monthlyFee: "85.00",
      teachers: [],
      enrolledStudents: 6,
      newThisMonth: 0,
    },
    {
      id: "9",
      name: "Sm2",
      monthlyFee: "85.00",
      teachers: [],
      enrolledStudents: 4,
      newThisMonth: 1,
    },
    {
      id: "10",
      name: "BCh",
      monthlyFee: "90.00",
      teachers: [],
      enrolledStudents: 7,
      newThisMonth: 2,
    },
    {
      id: "11",
      name: "FI",
      monthlyFee: "90.00",
      teachers: [],
      enrolledStudents: 5,
      newThisMonth: 0,
    },
    {
      id: "12",
      name: "Hamilton eng",
      monthlyFee: "100.00",
      teachers: [],
      enrolledStudents: 8,
      newThisMonth: 1,
    },
    {
      id: "13",
      name: "Красив почерк",
      monthlyFee: "75.00",
      teachers: [],
      enrolledStudents: 10,
      newThisMonth: 3,
    },
    {
      id: "14",
      name: "Ч малки приятели",
      monthlyFee: "75.00",
      teachers: [],
      enrolledStudents: 9,
      newThisMonth: 2,
    },
    {
      id: "15",
      name: "Неделна З",
      monthlyFee: "85.00",
      teachers: [],
      enrolledStudents: 6,
      newThisMonth: 1,
    },
  ]);

  const filteredCourses = courses.filter((course) =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCourse) {
      // Update existing course
      setCourses(prev => prev.map(course => 
        course.id === editingCourse
          ? { ...course, name: formData.name, monthlyFee: formData.monthlyFee }
          : course
      ));
      console.log("Course updated:", editingCourse, formData);
      // TODO: Connect to API - PATCH /api/courses/:id
    } else {
      // Create new course
      const newCourse = {
        id: String(Date.now()), // Generate temporary ID
        name: formData.name,
        monthlyFee: formData.monthlyFee,
        teachers: [],
        enrolledStudents: 0,
        newThisMonth: 0,
      };
      setCourses(prev => [...prev, newCourse]);
      console.log("Course created:", formData);
      // TODO: Connect to API - POST /api/courses
    }
    setIsDialogOpen(false);
    setFormData({ name: "", monthlyFee: "" });
    setEditingCourse(null);
  };

  const handleEdit = (course: any) => {
    setEditingCourse(course.id);
    setFormData({
      name: course.name,
      monthlyFee: course.monthlyFee,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (courseId: string) => {
    if (confirm("Сигурни ли сте, че искате да изтриете този курс?")) {
      setCourses(prev => prev.filter(course => course.id !== courseId));
      console.log("Course deleted:", courseId);
      // TODO: Connect to API - DELETE /api/courses/:id
    }
  };

  const handleAddNew = () => {
    setEditingCourse(null);
    setFormData({ name: "", monthlyFee: "" });
    setIsDialogOpen(true);
  };

  const handleShowNewStudents = (course: { id: string; name: string }) => {
    setSelectedCourse(course);
    setIsNewStudentsDialogOpen(true);
  };

  const getNewStudentsForCourse = (courseId: string) => {
    return newStudentsByCourse[courseId] || [];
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
                <div className="flex flex-wrap gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Преподаватели:</span>
                    {course.teachers.length > 0 ? (
                      course.teachers.map((teacher, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {teacher}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">Няма</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-3 text-sm">
                  <div>
                    <span className="text-muted-foreground">Записани: </span>
                    <span className="font-medium">{course.enrolledStudents}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Нови: </span>
                    <Badge 
                      variant="default" 
                      className="bg-green-600 hover:bg-green-700 cursor-pointer text-xs" 
                      onClick={() => handleShowNewStudents({ id: course.id, name: course.name })}
                      data-testid={`badge-new-students-${course.id}`}
                    >
                      {course.newThisMonth}
                    </Badge>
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
                <TableHead>Преподаватели</TableHead>
                <TableHead>Записани Студенти</TableHead>
                <TableHead>Нови през този месец</TableHead>
                <TableHead>Месечна Такса</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCourses.map((course) => (
                <TableRow key={course.id} data-testid={`row-course-${course.id}`}>
                  <TableCell className="font-medium">{course.name}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {course.teachers.length > 0 ? (
                        course.teachers.map((teacher, idx) => (
                          <Badge key={idx} variant="secondary" data-testid={`badge-teacher-${course.id}-${idx}`}>
                            {teacher}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground" data-testid={`text-no-teachers-${course.id}`}>Няма преподаватели</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{course.enrolledStudents}</TableCell>
                  <TableCell>
                    <Badge 
                      variant="default" 
                      className="bg-green-600 hover:bg-green-700 cursor-pointer" 
                      onClick={() => handleShowNewStudents({ id: course.id, name: course.name })}
                      data-testid={`badge-new-students-${course.id}`}
                    >
                      {course.newThisMonth}
                    </Badge>
                  </TableCell>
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

      <Dialog open={isNewStudentsDialogOpen} onOpenChange={setIsNewStudentsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Нови Ученици - {selectedCourse?.name}</DialogTitle>
            <DialogDescription>
              Списък на новите ученици записани през този месец
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedCourse && getNewStudentsForCourse(selectedCourse.id).length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Име на Детето</TableHead>
                    <TableHead>Родител</TableHead>
                    <TableHead>Дата на Започване</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {getNewStudentsForCourse(selectedCourse.id).map((student) => (
                    <TableRow key={student.id} data-testid={`row-new-student-${student.id}`}>
                      <TableCell className="font-medium">{student.name}</TableCell>
                      <TableCell>{student.parentName}</TableCell>
                      <TableCell>{student.startDate}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Няма нови ученици за този курс
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsNewStudentsDialogOpen(false)}
              data-testid="button-close-new-students"
            >
              Затвори
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
