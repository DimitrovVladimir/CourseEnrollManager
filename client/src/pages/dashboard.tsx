import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Users, GraduationCap, BookOpen, CreditCard, Calendar, TrendingUp, Pencil, UserPlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Parent, Child, Teacher, Course, Enrollment, Payment } from "@shared/schema";

export default function Dashboard() {
  const { toast } = useToast();
  const [showParentsWithoutChildren, setShowParentsWithoutChildren] = useState(false);
  const [editingParent, setEditingParent] = useState<Parent | null>(null);
  const [editFormData, setEditFormData] = useState({ name: "", phone: "", email: "" });
  const [addingChildToParent, setAddingChildToParent] = useState<Parent | null>(null);
  const [childFormData, setChildFormData] = useState({ fullName: "", birthDate: "", isTwin: false, contractNumber: "" });
  const [showChildrenWithoutParent, setShowChildrenWithoutParent] = useState(false);
  const [linkingChildToParent, setLinkingChildToParent] = useState<Child | null>(null);
  const [selectedParentId, setSelectedParentId] = useState("");
  
  const { data: parentsData = [], isLoading: parentsLoading } = useQuery<Parent[]>({
    queryKey: ["/api/parents"],
  });

  const { data: childrenData = [], isLoading: childrenLoading } = useQuery<Child[]>({
    queryKey: ["/api/children"],
  });

  const { data: teachersData = [], isLoading: teachersLoading } = useQuery<Teacher[]>({
    queryKey: ["/api/teachers"],
  });

  const { data: coursesData = [], isLoading: coursesLoading } = useQuery<Course[]>({
    queryKey: ["/api/courses"],
  });

  const { data: enrollmentsData = [], isLoading: enrollmentsLoading } = useQuery<Enrollment[]>({
    queryKey: ["/api/enrollments"],
  });

  const { data: paymentsData = [], isLoading: paymentsLoading } = useQuery<Payment[]>({
    queryKey: ["/api/payments"],
  });

  const isLoading = parentsLoading || childrenLoading || teachersLoading || 
                     coursesLoading || enrollmentsLoading || paymentsLoading;

  const activeEnrollments = enrollmentsData.filter(e => e.status === 'active').length;
  
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  
  const paymentsThisMonth = paymentsData.filter(p => 
    p.month === currentMonth && p.year === currentYear
  );

  const totalRevenueThisMonth = paymentsThisMonth.reduce((sum, p) => 
    sum + parseFloat(p.amountBGN as string), 0
  );

  // Find parents without children
  const parentIdsWithChildren = new Set(childrenData.map(c => c.parentId).filter(Boolean));
  const parentsWithoutChildren = parentsData.filter(p => !parentIdsWithChildren.has(p.id));

  // Find children without valid parent
  const parentIds = new Set(parentsData.map(p => p.id));
  const childrenWithoutParent = childrenData.filter(c => !c.parentId || !parentIds.has(c.parentId));

  const updateParentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: { name: string; phone?: string; email?: string } }) => {
      const res = await apiRequest("PATCH", `/api/parents/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      toast({
        title: "Успех",
        description: "Данните на родителя са обновени",
      });
      setEditingParent(null);
    },
    onError: () => {
      toast({
        title: "Грешка",
        description: "Възникна грешка при обновяване",
        variant: "destructive",
      });
    },
  });

  const handleEditParent = (parent: Parent) => {
    setEditingParent(parent);
    setEditFormData({
      name: parent.name,
      phone: parent.phone || "",
      email: parent.email || "",
    });
  };

  const handleSaveParent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingParent) return;
    updateParentMutation.mutate({
      id: editingParent.id,
      data: {
        name: editFormData.name,
        phone: editFormData.phone || undefined,
        email: editFormData.email || undefined,
      },
    });
  };

  const createChildMutation = useMutation({
    mutationFn: async (data: { parentId: string; fullName: string; birthDate: string; isTwin: boolean; contractNumber?: string }) => {
      const res = await apiRequest("POST", "/api/children", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/children"] });
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      toast({
        title: "Успех",
        description: "Детето беше добавено успешно",
      });
      setAddingChildToParent(null);
      setChildFormData({ fullName: "", birthDate: "", isTwin: false, contractNumber: "" });
    },
    onError: () => {
      toast({
        title: "Грешка",
        description: "Възникна грешка при добавяне на дете",
        variant: "destructive",
      });
    },
  });

  const handleAddChild = (parent: Parent) => {
    setAddingChildToParent(parent);
    setChildFormData({ fullName: "", birthDate: "", isTwin: false, contractNumber: "" });
  };

  const handleSaveChild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingChildToParent) return;
    createChildMutation.mutate({
      parentId: addingChildToParent.id,
      fullName: childFormData.fullName,
      birthDate: childFormData.birthDate,
      isTwin: childFormData.isTwin,
      contractNumber: childFormData.contractNumber || undefined,
    });
  };

  const linkChildToParentMutation = useMutation({
    mutationFn: async ({ childId, parentId }: { childId: string; parentId: string }) => {
      const res = await apiRequest("PATCH", `/api/children/${childId}`, { parentId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/children"] });
      toast({
        title: "Успех",
        description: "Детето беше свързано с родителя",
      });
      setLinkingChildToParent(null);
      setSelectedParentId("");
    },
    onError: () => {
      toast({
        title: "Грешка",
        description: "Възникна грешка при свързване",
        variant: "destructive",
      });
    },
  });

  const handleLinkChild = (child: Child) => {
    setLinkingChildToParent(child);
    setSelectedParentId("");
  };

  const handleSaveLinkChild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkingChildToParent || !selectedParentId) return;
    linkChildToParentMutation.mutate({
      childId: linkingChildToParent.id,
      parentId: selectedParentId,
    });
  };

  const sortedPayments = [...paymentsData].sort((a, b) => {
    const dateA = new Date(a.createdAt);
    const dateB = new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  const stats = [
    {
      title: "Родители",
      value: parentsData.length,
      icon: Users,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
    },
    {
      title: "Деца",
      value: childrenData.length,
      icon: GraduationCap,
      color: "text-green-500",
      bgColor: "bg-green-500/10",
    },
    {
      title: "Преподаватели",
      value: teachersData.length,
      icon: BookOpen,
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
    },
    {
      title: "Курсове",
      value: coursesData.length,
      icon: Calendar,
      color: "text-orange-500",
      bgColor: "bg-orange-500/10",
    },
    {
      title: "Активни записвания",
      value: activeEnrollments,
      icon: TrendingUp,
      color: "text-cyan-500",
      bgColor: "bg-cyan-500/10",
    },
    {
      title: "Приходи този месец",
      value: `${totalRevenueThisMonth.toFixed(2)} лв`,
      icon: CreditCard,
      color: "text-emerald-500",
      bgColor: "bg-emerald-500/10",
    },
  ];

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 md:p-8">
        <div className="animate-pulse space-y-4 sm:space-y-6">
          <div className="h-10 bg-muted rounded w-1/2 sm:w-1/4"></div>
          <div className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-32 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold" data-testid="text-dashboard-title">Табло</h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Общ преглед на системата</p>
      </div>

      <div className="grid gap-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat, index) => (
          <Card key={index} className="hover-elevate" data-testid={`card-stat-${index}`}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className={`p-1.5 sm:p-2 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold" data-testid={`text-stat-value-${index}`}>
                {stat.value}
              </div>
              {stat.title === "Родители" && parentsWithoutChildren.length > 0 && (
                <div className="mt-2 text-xs text-muted-foreground">
                  Без деца:{" "}
                  <button
                    onClick={() => setShowParentsWithoutChildren(true)}
                    className="text-primary hover:underline font-semibold cursor-pointer"
                    data-testid="button-parents-without-children"
                  >
                    {parentsWithoutChildren.length}
                  </button>
                </div>
              )}
              {stat.title === "Деца" && childrenWithoutParent.length > 0 && (
                <div className="mt-2 text-xs text-muted-foreground">
                  Без родител:{" "}
                  <button
                    onClick={() => setShowChildrenWithoutParent(true)}
                    className="text-primary hover:underline font-semibold cursor-pointer"
                    data-testid="button-children-without-parent"
                  >
                    {childrenWithoutParent.length}
                  </button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Последни плащания</CardTitle>
          </CardHeader>
          <CardContent>
            {paymentsData.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-6 sm:py-8">
                Няма налични плащания
              </p>
            ) : (
              <div className="space-y-2 sm:space-y-3">
                {sortedPayments.slice(0, 5).map((payment, index) => {
                  const child = childrenData.find(c => c.id === payment.childId);
                  return (
                    <div 
                      key={payment.id} 
                      className="flex items-center justify-between p-2.5 sm:p-3 rounded-lg hover-elevate"
                      data-testid={`payment-${index}`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-xs sm:text-sm truncate">{child?.fullName || 'Неизвестно дете'}</div>
                        <div className="text-xs text-muted-foreground">
                          {payment.month}/{payment.year}
                        </div>
                      </div>
                      <Badge variant="secondary" className="ml-2 text-xs whitespace-nowrap">
                        {parseFloat(payment.amountBGN as string).toFixed(2)} лв
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Активни курсове</CardTitle>
          </CardHeader>
          <CardContent>
            {coursesData.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-6 sm:py-8">
                Няма налични курсове
              </p>
            ) : (
              <div className="space-y-2 sm:space-y-3">
                {coursesData.slice(0, 5).map((course, index) => {
                  const courseEnrollments = enrollmentsData.filter(
                    e => e.courseId === course.id && e.status === 'active'
                  ).length;
                  return (
                    <div 
                      key={course.id} 
                      className="flex items-center justify-between p-2.5 sm:p-3 rounded-lg hover-elevate"
                      data-testid={`course-${index}`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-xs sm:text-sm truncate">{course.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {parseFloat(course.monthlyFee as string).toFixed(2)} лв/месец
                        </div>
                      </div>
                      <Badge variant="secondary" className="ml-2 text-xs whitespace-nowrap">
                        {courseEnrollments} деца
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={showParentsWithoutChildren} onOpenChange={setShowParentsWithoutChildren}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Родители без деца ({parentsWithoutChildren.length})</DialogTitle>
          </DialogHeader>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Име</TableHead>
                  <TableHead>Телефон</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="w-16"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {parentsWithoutChildren.map((parent) => (
                  <TableRow key={parent.id} data-testid={`row-parent-without-child-${parent.id}`}>
                    <TableCell className="font-medium">{parent.name}</TableCell>
                    <TableCell>{parent.phone || "-"}</TableCell>
                    <TableCell>{parent.email || "-"}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditParent(parent)}
                          title="Редактирай"
                          data-testid={`button-edit-parent-${parent.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleAddChild(parent)}
                          title="Добави дете"
                          data-testid={`button-add-child-${parent.id}`}
                        >
                          <UserPlus className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {parentsWithoutChildren.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      Няма родители без деца
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingParent} onOpenChange={(open) => !open && setEditingParent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Редактирай родител</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveParent}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-name">Име*</Label>
                <Input
                  id="edit-name"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  required
                  data-testid="input-edit-parent-name"
                />
              </div>
              <div>
                <Label htmlFor="edit-phone">Телефон</Label>
                <Input
                  id="edit-phone"
                  value={editFormData.phone}
                  onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                  data-testid="input-edit-parent-phone"
                />
              </div>
              <div>
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                  data-testid="input-edit-parent-email"
                />
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingParent(null)}
                data-testid="button-cancel-edit-parent"
              >
                Отказ
              </Button>
              <Button
                type="submit"
                disabled={updateParentMutation.isPending}
                data-testid="button-save-parent"
              >
                Запази
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!addingChildToParent} onOpenChange={(open) => !open && setAddingChildToParent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добави дете към {addingChildToParent?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveChild}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="child-name">Име на детето*</Label>
                <Input
                  id="child-name"
                  value={childFormData.fullName}
                  onChange={(e) => setChildFormData({ ...childFormData, fullName: e.target.value })}
                  required
                  data-testid="input-child-name"
                />
              </div>
              <div>
                <Label htmlFor="child-birthdate">Дата на раждане*</Label>
                <Input
                  id="child-birthdate"
                  type="date"
                  value={childFormData.birthDate}
                  onChange={(e) => setChildFormData({ ...childFormData, birthDate: e.target.value })}
                  required
                  data-testid="input-child-birthdate"
                />
              </div>
              <div>
                <Label htmlFor="child-contract">Номер на договор</Label>
                <Input
                  id="child-contract"
                  value={childFormData.contractNumber}
                  onChange={(e) => setChildFormData({ ...childFormData, contractNumber: e.target.value })}
                  data-testid="input-child-contract"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="child-twin"
                  type="checkbox"
                  checked={childFormData.isTwin}
                  onChange={(e) => setChildFormData({ ...childFormData, isTwin: e.target.checked })}
                  className="h-4 w-4"
                  data-testid="input-child-twin"
                />
                <Label htmlFor="child-twin" className="cursor-pointer">Близнак</Label>
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddingChildToParent(null)}
                data-testid="button-cancel-add-child"
              >
                Отказ
              </Button>
              <Button
                type="submit"
                disabled={createChildMutation.isPending}
                data-testid="button-save-child"
              >
                Добави
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showChildrenWithoutParent} onOpenChange={setShowChildrenWithoutParent}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Деца без родител ({childrenWithoutParent.length})</DialogTitle>
          </DialogHeader>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Име</TableHead>
                  <TableHead>Дата на раждане</TableHead>
                  <TableHead>Договор</TableHead>
                  <TableHead className="w-16"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {childrenWithoutParent.map((child) => (
                  <TableRow key={child.id} data-testid={`row-child-without-parent-${child.id}`}>
                    <TableCell className="font-medium">{child.fullName}</TableCell>
                    <TableCell>
                      {new Date(child.birthDate).toLocaleDateString("bg-BG")}
                    </TableCell>
                    <TableCell>{child.contractNumber || "-"}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleLinkChild(child)}
                        title="Свържи с родител"
                        data-testid={`button-link-child-${child.id}`}
                      >
                        <UserPlus className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {childrenWithoutParent.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      Няма деца без родител
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!linkingChildToParent} onOpenChange={(open) => !open && setLinkingChildToParent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Свържи {linkingChildToParent?.fullName} с родител</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveLinkChild}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="select-parent">Изберете родител*</Label>
                <select
                  id="select-parent"
                  value={selectedParentId}
                  onChange={(e) => setSelectedParentId(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                  required
                  data-testid="select-parent-for-child"
                >
                  <option value="">-- Изберете родител --</option>
                  {parentsData.map((parent) => (
                    <option key={parent.id} value={parent.id}>
                      {parent.name} ({parent.phone})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLinkingChildToParent(null)}
                data-testid="button-cancel-link-child"
              >
                Отказ
              </Button>
              <Button
                type="submit"
                disabled={linkChildToParentMutation.isPending || !selectedParentId}
                data-testid="button-save-link-child"
              >
                Свържи
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
