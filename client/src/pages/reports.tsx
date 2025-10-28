import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { Label } from "@/components/ui/label";

export default function Reports() {
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [selectedTeacher, setSelectedTeacher] = useState("all");

  // TODO: remove mock functionality
  const teacherCoursesReport = [
    { teacher: "Д-р Елена Иванова", course: "Математика", students: 28 },
    { teacher: "Д-р Елена Иванова", course: "Физика", students: 17 },
    { teacher: "Проф. Георги Стоянов", course: "Английски", students: 35 },
  ];

  const courseEnrollmentReport = [
    { course: "Математика", totalStudents: 28, teachers: ["Д-р Елена Иванова"] },
    { course: "Английски", totalStudents: 35, teachers: ["Проф. Георги Стоянов"] },
    { course: "Програмиране", totalStudents: 22, teachers: ["Иван Димитров", "Мария Петрова"] },
  ];

  const courses = [
    { id: "all", name: "Всички курсове" },
    { id: "1", name: "Математика" },
    { id: "2", name: "Английски" },
    { id: "3", name: "Програмиране" },
  ];

  const teachers = [
    { id: "all", name: "Всички преподаватели" },
    { id: "1", name: "Д-р Елена Иванова" },
    { id: "2", name: "Проф. Георги Стоянов" },
  ];

  return (
    <div className="flex-1 space-y-6 p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-reports-title">Справки</h1>
        <p className="text-muted-foreground">
          Статистики и отчети за курсове и студенти
        </p>
      </div>

      <Tabs defaultValue="teacher-students" className="space-y-6">
        <TabsList>
          <TabsTrigger value="teacher-students" data-testid="tab-teacher-students">
            Студенти по Преподавател
          </TabsTrigger>
          <TabsTrigger value="course-enrollment" data-testid="tab-course-enrollment">
            Записвания по Курс
          </TabsTrigger>
        </TabsList>

        <TabsContent value="teacher-students" className="space-y-4">
          <Card className="border-card-border shadow-sm">
            <CardHeader className="border-b border-border/50 bg-card/50">
              <div className="flex flex-wrap items-end gap-4">
                <div className="flex-1 min-w-[200px]">
                  <Label>Филтър по Курс</Label>
                  <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                    <SelectTrigger data-testid="select-filter-course">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {courses.map((course) => (
                        <SelectItem key={course.id} value={course.id}>
                          {course.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Преподавател</TableHead>
                    <TableHead>Курс</TableHead>
                    <TableHead>Брой Студенти</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teacherCoursesReport.map((row, idx) => (
                    <TableRow key={idx} data-testid={`row-teacher-report-${idx}`}>
                      <TableCell className="font-medium">{row.teacher}</TableCell>
                      <TableCell>{row.course}</TableCell>
                      <TableCell>{row.students}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-3">
            <Card className="hover-elevate border-card-border shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Общо Преподаватели</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">12</div>
              </CardContent>
            </Card>
            <Card className="hover-elevate border-card-border shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Средно Студенти/Преподавател</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">26.7</div>
              </CardContent>
            </Card>
            <Card className="hover-elevate border-card-border shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Най-много Студенти</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">45</div>
                <p className="text-sm text-muted-foreground">Д-р Елена Иванова</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="course-enrollment" className="space-y-4">
          <Card className="border-card-border shadow-sm">
            <CardHeader className="border-b border-border/50 bg-card/50">
              <div className="flex flex-wrap items-end gap-4">
                <div className="flex-1 min-w-[200px]">
                  <Label>Филтър по Преподавател</Label>
                  <Select value={selectedTeacher} onValueChange={setSelectedTeacher}>
                    <SelectTrigger data-testid="select-filter-teacher">
                      <SelectValue />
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
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Курс</TableHead>
                    <TableHead>Преподаватели</TableHead>
                    <TableHead>Общо Студенти</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {courseEnrollmentReport.map((row, idx) => (
                    <TableRow key={idx} data-testid={`row-course-report-${idx}`}>
                      <TableCell className="font-medium">{row.course}</TableCell>
                      <TableCell>{row.teachers.join(", ")}</TableCell>
                      <TableCell>{row.totalStudents}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <div className="grid gap-6 md:grid-cols-3">
            <Card className="hover-elevate border-card-border shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Общо Курсове</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">8</div>
              </CardContent>
            </Card>
            <Card className="hover-elevate border-card-border shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Средно Студенти/Курс</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">28.3</div>
              </CardContent>
            </Card>
            <Card className="hover-elevate border-card-border shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Най-популярен Курс</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">35</div>
                <p className="text-sm text-muted-foreground">Английски</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
