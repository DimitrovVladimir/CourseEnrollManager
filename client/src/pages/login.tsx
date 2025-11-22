import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import logoImage from "@assets/ChatGPT Image 22.11.2025 г., 15_18_16_1763817513902.png";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const loginSchema = z.object({
  username: z.string().min(1, "Потребителското име е задължително"),
  password: z.string().min(1, "Паролата е задължителна"),
});

type LoginFormData = z.infer<typeof loginSchema>;

interface LoginProps {
  onLoginSuccess: (user: { id: string; username: string; role: string }) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  // Check if database needs initialization
  const { data: needsInitData, refetch: refetchNeedsInit } = useQuery<{ needsInit: boolean }>({
    queryKey: ['/api/auth/needs-init'],
  });

  // Initialize database mutation
  const initMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/init", {});
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Успешна инициализация",
        description: "Admin потребителят е създаден. Влезте с потребител 'admin' и парола '@b@kus123'",
      });
      refetchNeedsInit();
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Грешка при инициализация",
        variant: "destructive",
      });
    },
  });

  // One-click production setup mutation
  const setupMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/setup-production", {});
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Успешен Setup",
        description: data.message || "Production setup завърши успешно!",
      });
      // Reload page after 2 seconds to show login form
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Грешка при production setup",
        variant: "destructive",
      });
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginFormData) => {
      const response = await apiRequest("POST", "/api/auth/login", data);
      const user = await response.json();
      return user;
    },
    onSuccess: (user) => {
      toast({
        title: "Успешен вход",
        description: `Добре дошли, ${user.username}!`,
      });
      onLoginSuccess(user);
    },
    onError: (error: any) => {
      toast({
        title: "Грешка",
        description: error.message || "Грешно потребителско име или парола",
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      await loginMutation.mutateAsync(data);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-violet-50 via-purple-50 to-pink-50 dark:from-gray-950 dark:via-purple-950/20 dark:to-gray-950 p-4">
      <Card className="w-full max-w-md border-card-border shadow-xl">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-24 h-24 rounded-full overflow-hidden shadow-lg">
              <img src={logoImage} alt="SmartyKids Logo" className="w-full h-full object-cover" />
            </div>
          </div>
          <div>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
              SmartyKids Nessebar
            </CardTitle>
            <CardDescription className="mt-2">
              Моля, влезте в системата
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {needsInitData?.needsInit && (
            <Alert data-testid="alert-needs-init">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Системата изисква инициализация</AlertTitle>
              <AlertDescription className="space-y-3">
                <p className="text-sm">
                  Базата данни е празна. Натиснете бутона по-долу за да създадете admin потребител.
                </p>
                <Button
                  onClick={() => initMutation.mutate()}
                  disabled={initMutation.isPending}
                  className="w-full"
                  data-testid="button-init-database"
                >
                  {initMutation.isPending ? "Създаване..." : "Създай Admin потребител"}
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {!needsInitData?.needsInit && (
            <div className="space-y-4">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Потребителско име</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="Въведете потребителско име"
                            disabled={isLoading}
                            data-testid="input-username"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Парола</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="password"
                            placeholder="Въведете парола"
                            disabled={isLoading}
                            data-testid="input-password"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading}
                    data-testid="button-login"
                  >
                    {isLoading ? "Влизане..." : "Вход"}
                  </Button>
                </form>
              </Form>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    Първи път в production?
                  </span>
                </div>
              </div>

              <Button
                onClick={() => setupMutation.mutate()}
                disabled={setupMutation.isPending}
                variant="outline"
                className="w-full"
                data-testid="button-setup-production"
              >
                {setupMutation.isPending ? "Setup в прогрес..." : "🚀 Production Setup (Един клик)"}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                Създава admin потребител и импортира всички данни автоматично
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
