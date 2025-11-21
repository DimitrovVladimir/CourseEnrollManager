import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Users } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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

// Helper function to get consistent color for a teacher
function getTeacherColor(teacherIndex: number) {
  return TEACHER_COLORS[teacherIndex % TEACHER_COLORS.length];
}

// Helper to normalize time format (remove seconds if present)
function normalizeTime(time: string): string {
  // If time has seconds (HH:MM:SS), return just HH:MM
  // Otherwise return as is
  return time.substring(0, 5);
}

// Helper to find the closest time slot index (rounds down to nearest half-hour)
function getTimeSlotIndex(time: string): number {
  const normalized = normalizeTime(time);
  
  // First try exact match
  const exactIndex = TIME_SLOTS.indexOf(normalized);
  if (exactIndex !== -1) return exactIndex;
  
  // If not found, find the closest slot (round down)
  const [hours, minutes] = normalized.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes;
  
  // Find the largest slot that is <= this time
  for (let i = TIME_SLOTS.length - 1; i >= 0; i--) {
    const [slotHours, slotMinutes] = TIME_SLOTS[i].split(':').map(Number);
    const slotTotalMinutes = slotHours * 60 + slotMinutes;
    
    if (slotTotalMinutes <= totalMinutes) {
      return i;
    }
  }
  
  return 0; // Default to first slot if nothing found
}

