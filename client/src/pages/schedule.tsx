import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Plus, Calendar, Clock, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { TimePicker } from "@/components/ui/time-picker";

const DAYS_OF_WEEK = [
  { value: 1, label: "Понеделник" },
  { value: 2, label: "Вторник" },
  { value: 3, label: "Сряда" },
  { value: 4, label: "Четвъртък" },
  { value: 5, label: "Петък" },
  { value: 6, label: "Събота" },
  { value: 7, label: "Неделя" },
];

export default function Schedule() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | "all">("all");
  const [childComboboxOpen, setChildComboboxOpen] = useState(false);
  const [childSearchTerm, setChildSearchTerm] = useState("");
  const [teacherComboboxOpen, setTeacherComboboxOpen] = useState(false);
  const [teacherSearchTerm, setTeacherSearchTerm] = useState("");
  const [courseComboboxOpen, setCourseComboboxOpen] = useState(false);
  const [courseSearchTerm, setCourseSearchTerm] = useState("");
  const [deletionReason, setDeletionReason] = useState("");
  const [groupToDelete, setGroupToDelete] = useState<any>(null);
  const [childToDelete, setChildToDelete] = useState<{ scheduleId: string; childName: string } | null>(null);
  const [formData, setFormData] = useState({
    childId: "",
    teacherId: "",
    courseId: "",
    dayOfWeek: "",
    startTime: "",
    endTime: "",
    courseStartDate: "",
    status: "active" as "active" | "completed" | "unfinished",
  });

  const { data: user } = useQuery<{ role: string; username: string; teacherId?: string }>({
    queryKey: ['/api/auth/me'],
  });

  const { data: schedules = [], isLoading: schedulesLoading } = useQuery<any[]>({
    queryKey: ["/api/schedules"],
  });

  const { data: childrenData = [] } = useQuery<any[]>({
    queryKey: ["/api/children"],
  });

  const { data: teachersData = [] } = useQuery<any[]>({
    queryKey: ["/api/teachers"],
  });

  const { data: coursesData = [] } = useQuery<any[]>({
    queryKey: ["/api/courses"],
  });

  const children = childrenData;
  const teachers = teachersData;
  const courses = coursesData;

  // Auto-fill teacherId for teachers when dialog opens
  useEffect(() => {
    if (isDialogOpen && user?.role === "teacher" && user.teacherId) {
      setFormData(prev => 
        prev.teacherId === user.teacherId ? prev : { ...prev, teacherId: user.teacherId! }
      );
    }
  }, [isDialogOpen, user]);

  const createScheduleMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/schedules", {
        childId: data.childId,
        teacherId: data.teacherId,
        courseId: data.courseId,
        dayOfWeek: parseInt(data.dayOfWeek),
        startTime: data.startTime,
        endTime: data.endTime,
        courseStartDate: data.courseStartDate,
        status: data.status,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
      toast({
        title: "Успех",
        description: "Записът в графика беше добавен успешно",
      });
      setIsDialogOpen(false);
      setFormData({
        childId: "",
        teacherId: "",
        courseId: "",
        dayOfWeek: "",
        startTime: "",
        endTime: "",
        courseStartDate: "",
        status: "active",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Неуспешно добавяне в графика",
        variant: "destructive",
      });
    },
  });

  const deleteGroupMutation = useMutation({
    mutationFn: async (group: any) => {
      return apiRequest("POST", "/api/schedules/group/delete", {
        dayOfWeek: group.dayOfWeek,
        startTime: group.startTime,
        endTime: group.endTime,
        teacherId: group.teacherId,
        courseId: group.courseId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
      toast({
        title: "Успех",
        description: "Групата беше изтрита успешно",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Неуспешно изтриване на група",
        variant: "destructive",
      });
    },
  });

  const deleteChildFromScheduleMutation = useMutation({
    mutationFn: async (scheduleId: string) => {
      return apiRequest("DELETE", `/api/schedules/${scheduleId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/schedules"] });
      toast({
        title: "Успех",
        description: "Детето беше премахнато от графика",
      });
      setChildToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Неуспешно премахване от график",
        variant: "destructive",
      });
    },
  });

  const requestDeletionMutation = useMutation({
    mutationFn: async (data: { entityType: string; entityId: string; reason: string }) => {
      return await apiRequest("POST", "/api/deletion-requests", data);
    },
    onSuccess: () => {
      toast({
        title: "Успех",
        description: "Заявката за изтриване е изпратена успешно",
      });
      setGroupToDelete(null);
      setDeletionReason("");
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Грешка при създаване на заявка",
        variant: "destructive",
      });
    },
  });

  const handleDeleteGroup = (group: any) => {
    if (user?.role === "admin") {
      if (window.confirm(`Сигурни ли сте, че искате да изтриете тази група?\n\nЩе бъдат изтрити ${group.children.length} деца от този график.`)) {
        deleteGroupMutation.mutate(group);
      }
    } else {
      setGroupToDelete(group);
    }
  };

  const handleDeleteChild = (scheduleId: string, childName: string) => {
    if (user?.role === "admin") {
      if (window.confirm(`Сигурни ли сте, че искате да премахнете ${childName} от графика?`)) {
        deleteChildFromScheduleMutation.mutate(scheduleId);
      }
    } else {
      setChildToDelete({ scheduleId, childName });
    }
  };

  const handleRequestChildDeletion = async () => {
    if (!deletionReason.trim()) {
      toast({
        title: "Грешка",
        description: "Моля, посочете причина за премахване",
        variant: "destructive",
      });
      return;
    }

    if (childToDelete) {
      try {
        await apiRequest("POST", "/api/deletion-requests", {
          entityType: "schedule",
          entityId: childToDelete.scheduleId,
          reason: `Премахване на ${childToDelete.childName}: ${deletionReason}`,
        });
        toast({
          title: "Успех",
          description: "Заявката за премахване е изпратена успешно",
        });
        setChildToDelete(null);
        setDeletionReason("");
      } catch (error: any) {
        toast({
          title: "Грешка",
          description: error.message || "Грешка при създаване на заявка",
          variant: "destructive",
        });
      }
    }
  };

  const handleRequestGroupDeletion = async () => {
    if (!deletionReason.trim()) {
      toast({
        title: "Грешка",
        description: "Моля, посочете причина за изтриване",
        variant: "destructive",
      });
      return;
    }

    if (groupToDelete && groupToDelete.scheduleIds) {
      // Create deletion requests for each schedule in the group
      const requests = groupToDelete.scheduleIds.map((scheduleId: string) => 
        apiRequest("POST", "/api/deletion-requests", {
          entityType: "schedule",
          entityId: scheduleId,
          reason: `${deletionReason} (Група: ${groupToDelete.courseName} - ${groupToDelete.teacherName})`,
        })
      );

      try {
        await Promise.all(requests);
        toast({
          title: "Успех",
          description: `Изпратени са ${requests.length} заявки за изтриване`,
        });
        setGroupToDelete(null);
        setDeletionReason("");
      } catch (error: any) {
        toast({
          title: "Грешка",
          description: error.message || "Грешка при изпращане на заявки",
          variant: "destructive",
        });
      }
    }
  };

  const filteredChildren = children.filter((child) =>
    child.fullName.toLowerCase().includes(childSearchTerm.toLowerCase())
  );

  const filteredTeachers = teachers.filter((teacher) =>
    teacher.name.toLowerCase().includes(teacherSearchTerm.toLowerCase())
  );

  const filteredCourses = courses.filter((course) =>
    course.name.toLowerCase().includes(courseSearchTerm.toLowerCase())
  );

  const filteredSchedules =
    selectedDay === "all"
      ? schedules
      : schedules.filter((s) => s.dayOfWeek === selectedDay);

  const getDayLabel = (dayValue: number) => {
    return DAYS_OF_WEEK.find((d) => d.value === dayValue)?.label || "";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createScheduleMutation.mutate(formData);
  };

  // Group schedules by time, teacher, and course
  const groupSchedulesByClass = (schedules: any[]) => {
    const groups = new Map<string, any>();
    
    schedules.forEach((schedule) => {
      const key = `${schedule.dayOfWeek}-${schedule.startTime}-${schedule.endTime}-${schedule.teacherId}-${schedule.courseId}`;
      
      if (!groups.has(key)) {
        groups.set(key, {
          id: key,
          dayOfWeek: schedule.dayOfWeek,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          teacherId: schedule.teacherId,
          teacherName: schedule.teacherName,
          courseId: schedule.courseId,
          courseName: schedule.courseName,
          children: [],
          scheduleIds: [],
        });
      }
      
      groups.get(key)!.children.push({
        id: schedule.childId,
        name: schedule.childName,
      });
      groups.get(key)!.scheduleIds.push(schedule.id);
    });
    
    return Array.from(groups.values());
  };

  const groupedSchedules = DAYS_OF_WEEK.map((day) => ({
    day: day.label,
    dayValue: day.value,
    items: groupSchedulesByClass(filteredSchedules.filter((s) => s.dayOfWeek === day.value)),
  }));

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">График</h1>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base">
            Седмичен график на учениците и преподавателите
          </p>
        </div>
        <Button 
          onClick={() => setIsDialogOpen(true)}
          data-testid="button-add-schedule" 
          className="w-fit"
        >
          <Plus className="mr-2 h-4 w-4" />
          <span className="hidden sm:inline">Запиши курс</span>
          <span className="sm:hidden">Запиши</span>
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 sm:items-center">
        <Label htmlFor="day-filter" className="text-sm">Филтър по ден:</Label>
        <Select
          value={selectedDay.toString()}
          onValueChange={(value) => setSelectedDay(value === "all" ? "all" : parseInt(value))}
        >
          <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-day-filter">
            <SelectValue placeholder="Всички дни" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Всички дни</SelectItem>
            {DAYS_OF_WEEK.map((day) => (
              <SelectItem key={day.value} value={day.value.toString()}>
                {day.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-4 sm:space-y-6">
        {groupedSchedules.map((group) => (
          <Card key={group.dayValue}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2 text-lg sm:text-xl">
                <Calendar className="h-4 w-4 sm:h-5 sm:w-5" />
                {group.day}
                <Badge variant="secondary" className="ml-2">
                  {group.items.length} {group.items.length === 1 ? "група" : "групи"}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {group.items.length === 0 ? (
                <p className="text-muted-foreground text-sm">Няма записи за този ден</p>
              ) : (
                <div className="overflow-x-auto -mx-2 sm:mx-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs sm:text-sm">Час</TableHead>
                        <TableHead className="text-xs sm:text-sm">Деца</TableHead>
                        <TableHead className="hidden md:table-cell text-xs sm:text-sm">Преподавател</TableHead>
                        <TableHead className="hidden lg:table-cell text-xs sm:text-sm">Курс</TableHead>
                        <TableHead className="text-right text-xs sm:text-sm">Действия</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                    {group.items
                      .sort((a, b) => {
                        // First sort by teacher name
                        const teacherCompare = a.teacherName.localeCompare(b.teacherName, 'bg');
                        if (teacherCompare !== 0) return teacherCompare;
                        // Then by time
                        return a.startTime.localeCompare(b.startTime);
                      })
                      .map((classGroup) => (
                        <TableRow key={classGroup.id} data-testid={`row-schedule-${classGroup.id}`}>
                          <TableCell className="font-medium min-w-[120px]">
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3 text-muted-foreground" />
                                <span className="text-xs sm:text-sm font-semibold">
                                  {classGroup.startTime}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 pl-4">
                                <span className="text-xs sm:text-sm text-muted-foreground">
                                  {classGroup.endTime}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="min-w-[200px]">
                            <div className="flex flex-wrap gap-1">
                              {classGroup.children.map((child: any, index: number) => {
                                const scheduleId = classGroup.scheduleIds[index];
                                return (
                                  <div key={child.id} className="group inline-flex items-center">
                                    <Badge variant="secondary" className="text-xs flex items-center gap-1">
                                      <span>{index + 1}. {child.name}</span>
                                      <button
                                        type="button"
                                        className="ml-1 hover:bg-destructive/20 rounded-sm p-0.5 transition-colors"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeleteChild(scheduleId, child.name);
                                        }}
                                        data-testid={`button-remove-child-${child.id}-from-schedule`}
                                      >
                                        <X className="h-3 w-3 text-destructive" />
                                      </button>
                                    </Badge>
                                  </div>
                                );
                              })}
                            </div>
                            <div className="md:hidden mt-2 space-y-1">
                              <div className="text-xs text-muted-foreground">{classGroup.teacherName}</div>
                              <Badge variant="outline" className="text-xs">{classGroup.courseName}</Badge>
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-sm">{classGroup.teacherName}</TableCell>
                          <TableCell className="hidden lg:table-cell">
                            <Badge variant="outline" className="text-xs sm:text-sm">{classGroup.courseName}</Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteGroup(classGroup)}
                              data-testid={`button-delete-group-${classGroup.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Запиши курс</DialogTitle>
            <DialogDescription>
              Добавете нов запис в седмичния график
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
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
                      data-testid="select-schedule-child"
                    >
                      {formData.childId
                        ? children.find((child) => child.id === formData.childId)?.fullName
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
                          {filteredChildren.map((child) => (
                            <CommandItem
                              key={child.id}
                              value={child.fullName}
                              onSelect={() => {
                                setFormData({ ...formData, childId: child.id });
                                setChildComboboxOpen(false);
                                setChildSearchTerm("");
                              }}
                              data-testid={`option-schedule-child-${child.id}`}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.childId === child.id ? "opacity-100" : "opacity-0"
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
                <Label htmlFor="teacher">Преподавател*</Label>
                {user?.role === "teacher" ? (
                  <Input
                    value={teachers.find((t) => t.id === formData.teacherId)?.name || ""}
                    readOnly
                    disabled
                    className="bg-muted"
                    data-testid="input-schedule-teacher-readonly"
                  />
                ) : (
                  <Popover
                    open={teacherComboboxOpen}
                    onOpenChange={(open) => {
                      setTeacherComboboxOpen(open);
                      if (!open) {
                        setTeacherSearchTerm("");
                      }
                    }}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={teacherComboboxOpen}
                        className="w-full justify-between"
                        data-testid="select-schedule-teacher"
                      >
                        {formData.teacherId
                          ? teachers.find((teacher) => teacher.id === formData.teacherId)?.name
                          : "Изберете преподавател..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder="Търсене на преподавател..."
                          value={teacherSearchTerm}
                          onValueChange={setTeacherSearchTerm}
                        />
                        <CommandList>
                          <CommandEmpty>Не е намерен преподавател.</CommandEmpty>
                          <CommandGroup>
                            {filteredTeachers.map((teacher) => (
                              <CommandItem
                                key={teacher.id}
                                value={teacher.name}
                                onSelect={() => {
                                  setFormData({ ...formData, teacherId: teacher.id });
                                  setTeacherComboboxOpen(false);
                                  setTeacherSearchTerm("");
                                }}
                                data-testid={`option-schedule-teacher-${teacher.id}`}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    formData.teacherId === teacher.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {teacher.name}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                )}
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
                      data-testid="select-schedule-course"
                    >
                      {formData.courseId
                        ? courses.find((course) => course.id === formData.courseId)?.name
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
                                setFormData({ ...formData, courseId: course.id });
                                setCourseComboboxOpen(false);
                                setCourseSearchTerm("");
                              }}
                              data-testid={`option-schedule-course-${course.id}`}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  formData.courseId === course.id ? "opacity-100" : "opacity-0"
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
                <Label htmlFor="dayOfWeek">Ден от седмицата*</Label>
                <Select
                  value={formData.dayOfWeek}
                  onValueChange={(value) => setFormData({ ...formData, dayOfWeek: value })}
                  required
                >
                  <SelectTrigger data-testid="select-schedule-day">
                    <SelectValue placeholder="Изберете ден" />
                  </SelectTrigger>
                  <SelectContent>
                    {DAYS_OF_WEEK.map((day) => (
                      <SelectItem key={day.value} value={day.value.toString()}>
                        {day.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="startTime">Час на започване*</Label>
                <TimePicker
                  id="startTime"
                  value={formData.startTime}
                  onChange={(value) => setFormData({ ...formData, startTime: value })}
                  required
                  data-testid="input-schedule-start-time"
                />
              </div>

              <div>
                <Label htmlFor="endTime">Час на приключване*</Label>
                <TimePicker
                  id="endTime"
                  value={formData.endTime}
                  onChange={(value) => setFormData({ ...formData, endTime: value })}
                  required
                  data-testid="input-schedule-end-time"
                />
              </div>

              <div>
                <Label htmlFor="courseStartDate">Дата на започване на курс*</Label>
                <Input
                  id="courseStartDate"
                  type="date"
                  value={formData.courseStartDate}
                  onChange={(e) => setFormData({ ...formData, courseStartDate: e.target.value })}
                  required
                  data-testid="input-schedule-course-start-date"
                />
              </div>

              <div>
                <Label htmlFor="status">Статус*</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: "active" | "completed" | "unfinished") => setFormData({ ...formData, status: value })}
                  required
                >
                  <SelectTrigger data-testid="select-schedule-status">
                    <SelectValue placeholder="Изберете статус" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Активен</SelectItem>
                    <SelectItem value="completed">Завършен</SelectItem>
                    <SelectItem value="unfinished">Незавършен</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                data-testid="button-cancel-schedule"
              >
                Отказ
              </Button>
              <Button type="submit" data-testid="button-save-schedule">
                Запиши курс
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={groupToDelete !== null} onOpenChange={(open) => {
        if (!open) {
          setGroupToDelete(null);
          setDeletionReason("");
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-deletion-request-title">Заяви изтриване на група</DialogTitle>
            <DialogDescription data-testid="dialog-deletion-request-description">
              Моля, посочете причина за изтриване на тази група от графика. {groupToDelete && `Ще бъдат изпратени ${groupToDelete.children?.length || 0} заявки за изтриване.`}
            </DialogDescription>
          </DialogHeader>
          
          <div>
            <Label htmlFor="deletion-reason">Причина за изтриване*</Label>
            <Textarea
              id="deletion-reason"
              value={deletionReason}
              onChange={(e) => setDeletionReason(e.target.value)}
              placeholder="Опишете причината за изтриване"
              rows={4}
              data-testid="input-deletion-reason"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setGroupToDelete(null);
                setDeletionReason("");
              }}
              data-testid="button-cancel-deletion"
            >
              Отказ
            </Button>
            <Button 
              onClick={handleRequestGroupDeletion} 
              data-testid="button-submit-deletion-request"
              disabled={requestDeletionMutation.isPending}
              variant="destructive"
            >
              {requestDeletionMutation.isPending ? "Изпращане..." : "Изпрати заявка"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={childToDelete !== null} onOpenChange={(open) => {
        if (!open) {
          setChildToDelete(null);
          setDeletionReason("");
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-child-deletion-request-title">Заяви премахване на дете</DialogTitle>
            <DialogDescription data-testid="dialog-child-deletion-request-description">
              Моля, посочете причина за премахване на {childToDelete?.childName} от графика.
            </DialogDescription>
          </DialogHeader>
          
          <div>
            <Label htmlFor="child-deletion-reason">Причина за премахване*</Label>
            <Textarea
              id="child-deletion-reason"
              value={deletionReason}
              onChange={(e) => setDeletionReason(e.target.value)}
              placeholder="Опишете причината за премахване"
              rows={4}
              data-testid="input-child-deletion-reason"
            />
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setChildToDelete(null);
                setDeletionReason("");
              }}
              data-testid="button-cancel-child-deletion"
            >
              Отказ
            </Button>
            <Button 
              onClick={handleRequestChildDeletion} 
              data-testid="button-submit-child-deletion-request"
              variant="destructive"
            >
              Изпрати заявка
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
