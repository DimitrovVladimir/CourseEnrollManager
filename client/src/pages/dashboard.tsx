import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  teacherId: string;
  teacherName: string;
  courseId: string;
  courseName: string;
  children: { id: string; name: string }[];
}

export default function Dashboard() {
  const [selectedTeacher, setSelectedTeacher] = useState<string>("all");

  const { data: schedules = [], isLoading } = useQuery<ScheduleItem[]>({
    queryKey: ["/api/schedules"],
  });

  // Filter schedules by teacher
  const filteredSchedules = selectedTeacher === "all" 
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

  // Fill the grid with grouped classes
  filteredSchedules.forEach(schedule => {
    const timeSlot = schedule.startTime;
    if (weeklyGrid[schedule.dayOfWeek] && weeklyGrid[schedule.dayOfWeek][timeSlot]) {
      // Find or create group
      const existingGroup = weeklyGrid[schedule.dayOfWeek][timeSlot].find(
        g => g.teacherId === schedule.teacherId && 
             g.courseId === schedule.courseId &&
             g.startTime === schedule.startTime &&
             g.endTime === schedule.endTime
      );
      
      if (existingGroup) {
        existingGroup.children.push({
          id: schedule.childId,
          name: schedule.childName,
        });
      } else {
        weeklyGrid[schedule.dayOfWeek][timeSlot].push({
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          teacherId: schedule.teacherId,
          teacherName: schedule.teacherName,
          courseId: schedule.courseId,
          courseName: schedule.courseName,
          children: [{
            id: schedule.childId,
            name: schedule.childName,
          }],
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
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/4"></div>
          <div className="h-96 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-dashboard-title">Табло</h1>
          <p className="text-muted-foreground mt-2">
            Визуализация на седмичния график
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Select
            value={selectedTeacher}
            onValueChange={setSelectedTeacher}
          >
            <SelectTrigger className="w-[200px]" data-testid="select-teacher-filter">
              <SelectValue placeholder="Всички преподаватели" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Всички преподаватели</SelectItem>
              {uniqueTeachers.map((teacher) => (
                <SelectItem key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Седмичен график
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="min-w-[1200px]">
              {/* Header row with days */}
              <div className="grid grid-cols-8 gap-2 mb-4">
                <div className="font-semibold text-sm text-muted-foreground p-2">Час</div>
                {DAYS_OF_WEEK.map(day => (
                  <div key={day.value} className="font-semibold text-sm text-center p-2 bg-muted rounded-md">
                    {day.label}
                  </div>
                ))}
              </div>

              {/* Time slots */}
              <div className="space-y-2">
                {TIME_SLOTS.map(timeSlot => {
                  // Check if this time slot has any classes
                  const hasClasses = DAYS_OF_WEEK.some(day => 
                    weeklyGrid[day.value][timeSlot]?.length > 0
                  );
                  
                  if (!hasClasses) return null;

                  return (
                    <div key={timeSlot} className="grid grid-cols-8 gap-2">
                      <div className="font-medium text-sm p-2 flex items-center text-muted-foreground">
                        {timeSlot}
                      </div>
                      {DAYS_OF_WEEK.map(day => {
                        const classes = weeklyGrid[day.value][timeSlot] || [];
                        
                        return (
                          <div key={day.value} className="min-h-[60px]">
                            {classes.length > 0 ? (
                              <div className="space-y-1">
                                {classes.map((classGroup, idx) => (
                                  <Card 
                                    key={idx} 
                                    className="hover-elevate p-2"
                                    data-testid={`class-${day.value}-${timeSlot}-${idx}`}
                                  >
                                    <div className="space-y-1">
                                      <div className="flex items-center justify-between gap-1">
                                        <Badge variant="outline" className="text-xs">
                                          {classGroup.courseName}
                                        </Badge>
                                        <span className="text-xs text-muted-foreground">
                                          {classGroup.endTime}
                                        </span>
                                      </div>
                                      <div className="text-xs font-medium text-muted-foreground">
                                        {classGroup.teacherName}
                                      </div>
                                      <div className="flex flex-wrap gap-1">
                                        {classGroup.children.slice(0, 3).map((child, childIdx) => (
                                          <Badge key={child.id} variant="secondary" className="text-xs">
                                            {childIdx + 1}. {child.name}
                                          </Badge>
                                        ))}
                                        {classGroup.children.length > 3 && (
                                          <Badge variant="secondary" className="text-xs">
                                            +{classGroup.children.length - 3}
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                  </Card>
                                ))}
                              </div>
                            ) : (
                              <div className="h-full flex items-center justify-center text-muted-foreground/20">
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
        </CardContent>
      </Card>
    </div>
  );
}
