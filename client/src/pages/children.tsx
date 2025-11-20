import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { Plus, Search, Pencil, Trash2, Check, ChevronsUpDown, GraduationCap, CalendarIcon, Users } from "lucide-react";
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
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [isEditEnrollmentDialogOpen, setIsEditEnrollmentDialogOpen] = useState(false);
  const [selectedChild, setSelectedChild] = useState<any>(null);
  const [editingChild, setEditingChild] = useState<any>(null);
  const [editingEnrollment, setEditingEnrollment] = useState<any>(null);
  const [parentComboboxOpen, setParentComboboxOpen] = useState(false);
  const [parentSearchTerm, setParentSearchTerm] = useState("");
  const [formData, setFormData] = useState({
    fullName: "",
    birthDate: "",
    parentId: "",
    isTwin: false,
    contractNumber: "",
  });
  const [parentMode, setParentMode] = useState<"existing" | "new">("existing");
  const [newParentData, setNewParentData] = useState({
    name: "",
    phone: "",
    email: "",
    personalDataConsent: false,
    photographyConsent: false,
  });
  const [enrollmentFormData, setEnrollmentFormData] = useState({
    enrolledAt: "",
    startedAt: "",
  });

  // Fetch data from API
  const { data: childrenData = [], isLoading: childrenLoading } = useQuery<any[]>({
    queryKey: ["/api/children"],
  });

  const { data: parentsData = [], isLoading: parentsLoading } = useQuery<any[]>({
    queryKey: ["/api/parents"],
  });

  const { data: enrollmentsData = [] } = useQuery<any[]>({
    queryKey: ["/api/enrollments"],
  });

  const { data: coursesData = [] } = useQuery<any[]>({
    queryKey: ["/api/courses"],
  });

  const { data: teachersData = [] } = useQuery<any[]>({
    queryKey: ["/api/teachers"],
  });

  const children = childrenData;
  const parents = parentsData;
  const enrollments = enrollmentsData;
  const courses = coursesData;
  const teachers = teachersData;

  const filteredChildren = children.filter((child) =>
    child.fullName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredParents = parents.filter((parent) =>
    parent.name.toLowerCase().includes(parentSearchTerm.toLowerCase())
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
      setFormData({ fullName: "", birthDate: "", parentId: "", isTwin: false, contractNumber: "" });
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
      setFormData({ fullName: "", birthDate: "", parentId: "", isTwin: false, contractNumber: "" });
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
      queryClient.invalidateQueries({ queryKey: ["/api/children/archived"] });
      toast({
        title: "Детето е архивирано успешно",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Грешка",
        description: error.message || "Не можа да се архивира детето",
      });
    },
  });

  const updateEnrollmentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof enrollmentFormData }) => {
      return await apiRequest("PATCH", `/api/enrollments/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/enrollments"] });
      toast({
        title: "Записването е обновено успешно",
      });
      setIsEditEnrollmentDialogOpen(false);
      setEditingEnrollment(null);
      setEnrollmentFormData({ enrolledAt: "", startedAt: "" });
      // Refresh the details dialog
      if (selectedChild) {
        handleChildClick(selectedChild);
      }
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Грешка",
        description: error.message || "Не можа да се обнови записването",
      });
    },
  });

  const createParentMutation = useMutation({
    mutationFn: async (data: typeof newParentData) => {
      return await apiRequest("POST", "/api/parents", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Грешка",
        description: error.message || "Не можа да се добави родителят",
      });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingChild) {
      updateChildMutation.mutate({ id: editingChild.id, data: formData });
    } else {
      // Validation for existing parent mode
      if (parentMode === "existing" && !formData.parentId) {
        toast({
          variant: "destructive",
          title: "Грешка",
          description: "Моля изберете родител",
        });
        return;
      }
      
      // Validation for new parent mode
      if (parentMode === "new") {
        if (!newParentData.name || !newParentData.phone) {
          toast({
            variant: "destructive",
            title: "Грешка",
            description: "Моля попълнете името и телефона на родителя",
          });
          return;
        }
        
        try {
          const response = await createParentMutation.mutateAsync(newParentData);
          const newParent = await response.json();
          
          // Now create child with the new parent's ID
          createChildMutation.mutate({ 
            fullName: formData.fullName,
            birthDate: formData.birthDate,
            isTwin: formData.isTwin,
            contractNumber: formData.contractNumber,
            parentId: newParent.id 
          });
        } catch (error) {
          // Error already handled in createParentMutation.onError
        }
      } else {
        createChildMutation.mutate(formData);
      }
    }
  };


  const handleEdit = (child: any) => {
    setEditingChild(child);
    setFormData({
      fullName: child.fullName,
      birthDate: child.birthDate,
      parentId: child.parentId,
      isTwin: child.isTwin,
      contractNumber: child.contractNumber || "",
    });
    // Reset parent mode to existing when editing
    setParentMode("existing");
    setIsDialogOpen(true);
  };

  const handleDelete = (child: any) => {
    deleteChildMutation.mutate(child.id);
  };

  const resetForm = () => {
    setEditingChild(null);
    setFormData({ fullName: "", birthDate: "", parentId: "", isTwin: false, contractNumber: "" });
    setParentMode("existing");
    setNewParentData({
      name: "",
      phone: "",
      email: "",
      personalDataConsent: false,
      photographyConsent: false,
    });
  };

  const handleEditEnrollment = (enrollment: any) => {
    setEditingEnrollment(enrollment);
    // Convert timestamps to dd.mm.yy format for text input
    const enrolledDate = enrollment.enrolledAt ? formatDate(enrollment.enrolledAt) : "";
    const startedDate = enrollment.startedAt ? formatDate(enrollment.startedAt) : "";
    
    setEnrollmentFormData({
      enrolledAt: enrolledDate,
      startedAt: startedDate,
    });
    setIsEditEnrollmentDialogOpen(true);
  };

  const parseDateFromDDMMYY = (dateStr: string): Date | undefined => {
    if (!dateStr) return undefined;
    // Parse dd.mm.yy format
    const parts = dateStr.split('.');
    if (parts.length !== 3) return undefined;
    
    const day = parseInt(parts[0]);
    const month = parseInt(parts[1]) - 1; // JS months are 0-indexed
    const year = parseInt(parts[2]) + 2000; // Convert yy to yyyy
    
    return new Date(year, month, day);
  };

  const handleEnrollmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingEnrollment) {
      // Convert dd.mm.yy string to Date objects
      const enrolledAtDate = parseDateFromDDMMYY(enrollmentFormData.enrolledAt);
      const startedAtDate = parseDateFromDDMMYY(enrollmentFormData.startedAt);
      
      // Build data object with Date objects (Zod expects Date, not string)
      const updateData: any = {};
      if (enrolledAtDate) updateData.enrolledAt = enrolledAtDate;
      if (startedAtDate) updateData.startedAt = startedAtDate;
      
      updateEnrollmentMutation.mutate({ 
        id: editingEnrollment.id, 
        data: updateData
      });
    }
  };

  const handleChildClick = (child: any) => {
    const parent = parents.find((p) => p.id === child.parentId);
    const age = calculateAge(child.birthDate);
    
    // Get enrollments for this child with full details
    const childEnrollments = enrollments
      .filter((e: any) => e.childId === child.id)
      .map((e: any) => {
        const course = courses.find((c: any) => c.id === e.courseId);
        const teacher = teachers.find((t: any) => t.id === e.teacherId);
        return {
          ...e,
          courseName: course?.name || 'Непознат курс',
          teacherName: teacher?.name || 'Непознат учител',
        };
      });

    // Separate active and completed enrollments
    const activeEnrollments = childEnrollments.filter((e: any) => e.status === 'active');
    const completedEnrollments = childEnrollments.filter((e: any) => e.status === 'completed');
    
    setSelectedChild({
      ...child,
      age,
      parentInfo: parent ? {
        name: parent.name,
        phone: parent.phone,
        email: parent.email,
        personalDataConsent: parent.personalDataConsent,
        photographyConsent: parent.photographyConsent,
      } : null,
      enrollments: activeEnrollments,
      completedCourses: completedEnrollments,
    });
    setIsDetailsDialogOpen(true);
  };

  return (
    <div className="flex-1 space-y-4 sm:space-y-6 p-4 sm:p-6 md:p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-children-title">Деца</h1>
          <p className="text-muted-foreground">
            Управление на деца и техните записвания
          </p>
        </div>
        <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} data-testid="button-add-child">
          <Plus className="h-4 w-4 mr-2" />
          Добави Дете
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
                data-testid="input-search-children"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 md:p-6">
          {/* Mobile Card View */}
          <div className="md:hidden space-y-3 p-4">
            {filteredChildren.map((child) => {
              const parent = parents.find(p => p.id === child.parentId);
              const age = calculateAge(child.birthDate);
              
              return (
                <Card key={child.id} className="p-4" data-testid={`row-child-${child.id}`}>
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => handleChildClick(child)}
                        className="text-lg font-semibold text-primary hover:underline hover-elevate active-elevate-2 text-left flex-1"
                        data-testid={`link-child-name-${child.id}`}
                      >
                        {child.fullName}
                      </button>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9"
                          onClick={() => handleEdit(child)}
                          data-testid={`button-edit-child-${child.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-9 w-9"
                          onClick={() => handleDelete(child)}
                          data-testid={`button-delete-child-${child.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="grid gap-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Рождена дата:</span>
                        <span className="font-medium">{formatDate(child.birthDate)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Възраст:</span>
                        <span className="font-medium">{age} г.</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Номер договор:</span>
                        <span className="font-medium" data-testid={`text-contract-number-${child.id}`}>
                          {child.contractNumber || '-'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Родител:</span>
                        <span className="font-medium">{parent?.name || 'Неизвестен'}</span>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => handleChildClick(child)}
                      data-testid={`button-view-enrollments-${child.id}`}
                    >
                      <GraduationCap className="h-4 w-4 mr-2" />
                      Виж записвания
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Пълно Име</TableHead>
                  <TableHead>Рождена Дата</TableHead>
                  <TableHead>Възраст</TableHead>
                  <TableHead>Номер Договор</TableHead>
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
                      <TableCell data-testid={`text-contract-number-${child.id}`}>
                        {child.contractNumber || '-'}
                      </TableCell>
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
          </div>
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
              <div>
                <Label htmlFor="contractNumber">Номер на Договор</Label>
                <Input
                  id="contractNumber"
                  value={formData.contractNumber}
                  onChange={(e) => setFormData({ ...formData, contractNumber: e.target.value })}
                  placeholder="Въведете номер на договор"
                  data-testid="input-contract-number"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Може да се използва същият номер за братя/близнаци
                </p>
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
              
              {/* Parent Section */}
              <div className="space-y-4 pt-4 border-t">
                <h3 className="text-sm font-semibold">Информация за Родител</h3>
                
                {!editingChild && (
                  <Select
                    value={parentMode}
                    onValueChange={(value: "existing" | "new") => {
                      setParentMode(value);
                      if (value === "new") {
                        setFormData({ ...formData, parentId: "" });
                      }
                    }}
                  >
                    <SelectTrigger data-testid="select-parent-mode">
                      <SelectValue placeholder="Избери опция..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="existing">Избери съществуващ родител</SelectItem>
                      <SelectItem value="new">Създай нов родител</SelectItem>
                    </SelectContent>
                  </Select>
                )}

                {parentMode === "existing" ? (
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
                ) : (
                  <div className="space-y-4 bg-muted/50 p-4 rounded-lg">
                    <div>
                      <Label htmlFor="parentName">Име на Родител*</Label>
                      <Input
                        id="parentName"
                        value={newParentData.name}
                        onChange={(e) => setNewParentData({ ...newParentData, name: e.target.value })}
                        required={parentMode === "new"}
                        data-testid="input-parent-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="parentPhone">Телефон*</Label>
                      <Input
                        id="parentPhone"
                        value={newParentData.phone}
                        onChange={(e) => setNewParentData({ ...newParentData, phone: e.target.value })}
                        required={parentMode === "new"}
                        data-testid="input-parent-phone"
                      />
                    </div>
                    <div>
                      <Label htmlFor="parentEmail">Имейл</Label>
                      <Input
                        id="parentEmail"
                        type="email"
                        value={newParentData.email}
                        onChange={(e) => setNewParentData({ ...newParentData, email: e.target.value })}
                        data-testid="input-parent-email"
                      />
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="personalDataConsent"
                        checked={newParentData.personalDataConsent}
                        onCheckedChange={(checked) =>
                          setNewParentData({ ...newParentData, personalDataConsent: checked as boolean })
                        }
                        data-testid="checkbox-personal-consent"
                      />
                      <Label htmlFor="personalDataConsent" className="text-sm">
                        Съгласие за лични данни
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="photographyConsent"
                        checked={newParentData.photographyConsent}
                        onCheckedChange={(checked) =>
                          setNewParentData({ ...newParentData, photographyConsent: checked as boolean })
                        }
                        data-testid="checkbox-photography-consent"
                      />
                      <Label htmlFor="photographyConsent" className="text-sm">
                        Съгласие за снимки
                      </Label>
                    </div>
                  </div>
                )}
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <p className="text-sm text-muted-foreground">Близнак</p>
                  <p className="font-medium">{selectedChild.isTwin ? 'Да' : 'Не'}</p>
                </div>
              </div>

              {/* Родителска информация */}
              {selectedChild.parentInfo && (
                <Card className="p-4 bg-muted/30">
                  <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Информация за Родител
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Име</p>
                      <p className="font-medium">{selectedChild.parentInfo.name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Телефон</p>
                      <p className="font-medium">{selectedChild.parentInfo.phone}</p>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-sm text-muted-foreground">Имейл</p>
                      <p className="font-medium">{selectedChild.parentInfo.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Съгласие за лични данни</p>
                      <Badge variant={selectedChild.parentInfo.personalDataConsent ? "default" : "secondary"}>
                        {selectedChild.parentInfo.personalDataConsent ? 'Дадено' : 'Не е дадено'}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Съгласие за снимки</p>
                      <Badge variant={selectedChild.parentInfo.photographyConsent ? "default" : "secondary"}>
                        {selectedChild.parentInfo.photographyConsent ? 'Дадено' : 'Не е дадено'}
                      </Badge>
                    </div>
                  </div>
                </Card>
              )}

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Активни записвания</h3>
                {selectedChild.enrollments && selectedChild.enrollments.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Курс</TableHead>
                        <TableHead>Преподавател</TableHead>
                        <TableHead>Дата на Записване</TableHead>
                        <TableHead>Дата на Започване</TableHead>
                        <TableHead className="text-right">Действия</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedChild.enrollments.map((enrollment: any, idx: number) => (
                        <TableRow key={idx} data-testid={`row-active-enrollment-${idx}`}>
                          <TableCell className="font-medium">
                            <Badge variant="outline" data-testid={`badge-course-${idx}`}>{enrollment.courseName}</Badge>
                          </TableCell>
                          <TableCell data-testid={`text-teacher-${idx}`}>{enrollment.teacherName}</TableCell>
                          <TableCell data-testid={`text-enrolled-date-${idx}`}>
                            {enrollment.enrolledAt ? formatDate(enrollment.enrolledAt) : '-'}
                          </TableCell>
                          <TableCell data-testid={`text-started-date-${idx}`}>
                            {enrollment.startedAt ? formatDate(enrollment.startedAt) : '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditEnrollment(enrollment)}
                              data-testid={`button-edit-enrollment-${idx}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-sm text-muted-foreground">Няма активни записвания</p>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Завършени курсове</h3>
                {selectedChild.completedCourses && selectedChild.completedCourses.length > 0 ? (
                  <div className="space-y-2">
                    {selectedChild.completedCourses.map((course: any, idx: number) => {
                      const courseInitial = course.courseName.charAt(0).toUpperCase();
                      const completedDate = course.completedAt ? formatDate(course.completedAt) : '—';
                      const certNumber = course.certificateNumber || '—';
                      const certificateDisplay = `${courseInitial} - ${completedDate} - № ${certNumber}`;
                      
                      return (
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
                              <p className="text-xs font-mono text-muted-foreground mt-1">
                                {certificateDisplay}
                              </p>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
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

      {/* Edit Enrollment Dialog */}
      <Dialog open={isEditEnrollmentDialogOpen} onOpenChange={setIsEditEnrollmentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Редактирай Датите на Записването</DialogTitle>
            <DialogDescription>
              Коригирайте датата на записване и датата на започване за{" "}
              {editingEnrollment?.courseName}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEnrollmentSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Дата на Записване</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                    data-testid="button-select-enrolled-at"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {enrollmentFormData.enrolledAt || "Изберете дата"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={enrollmentFormData.enrolledAt ? parseDateFromDDMMYY(enrollmentFormData.enrolledAt) : undefined}
                    onSelect={(date) => {
                      if (date) {
                        setEnrollmentFormData({ 
                          ...enrollmentFormData, 
                          enrolledAt: formatDate(date.toISOString())
                        });
                      }
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label>Дата на Започване</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                    data-testid="button-select-started-at"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {enrollmentFormData.startedAt || "Изберете дата"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={enrollmentFormData.startedAt ? parseDateFromDDMMYY(enrollmentFormData.startedAt) : undefined}
                    onSelect={(date) => {
                      if (date) {
                        setEnrollmentFormData({ 
                          ...enrollmentFormData, 
                          startedAt: formatDate(date.toISOString())
                        });
                      }
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsEditEnrollmentDialogOpen(false)}
                data-testid="button-cancel-edit-enrollment"
              >
                Отказ
              </Button>
              <Button
                type="submit"
                disabled={updateEnrollmentMutation.isPending}
                data-testid="button-save-enrollment"
              >
                {updateEnrollmentMutation.isPending ? "Записване..." : "Запази"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
