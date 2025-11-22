import { Users, GraduationCap, BookOpen, CreditCard, BarChart3, TrendingUp, Home, Shield, Calendar, CheckSquare, Plus, Award, AlertCircle, FileText, CheckCircle2, MessageSquare, FileSpreadsheet, Archive, Upload } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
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

const adminMenuItems = [
  {
    title: "Табло",
    url: "/",
    icon: Home,
  },
  {
    title: "График",
    url: "/timetable",
    icon: Calendar,
  },
  {
    title: "Задачи",
    url: "/tasks",
    icon: CheckSquare,
  },
  {
    title: "Деца",
    url: "/children",
    icon: GraduationCap,
  },
  {
    title: "Стари клиенти",
    url: "/archived-children",
    icon: Archive,
  },
  {
    title: "Инфо",
    url: "/info",
    icon: FileText,
  },
  {
    title: "Запиши курс",
    url: "/schedule",
    icon: Plus,
  },
  {
    title: "Преподаватели",
    url: "/teachers",
    icon: BookOpen,
  },
  {
    title: "Курсове",
    url: "/courses",
    icon: BookOpen,
  },
  {
    title: "Плащания",
    url: "/payments",
    icon: CreditCard,
  },
  {
    title: "Обратна връзка",
    url: "/feedback",
    icon: MessageSquare,
  },
  {
    title: "Сертификати",
    url: "/certificates",
    icon: Award,
  },
  {
    title: "Справки",
    url: "/reports",
    icon: BarChart3,
  },
  {
    title: "Статистика",
    url: "/statistics",
    icon: TrendingUp,
  },
];

const teacherMenuItems = [
  {
    title: "Задачи",
    url: "/tasks",
    icon: CheckSquare,
  },
  {
    title: "Мой деца",
    url: "/my-children",
    icon: Users,
  },
  {
    title: "График",
    url: "/timetable",
    icon: Calendar,
  },
  {
    title: "Деца",
    url: "/children",
    icon: GraduationCap,
  },
  {
    title: "Стари клиенти",
    url: "/archived-children",
    icon: Archive,
  },
  {
    title: "Инфо",
    url: "/info",
    icon: FileText,
  },
  {
    title: "Запиши курс",
    url: "/schedule",
    icon: Plus,
  },
  {
    title: "Плащания",
    url: "/payments",
    icon: CreditCard,
  },
  {
    title: "Обратна връзка",
    url: "/feedback",
    icon: MessageSquare,
  },
  {
    title: "Сертификати",
    url: "/certificates",
    icon: Award,
  },
];

export function AppSidebar() {
  const [location] = useLocation();
  const { data: user } = useQuery<{ role: string }>({
    queryKey: ["/api/auth/me"],
  });

  const menuItems = user?.role === "admin" ? adminMenuItems : teacherMenuItems;

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Управление</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link href={item.url} data-testid={`link-${item.url === '/' ? 'dashboard' : item.url.slice(1)}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        
        {user?.role === "admin" && (
          <SidebarGroup>
            <SidebarGroupLabel>Администрация</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === "/deletion-requests"}>
                    <Link href="/deletion-requests" data-testid="link-deletion-requests">
                      <AlertCircle className="w-4 h-4" />
                      <span>Заявки за изтриване</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === "/completion-requests"}>
                    <Link href="/completion-requests" data-testid="link-completion-requests">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Заявки за завършване</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === "/templates"}>
                    <Link href="/templates" data-testid="link-templates">
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>Excel Шаблони</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === "/import-data"}>
                    <Link href="/import-data" data-testid="link-import-data">
                      <Upload className="w-4 h-4" />
                      <span>Импорт данни</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton asChild isActive={location === "/users"}>
                    <Link href="/users" data-testid="link-users">
                      <Shield className="w-4 h-4" />
                      <span>Потребители</span>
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