// Helper to calculate duration in half-hour slots
function calculateSlotSpan(startTime: string, endTime: string): number {
  const normalizedStart = normalizeTime(startTime);
  const normalizedEnd = normalizeTime(endTime);
  
  const [startHours, startMinutes] = normalizedStart.split(':').map(Number);
  const [endHours, endMinutes] = normalizedEnd.split(':').map(Number);
  
  const startTotalMinutes = startHours * 60 + startMinutes;
  const endTotalMinutes = endHours * 60 + endMinutes;
  
  const durationMinutes = endTotalMinutes - startTotalMinutes;
  
  // Convert to number of 30-minute slots, rounding up
  const slots = Math.ceil(durationMinutes / 30);
  
  return Math.max(1, slots);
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

interface TimeBlock {
  day: number;
  startTime: string;
  endTime: string;
  courseName: string;
  teacherId: string;
  teacherName: string;
  children: { id: string; name: string }[];
  rowStart: number;
  rowSpan: number;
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

  // Get unique teachers for filter and legend
  const uniqueTeachers = Array.from(
    new Set(schedules.map(s => s.teacherId))
  ).map(teacherId => {
    const schedule = schedules.find(s => s.teacherId === teacherId);
    return {
      id: teacherId,
      name: schedule?.teacherName || "",
    };
  }).filter(t => t.name);

  // Create time blocks for visualization
  const timeBlocks: TimeBlock[] = [];
  const processedSlots = new Set<string>();

  filteredSchedules.forEach(schedule => {
    const key = `${schedule.dayOfWeek}-${schedule.startTime}-${schedule.teacherId}-${schedule.courseName}`;
    
    if (!processedSlots.has(key)) {
      processedSlots.add(key);
      
      // Find all children in this class
      const classChildren = filteredSchedules
        .filter(s => 
          s.dayOfWeek === schedule.dayOfWeek &&
          s.startTime === schedule.startTime &&
          s.endTime === schedule.endTime &&
          s.teacherId === schedule.teacherId &&
          getDisplayCourseName(s.courseName) === getDisplayCourseName(schedule.courseName)
        )
        .map(s => ({ id: s.childId, name: s.childName }))
        .filter((child, index, self) => 
          index === self.findIndex(c => c.id === child.id)
        );

      const rowStart = getTimeSlotIndex(schedule.startTime);
      const rowSpan = calculateSlotSpan(schedule.startTime, schedule.endTime);

      if (rowStart !== -1) {
        timeBlocks.push({
          day: schedule.dayOfWeek,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          courseName: schedule.courseName,
          teacherId: schedule.teacherId,
          teacherName: schedule.teacherName,
          children: classChildren,
          rowStart,
          rowSpan,
        });
      }
    }
  });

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
          <h1 className="text-2xl sm:text-3xl font-bold" data-testid="text-timetable-title">График: Дни и Часове</h1>
          <p className="text-muted-foreground text-sm sm:text-base mt-1">
            Координатна система с 0-точка (9:00) най-отгоре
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

      {/* Legend */}
      {uniqueTeachers.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold text-sm">легенда:</h3>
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
            const dayBlocks = timeBlocks.filter(block => block.day === day.value);
            if (dayBlocks.length === 0) return null;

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
                      {dayBlocks.length}
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4 pt-2">
                  <div className="space-y-3">
                    {dayBlocks.map((block, idx) => {
                      const teacherIndex = uniqueTeachers.findIndex(t => t.id === block.teacherId);
                      const colors = teacherIndex >= 0 ? getTeacherColor(teacherIndex) : null;
                      
                      return (
                        <div
                          key={idx}
                          className={`p-3 border rounded-md cursor-pointer hover-elevate active-elevate-2 ${colors ? `${colors.bg} ${colors.text}` : 'bg-muted'}`}
                          data-testid={`mobile-class-${day.value}-${idx}`}
                          onClick={() => setSelectedClass({
                            startTime: block.startTime,
                            endTime: block.endTime,
                            courseName: block.courseName,
                            children: block.children,
                            teachers: [block.teacherName],
                            teacherIds: [block.teacherId],
                          })}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2 text-sm font-semibold">
                              <Clock className="h-4 w-4" />
                              <span>{block.startTime} - {block.endTime}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-sm font-semibold">
                              <Users className="h-4 w-4" />
                              <span>{block.children.length}</span>
                            </div>
                          </div>
                          <div className="text-lg font-bold text-center">
                            {getDisplayCourseName(block.courseName)}
                          </div>
                          {user?.role !== "teacher" && (
                            <div className="text-xs font-medium text-center mt-1">
                              {block.teacherName}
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

      {/* Desktop View - Grid Layout */}
      <div className="hidden md:block overflow-x-auto -mx-4 sm:mx-0">
        <div className="min-w-[900px] px-4 sm:px-0 border border-border rounded-lg">
          {/* Header row with day labels and time column */}
          <div className="grid grid-cols-8 gap-0 sticky top-0 bg-background z-10 border-b border-border">
            <div className="text-center py-2 px-1 border-r border-border">
              <div className="text-xs font-medium text-muted-foreground">Дни от седмицата</div>
              <div className="text-[10px] text-muted-foreground/60 mt-0.5">Часове</div>
            </div>
            {DAYS_OF_WEEK.map(day => (
              <div key={day.value} className="text-center py-3 px-2 border-r border-border last:border-r-0">
                <span className="font-semibold text-sm">{day.label}</span>
              </div>
            ))}
          </div>

          {/* Time grid with blocks */}
          <div className="relative">
            {(() => {
              // For teachers, only show time slots that have classes
              // For admins, show all time slots
              const visibleTimeSlots = user?.role === "teacher"
                ? TIME_SLOTS.filter(slot => {
                    const slotIndex = getTimeSlotIndex(slot);
                    return timeBlocks.some(block => 
                      block.rowStart <= slotIndex && slotIndex < block.rowStart + block.rowSpan
                    );
                  })
                : TIME_SLOTS;

              // Create a mapping from original index to visible index for positioning
              const timeSlotMapping = new Map<string, number>();
              visibleTimeSlots.forEach((slot, visibleIdx) => {
                timeSlotMapping.set(slot, visibleIdx);
              });

              return (
                <>
                  {/* Time labels column */}
                  <div className="absolute left-0 top-0 w-[calc(12.5%)] h-full border-r border-border bg-background/50 z-10">
                    {visibleTimeSlots.map((timeSlot, idx) => (
                      <div 
                        key={timeSlot} 
                        className="h-12 flex items-center justify-center text-[10px] text-muted-foreground border-b border-border/30 last:border-b-0"
                      >
                        {timeSlot}
                      </div>
                    ))}
                  </div>

                  {/* Days columns with time blocks */}
                  <div className="grid grid-cols-8 gap-0" style={{ gridTemplateRows: `repeat(${visibleTimeSlots.length}, 3rem)` }}>
                    {/* Empty column for time labels */}
                    <div></div>
                    
                    {/* Days */}
                    {DAYS_OF_WEEK.map(day => {
                      const dayBlocks = timeBlocks.filter(block => block.day === day.value);
                      
                      return (
                        <div key={day.value} className="relative border-r border-border/30 last:border-r-0">
                          {/* Grid lines */}
                          {visibleTimeSlots.map((_, idx) => (
                            <div 
                              key={idx} 
                              className="absolute w-full h-12 border-b border-border/30 last:border-b-0"
                              style={{ top: `${idx * 3}rem` }}
                            ></div>
                          ))}
                          
                          {/* Time blocks */}
                          {dayBlocks.map((block, idx) => {
                            const teacherIndex = uniqueTeachers.findIndex(t => t.id === block.teacherId);
                            const colors = teacherIndex >= 0 ? getTeacherColor(teacherIndex) : null;
                            
                            // Calculate position based on visible time slots
                            let visualRowStart = 0;
                            let visualRowSpan = 0;

                            if (user?.role === "teacher") {
                              // For teachers, calculate position based on visible slots only
                              const blockStartSlot = TIME_SLOTS[block.rowStart];
                              const blockEndSlot = TIME_SLOTS[Math.min(block.rowStart + block.rowSpan, TIME_SLOTS.length - 1)];
                              
                              const startVisibleIdx = visibleTimeSlots.indexOf(blockStartSlot);
                              if (startVisibleIdx === -1) return null; // Block not in visible range
                              
                              // Count how many visible slots this block spans
                              let endVisibleIdx = startVisibleIdx;
                              for (let i = block.rowStart; i < block.rowStart + block.rowSpan && i < TIME_SLOTS.length; i++) {
                                const slot = TIME_SLOTS[i];
                                const visIdx = visibleTimeSlots.indexOf(slot);
                                if (visIdx !== -1 && visIdx > endVisibleIdx) {
                                  endVisibleIdx = visIdx;
                                }
                              }
                              
                              visualRowStart = startVisibleIdx;
                              visualRowSpan = endVisibleIdx - startVisibleIdx + 1;
                            } else {
                              // For admins, use original positioning
                              visualRowStart = block.rowStart;
                              visualRowSpan = block.rowSpan;
                            }

                            const height = visualRowSpan * 3;
                            const top = visualRowStart * 3;
                            
                            return (
                              <div
                                key={idx}
                                className={`absolute w-full px-1 cursor-pointer border-2 flex items-center justify-center font-bold text-base hover-elevate active-elevate-2 ${colors ? `${colors.bg} ${colors.text} border-border` : 'bg-muted border-border'}`}
                                style={{ 
                                  top: `${top}rem`, 
                                  height: `${height}rem`,
                                }}
                                data-testid={`class-${day.value}-${block.startTime}`}
                                onClick={() => setSelectedClass({
                                  startTime: block.startTime,
                                  endTime: block.endTime,
                                  courseName: block.courseName,
                                  children: block.children,
                                  teachers: [block.teacherName],
                                  teacherIds: [block.teacherId],
                                })}
                              >
                                {getDisplayCourseName(block.courseName)}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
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
