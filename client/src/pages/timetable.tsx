import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Users } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useState } from "react";

const DAYS_OF_WEEK = [
  { value: 1, label: "Пон" },
  { value: 2, label: "Вто" },
  { value: 3, label: "Сря" },
  { value: 4, label: "Чет" },
  { value: 5, label: "Пет" },
  { value: 6, label: "Съб" },
  { value: 7, label: "Нед" },
];

const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
  "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
  "18:00", "18:30", "19:00", "19:30", "20:00"
];

// Color palette for teachers with sufficient contrast for text readability
const TEACHER_COLORS = [
  "bg-blue-200 dark:bg-blue-900 border-blue-400 dark:border-blue-700 text-blue-950 dark:text-blue-100",
  "bg-green-200 dark:bg-green-900 border-green-400 dark:border-green-700 text-green-950 dark:text-green-100",
  "bg-purple-200 dark:bg-purple-900 border-purple-400 dark:border-purple-700 text-purple-950 dark:text-purple-100",
  "bg-orange-200 dark:bg-orange-900 border-orange-400 dark:border-orange-700 text-orange-950 dark:text-orange-100",
  "bg-pink-200 dark:bg-pink-900 border-pink-400 dark:border-pink-700 text-pink-950 dark:text-pink-100",
  "bg-cyan-200 dark:bg-cyan-900 border-cyan-400 dark:border-cyan-700 text-cyan-950 dark:text-cyan-100",
];

// Helper function to get consistent color for a teacher
function getTeacherColor(teacherIndex: number): string {
  return TEACHER_COLORS[teacherIndex % TEACHER_COLORS.length];
}

// Helper function to display course names: S, M, A, R, T, Y -> "МА" (Mental Arithmetic)
function getDisplayCourseName(courseName: string): string {
  const mentalArithmeticLevels = ["S", "M", "A", "R", "T", "Y"];
  if (mentalArithmeticLevels.includes(courseName)) {
    return "МА";
  }
  return courseName;
}

interface ScheduleItem {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  teacherId: string;
  teacherName: string;
  courseId: string;
  courseName: string;
  childId: string;
  childName: string;
}

interface ClassGroup {
  startTime: string;
  endTime: string;
  courseName: string;
  children: { id: string; name: string }[];
  teachers: string[]; // Multiple teachers can teach the same course at same time
  teacherIds: string[]; // Teacher IDs for color mapping
}

