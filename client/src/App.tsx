import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/user-menu";
import { LanguageProvider, useLanguage } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Dashboard from "@/pages/dashboard";
import Timetable from "@/pages/timetable";
import Children from "@/pages/children";
import ArchivedChildren from "@/pages/archived-children";
import MyChildren from "@/pages/my-children";
import Teachers from "@/pages/teachers";
import Courses from "@/pages/courses";
import Payments from "@/pages/payments";
import Reports from "@/pages/reports";
import Statistics from "@/pages/statistics";
import Users from "@/pages/users";
import Schedule from "@/pages/schedule";
import Tasks from "@/pages/tasks";
import Certificates from "@/pages/certificates";
import DeletionRequests from "@/pages/deletion-requests";
import CompletionRequests from "@/pages/completion-requests";
import Info from "@/pages/info";
import Feedback from "@/pages/feedback";
import Templates from "@/pages/templates";
import ImportData from "@/pages/import-data";
import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import { useEffect } from "react";

function Router() {
  const { data: user } = useQuery<{ role: string }>({ queryKey: ["/api/auth/me"] });
  const [location, setLocation] = useLocation();

  // Pages that teachers cannot access
  const teacherRestrictedPages = ["/reports", "/statistics", "/courses", "/teachers", "/users", "/templates", "/import-data", "/"];

  // Redirect teachers away from restricted pages using useEffect
  useEffect(() => {
    if (user?.role === "teacher" && teacherRestrictedPages.includes(location)) {
      setLocation("/tasks");
    }
  }, [user, location, setLocation]);

  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/timetable" component={Timetable} />
      <Route path="/children" component={Children} />
      <Route path="/archived-children" component={ArchivedChildren} />
      <Route path="/my-children" component={MyChildren} />
      <Route path="/info" component={Info} />
      <Route path="/teachers" component={Teachers} />
      <Route path="/courses" component={Courses} />
      <Route path="/schedule" component={Schedule} />
      <Route path="/tasks" component={Tasks} />
      <Route path="/payments" component={Payments} />
      <Route path="/feedback" component={Feedback} />
      <Route path="/certificates" component={Certificates} />
      <Route path="/deletion-requests" component={DeletionRequests} />
      <Route path="/completion-requests" component={CompletionRequests} />
      <Route path="/reports" component={Reports} />
      <Route path="/statistics" component={Statistics} />
      <Route path="/templates" component={Templates} />
      <Route path="/import-data" component={ImportData} />
      <Route path="/users" component={Users} />
      <Route component={NotFound} />
    </Switch>
  );
}

// Public app wrapper for anonymous-accessible routes
function PublicApp() {
  const { t } = useLanguage();
  const { data: user } = useQuery<{ role: string }>({ 
    queryKey: ["/api/auth/me"],
    retry: false,
  });
  const [, setLocation] = useLocation();

  const handleBackToMenu = () => {
    if (user?.role === "teacher") {
      setLocation("/tasks");
    } else if (user?.role === "admin") {
      setLocation("/");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between gap-2 px-6 py-4 border-b border-border/50 bg-card/30 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center gap-3">
          {user && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleBackToMenu}
              className="gap-2"
              data-testid="button-back-to-menu"
            >
              <ArrowLeft className="h-4 w-4" />
              {t("action.backToMenu")}
            </Button>
          )}
          <h1 className="text-xl font-semibold">{t("nav.timetable")}</h1>
        </div>
        <ThemeToggle />
      </header>
      <main>
        <Timetable />
      </main>
    </div>
  );
}

function AuthenticatedApp() {
  const { t } = useLanguage();
  const { data: user, isLoading, refetch } = useQuery({
    queryKey: ["/api/auth/me"],
    retry: false,
  });
  const [, setLocation] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">{t("loading")}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login onLoginSuccess={async () => {
      const { data: userData } = await refetch();
      if ((userData as any)?.role === "teacher") {
        setLocation("/tasks");
      } else {
        setLocation("/");
      }
    }} />;
  }

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between gap-2 px-6 py-4 border-b border-border/50 bg-card/30 backdrop-blur-sm sticky top-0 z-10">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-2">
              <UserMenu />
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 overflow-auto">
            <Router />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Switch>
            <Route path="/public-timetable" component={PublicApp} />
            <Route path="/*" component={AuthenticatedApp} />
          </Switch>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </LanguageProvider>
  );
}
