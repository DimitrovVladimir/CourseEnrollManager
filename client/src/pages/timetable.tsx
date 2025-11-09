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
}

export default function Timetable() {
  const [selectedTeacher, setSelectedTeacher] = useState<string>("all");
  const [selectedClass, setSelectedClass] = useState<ClassGroup | null>(null);

  const { data: user } = useQuery<{ username: string; role: string }>({
    queryKey: ["/api/auth/me"],
  });

  const { data: schedules = [], isLoading } = useQuery<ScheduleItem[]>({
    queryKey: ["/api/schedules"],
  });

  // For teachers, find their teacherId based on username
  const teacherId = user?.role === "teacher" 
    ? schedules.find(s => s.teacherName.toLowerCase().replace(/\s+/g, '') === user.username)?.teacherId
    : null;

  // Filter schedules by teacher
  const filteredSchedules = user?.role === "teacher" && teacherId
    ? schedules.filter(s => s.teacherId === teacherId)
    : selectedTeacher === "all" 
      ? schedules 
      : schedules.filter(s => s.teacherId === selectedTeacher);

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
                    {dayClasses.map((classGroup, idx) => (
                      <Card
                        key={idx}
                        className="hover-elevate active-elevate-2 cursor-pointer"
                        data-testid={`mobile-class-${day.value}-${idx}`}
                        onClick={() => setSelectedClass(classGroup)}
                      >
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-sm font-medium">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              <span>{classGroup.startTime} - {classGroup.endTime}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                              <Users className="h-4 w-4" />
                              <span>{classGroup.children.length}</span>
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Badge variant="outline" className="text-sm">
                              {getDisplayCourseName(classGroup.courseName)}
                            </Badge>
                            <div className="text-sm text-muted-foreground">
                              {classGroup.teachers.join(", ")}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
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
          <div className="grid grid-cols-8 gap-2 sm:gap-4 mb-3 sticky top-0 bg-background z-10 pb-2">
            <div className="font-semibold text-xs sm:text-sm text-muted-foreground px-1 sm:px-2 py-1">Час</div>
            {DAYS_OF_WEEK.map(day => (
              <div key={day.value} className="font-semibold text-xs sm:text-sm text-center px-1 sm:px-2 py-1 bg-muted rounded">
                {day.label}
              </div>
            ))}
          </div>

          {/* Time slots */}
          <div className="space-y-2 sm:space-y-4">
            {TIME_SLOTS.map(timeSlot => {
              // Check if this time slot has any classes
              const hasClasses = DAYS_OF_WEEK.some(day => 
                weeklyGrid[day.value][timeSlot]?.length > 0
              );
              
              if (!hasClasses) return null;

              return (
                <div key={timeSlot} className="grid grid-cols-8 gap-2 sm:gap-4">
                  <div className="font-medium text-xs sm:text-sm px-1 sm:px-2 py-1 flex items-center text-muted-foreground">
                    {timeSlot}
                  </div>
                  {DAYS_OF_WEEK.map(day => {
                    const classes = weeklyGrid[day.value][timeSlot] || [];
                    
                    return (
                      <div key={day.value} className="min-h-[50px] sm:min-h-[60px]">
                        {classes.length > 0 ? (
                          <div className="space-y-1 sm:space-y-1.5">
                            {classes.map((classGroup, idx) => (
                              <div key={idx} className="space-y-0.5">
                                {/* Top time boundary */}
                                <div className="flex items-center gap-1">
                                  <span className="text-[9px] sm:text-[10px] font-semibold whitespace-nowrap">
                                    {classGroup.startTime}
                                  </span>
                                  <div className="flex-1 h-px bg-border"></div>
                                </div>
                                
                                {/* Class card */}
                                <Card 
                                  className="hover-elevate active-elevate-2 p-1.5 sm:p-2 cursor-pointer"
                                  data-testid={`class-${day.value}-${timeSlot}-${idx}`}
                                  onClick={() => setSelectedClass(classGroup)}
                                >
                                  <div className="flex flex-col items-center space-y-0.5">
                                    <Badge variant="outline" className="text-[10px] sm:text-xs">
                                      {getDisplayCourseName(classGroup.courseName)}
                                    </Badge>
                                    <div className="text-[9px] sm:text-[10px] font-medium text-muted-foreground truncate">
                                      {classGroup.teachers.join(", ")}
                                    </div>
                                  </div>
                                </Card>
                                
                                {/* Bottom time boundary */}
                                <div className="flex items-center gap-1">
                                  <span className="text-[9px] sm:text-[10px] font-semibold text-muted-foreground whitespace-nowrap">
                                    {classGroup.endTime}
                                  </span>
                                  <div className="flex-1 h-px bg-border"></div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="h-full flex items-center justify-center text-muted-foreground/20 text-xs">
                            -
                          </div>
                        )}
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
                <div className="text-sm font-medium">{selectedClass.teachers.join(", ")}</div>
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
