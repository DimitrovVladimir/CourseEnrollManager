import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useLanguage } from "@/lib/i18n";
import logoImage from "@assets/ChatGPT Image 22.11.2025 г., 15_18_16_1763817513902.png";

interface LoginProps {
  onLoginSuccess: (user: { id: string; username: string; role: string }) => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
  const { toast } = useToast();
  const { t, language, setLanguage } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);

  const loginSchema = z.object({
    username: z.string().min(1, t("login.username.required")),
    password: z.string().min(1, t("login.password.required")),
  });

  type LoginFormData = z.infer<typeof loginSchema>;

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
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
        title: t("login.success"),
        description: `${t("login.welcome")}, ${user.username}!`,
      });
      onLoginSuccess(user);
    },
    onError: (error: any) => {
      toast({
        title: t("login.error"),
        description: error.message || t("login.wrong.credentials"),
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
      <div className="w-full max-w-md space-y-4">
        {/* Language toggle */}
        <div className="flex justify-center gap-2">
          <Button
            type="button"
            variant={language === "bg" ? "default" : "outline"}
            size="sm"
            onClick={() => setLanguage("bg")}
            data-testid="button-lang-bg"
            className="min-w-[56px]"
          >
            {t("lang.bg")}
          </Button>
          <Button
            type="button"
            variant={language === "en" ? "default" : "outline"}
            size="sm"
            onClick={() => setLanguage("en")}
            data-testid="button-lang-en"
            className="min-w-[56px]"
          >
            {t("lang.en")}
          </Button>
        </div>

        <Card className="w-full border-card-border shadow-xl">
          <CardHeader className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="w-24 h-24 rounded-full overflow-hidden shadow-lg">
                <img src={logoImage} alt="SmartyKids Logo" className="w-full h-full object-cover" />
              </div>
            </div>
            <div>
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
                {t("login.title")}
              </CardTitle>
              <CardDescription className="mt-2">
                {t("login.subtitle")}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("login.username")}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder={t("login.username.placeholder")}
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
                      <FormLabel>{t("login.password")}</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="password"
                          placeholder={t("login.password.placeholder")}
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
                  {isLoading ? t("login.submitting") : t("login.submit")}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
