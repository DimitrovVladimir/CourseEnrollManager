import { useState, Fragment } from "react";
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

export default function Teachers() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [expandedTeacherId, setExpandedTeacherId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
  });

  // TODO: remove mock functionality
  const teachers = [
    {
      id: "1",
      name: "Ивка",
      studentCount: 3,
      enrollments: [
        { childName: "Петър Иванов Петров", courseName: "S" },
        { childName: "Петър Иванов Петров", courseName: "M" },
        { childName: "Мария Георгиева", courseName: "A" },
      ],
    },
    {
      id: "2",
      name: "Марианка",
      studentCount: 2,
      enrollments: [
        { childName: "Анна Петрова Петрова", courseName: "A1" },
        { childName: "Иван Димитров", courseName: "Hamilton eng" },
      ],
    },
    {
      id: "3",
      name: "Нина",
      studentCount: 1,
      enrollments: [
        { childName: "Анна Петрова Петрова", courseName: "Красив почерк" },
      ],
    },
    {
      id: "4",
      name: "Илиана",
      studentCount: 0,
      enrollments: [],
    },
    {
      id: "5",
      name: "Градина",
      studentCount: 0,
      enrollments: [],
    },
  ];

  const filteredTeachers = teachers.filter((teacher) =>
    teacher.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Teacher form submitted:", formData);
    setIsDialogOpen(false);
    setFormData({ name: "" });
  };

  return (
    <div className="flex-1 space-y-6 p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-teachers-title">Преподаватели</h1>
          <p className="text-muted-foreground">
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
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12"></TableHead>
                <TableHead>Име</TableHead>
                <TableHead>Брой Деца</TableHead>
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
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          data-testid={`button-edit-teacher-${teacher.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          data-testid={`button-delete-teacher-${teacher.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                  {expandedTeacherId === teacher.id && (
                    <TableRow key={`${teacher.id}-details`}>
                      <TableCell colSpan={4} className="bg-muted/30">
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

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добави Преподавател</DialogTitle>
            <DialogDescription>
              Въведете данните на преподавателя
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
                onClick={() => setIsDialogOpen(false)}
                data-testid="button-cancel-teacher"
              >
                Отказ
              </Button>
              <Button type="submit" data-testid="button-save-teacher">
                Запази
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
