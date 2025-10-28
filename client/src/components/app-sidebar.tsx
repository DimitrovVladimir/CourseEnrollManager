import { Users, GraduationCap, BookOpen, CreditCard, BarChart3, Home } from "lucide-react";
import { Link, useLocation } from "wouter";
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

const menuItems = [
  {
    title: "Табло",
    url: "/",
    icon: Home,
  },
  {
    title: "Родители",
    url: "/parents",
    icon: Users,
  },
  {
    title: "Деца",
    url: "/children",
    icon: GraduationCap,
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
    title: "Справки",
    url: "/reports",
    icon: BarChart3,
  },
];

export function AppSidebar() {
  const [location] = useLocation();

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
                    <Link href={item.url} data-testid={`link-${item.url.slice(1) || 'dashboard'}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
