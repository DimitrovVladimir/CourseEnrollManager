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
  const [formData, setFormData] = useState({
    name: "",
    monthlyFee: "",
  });

  // TODO: remove mock functionality
  const courses = [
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
  ];

  const filteredCourses = courses.filter((course) =>
    course.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Course form submitted:", formData);
    setIsDialogOpen(false);
    setFormData({ name: "", monthlyFee: "" });
  };

  return (
    <div className="flex-1 space-y-6 p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-courses-title">Курсове</h1>
          <p className="text-muted-foreground">
            Управление на курсове и такси
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add-course">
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
        <CardContent>
          <Table>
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
                    <Badge variant="default" className="bg-green-600 hover:bg-green-700">
                      {course.newThisMonth}
                    </Badge>
                  </TableCell>
                  <TableCell>{course.monthlyFee} лв</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        data-testid={`button-edit-course-${course.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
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

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добави Курс</DialogTitle>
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
