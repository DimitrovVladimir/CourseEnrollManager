import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useLanguage } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User as UserIcon, KeyRound, LogOut } from "lucide-react";

interface UserData {
  id: string;
  username: string;
  role: "admin" | "teacher";
}

export function UserMenu() {
  const { data: user } = useQuery<UserData>({ queryKey: ["/api/auth/me"] });
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout", {});
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/auth/me"], null);
      queryClient.clear();
      setLocation("/");
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (data: { currentPassword: string; newPassword: string }) => {
      return await apiRequest("PATCH", "/api/auth/password", data);
    },
    onSuccess: () => {
      toast({
        title: t("success.generic"),
        description: t("user.passwordChanged"),
      });
      setIsPasswordDialogOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: t("error.generic"),
        description: error.message || t("user.passwordChanged"),
      });
    },
  });

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({ variant: "destructive", title: t("error.generic"), description: t("user.fillAllFields") });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ variant: "destructive", title: t("error.generic"), description: t("user.passwordMismatch") });
      return;
    }
    if (newPassword.length < 6) {
      toast({ variant: "destructive", title: t("error.generic"), description: t("user.passwordTooShort") });
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  if (!user) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" data-testid="button-user-menu">
            <UserIcon className="h-5 w-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel data-testid="text-username">{user.username}</DropdownMenuLabel>
          <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
            {user.role === "admin" ? t("label.admin") : t("label.teacher")}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setIsPasswordDialogOpen(true)} data-testid="button-change-password">
            <KeyRound className="mr-2 h-4 w-4" />
            {t("user.changePassword")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => logoutMutation.mutate()} data-testid="button-logout">
            <LogOut className="mr-2 h-4 w-4" />
            {t("user.logout")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle data-testid="dialog-title-password">{t("user.changePasswordTitle")}</DialogTitle>
            <DialogDescription data-testid="dialog-description-password">
              {t("user.changePasswordDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="current-password">{t("user.currentPassword")}</Label>
              <Input id="current-password" type="password" value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)} data-testid="input-current-password" />
            </div>
            <div>
              <Label htmlFor="new-password">{t("user.newPassword")}</Label>
              <Input id="new-password" type="password" value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)} data-testid="input-new-password" />
            </div>
            <div>
              <Label htmlFor="confirm-password">{t("user.confirmPassword")}</Label>
              <Input id="confirm-password" type="password" value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)} data-testid="input-confirm-password" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setIsPasswordDialogOpen(false);
              setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
            }} data-testid="button-cancel-password">
              {t("action.cancel")}
            </Button>
            <Button onClick={handleChangePassword} disabled={changePasswordMutation.isPending} data-testid="button-save-password">
              {changePasswordMutation.isPending ? t("action.saving") : t("action.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
