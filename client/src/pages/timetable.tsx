import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Users } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useState } from "react";
import { useLanguage } from "@/lib/i18n";

const DAYS_OF_WEEK = [
  { value: 1, key: "day.mon" },
  { value: 2, key: "day.tue" },
  { value: 3, key: "day.wed" },
  { value: 4, key: "day.thu" },
  { value: 5, key: "day.fri" },
  { value: 6, key: "day.sat" },
  { value: 7, key: "day.sun" },
];

const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
  "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
  "18:00", "18:30", "19:00", "19:30", "20:00"
];

// Color palette for teachers - matching the reference design
const TEACHER_COLORS = [
  { bg: "bg-blue-400", text: "text-blue-950", legendBg: "bg-blue-400" },
  { bg: "bg-orange-300", text: "text-orange-950", legendBg: "bg-orange-300" },
  { bg: "bg-green-300", text: "text-green-950", legendBg: "bg-green-300" },
  { bg: "bg-purple-300", text: "text-purple-950", legendBg: "bg-purple-300" },
  { bg: "bg-pink-300", text: "text-pink-950", legendBg: "bg-pink-300" },
  { bg: "bg-cyan-300", text: "text-cyan-950", legendBg: "bg-cyan-300" },
  { bg: "bg-amber-300", text: "text-amber-950", legendBg: "bg-amber-300" },
];

function getTeacherColor(teacherIndex: number) {
  return TEACHER_COLORS[teacherIndex % TEACHER_COLORS.length];
}

function normalizeTime(time: string): string {
  return time.substring(0, 5);
}

function getTimeSlotIndex(time: string): number {
  const normalized = normalizeTime(time);
  const exactIndex = TIME_SLOTS.indexOf(normalized);
  if (exactIndex !== -1) return exactIndex;
  
  const [hours, minutes] = normalized.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes;
  
  for (let i = TIME_SLOTS.length - 1; i >= 0; i--) {
    const [slotHours, slotMinutes] = TIME_SLOTS[i].split(':').map(Number);
    const slotTotalMinutes = slotHours * 60 + slotMinutes;
    if (slotTotalMinutes <= totalMinutes) {
      return i;
    }
  }
  return 0;
}

function calculateSlotSpan(startTime: string, endTime: string): number {
  const normalizedStart = normalizeTime(startTime);
  const normalizedEnd = normalizeTime(endTime);
  const [startHours, startMinutes] = normalizedStart.split(':').map(Number);
  const [endHours, endMinutes] = normalizedEnd.split(':').map(Number);
  const startTotalMinutes = startHours * 60 + startMinutes;
  const endTotalMinutes = endHours * 60 + endMinutes;
  const durationMinutes = endTotalMinutes - startTotalMinutes;
  const slots = Math.ceil(durationMinutes / 30);
  return Math.max(1, slots);
}

function getDisplayCourseName(courseName: string): string {
  const mentalArithmeticLevels = ["S", "M", "A", "R", "T", "Y"];
  if (mentalArithmeticLevels.includes(courseName)) {
    return "МА";
  }
  const abbreviations: { [key: string]: string } = {
    "Английски A1": "А1",
    "Английски A2": "А2",
    "Красив почерк": "КП",
    "Четене малки приятели": "ЧМ",
    "Ping Pong": "PP",
    "Индивидуално": "IND",
    "Бързо четене": "БЧ",
    "Финансова грамотност": "ФГ",
  };
  if (courseName.startsWith("Смартиматика")) {
    const match = courseName.match(/\d+/);
    if (match) {
      return `Sm${match[0]}`;
    }
    return "Sm";
  }
  return abbreviations[courseName] || courseName;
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
  teachers: string[];
  teacherIds: string[];
}

