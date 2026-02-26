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
import { useLanguage } from "@/lib/i18n";

const DAYS_OF_WEEK = [
  { value: 1, key: "day.monday" },
  { value: 2, key: "day.tuesday" },
  { value: 3, key: "day.wednesday" },
  { value: 4, key: "day.thursday" },
  { value: 5, key: "day.friday" },
  { value: 6, key: "day.saturday" },
  { value: 7, key: "day.sunday" },
];

export default function Schedule() {
  const { toast } = useToast();
  const { t } = useLanguage();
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
        title: t("success.generic"),
        description: t("schedule.childAdded"),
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
        title: t("error.generic"),
        description: error.message || t("schedule.errorAdding"),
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
        title: t("success.generic"),
        description: t("schedule.groupDeleted"),
      });
    },
    onError: (error: any) => {
      toast({
        title: t("error.generic"),
        description: error.message || t("schedule.errorDeletingGroup"),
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
        title: t("success.generic"),
        description: t("schedule.childRemoved"),
      });
      setChildToDelete(null);
    },
    onError: (error: any) => {
      toast({
        title: t("error.generic"),
        description: error.message || t("schedule.errorRemovingChild"),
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
        title: t("success.generic"),
        description: t("schedule.requestDeleteSent"),
      });
      setGroupToDelete(null);
      setDeletionReason("");
    },
    onError: (error: any) => {
      toast({
        title: t("error.generic"),
        description: error.message || t("schedule.errorSendingRequest"),
        variant: "destructive",
      });
    },
  });

  const handleDeleteGroup = (group: any) => {
    if (user?.role === "admin") {
      if (window.confirm(`${t("schedule.deleteGroupConfirm")}\n\n${t("schedule.deleteGroupWillDelete")} ${group.children.length} ${t("schedule.deleteGroupFromSchedule")}`)) {
        deleteGroupMutation.mutate(group);
      }
    } else {
      setGroupToDelete(group);
    }
  };

  const handleDeleteChild = (scheduleId: string, childName: string) => {
    if (user?.role === "admin") {
      if (window.confirm(`${t("schedule.deleteChildConfirm")} ${childName} ${t("schedule.deleteChildFromSchedule")}`)) {
        deleteChildFromScheduleMutation.mutate(scheduleId);
      }
    } else {
      setChildToDelete({ scheduleId, childName });
    }
  };

  const handleRequestChildDeletion = async () => {
    if (!deletionReason.trim()) {
      toast({
        title: t("error.generic"),
        description: t("schedule.provideReason"),
        variant: "destructive",
      });
      return;
    }

    if (childToDelete) {
      try {
        await apiRequest("POST", "/api/deletion-requests", {
          entityType: "schedule",
          entityId: childToDelete.scheduleId,
          reason: `${t("schedule.removeChild")}: ${childToDelete.childName}: ${deletionReason}`,
        });
        toast({
          title: t("success.generic"),
          description: t("schedule.requestSent"),
        });
        setChildToDelete(null);
        setDeletionReason("");
      } catch (error: any) {
        toast({
          title: t("error.generic"),
          description: error.message || t("schedule.errorSendingRequest"),
          variant: "destructive",
        });
      }
    }
  };

  const handleRequestGroupDeletion = async () => {
    if (!deletionReason.trim()) {
      toast({
        title: t("error.generic"),
        description: t("schedule.provideDeleteReason"),
        variant: "destructive",
      });
      return;
    }

    if (groupToDelete && groupToDelete.scheduleIds) {
      const requests = groupToDelete.scheduleIds.map((scheduleId: string) => 
        apiRequest("POST", "/api/deletion-requests", {
          entityType: "schedule",
          entityId: scheduleId,
          reason: `${deletionReason} (${groupToDelete.courseName} - ${groupToDelete.teacherName})`,
        })
      );

      try {
        await Promise.all(requests);
        toast({
          title: t("success.generic"),
          description: `${t("schedule.requestsWillBeSent")} ${requests.length} ${t("schedule.requestsDeletion")}`,
        });
        setGroupToDelete(null);
        setDeletionReason("");
      } catch (error: any) {
        toast({
          title: t("error.generic"),
          description: error.message || t("schedule.errorSendingRequest"),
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
    const day = DAYS_OF_WEEK.find((d) => d.value === dayValue);
    return day ? t(day.key as any) : "";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createScheduleMutation.mutate(formData);
  };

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
    day: t(day.key as any),
    dayValue: day.value,
    items: groupSchedulesByClass(filteredSchedules.filter((s) => s.dayOfWeek === day.value)),
  }));

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">{t("schedule.pageTitle")}</h1>
          <p className="text-muted-foreground mt-2 text-sm sm:text-base">
            {t("schedule.subtitle")}
          </p>
        </div>
        <Button 
          onClick={() => setIsDialogOpen(true)}
          data-testid="button-add-schedule" 
          className="w-fit"
        >
          <Plus className="mr-2 h-4 w-4" />
          <span className="hidden sm:inline">{t("schedule.title")}</span>
          <span className="sm:hidden">{t("schedule.addGroup")}</span>
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 sm:items-center">
        <Label htmlFor="day-filter" className="text-sm">{t("schedule.filterByDay")}</Label>
        <Select
          value={selectedDay.toString()}
          onValueChange={(value) => setSelectedDay(value === "all" ? "all" : parseInt(value))}
        >
          <SelectTrigger className="w-full sm:w-[200px]" data-testid="select-day-filter">
            <SelectValue placeholder={t("label.allDays")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("label.allDays")}</SelectItem>
            {DAYS_OF_WEEK.map((day) => (
              <SelectItem key={day.value} value={day.value.toString()}>
                {t(day.key as any)}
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
                  {group.items.length} {group.items.length === 1 ? t("label.group") : t("label.groups")}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {group.items.length === 0 ? (
                <p className="text-muted-foreground text-sm">{t("schedule.noEntriesForDay")}</p>
              ) : (
                <div className="overflow-x-auto -mx-2 sm:mx-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs sm:text-sm">{t("label.time")}</TableHead>
                        <TableHead className="text-xs sm:text-sm">{t("label.children")}</TableHead>
                        <TableHead className="hidden md:table-cell text-xs sm:text-sm">{t("label.teacher")}</TableHead>
                        <TableHead className="hidden lg:table-cell text-xs sm:text-sm">{t("label.course")}</TableHead>
                        <TableHead className="text-right text-xs sm:text-sm">{t("label.actions")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                    {group.items
                      .sort((a, b) => {
                        const teacherCompare = a.teacherName.localeCompare(b.teacherName, 'bg');
                        if (teacherCompare !== 0) return teacherCompare;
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
            <DialogTitle>{t("schedule.title")}</DialogTitle>
            <DialogDescription>
              {t("schedule.addScheduleDesc")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="child">{t("label.child")}*</Label>
                <Popover
                  open={childComboboxOpen}
                  onOpenChange={(open) => {
                    setChildComboboxOpen(open);
                    if (!open) setChildSearchTerm("");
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
                        : t("action.selectChild")}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput
                        placeholder={t("action.search")}
                        value={childSearchTerm}
                        onValueChange={setChildSearchTerm}
                      />
                      <CommandList>
                        <CommandEmpty>{t("schedule.noChildFound")}</CommandEmpty>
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
                <Label htmlFor="teacher">{t("label.teacher")}*</Label>
                {user?.role === "teacher" ? (
                  <Input
                    value={teachers.find((te) => te.id === formData.teacherId)?.name || ""}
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
                      if (!open) setTeacherSearchTerm("");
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
                          : t("action.selectTeacher")}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0" align="start">
                      <Command shouldFilter={false}>
                        <CommandInput
                          placeholder={t("action.search")}
                          value={teacherSearchTerm}
                          onValueChange={setTeacherSearchTerm}
                        />
                        <CommandList>
                          <CommandEmpty>{t("schedule.noTeacherFound")}</CommandEmpty>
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
                <Label htmlFor="course">{t("label.course")}*</Label>
                <Popover
                  open={courseComboboxOpen}
                  onOpenChange={(open) => {
                    setCourseComboboxOpen(open);
                    if (!open) setCourseSearchTerm("");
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
                        : t("action.selectCourse")}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput
                        placeholder={t("action.search")}
                        value={courseSearchTerm}
                        onValueChange={setCourseSearchTerm}
                      />
                      <CommandList>
                        <CommandEmpty>{t("schedule.noCourseFound")}</CommandEmpty>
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
                <Label htmlFor="dayOfWeek">{t("schedule.dayOfWeek")}*</Label>
                <Select
                  value={formData.dayOfWeek}
                  onValueChange={(value) => setFormData({ ...formData, dayOfWeek: value })}
                  required
                >
                  <SelectTrigger data-testid="select-schedule-day">
                    <SelectValue placeholder={t("action.selectDay")} />
                  </SelectTrigger>
                  <SelectContent>
                    {DAYS_OF_WEEK.map((day) => (
                      <SelectItem key={day.value} value={day.value.toString()}>
                        {t(day.key as any)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="startTime">{t("schedule.startTimeLabel")}*</Label>
                <TimePicker
                  id="startTime"
                  value={formData.startTime}
                  onChange={(value) => setFormData({ ...formData, startTime: value })}
                  required
                  data-testid="input-schedule-start-time"
                />
              </div>

              <div>
                <Label htmlFor="endTime">{t("schedule.endTimeLabel")}*</Label>
                <TimePicker
                  id="endTime"
                  value={formData.endTime}
                  onChange={(value) => setFormData({ ...formData, endTime: value })}
                  required
                  data-testid="input-schedule-end-time"
                />
              </div>

              <div>
                <Label htmlFor="courseStartDate">{t("schedule.courseStartDate")}*</Label>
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
                <Label htmlFor="status">{t("label.status")}*</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: "active" | "completed" | "unfinished") => setFormData({ ...formData, status: value })}
                  required
                >
                  <SelectTrigger data-testid="select-schedule-status">
                    <SelectValue placeholder={t("action.selectStatus")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">{t("status.active")}</SelectItem>
                    <SelectItem value="completed">{t("status.completed")}</SelectItem>
                    <SelectItem value="unfinished">{t("status.unfinished")}</SelectItem>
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
                {t("action.cancel")}
              </Button>
              <Button type="submit" data-testid="button-save-schedule">
                {t("schedule.title")}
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
            <DialogTitle data-testid="dialog-deletion-request-title">{t("schedule.requestGroupDeletion")}</DialogTitle>
            <DialogDescription data-testid="dialog-deletion-request-description">
              {t("schedule.requestGroupDesc")} {groupToDelete && `${t("schedule.requestsWillBeSent")} ${groupToDelete.children?.length || 0} ${t("schedule.requestsDeletion")}`}
            </DialogDescription>
          </DialogHeader>
          
          <div>
            <Label htmlFor="deletion-reason">{t("schedule.deleteReason")}*</Label>
            <Textarea
              id="deletion-reason"
              value={deletionReason}
              onChange={(e) => setDeletionReason(e.target.value)}
              placeholder={t("label.reason.placeholder")}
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
              {t("action.cancel")}
            </Button>
            <Button 
              onClick={handleRequestGroupDeletion} 
              data-testid="button-submit-deletion-request"
              disabled={requestDeletionMutation.isPending}
              variant="destructive"
            >
              {requestDeletionMutation.isPending ? t("action.sending") : t("action.requestDeletion")}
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
            <DialogTitle data-testid="dialog-child-deletion-request-title">{t("schedule.requestChildDeletion")}</DialogTitle>
            <DialogDescription data-testid="dialog-child-deletion-request-description">
              {t("schedule.deleteChildConfirm")} {childToDelete?.childName} {t("schedule.deleteChildFromSchedule")}
            </DialogDescription>
          </DialogHeader>
          
          <div>
            <Label htmlFor="child-deletion-reason">{t("schedule.removalReasonLabel")}*</Label>
            <Textarea
              id="child-deletion-reason"
              value={deletionReason}
              onChange={(e) => setDeletionReason(e.target.value)}
              placeholder={t("label.removalReason.placeholder")}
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
              {t("action.cancel")}
            </Button>
            <Button 
              onClick={handleRequestChildDeletion} 
              data-testid="button-submit-child-deletion-request"
              variant="destructive"
            >
              {t("action.requestDeletion")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
