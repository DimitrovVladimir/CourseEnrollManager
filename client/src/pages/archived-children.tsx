import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, RotateCcw, Archive } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/date-utils";

export default function ArchivedChildren() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch archived children
  const { data: archivedChildren = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/children/archived"],
  });

  // Fetch parents data
  const { data: parentsData = [] } = useQuery<any[]>({
    queryKey: ["/api/parents"],
  });

  // Fetch enrollments to show courses
  const { data: enrollmentsData = [] } = useQuery<any[]>({
    queryKey: ["/api/enrollments"],
  });

  // Fetch courses
  const { data: coursesData = [] } = useQuery<any[]>({
    queryKey: ["/api/courses"],
  });

  // Unarchive (restore) mutation
  const restoreChildMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("PATCH", `/api/children/${id}`, { archived: false });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/children/archived"] });
      queryClient.invalidateQueries({ queryKey: ["/api/children"] });
      toast({
        title: "Успех",
        description: "Детето беше възстановено успешно",
      });
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Грешка",
        description: error.message || "Не можа да се възстанови детето",
      });
    },
  });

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

  const getParentInfo = (parentId: string) => {
    const parent = parentsData.find(p => p.id === parentId);
    return parent || null;
  };

  const getChildEnrollments = (childId: string) => {
    const childEnrollments = enrollmentsData.filter(e => e.childId === childId);
    return childEnrollments.map(enrollment => {
      const course = coursesData.find(c => c.id === enrollment.courseId);
      return course?.name || "Неизвестен курс";
    });
  };

  const filteredChildren = archivedChildren.filter((child) =>
    child.fullName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleRestore = (id: string) => {
    restoreChildMutation.mutate(id);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Зареждане...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 sm:space-y-6 p-4 sm:p-6 md:p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2" data-testid="text-archived-children-title">
            <Archive className="h-7 w-7" />
            Стари клиенти
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Архивирани деца и техните родители
          </p>
        </div>
        <Badge variant="outline" className="text-base px-4 py-2">
          Общо: {archivedChildren.length}
        </Badge>
      </div>

      <Card className="border-card-border shadow-sm">
        <CardHeader className="border-b border-border/50 bg-card/50">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Търсене по име на дете..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-archived-children"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredChildren.length === 0 ? (
            <div className="text-center py-12">
              <Archive className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">Няма архивирани деца</p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Име на дете</TableHead>
                      <TableHead>Възраст</TableHead>
                      <TableHead>Номер Договор</TableHead>
                      <TableHead>Родител</TableHead>
                      <TableHead>Телефон</TableHead>
                      <TableHead>Имейл</TableHead>
                      <TableHead>Курсове</TableHead>
                      <TableHead className="text-right">Действия</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredChildren.map((child) => {
                      const parent = getParentInfo(child.parentId);
                      const courses = getChildEnrollments(child.id);
                      const age = calculateAge(child.birthDate);
                      
                      return (
                        <TableRow key={child.id} data-testid={`row-archived-child-${child.id}`}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              {child.fullName}
                              {child.isTwin && (
                                <Badge variant="secondary" className="text-xs">
                                  Близнак
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{age ? `${age} г.` : "-"}</TableCell>
                          <TableCell data-testid={`text-contract-number-${child.id}`}>
                            {child.contractNumber || "-"}
                          </TableCell>
                          <TableCell>{parent?.name || "Неизвестен"}</TableCell>
                          <TableCell className="font-mono text-sm">{parent?.phone || "-"}</TableCell>
                          <TableCell className="text-sm">{parent?.email || "-"}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {courses.length > 0 ? (
                                courses.map((course, idx) => (
                                  <Badge key={idx} variant="outline" className="text-xs">
                                    {course}
                                  </Badge>
                                ))
                              ) : (
                                <span className="text-muted-foreground text-sm">-</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRestore(child.id)}
                              data-testid={`button-restore-child-${child.id}`}
                              disabled={restoreChildMutation.isPending}
                            >
                              <RotateCcw className="h-4 w-4 mr-2" />
                              Възстанови
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden divide-y">
                {filteredChildren.map((child) => {
                  const parent = getParentInfo(child.parentId);
                  const courses = getChildEnrollments(child.id);
                  const age = calculateAge(child.birthDate);

                  return (
                    <div
                      key={child.id}
                      className="p-4 space-y-3"
                      data-testid={`card-archived-child-${child.id}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-base flex items-center gap-2 flex-wrap">
                            {child.fullName}
                            {child.isTwin && (
                              <Badge variant="secondary" className="text-xs">
                                Близнак
                              </Badge>
                            )}
                          </h3>
                          {age && (
                            <p className="text-sm text-muted-foreground mt-1">{age} години</p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="text-muted-foreground">Номер договор: </span>
                          <span className="font-medium" data-testid={`text-contract-number-${child.id}`}>
                            {child.contractNumber || "-"}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Родител: </span>
                          <span className="font-medium">{parent?.name || "Неизвестен"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Телефон: </span>
                          <span className="font-mono">{parent?.phone || "-"}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Имейл: </span>
                          <span>{parent?.email || "-"}</span>
                        </div>
                        {courses.length > 0 && (
                          <div>
                            <span className="text-muted-foreground">Курсове: </span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {courses.map((course, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs">
                                  {course}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full"
                        onClick={() => handleRestore(child.id)}
                        data-testid={`button-restore-child-${child.id}`}
                        disabled={restoreChildMutation.isPending}
                      >
                        <RotateCcw className="h-4 w-4 mr-2" />
                        Възстанови дете
                      </Button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