export default function Timetable() {
  const { t } = useLanguage();
  const [selectedTeacher, setSelectedTeacher] = useState<string>("all");
  const [selectedClass, setSelectedClass] = useState<ClassGroup | null>(null);

  const { data: user } = useQuery<{ username: string; role: string; teacherId?: string }>({
    queryKey: ["/api/auth/me"],
  });

  const { data: schedules = [], isLoading } = useQuery<ScheduleItem[]>({
    queryKey: ["/api/schedules"],
  });

  const filteredSchedules = user?.role === "admin" && selectedTeacher !== "all"
    ? schedules.filter(s => s.teacherId === selectedTeacher)
    : schedules;

  const uniqueTeachers = Array.from(
    new Set(schedules.map(s => s.teacherId))
  ).map(teacherId => {
    const schedule = schedules.find(s => s.teacherId === teacherId);
    return {
      id: teacherId,
      name: schedule?.teacherName || "",
    };
  }).filter(te => te.name);

  const groupedClasses: { [key: string]: ClassGroup } = {};

  filteredSchedules.forEach(schedule => {
    const key = `${schedule.dayOfWeek}-${schedule.startTime}-${schedule.teacherId}-${getDisplayCourseName(schedule.courseName)}`;
    if (!groupedClasses[key]) {
      groupedClasses[key] = {
        startTime: normalizeTime(schedule.startTime),
        endTime: normalizeTime(schedule.endTime),
        courseName: schedule.courseName,
        children: [],
        teachers: [schedule.teacherName],
        teacherIds: [schedule.teacherId],
      };
    }
    const childExists = groupedClasses[key].children.some(c => c.id === schedule.childId);
    if (!childExists) {
      groupedClasses[key].children.push({
        id: schedule.childId,
        name: schedule.childName,
      });
    }
  });

  const classGroups = Object.values(groupedClasses);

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
          <h1 className="text-2xl sm:text-3xl font-bold" data-testid="text-timetable-title">{t("timetable.gridTitle")}</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            {t("timetable.gridSubtitle")}
          </p>
        </div>
        {user?.role === "admin" && (
          <Select
            value={selectedTeacher}
            onValueChange={setSelectedTeacher}
          >
            <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-teacher-filter">
              <SelectValue placeholder={t("label.teacher")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("label.all")}</SelectItem>
              {uniqueTeachers.map((teacher) => (
                <SelectItem key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Legend */}
      {uniqueTeachers.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold text-sm">{t("timetable.legend")}:</h3>
          <div className="flex flex-wrap gap-4">
            {uniqueTeachers.map((teacher, index) => {
              const colors = getTeacherColor(index);
              return (
                <div key={teacher.id} className="flex items-center gap-2" data-testid={`legend-teacher-${index}`}>
                  <div className={`w-12 h-6 ${colors.legendBg} border border-border`}></div>
                  <span className="text-sm font-medium">{teacher.name}:</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile View - Accordion by Day */}
      <div className="md:hidden space-y-3">
        <Accordion type="multiple" className="space-y-3">
          {DAYS_OF_WEEK.map(day => {
            const daySchedules = filteredSchedules.filter(s => s.dayOfWeek === day.value);
            if (daySchedules.length === 0) return null;

            const groupedByTimeTeacher: { [key: string]: ClassGroup } = {};
            daySchedules.forEach(schedule => {
              const key = `${schedule.startTime}-${schedule.teacherId}-${getDisplayCourseName(schedule.courseName)}`;
              if (!groupedByTimeTeacher[key]) {
                groupedByTimeTeacher[key] = {
                  startTime: normalizeTime(schedule.startTime),
                  endTime: normalizeTime(schedule.endTime),
                  courseName: schedule.courseName,
                  children: [],
                  teachers: [schedule.teacherName],
                  teacherIds: [schedule.teacherId],
                };
              }
              const childExists = groupedByTimeTeacher[key].children.some(c => c.id === schedule.childId);
              if (!childExists) {
                groupedByTimeTeacher[key].children.push({
                  id: schedule.childId,
                  name: schedule.childName,
                });
              }
            });

            const dayClasses = Object.values(groupedByTimeTeacher);

            return (
              <AccordionItem key={day.value} value={`day-${day.value}`} className="border rounded-lg">
                <AccordionTrigger 
                  className="px-4 py-3 hover:no-underline hover-elevate"
                  data-testid={`accordion-day-${day.value}`}
                >
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span className="font-semibold">{t(day.key as any)}</span>
                    <Badge variant="secondary" className="ml-2">
                      {dayClasses.length}
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4 pt-2">
                  <div className="space-y-3">
                    {dayClasses.map((classGroup, idx) => {
                      const teacherIndex = uniqueTeachers.findIndex(te => te.id === classGroup.teacherIds[0]);
                      const colors = teacherIndex >= 0 ? getTeacherColor(teacherIndex) : null;
                      
                      return (
                        <div
                          key={idx}
                          className={`p-3 border rounded-md cursor-pointer hover-elevate active-elevate-2 ${colors ? `${colors.bg} ${colors.text}` : 'bg-muted'}`}
                          data-testid={`mobile-class-${day.value}-${idx}`}
                          onClick={() => setSelectedClass(classGroup)}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2 text-sm font-semibold">
                              <Clock className="h-4 w-4" />
                              <span>{classGroup.startTime} - {classGroup.endTime}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-sm font-semibold">
                              <Users className="h-4 w-4" />
                              <span>{classGroup.children.length}</span>
                            </div>
                          </div>
                          <div className="text-lg font-bold text-center">
                            {getDisplayCourseName(classGroup.courseName)}
                          </div>
                          {user?.role !== "teacher" && (
                            <div className="text-xs font-medium text-center mt-1">
                              {classGroup.teachers[0]}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>

      {/* Desktop View - Grid with CSS Grid Positioning */}
      <div className="hidden md:block overflow-x-auto -mx-4 sm:mx-0">
        <div className="min-w-[1400px] px-4 sm:px-0 border border-border rounded-lg overflow-hidden">
          {/* Header row with day labels and time column */}
          <div className="grid gap-0 sticky top-0 bg-background z-10 border-b border-border" style={{ gridTemplateColumns: '100px repeat(7, 1fr)' }}>
            <div className="text-center py-2 px-1 border-r border-border">
              <div className="text-xs font-medium text-muted-foreground">{t("timetable.hours")}</div>
            </div>
            {DAYS_OF_WEEK.map(day => (
              <div key={day.value} className="text-center py-3 px-2 border-r border-border last:border-r-0">
                <span className="font-semibold text-sm">{t(day.key as any)}</span>
              </div>
            ))}
          </div>

          <div className="grid gap-0" style={{ gridTemplateColumns: '100px repeat(7, 1fr)' }}>
            {(() => {
              const usedTimeSlots = new Set<string>();
              filteredSchedules.forEach(s => {
                const startIdx = getTimeSlotIndex(s.startTime);
                const endIdx = getTimeSlotIndex(s.endTime);
                for (let i = startIdx; i < endIdx; i++) {
                  usedTimeSlots.add(TIME_SLOTS[i]);
                }
              });
              
              let timeSlotsToShow = TIME_SLOTS.filter(slot => usedTimeSlots.has(slot));
              if (timeSlotsToShow.length === 0) {
                timeSlotsToShow = TIME_SLOTS;
              }

              return (
                <>
                  {/* Time labels column */}
                  <div className="border-r border-border">
                    {timeSlotsToShow.map((timeSlot, idx) => (
                      <div
                        key={timeSlot}
                        className="flex items-center justify-center py-2 px-1 text-xs text-muted-foreground border-b border-border last:border-b-0"
                        style={{ height: '40px' }}
                      >
                        {timeSlot}
                      </div>
                    ))}
                  </div>

                  {/* Day columns with grid positioning */}
                  {DAYS_OF_WEEK.map(day => {
                    const daySchedules = filteredSchedules.filter(s => s.dayOfWeek === day.value);
                    
                    const groupedByTimeTeacher: { [key: string]: ClassGroup } = {};
                    daySchedules.forEach(schedule => {
                      const key = `${schedule.startTime}-${schedule.teacherId}-${getDisplayCourseName(schedule.courseName)}`;
                      if (!groupedByTimeTeacher[key]) {
                        groupedByTimeTeacher[key] = {
                          startTime: normalizeTime(schedule.startTime),
                          endTime: normalizeTime(schedule.endTime),
                          courseName: schedule.courseName,
                          children: [],
                          teachers: [schedule.teacherName],
                          teacherIds: [schedule.teacherId],
                        };
                      }
                      const childExists = groupedByTimeTeacher[key].children.some(c => c.id === schedule.childId);
                      if (!childExists) {
                        groupedByTimeTeacher[key].children.push({
                          id: schedule.childId,
                          name: schedule.childName,
                        });
                      }
                    });

                    const dayClasses = Object.values(groupedByTimeTeacher);
                    
                    const classesByTeacher: { [teacherId: string]: ClassGroup[] } = {};
                    dayClasses.forEach(classGroup => {
                      const teacherId = classGroup.teacherIds[0];
                      if (!classesByTeacher[teacherId]) {
                        classesByTeacher[teacherId] = [];
                      }
                      classesByTeacher[teacherId].push(classGroup);
                    });
                    
                    const teacherOrder = ["Ивка", "Нина", "Сергей", "Марианка", "Весела"];
                    const teacherIds = Object.keys(classesByTeacher);
                    const sortedTeacherIds = teacherIds.sort((a, b) => {
                      const teacherNameA = classesByTeacher[a][0]?.teachers[0] || "";
                      const teacherNameB = classesByTeacher[b][0]?.teachers[0] || "";
                      const indexA = teacherOrder.indexOf(teacherNameA);
                      const indexB = teacherOrder.indexOf(teacherNameB);
                      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
                      if (indexA !== -1) return -1;
                      if (indexB !== -1) return 1;
                      return 0;
                    });
                    const numTeachers = sortedTeacherIds.length;

                    return (
                      <div
                        key={day.value}
                        className="border-r border-border last:border-r-0 relative"
                        style={{
                          display: 'grid',
                          gridTemplateRows: `repeat(${timeSlotsToShow.length}, 40px)`,
                          gridTemplateColumns: `repeat(${Math.max(1, numTeachers)}, 1fr)`,
                        }}
                      >
                        {timeSlotsToShow.map((_, idx) => (
                          <div
                            key={idx}
                            className="border-b border-border last:border-b-0"
                            style={{ 
                              gridRow: idx + 1,
                              gridColumn: `1 / ${numTeachers + 1}`,
                            }}
                          />
                        ))}

                        {sortedTeacherIds.map((teacherId, teacherColIdx) => {
                          const teacherClasses = classesByTeacher[teacherId];
                          return teacherClasses.map((classGroup, idx) => {
                            const startIdx = getTimeSlotIndex(classGroup.startTime);
                            const endIdx = getTimeSlotIndex(classGroup.endTime);
                            const startVisibleIdx = timeSlotsToShow.indexOf(TIME_SLOTS[startIdx]);
                            const endVisibleIdx = timeSlotsToShow.indexOf(TIME_SLOTS[endIdx - 1]);
                            if (startVisibleIdx === -1) return null;
                            const gridRowStart = startVisibleIdx + 1;
                            const gridRowEnd = endVisibleIdx >= 0 ? endVisibleIdx + 2 : startVisibleIdx + 2;
                            const teacherIndex = uniqueTeachers.findIndex(te => te.id === teacherId);
                            const colors = teacherIndex >= 0 ? getTeacherColor(teacherIndex) : null;

                            return (
                              <div
                                key={`${teacherId}-${idx}`}
                                className={`m-1 px-0.5 cursor-pointer border hover-elevate active-elevate-2 flex items-center justify-center font-bold text-sm ${colors ? `${colors.bg} ${colors.text}` : 'bg-muted'}`}
                                style={{
                                  gridRow: `${gridRowStart} / ${gridRowEnd}`,
                                  gridColumn: teacherColIdx + 1,
                                  zIndex: 1,
                                }}
                                data-testid={`class-${day.value}-${classGroup.startTime}`}
                                onClick={() => setSelectedClass(classGroup)}
                              >
                                {getDisplayCourseName(classGroup.courseName)}
                              </div>
                            );
                          });
                        })}
                      </div>
                    );
                  })}
                </>
              );
            })()}
          </div>
        </div>
      </div>

      <Dialog open={!!selectedClass} onOpenChange={(open) => !open && setSelectedClass(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg sm:text-xl">{t("timetable.childrenInClass")}</DialogTitle>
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
