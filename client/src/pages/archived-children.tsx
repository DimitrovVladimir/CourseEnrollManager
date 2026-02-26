import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, RotateCcw, Archive } from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/date-utils";

export default function ArchivedChildren() {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState("");

  const { data: archivedChildren = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/children/archived"],
  });
  const { data: parentsData = [] } = useQuery<any[]>({ queryKey: ["/api/parents"] });
  const { data: enrollmentsData = [] } = useQuery<any[]>({ queryKey: ["/api/enrollments"] });
  const { data: coursesData = [] } = useQuery<any[]>({ queryKey: ["/api/courses"] });

  const restoreChildMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("PATCH", `/api/children/${id}`, { archived: false });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/children/archived"] });
      queryClient.invalidateQueries({ queryKey: ["/api/children"] });
      toast({ title: t("success.generic"), description: t("archived.restored") });
    },
    onError: (error: any) => {
      toast({ variant: "destructive", title: t("error.generic"), description: error.message || t("archived.errorRestoring") });
    },
  });

  const calculateAge = (birthDate: string) => {
    if (!birthDate) return "";
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  const getParentInfo = (parentId: string) => parentsData.find(p => p.id === parentId) || null;

  const getChildEnrollments = (childId: string) => {
    return enrollmentsData
      .filter(e => e.childId === childId)
      .map(enrollment => {
        const course = coursesData.find(c => c.id === enrollment.courseId);
        return course?.name || t("label.unknownCourse");
      });
  };

  const filteredChildren = archivedChildren.filter((child) =>
    child.fullName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">{t("loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 sm:space-y-6 p-4 sm:p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2" data-testid="text-archived-children-title">
            <Archive className="h-7 w-7" />
            {t("archived.title")}
          </h1>
        </div>
        <Badge variant="outline" className="text-base px-4 py-2">
          {t("label.total")}: {archivedChildren.length}
        </Badge>
      </div>

      <Card className="border-card-border shadow-sm">
        <CardHeader className="border-b border-border/50 bg-card/50">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t("action.search")}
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
              <p className="text-muted-foreground">{t("archived.noChildren")}</p>
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("label.fullName")}</TableHead>
                      <TableHead>{t("label.age")}</TableHead>
                      <TableHead>{t("label.contractNumber")}</TableHead>
                      <TableHead>{t("label.parent")}</TableHead>
                      <TableHead>{t("label.phone")}</TableHead>
                      <TableHead>{t("label.email")}</TableHead>
                      <TableHead>{t("nav.courses")}</TableHead>
                      <TableHead className="text-right">{t("dashboard.actions")}</TableHead>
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
                              {child.isTwin && <Badge variant="secondary" className="text-xs">{t("label.twin")}</Badge>}
                            </div>
                          </TableCell>
                          <TableCell>{age ? `${age} ${t("label.years")}` : "-"}</TableCell>
                          <TableCell data-testid={`text-contract-number-${child.id}`}>{child.contractNumber || "-"}</TableCell>
                          <TableCell>{parent?.name || t("label.unknown")}</TableCell>
                          <TableCell className="font-mono text-sm">{parent?.phone || "-"}</TableCell>
                          <TableCell className="text-sm">{parent?.email || "-"}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {courses.length > 0
                                ? courses.map((course, idx) => <Badge key={idx} variant="outline" className="text-xs">{course}</Badge>)
                                : <span className="text-muted-foreground text-sm">-</span>}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" onClick={() => restoreChildMutation.mutate(child.id)}
                              data-testid={`button-restore-child-${child.id}`} disabled={restoreChildMutation.isPending}>
                              <RotateCcw className="h-4 w-4 mr-2" />{t("archived.restore")}
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className="md:hidden divide-y">
                {filteredChildren.map((child) => {
                  const parent = getParentInfo(child.parentId);
                  const courses = getChildEnrollments(child.id);
                  const age = calculateAge(child.birthDate);
                  return (
                    <div key={child.id} className="p-4 space-y-3" data-testid={`card-archived-child-${child.id}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-base flex items-center gap-2 flex-wrap">
                            {child.fullName}
                            {child.isTwin && <Badge variant="secondary" className="text-xs">{t("label.twin")}</Badge>}
                          </h3>
                          {age && <p className="text-sm text-muted-foreground mt-1">{age} {t("label.years")}</p>}
                        </div>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div><span className="text-muted-foreground">{t("label.contractNumber")}: </span><span className="font-medium" data-testid={`text-contract-number-${child.id}`}>{child.contractNumber || "-"}</span></div>
                        <div><span className="text-muted-foreground">{t("label.parent")}: </span><span className="font-medium">{parent?.name || t("label.unknown")}</span></div>
                        <div><span className="text-muted-foreground">{t("label.phone")}: </span><span className="font-mono">{parent?.phone || "-"}</span></div>
                        <div><span className="text-muted-foreground">{t("label.email")}: </span><span>{parent?.email || "-"}</span></div>
                        {courses.length > 0 && (
                          <div>
                            <span className="text-muted-foreground">{t("nav.courses")}: </span>
                            <div className="flex flex-wrap gap-1 mt-1">{courses.map((course, idx) => <Badge key={idx} variant="outline" className="text-xs">{course}</Badge>)}</div>
                          </div>
                        )}
                      </div>
                      <Button variant="ghost" size="sm" className="w-full" onClick={() => restoreChildMutation.mutate(child.id)}
                        data-testid={`button-restore-child-${child.id}`} disabled={restoreChildMutation.isPending}>
                        <RotateCcw className="h-4 w-4 mr-2" />{t("archived.restore")}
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
