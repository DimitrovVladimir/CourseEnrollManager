import { Users, GraduationCap, BookOpen, CreditCard, BarChart3, TrendingUp, Home, Shield, Calendar, CheckSquare, Plus, Award, AlertCircle, FileText, CheckCircle2, MessageSquare, FileSpreadsheet, Archive, Upload } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/lib/i18n";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export function AppSidebar() {
  const [location] = useLocation();
  const { data: user } = useQuery<{ role: string }>({
    queryKey: ["/api/auth/me"],
  });
  const { t } = useLanguage();

  const adminMenuItems = [
    { titleKey: "nav.dashboard", url: "/", icon: Home },
    { titleKey: "nav.timetable", url: "/timetable", icon: Calendar },
    { titleKey: "nav.tasks", url: "/tasks", icon: CheckSquare },
    { titleKey: "nav.children", url: "/children", icon: GraduationCap },
    { titleKey: "nav.archivedChildren", url: "/archived-children", icon: Archive },
    { titleKey: "nav.info", url: "/info", icon: FileText },
    { titleKey: "nav.enrollCourse", url: "/schedule", icon: Plus },
    { titleKey: "nav.teachers", url: "/teachers", icon: BookOpen },
    { titleKey: "nav.courses", url: "/courses", icon: BookOpen },
    { titleKey: "nav.payments", url: "/payments", icon: CreditCard },
    { titleKey: "nav.feedback", url: "/feedback", icon: MessageSquare },
    { titleKey: "nav.certificates", url: "/certificates", icon: Award },
    { titleKey: "nav.reports", url: "/reports", icon: BarChart3 },
    { titleKey: "nav.statistics", url: "/statistics", icon: TrendingUp },
  ];

  const teacherMenuItems = [
    { titleKey: "nav.tasks", url: "/tasks", icon: CheckSquare },
    { titleKey: "nav.myChildren", url: "/my-children", icon: Users },
    { titleKey: "nav.timetable", url: "/timetable", icon: Calendar },
    { titleKey: "nav.children", url: "/children", icon: GraduationCap },
    { titleKey: "nav.archivedChildren", url: "/archived-children", icon: Archive },
    { titleKey: "nav.info", url: "/info", icon: FileText },
    { titleKey: "nav.enrollCourse", url: "/schedule", icon: Plus },
    { titleKey: "nav.payments", url: "/payments", icon: CreditCard },
    { titleKey: "nav.feedback", url: "/feedback", icon: MessageSquare },
    { titleKey: "nav.certificates", url: "/certificates", icon: Award },
  ];

  const menuItems = user?.role === "admin" ? adminMenuItems : teacherMenuItems;

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t("nav.management")}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link href={item.url} data-testid={`link-${item.url === '/' ? 'dashboard' : item.url.slice(1)}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{t(item.titleKey)}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {user?.role === "admin" && (
          <SidebarGroup>
            <SidebarGroupLabel>{t("nav.administration")}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === "/deletion-requests"}>
                    <Link href="/deletion-requests" data-testid="link-deletion-requests">
                      <AlertCircle className="w-4 h-4" />
                      <span>{t("nav.deletionRequests")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === "/completion-requests"}>
                    <Link href="/completion-requests" data-testid="link-completion-requests">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t("nav.completionRequests")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === "/templates"}>
                    <Link href="/templates" data-testid="link-templates">
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>{t("nav.templates")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === "/import-data"}>
                    <Link href="/import-data" data-testid="link-import-data">
                      <Upload className="w-4 h-4" />
                      <span>{t("nav.importData")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === "/users"}>
                    <Link href="/users" data-testid="link-users">
                      <Shield className="w-4 h-4" />
                      <span>{t("nav.users")}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
