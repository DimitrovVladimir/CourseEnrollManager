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
      name: "Математика",
      monthlyFee: "120.00",
      teachers: ["Д-р Елена Иванова"],
      enrolledStudents: 28,
    },
    {
      id: "2",
      name: "Английски",
      monthlyFee: "100.00",
      teachers: ["Проф. Георги Стоянов"],
      enrolledStudents: 35,
    },
    {
      id: "3",
      name: "Програмиране",
      monthlyFee: "150.00",
      teachers: ["Иван Димитров", "Мария Петрова"],
      enrolledStudents: 22,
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
                      {course.teachers.map((teacher, idx) => (
                        <Badge key={idx} variant="secondary">
                          {teacher}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>{course.enrolledStudents}</TableCell>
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
