import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

export default function Parents() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    personalDataConsent: false,
    photographyConsent: false,
  });

  // TODO: remove mock functionality
  const parents = [
    {
      id: "1",
      name: "Иван Петров",
      phone: "+359 888 123 456",
      email: "ivan.petrov@example.com",
      childrenCount: 2,
      personalDataConsent: true,
      photographyConsent: true,
    },
    {
      id: "2",
      name: "Мария Георгиева",
      phone: "+359 887 654 321",
      email: "maria.g@example.com",
      childrenCount: 1,
      personalDataConsent: true,
      photographyConsent: false,
    },
  ];

  const filteredParents = parents.filter((parent) =>
    parent.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Parent form submitted:", formData);
    setIsDialogOpen(false);
    setFormData({
      name: "",
      phone: "",
      email: "",
      personalDataConsent: false,
      photographyConsent: false,
    });
  };

  return (
    <div className="flex-1 space-y-6 p-8 bg-gradient-to-br from-background to-accent/5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-parents-title">Родители</h1>
          <p className="text-muted-foreground">
            Управление на родители и техните данни
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add-parent">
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
              {filteredParents.map((parent) => (
                <TableRow key={parent.id} data-testid={`row-parent-${parent.id}`}>
                  <TableCell className="font-medium">{parent.name}</TableCell>
                  <TableCell>{parent.phone}</TableCell>
                  <TableCell>{parent.email}</TableCell>
                  <TableCell>{parent.childrenCount}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Badge variant={parent.personalDataConsent ? "default" : "secondary"}>
                        {parent.personalDataConsent ? "GDPR ✓" : "GDPR ✗"}
                      </Badge>
                      <Badge variant={parent.photographyConsent ? "default" : "secondary"}>
                        {parent.photographyConsent ? "Фото ✓" : "Фото ✗"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        data-testid={`button-edit-parent-${parent.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        data-testid={`button-delete-parent-${parent.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добави Родител</DialogTitle>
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
                onClick={() => setIsDialogOpen(false)}
                data-testid="button-cancel-parent"
              >
                Отказ
              </Button>
              <Button type="submit" data-testid="button-save-parent">
                Запази
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
