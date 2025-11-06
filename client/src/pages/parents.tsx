import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

export default function Parents() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [parentToDelete, setParentToDelete] = useState<any>(null);
  const [editingParent, setEditingParent] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    personalDataConsent: false,
    photographyConsent: false,
  });

  const { data: parentsData = [], isLoading: parentsLoading } = useQuery<any[]>({
    queryKey: ["/api/parents"],
  });

  const { data: childrenData = [] } = useQuery<any[]>({
    queryKey: ["/api/children"],
  });

  const parents = parentsData;
  const children = childrenData;

  const filteredParents = parents.filter((parent) =>
    parent.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getChildrenCount = (parentId: string) => {
    return children.filter(child => child.parentId === parentId).length;
  };

  const resetForm = () => {
    setFormData({
      name: "",
      phone: "",
      email: "",
      personalDataConsent: false,
      photographyConsent: false,
    });
  };

  const createParentMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return await apiRequest("POST", "/api/parents", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      toast({
        title: "Родителят е добавен успешно",
      });
      setIsDialogOpen(false);
      setEditingParent(null);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Грешка",
        description: error.message || "Не можа да се добави родителят",
      });
    },
  });

  const updateParentMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      return await apiRequest("PATCH", `/api/parents/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      toast({
        title: "Родителят е обновен успешно",
      });
      setIsDialogOpen(false);
      setEditingParent(null);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Грешка",
        description: error.message || "Не можа да се обнови родителят",
      });
    },
  });

  const deleteParentMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/parents/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/parents"] });
      queryClient.invalidateQueries({ queryKey: ["/api/children"] });
      toast({
        title: "Родителят е изтрит успешно",
      });
      setIsDeleteDialogOpen(false);
      setParentToDelete(null);
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Грешка",
        description: error.message || "Не можа да се изтрие родителят",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingParent) {
      updateParentMutation.mutate({ id: editingParent.id, data: formData });
    } else {
      createParentMutation.mutate(formData);
    }
  };

  const handleEdit = (parent: any) => {
    setEditingParent(parent);
    setFormData({
      name: parent.name,
      phone: parent.phone,
      email: parent.email,
      personalDataConsent: parent.personalDataConsent,
      photographyConsent: parent.photographyConsent,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (parent: any) => {
    setParentToDelete(parent);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (parentToDelete) {
      deleteParentMutation.mutate(parentToDelete.id);
    }
  };

  if (parentsLoading) {
    return <div className="p-6">Зареждане...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold" data-testid="text-parents-title">
            Родители
          </h1>
          <p className="text-muted-foreground mt-1">
            Управление на родители и техните данни
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingParent(null);
            resetForm();
            setIsDialogOpen(true);
          }}
          data-testid="button-add-parent"
        >
          <Plus className="h-4 w-4 mr-2" />
          Добави Родител
        </Button>
      </div>

      <Card className="border-card-border shadow-sm">
        <CardHeader className="border-b border-border/50 bg-card/50">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Търсене по име..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-parents"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Име</TableHead>
                <TableHead>Телефон</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Брой Деца</TableHead>
                <TableHead>Декларации</TableHead>
                <TableHead className="text-right">Действия</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredParents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Няма намерени родители
                  </TableCell>
                </TableRow>
              ) : (
                filteredParents.map((parent) => (
                  <TableRow key={parent.id} data-testid={`row-parent-${parent.id}`}>
                    <TableCell className="font-medium">{parent.name}</TableCell>
                    <TableCell>{parent.phone}</TableCell>
                    <TableCell>{parent.email}</TableCell>
                    <TableCell>{getChildrenCount(parent.id)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Badge variant={parent.personalDataConsent ? "default" : "secondary"} className="text-xs">
                          {parent.personalDataConsent ? "GDPR ✓" : "GDPR ✗"}
                        </Badge>
                        <Badge variant={parent.photographyConsent ? "default" : "secondary"} className="text-xs">
                          {parent.photographyConsent ? "Фото ✓" : "Фото ✗"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(parent)}
                          data-testid={`button-edit-parent-${parent.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(parent)}
                          data-testid={`button-delete-parent-${parent.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        setIsDialogOpen(open);
        if (!open) {
          setEditingParent(null);
          resetForm();
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingParent ? "Редактирай Родител" : "Добави Родител"}
            </DialogTitle>
            <DialogDescription>
              Въведете данните на родителя
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Име*</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  data-testid="input-parent-name"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="phone">Телефон*</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                    data-testid="input-parent-phone"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email*</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    data-testid="input-parent-email"
                  />
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="personalData"
                    checked={formData.personalDataConsent}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, personalDataConsent: checked as boolean })
                    }
                    data-testid="checkbox-personal-data"
                  />
                  <Label htmlFor="personalData" className="font-normal">
                    Декларация за обработка на лични данни
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="photography"
                    checked={formData.photographyConsent}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, photographyConsent: checked as boolean })
                    }
                    data-testid="checkbox-photography"
                  />
                  <Label htmlFor="photography" className="font-normal">
                    Декларация за правото на снимка
                  </Label>
                </div>
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsDialogOpen(false);
                  setEditingParent(null);
                  resetForm();
                }}
                data-testid="button-cancel-parent"
              >
                Отказ
              </Button>
              <Button
                type="submit"
                disabled={createParentMutation.isPending || updateParentMutation.isPending}
                data-testid="button-save-parent"
              >
                {createParentMutation.isPending || updateParentMutation.isPending
                  ? "Запазване..."
                  : "Запази"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Сигурни ли сте?</AlertDialogTitle>
            <AlertDialogDescription>
              Това действие не може да бъде отменено. Родителят "{parentToDelete?.name}" 
              и всички свързани деца ще бъдат изтрити завинаги.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Отказ</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleteParentMutation.isPending}
              data-testid="button-confirm-delete"
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteParentMutation.isPending ? "Изтриване..." : "Изтрий"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