export default function Timetable() {
  const [selectedTeacher, setSelectedTeacher] = useState<string>("all");
  const [selectedClass, setSelectedClass] = useState<ClassGroup | null>(null);

  const { data: user } = useQuery<{ username: string; role: string; teacherId?: string }>({
    queryKey: ["/api/auth/me"],
  });

  const { data: schedules = [], isLoading } = useQuery<ScheduleItem[]>({
    queryKey: ["/api/schedules"],
  });

  // Backend already filters schedules for teachers, so we only need client-side filtering for admin teacher selection
  const filteredSchedules = user?.role === "admin" && selectedTeacher !== "all"
    ? schedules.filter(s => s.teacherId === selectedTeacher)
    : schedules;

  // Create weekly grid data
  const weeklyGrid: Record<number, Record<string, ClassGroup[]>> = {};
  
  DAYS_OF_WEEK.forEach(day => {
    weeklyGrid[day.value] = {};
    TIME_SLOTS.forEach(time => {
      weeklyGrid[day.value][time] = [];
    });
  });

  // Fill the grid with grouped classes (by display course name and time)
  filteredSchedules.forEach(schedule => {
    const timeSlot = schedule.startTime;
    if (weeklyGrid[schedule.dayOfWeek] && weeklyGrid[schedule.dayOfWeek][timeSlot]) {
      // Get display name for grouping (S, M, A, R, T, Y all become "МА")
      const displayName = getDisplayCourseName(schedule.courseName);
      
      // Find or create group - group by DISPLAY name and time
      const existingGroup = weeklyGrid[schedule.dayOfWeek][timeSlot].find(
        g => getDisplayCourseName(g.courseName) === displayName &&
             g.startTime === schedule.startTime &&
             g.endTime === schedule.endTime
      );
      
      if (existingGroup) {
        // Add child if not already in the group
        if (!existingGroup.children.find(c => c.id === schedule.childId)) {
          existingGroup.children.push({
            id: schedule.childId,
            name: schedule.childName,
          });
        }
        // Add teacher if not already in the list
        if (!existingGroup.teachers.includes(schedule.teacherName)) {
          existingGroup.teachers.push(schedule.teacherName);
          existingGroup.teacherIds.push(schedule.teacherId);
        }
      } else {
        weeklyGrid[schedule.dayOfWeek][timeSlot].push({
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          courseName: schedule.courseName, // Keep original for reference
          children: [{
            id: schedule.childId,
            name: schedule.childName,
          }],
          teachers: [schedule.teacherName],
          teacherIds: [schedule.teacherId],
        });
      }
    }
  });

  // Get unique teachers for filter
  const uniqueTeachers = Array.from(
    new Set(schedules.map(s => s.teacherId))
  ).map(teacherId => {
    const schedule = schedules.find(s => s.teacherId === teacherId);
    return {
      id: teacherId,
      name: schedule?.teacherName || "",
    };
  }).filter(t => t.name);

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 md:p-8">
        <div className="animate-pulse space-y-4 sm:space-y-6">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold" data-testid="text-timetable-title">График</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Седмична програма
          </p>
        </div>
        {user?.role === "admin" && (
          <Select
            value={selectedTeacher}
            onValueChange={setSelectedTeacher}
          >
            <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-teacher-filter">
              <SelectValue placeholder="Преподавател" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Всички</SelectItem>
              {uniqueTeachers.map((teacher) => (
                <SelectItem key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Mobile View - Accordion by Day */}
      <div className="md:hidden space-y-3">
        <Accordion type="multiple" className="space-y-3">
          {DAYS_OF_WEEK.map(day => {
            // Get all classes for this day sorted by time
            const dayClasses: Array<ClassGroup & { timeSlot: string }> = [];
            TIME_SLOTS.forEach(timeSlot => {
              const classes = weeklyGrid[day.value][timeSlot] || [];
              classes.forEach(classGroup => {
                dayClasses.push({ ...classGroup, timeSlot });
              });
            });

            if (dayClasses.length === 0) return null;

            return (
              <AccordionItem key={day.value} value={`day-${day.value}`} className="border rounded-lg">
                <AccordionTrigger 
                  className="px-4 py-3 hover:no-underline hover-elevate"
                  data-testid={`accordion-day-${day.value}`}
                >
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span className="font-semibold">{day.label}</span>
                    <Badge variant="secondary" className="ml-2">
                      {dayClasses.length}
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4 pt-2">
                  <div className="space-y-3">
                    {dayClasses.map((classGroup, idx) => {
                      // Get color based on first teacher in the group
                      const teacherIndex = uniqueTeachers.findIndex(t => t.id === classGroup.teacherIds[0]);
                      const colorClass = user?.role === "admin" && teacherIndex >= 0
                        ? getTeacherColor(teacherIndex)
                        : "";
                      
                      return (
                        <Card
                          key={idx}
                          className={`hover-elevate active-elevate-2 cursor-pointer ${colorClass}`}
                          data-testid={`mobile-class-${day.value}-${idx}`}
                          onClick={() => setSelectedClass(classGroup)}
                        >
                          <CardContent className="p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-sm font-medium">
                                <Clock className="h-4 w-4" />
                                <span>{classGroup.startTime} - {classGroup.endTime}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-sm font-medium">
                                <Users className="h-4 w-4" />
                                <span>{classGroup.children.length}</span>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Badge variant="outline" className="text-sm">
                                {getDisplayCourseName(classGroup.courseName)}
                              </Badge>
                              {user?.role !== "teacher" && (
                                <div className="text-sm font-medium">
                                  {classGroup.teachers.join(", ")}
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>

      {/* Desktop View - Grid Layout */}
      <div className="hidden md:block overflow-x-auto -mx-4 sm:mx-0">
        <div className="min-w-[800px] px-4 sm:px-0">
          {/* Header row with days - sticky */}
          <div className="grid grid-cols-8 gap-0 mb-0 sticky top-0 bg-background z-10">
            <div className="font-semibold text-xs sm:text-sm text-muted-foreground px-2 py-2 border-r border-b border-border/30">Час</div>
            {DAYS_OF_WEEK.map(day => (
              <div key={day.value} className="font-semibold text-xs sm:text-sm text-center px-2 py-2 border-r border-b border-border/30 last:border-r-0">
                {day.label}
              </div>
            ))}
          </div>

          {/* Time slots */}
          <div className="space-y-0">
            {TIME_SLOTS.map(timeSlot => {
              // Check if this time slot has any classes
              const hasClasses = DAYS_OF_WEEK.some(day => 
                weeklyGrid[day.value][timeSlot]?.length > 0
              );
              
              if (!hasClasses) return null;

              // Get all unique time ranges in this row
              const allClasses = DAYS_OF_WEEK.map(day => weeklyGrid[day.value][timeSlot] || []).flat();
              const uniqueRanges = Array.from(
                new Set(allClasses.map(c => `${c.startTime}-${c.endTime}`))
              ).sort();
              const timeDisplay = uniqueRanges.join(', ');

              return (
                <div key={timeSlot} className="grid grid-cols-8 gap-0">
                  <div className="font-medium text-[9px] sm:text-[10px] px-2 py-3 flex items-center justify-center text-muted-foreground/60 border-r border-b border-border/30 bg-muted/10">
                    {timeDisplay}
                  </div>
                  {DAYS_OF_WEEK.map(day => {
                    const classes = weeklyGrid[day.value][timeSlot] || [];
                    
                    return (
                      <div key={day.value} className="min-h-[80px] sm:min-h-[100px] p-2 border-r border-b border-border/30 last:border-r-0">
                        {classes.length > 0 ? (
                          <div className="space-y-1.5">
                            {classes.map((classGroup, idx) => {
                              // Get color based on first teacher in the group
                              const teacherIndex = uniqueTeachers.findIndex(t => t.id === classGroup.teacherIds[0]);
                              const colorClass = user?.role === "admin" && teacherIndex >= 0
                                ? getTeacherColor(teacherIndex)
                                : "";
                              
                              return (
                                <Card 
                                  key={idx}
                                  className={`hover-elevate active-elevate-2 p-1.5 sm:p-2 cursor-pointer ${colorClass}`}
                                  data-testid={`class-${day.value}-${timeSlot}-${idx}`}
                                  onClick={() => setSelectedClass(classGroup)}
                                >
                                  <div className="flex flex-col items-center space-y-0.5">
                                    <Badge variant="outline" className="text-[10px] sm:text-xs">
                                      {getDisplayCourseName(classGroup.courseName)}
                                    </Badge>
                                    {user?.role !== "teacher" && (
                                      <div className="text-[9px] sm:text-[10px] font-medium truncate">
                                        {classGroup.teachers.join(", ")}
                                      </div>
                                    )}
                                  </div>
                                </Card>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <Dialog open={!!selectedClass} onOpenChange={(open) => !open && setSelectedClass(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">Деца в часа</DialogTitle>
          </DialogHeader>
          {selectedClass && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="text-xs sm:text-sm">{getDisplayCourseName(selectedClass.courseName)}</Badge>
                  <span className="text-xs sm:text-sm text-muted-foreground">
                    {selectedClass.startTime} - {selectedClass.endTime}
                  </span>
                </div>
                {user?.role !== "teacher" && (
                  <div className="text-sm font-medium">{selectedClass.teachers.join(", ")}</div>
                )}
              </div>
              <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                {selectedClass.children.map((child, idx) => (
                  <div 
                    key={child.id} 
                    className="flex items-center gap-2 p-2 rounded hover-elevate"
                    data-testid={`child-${idx}`}
                  >
                    <Badge variant="secondary" className="text-xs sm:text-sm">{idx + 1}</Badge>
                    <span className="text-xs sm:text-sm">{child.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
