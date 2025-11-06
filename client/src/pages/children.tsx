import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, Search, Pencil, Trash2, GraduationCap, Check, ChevronsUpDown } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/date-utils";

export default function Children() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEnrollmentDialogOpen, setIsEnrollmentDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedChild, setSelectedChild] = useState<any>(null);
  const [editingChild, setEditingChild] = useState<any>(null);
  const [parentComboboxOpen, setParentComboboxOpen] = useState(false);
  const [parentSearchTerm, setParentSearchTerm] = useState("");
  const [childComboboxOpen, setChildComboboxOpen] = useState(false);
  const [childSearchTerm, setChildSearchTerm] = useState("");
  const [courseComboboxOpen, setCourseComboboxOpen] = useState(false);
  const [courseSearchTerm, setCourseSearchTerm] = useState("");
  const [formData, setFormData] = useState({
    fullName: "",
    birthDate: "",
    parentId: "",
    isTwin: false,
  });
  const [enrollmentFormData, setEnrollmentFormData] = useState({
    childId: "",
    courseId: "",
    teacherId: "",
    status: "active" as "active" | "completed",
    startedAt: "",
    completedAt: "",
  });

  // Fetch data from API
  const { data: childrenData = [], isLoading: childrenLoading } = useQuery<any[]>({
    queryKey: ["/api/children"],
  });

  const { data: parentsData = [], isLoading: parentsLoading } = useQuery<any[]>({
    queryKey: ["/api/parents"],
  });

  const { data: coursesData = [], isLoading: coursesLoading } = useQuery<any[]>({
    queryKey: ["/api/courses"],
  });

  const { data: teachersData = [], isLoading: teachersLoading } = useQuery<any[]>({
    queryKey: ["/api/teachers"],
  });

  const children = childrenData;
  const parents = parentsData;
  const courses = coursesData;
  const teachers = teachersData;

  const filteredChildren = children.filter((child) =>
    child.fullName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredParents = parents.filter((parent) =>
    parent.name.toLowerCase().includes(parentSearchTerm.toLowerCase())
  );

  const filteredChildrenForEnrollment = children.filter((child) =>
    child.fullName.toLowerCase().includes(childSearchTerm.toLowerCase())
  );

  const filteredCourses = courses.filter((course) =>
    course.name.toLowerCase().includes(courseSearchTerm.toLowerCase())
  );

  const calculateAge = (birthDate: string) => {
    if (!birthDate) return "";
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const createChildMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return await apiRequest("POST", "/api/children", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/children"] });
      toast({
        title: "Детето е добавено успешно",
      });
      setIsDialogOpen(false);
      setEditingChild(null);
      setFormData({ fullName: "", birthDate: "", parentId: "", isTwin: false });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Грешка",
        description: error.message || "Не можа да се добави детето",
      });
    },
  });

  const updateChildMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      return await apiRequest("PATCH", `/api/children/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/children"] });
      toast({
        title: "Детето е обновено успешно",
      });
      setIsDialogOpen(false);
      setEditingChild(null);
      setFormData({ fullName: "", birthDate: "", parentId: "", isTwin: false });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Грешка",
        description: error.message || "Не можа да се обнови детето",
      });
    },
  });

  const deleteChildMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/children/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/children"] });
      toast({
        title: "Детето е изтрито успешно",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Грешка",
        description: error.message || "Не можа да се изтрие детето",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingChild) {
      updateChildMutation.mutate({ id: editingChild.id, data: formData });
    } else {
      createChildMutation.mutate(formData);
    }
  };

  const createEnrollmentMutation = useMutation({
    mutationFn: async (data: typeof enrollmentFormData) => {
      return await apiRequest("POST", "/api/enrollments", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/enrollments"] });
      toast({
        title: "Записването е добавено успешно",
      });
      setIsEnrollmentDialogOpen(false);
      setEnrollmentFormData({ childId: "", courseId: "", teacherId: "", status: "active", startedAt: "", completedAt: "" });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Грешка",
        description: error.message || "Не можа да се добави записването",
      });
    },
  });

  const handleEnrollmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createEnrollmentMutation.mutate(enrollmentFormData);
  };

  const handleEdit = (child: any) => {
    setEditingChild(child);
    setFormData({
      fullName: child.fullName,
      birthDate: child.birthDate,
      parentId: child.parentId,
      isTwin: child.isTwin,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (child: any) => {
    if (window.confirm(`Сигурни ли сте, че искате да изтриете ${child.fullName}?`)) {
      deleteChildMutation.mutate(child.id);
    }
  };

  const resetForm = () => {
    setEditingChild(null);
    setFormData({ fullName: "", birthDate: "", parentId: "", isTwin: false });
  };

  const handleChildClick = (child: any) => {
    const parent = parents.find((p) => p.id === child.parentId);
    const age = calculateAge(child.birthDate);
    
    setSelectedChild({
      ...child,
      age,
      parent: parent?.name || 'Неизвестен',
    });
    setIsDetailsDialogOpen(true);
  };

  return (
    <div className="flex-1 space-y-6 p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-children-title">Деца</h1>
          <p className="text-muted-foreground">
            Управление на деца и техните записвания
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setIsEnrollmentDialogOpen(true)} variant="outline" data-testid="button-add-enrollment">
            <GraduationCap className="h-4 w-4 mr-2" />
            Добави Записване
          </Button>
          <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} data-testid="button-add-child">
            <Plus className="h-4 w-4 mr-2" />
            Добави Дете
          </Button>
        </div>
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
                data-testid="input-search-children"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Пълно Име</TableHead>
                <TableHead>Рождена Дата</TableHead>
                <TableHead>Възраст</TableHead>
                <TableHead>Родител</TableHead>
                <TableHead>Записвания (Курс - Преподавател)</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredChildren.map((child) => {
                const parent = parents.find(p => p.id === child.parentId);
                const age = calculateAge(child.birthDate);
                
                return (
                  <TableRow key={child.id} data-testid={`row-child-${child.id}`}>
                    <TableCell className="font-medium">
                      <button
                        onClick={() => handleChildClick(child)}
                        className="text-primary hover:underline hover-elevate active-elevate-2 text-left"
                        data-testid={`link-child-name-${child.id}`}
                      >
                        {child.fullName}
                      </button>
                    </TableCell>
                    <TableCell>{formatDate(child.birthDate)}</TableCell>
                    <TableCell>{age} г.</TableCell>
                    <TableCell>{parent?.name || 'Неизвестен'}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleChildClick(child)}
                        data-testid={`button-view-enrollments-${child.id}`}
                      >
                        <GraduationCap className="h-4 w-4 mr-2" />
                        Виж записвания
                      </Button>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(child)}
                          data-testid={`button-edit-child-${child.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(child)}
                          data-testid={`button-delete-child-${child.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingChild ? "Редактирай Дете" : "Добави Дете"}</DialogTitle>
            <DialogDescription>
              {editingChild ? "Променете данните на детето" : "Въведете данните на детето"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="fullName">Пълно Име*</Label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  minLength={2}
                  maxLength={50}
                  required
                  data-testid="input-child-name"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {formData.fullName.length} / 50 символа (мин. 2)
                </p>
              </div>
              <div>
                <Label htmlFor="birthDate">Рождена Дата*</Label>
                <Input
                  id="birthDate"
                  type="date"
                  value={formData.birthDate}
                  onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                  required
                  data-testid="input-child-birthdate"
                />
                {formData.birthDate && (
                  <p className="text-sm text-muted-foreground mt-1">
                    Възраст: {calculateAge(formData.birthDate)} години
                  </p>
                )}
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="isTwin"
                  checked={formData.isTwin}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isTwin: checked as boolean })
                  }
                  data-testid="checkbox-is-twin"
                />
                <Label
                  htmlFor="isTwin"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Близнак
                </Label>
              </div>
              <div>
                <Label htmlFor="parent">Родител*</Label>
                <Popover 
                  open={parentComboboxOpen} 
                  onOpenChange={(open) => {
                    setParentComboboxOpen(open);
                    if (!open) {
                      setParentSearchTerm("");
                    }
                  }}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={parentComboboxOpen}
                      className="w-full justify-between"
                      data-testid="select-parent"
                    >
                      {formData.parentId
                        ? parents.find((parent) => parent.id === formData.parentId)?.name
                        : "Изберете родител..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput 
                        placeholder="Търсене на родител..." 
                        value={parentSearchTerm}
                        onValueChange={setParentSearchTerm}
                      />
                      <CommandList>
                        <CommandEmpty>Не е намерен родител.</CommandEmpty>
                        <CommandGroup>
                          {filteredParents.map((parent) => (
                            <CommandItem
                              key={parent.id}
                              value={parent.name}
                              onSelect={() => {
                                setFormData({ ...formData, parentId: parent.id });
                                setParentComboboxOpen(false);
                                setParentSearchTerm("");
                              }}
                              data-testid={`option-parent-${parent.id}`}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.parentId === parent.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {parent.name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                data-testid="button-cancel-child"
              >
                Отказ
              </Button>
              <Button type="submit" data-testid="button-save-child">
                Запази
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEnrollmentDialogOpen} onOpenChange={setIsEnrollmentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добави Записване</DialogTitle>
            <DialogDescription>
              Запишете дете в курс с конкретен преподавател (активен или завършен)
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEnrollmentSubmit}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="child">Дете*</Label>
                <Popover 
                  open={childComboboxOpen} 
                  onOpenChange={(open) => {
                    setChildComboboxOpen(open);
                    if (!open) {
                      setChildSearchTerm("");
                    }
                  }}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={childComboboxOpen}
                      className="w-full justify-between"
                      data-testid="select-enrollment-child"
                    >
                      {enrollmentFormData.childId
                        ? children.find((child) => child.id === enrollmentFormData.childId)?.fullName
                        : "Изберете дете..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput 
                        placeholder="Търсене на дете..." 
                        value={childSearchTerm}
                        onValueChange={setChildSearchTerm}
                      />
                      <CommandList>
                        <CommandEmpty>Не е намерено дете.</CommandEmpty>
                        <CommandGroup>
                          {filteredChildrenForEnrollment.map((child) => (
                            <CommandItem
                              key={child.id}
                              value={child.fullName}
                              onSelect={() => {
                                setEnrollmentFormData({ ...enrollmentFormData, childId: child.id });
                                setChildComboboxOpen(false);
                                setChildSearchTerm("");
                              }}
                              data-testid={`option-enrollment-child-${child.id}`}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  enrollmentFormData.childId === child.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {child.fullName}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <Label htmlFor="course">Курс*</Label>
                <Popover 
                  open={courseComboboxOpen} 
                  onOpenChange={(open) => {
                    setCourseComboboxOpen(open);
                    if (!open) {
                      setCourseSearchTerm("");
                    }
                  }}
                >
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={courseComboboxOpen}
                      className="w-full justify-between"
                      data-testid="select-enrollment-course"
                    >
                      {enrollmentFormData.courseId
                        ? courses.find((course) => course.id === enrollmentFormData.courseId)?.name
                        : "Изберете курс..."}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput 
                        placeholder="Търсене на курс..." 
                        value={courseSearchTerm}
                        onValueChange={setCourseSearchTerm}
                      />
                      <CommandList>
                        <CommandEmpty>Не е намерен курс.</CommandEmpty>
                        <CommandGroup>
                          {filteredCourses.map((course) => (
                            <CommandItem
                              key={course.id}
                              value={course.name}
                              onSelect={() => {
                                setEnrollmentFormData({ ...enrollmentFormData, courseId: course.id });
                                setCourseComboboxOpen(false);
                                setCourseSearchTerm("");
                              }}
                              data-testid={`option-enrollment-course-${course.id}`}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  enrollmentFormData.courseId === course.id ? "opacity-100" : "opacity-0"
                                )}
                              />
                              {course.name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <Label htmlFor="teacher">Преподавател*</Label>
                <Select
                  value={enrollmentFormData.teacherId}
                  onValueChange={(value) => setEnrollmentFormData({ ...enrollmentFormData, teacherId: value })}
                  required
                >
                  <SelectTrigger data-testid="select-enrollment-teacher">
                    <SelectValue placeholder="Изберете преподавател" />
                  </SelectTrigger>
                  <SelectContent>
                    {teachers.map((teacher) => (
                      <SelectItem key={teacher.id} value={teacher.id}>
                        {teacher.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="startedAt">Дата на започване*</Label>
                <Input
                  id="startedAt"
                  type="date"
                  value={enrollmentFormData.startedAt}
                  onChange={(e) => setEnrollmentFormData({ ...enrollmentFormData, startedAt: e.target.value })}
                  required
                  data-testid="input-enrollment-start-date"
                />
              </div>
              <div>
                <Label htmlFor="status">Статус*</Label>
                <Select
                  value={enrollmentFormData.status}
                  onValueChange={(value: "active" | "completed") => setEnrollmentFormData({ ...enrollmentFormData, status: value })}
                  required
                >
                  <SelectTrigger data-testid="select-enrollment-status">
                    <SelectValue placeholder="Изберете статус" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Активен</SelectItem>
                    <SelectItem value="completed">Завършен</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {enrollmentFormData.status === "completed" && (
                <div>
                  <Label htmlFor="completedAt">Дата на завършване*</Label>
                  <Input
                    id="completedAt"
                    type="date"
                    value={enrollmentFormData.completedAt}
                    onChange={(e) => setEnrollmentFormData({ ...enrollmentFormData, completedAt: e.target.value })}
                    required={enrollmentFormData.status === "completed"}
                    data-testid="input-enrollment-completed-date"
                  />
                </div>
              )}
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEnrollmentDialogOpen(false)}
                data-testid="button-cancel-enrollment"
              >
                Отказ
              </Button>
              <Button type="submit" data-testid="button-save-enrollment">
                Запиши
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Информация за дете</DialogTitle>
            <DialogDescription>
              Детайли за {selectedChild?.fullName}
            </DialogDescription>
          </DialogHeader>
          {selectedChild && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Пълно име</p>
                  <p className="font-medium">{selectedChild.fullName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Възраст</p>
                  <p className="font-medium">{selectedChild.age} г.</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Рождена дата</p>
                  <p className="font-medium">{formatDate(selectedChild.birthDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Родител</p>
                  <p className="font-medium">{selectedChild.parent}</p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Активни записвания</h3>
                {selectedChild.enrollments && selectedChild.enrollments.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedChild.enrollments.map((enrollment: any, idx: number) => (
                      <Badge key={idx} variant="default" className="whitespace-nowrap">
                        {enrollment.courseName} - {enrollment.teacherName}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Няма активни записвания</p>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Завършени курсове</h3>
                {selectedChild.completedCourses && selectedChild.completedCourses.length > 0 ? (
                  <div className="space-y-2">
                    {selectedChild.completedCourses.map((course: any, idx: number) => (
                      <Card key={idx} className="p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <GraduationCap className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{course.courseName}</p>
                              <p className="text-sm text-muted-foreground">
                                Преподавател: {course.teacherName}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge variant="secondary">Завършен</Badge>
                            <p className="text-xs text-muted-foreground mt-1">
                              {formatDate(course.completedAt)}
                            </p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Няма завършени курсове</p>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              onClick={() => setIsDetailsDialogOpen(false)}
              data-testid="button-close-details"
            >
              Затвори
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
