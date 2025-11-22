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

// Constants for calendar-style layout
const START_HOUR = 9; // 09:00
const PIXELS_PER_HOUR = 80; // Each hour is 80px tall (increased for better visibility)

// Calculate minutes from start time (09:00)
function getMinutesFromStart(time: string): number {
  const normalized = normalizeTime(time);
  const [hours, minutes] = normalized.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes;
  const startMinutes = START_HOUR * 60; // 09:00 in minutes
  return totalMinutes - startMinutes;
}

// Convert minutes to pixels
function minutesToPixels(minutes: number): number {
  return (minutes / 60) * PIXELS_PER_HOUR;
}

// Check if two time ranges overlap
function timesOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
  const start1Minutes = getMinutesFromStart(start1);
  const end1Minutes = getMinutesFromStart(end1);
  const start2Minutes = getMinutesFromStart(start2);
  const end2Minutes = getMinutesFromStart(end2);
  
  return start1Minutes < end2Minutes && start2Minutes < end1Minutes;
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
  topOffset: number; // Position from top in pixels
  height: number; // Height in pixels
  column: number; // Which column when multiple overlap (0, 1, 2...)
  totalColumns: number; // Total columns in this overlap group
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

  // Create time blocks for calendar-style visualization
  const timeBlocks: TimeBlock[] = [];
  const processedSlots = new Set<string>();

  // First pass: create basic blocks
  const basicBlocks: Omit<TimeBlock, 'column' | 'totalColumns'>[] = [];
  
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

      const startMinutes = getMinutesFromStart(schedule.startTime);
      const endMinutes = getMinutesFromStart(schedule.endTime);
      const durationMinutes = endMinutes - startMinutes;

      basicBlocks.push({
        day: schedule.dayOfWeek,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        courseName: schedule.courseName,
        teacherId: schedule.teacherId,
        teacherName: schedule.teacherName,
        children: classChildren,
        topOffset: minutesToPixels(startMinutes),
        height: minutesToPixels(durationMinutes),
      });
    }
  });

  // Second pass: detect overlaps and assign columns for each day
  DAYS_OF_WEEK.forEach(day => {
    const dayBlocks = basicBlocks.filter(b => b.day === day.value);
    
    // Group overlapping blocks together
    const overlapGroups: (typeof basicBlocks)[] = [];
    const assigned = new Set<number>();
    
    dayBlocks.forEach((block, idx) => {
      if (assigned.has(idx)) return;
      
      const group = [block];
      assigned.add(idx);
      
      // Find all blocks that overlap with any block in this group
      let changed = true;
      while (changed) {
        changed = false;
        dayBlocks.forEach((otherBlock, otherIdx) => {
          if (assigned.has(otherIdx)) return;
          
          // Check if otherBlock overlaps with any block in the group
          const overlaps = group.some(groupBlock => 
            timesOverlap(groupBlock.startTime, groupBlock.endTime, otherBlock.startTime, otherBlock.endTime)
          );
          
          if (overlaps) {
            group.push(otherBlock);
            assigned.add(otherIdx);
            changed = true;
          }
        });
      }
      
      overlapGroups.push(group);
    });
    
    // Assign columns within each overlap group
    overlapGroups.forEach(group => {
      const totalColumns = group.length;
      
      // Sort by start time to assign columns consistently
      group.sort((a, b) => {
        const aStart = getMinutesFromStart(a.startTime);
        const bStart = getMinutesFromStart(b.startTime);
        return aStart - bStart;
      });
      
      group.forEach((block, columnIndex) => {
        timeBlocks.push({
          ...block,
          column: columnIndex,
          totalColumns,
        });
      });
    });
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
        <Card className="p-4">
          <h3 className="font-semibold text-base mb-3">Легенда - Преподаватели</h3>
          <div className="flex flex-wrap gap-3">
            {uniqueTeachers.map((teacher, index) => {
              const colors = getTeacherColor(index);
              return (
                <div key={teacher.id} className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border bg-muted/30" data-testid={`legend-teacher-${index}`}>
                  <div className={`w-4 h-4 rounded-sm ${colors.legendBg} border-2 ${colors.bg.replace('bg-', 'border-')}`}></div>
                  <span className="text-sm font-medium">{teacher.name}</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Mobile View - Accordion by Day */}
      <div className="md:hidden space-y-3">
        <Accordion type="multiple" className="space-y-3">
          {DAYS_OF_WEEK.map(day => {
            const dayBlocks = timeBlocks.filter(block => block.day === day.value);
            if (dayBlocks.length === 0) return null;

            return (
              <AccordionItem key={day.value} value={`day-${day.value}`} className="border rounded-lg bg-card shadow-sm">
                <AccordionTrigger 
                  className="px-4 py-3 hover:no-underline hover-elevate"
                  data-testid={`accordion-day-${day.value}`}
                >
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-primary" />
                    <span className="font-bold text-lg">{day.label}</span>
                    <Badge variant="secondary" className="ml-auto">
                      {dayBlocks.length} часа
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
                          className={`p-4 border-2 rounded-lg cursor-pointer shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.98] ${colors ? `${colors.bg} ${colors.text}` : 'bg-muted'}`}
                          data-testid={`mobile-class-${day.value}-${idx}`}
                          onClick={() => setSelectedClass({
                            startTime: normalizeTime(block.startTime),
                            endTime: normalizeTime(block.endTime),
                            courseName: block.courseName,
                            children: block.children,
                            teachers: [block.teacherName],
                            teacherIds: [block.teacherId],
                          })}
                        >
                          <div className="text-2xl font-extrabold text-center mb-2">
                            {getDisplayCourseName(block.courseName)}
                          </div>
                          <div className="flex items-center justify-center gap-2 mb-2">
                            <Clock className="h-4 w-4" />
                            <span className="text-sm font-semibold">
                              {normalizeTime(block.startTime)} - {normalizeTime(block.endTime)}
                            </span>
                          </div>
                          <div className="flex items-center justify-center gap-1.5">
                            <Users className="h-4 w-4" />
                            <span className="text-sm font-semibold">{block.children.length} деца</span>
                          </div>
                          {user?.role !== "teacher" && (
                            <div className="text-xs font-medium text-center mt-2 opacity-80">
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

      {/* Desktop View - Modern Calendar Layout */}
      <div className="hidden md:block overflow-x-auto -mx-4 sm:mx-0">
        <div className="min-w-[1000px] px-4 sm:px-0 border border-border rounded-lg shadow-sm bg-card">
          {/* Header row with day labels and time column */}
          <div className="grid grid-cols-8 gap-0 sticky top-0 bg-card z-10 border-b-2 border-border">
            <div className="text-center py-4 px-2 border-r border-border bg-muted/30">
              <div className="text-sm font-semibold text-foreground">Часове</div>
            </div>
            {DAYS_OF_WEEK.map(day => (
              <div key={day.value} className="text-center py-4 px-2 border-r border-border last:border-r-0 bg-background">
                <span className="font-bold text-base">{day.label}</span>
              </div>
            ))}
          </div>

          {/* Calendar grid with absolute positioned blocks */}
          <div className="relative flex bg-background">
            {(() => {
              // Calculate total height needed - from 09:00 to 20:00 = 11 hours
              const totalHours = 11;
              const totalHeight = totalHours * PIXELS_PER_HOUR;

              // Generate hour and half-hour markers
              const timeMarkers = [];
              for (let h = START_HOUR; h <= START_HOUR + totalHours; h++) {
                timeMarkers.push({ time: `${h.toString().padStart(2, '0')}:00`, isHour: true });
                if (h < START_HOUR + totalHours) {
                  timeMarkers.push({ time: `${h.toString().padStart(2, '0')}:30`, isHour: false });
                }
              }

              // For teachers, filter to show only relevant time slots
              const visibleMarkers = user?.role === "teacher"
                ? timeMarkers.filter(marker => {
                    const markerMinutes = getMinutesFromStart(marker.time);
                    return timeBlocks.some(block => {
                      const blockStart = getMinutesFromStart(block.startTime);
                      const blockEnd = getMinutesFromStart(block.endTime);
                      return markerMinutes >= blockStart && markerMinutes <= blockEnd;
                    });
                  })
                : timeMarkers;

              const displayHeight = user?.role === "teacher" 
                ? (visibleMarkers.length / 2) * PIXELS_PER_HOUR
                : totalHeight;

              return (
                <>
                  {/* Time labels column */}
                  <div className="w-[12.5%] border-r-2 border-border bg-muted/30 flex-shrink-0">
                    {visibleMarkers.map((marker, idx) => (
                      <div
                        key={marker.time}
                        className={`flex items-start justify-center pt-1.5 text-muted-foreground ${marker.isHour ? 'h-[40px] font-semibold text-sm border-b border-border' : 'h-[40px] text-xs border-b border-border/40'}`}
                      >
                        {marker.time}
                      </div>
                    ))}
                  </div>

                  {/* Days grid */}
                  <div className="flex-1 grid grid-cols-7">
                    {DAYS_OF_WEEK.map(day => {
                      const dayBlocks = timeBlocks.filter(block => block.day === day.value);
                      
                      return (
                        <div 
                          key={day.value} 
                          className="relative border-r border-border last:border-r-0 bg-background"
                          style={{ height: `${displayHeight}px` }}
                        >
                          {/* Half-hour grid lines */}
                          {visibleMarkers.map((marker, idx) => (
                            <div
                              key={idx}
                              className={`absolute w-full ${marker.isHour ? 'border-b border-border' : 'border-b border-border/40'}`}
                              style={{ 
                                top: `${idx * 40}px`,
                                height: '40px'
                              }}
                            />
                          ))}

                          {/* Class blocks - absolutely positioned with modern styling */}
                          {dayBlocks.map((block, idx) => {
                            const teacherIndex = uniqueTeachers.findIndex(t => t.id === block.teacherId);
                            const colors = teacherIndex >= 0 ? getTeacherColor(teacherIndex) : null;
                            
                            // Calculate width and left position based on columns
                            const widthPercent = 100 / block.totalColumns;
                            const leftPercent = (block.column / block.totalColumns) * 100;
                            
                            // Add some padding between blocks
                            const padding = block.totalColumns > 1 ? 1 : 2;
                            
                            return (
                              <div
                                key={idx}
                                className={`absolute rounded-md cursor-pointer border-2 flex flex-col items-center justify-center font-bold shadow-sm transition-all duration-200 hover:shadow-md hover:scale-[1.02] active:scale-[0.98] ${colors ? `${colors.bg} ${colors.text} border-${colors.bg.replace('bg-', 'border-')}` : 'bg-muted border-border'}`}
                                style={{
                                  top: `${block.topOffset + padding}px`,
                                  height: `${Math.max(block.height - padding * 2, 30)}px`,
                                  left: `calc(${leftPercent}% + ${padding}px)`,
                                  width: `calc(${widthPercent}% - ${padding * 2}px)`,
                                }}
                                data-testid={`class-${day.value}-${block.startTime}`}
                                onClick={() => setSelectedClass({
                                  startTime: normalizeTime(block.startTime),
                                  endTime: normalizeTime(block.endTime),
                                  courseName: block.courseName,
                                  children: block.children,
                                  teachers: [block.teacherName],
                                  teacherIds: [block.teacherId],
                                })}
                              >
                                <div className="text-xl font-extrabold">
                                  {getDisplayCourseName(block.courseName)}
                                </div>
                                <div className="text-[10px] font-medium mt-0.5 opacity-90">
                                  {normalizeTime(block.startTime)} - {normalizeTime(block.endTime)}
                                </div>
                                {block.height > 60 && (
                                  <div className="text-xs mt-1 opacity-75 flex items-center gap-1">
                                    <Users className="h-3 w-3" />
                                    {block.children.length}
                                  </div>
                                )}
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
