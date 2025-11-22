import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2, AlertCircle, Loader2, Upload } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function ImportData() {
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const importMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/import-production-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Грешка при импортиране');
      }
      return response.json();
    },
    onSuccess: () => {
      setStatus('success');
      setMessage('✅ Всички данни са успешно импортирани в Production базата данни!');
    },
    onError: (error: any) => {
      setStatus('error');
      setMessage(error.message || 'Грешка при импортиране на данните');
    },
  });

  return (
    <div className="container max-w-4xl mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-6 w-6" />
            Импорт на данни в Production
          </CardTitle>
          <CardDescription>
            Импортирайте всички данни от Development в Production база данни с едно кликане
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Внимание:</strong> Това ще импортира всички данни (деца, родители, учители, курсове, плащания, графици и т.н.) в Production базата данни.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <h3 className="font-semibold">Какво ще се импортира:</h3>
            <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
              <li>Родители</li>
              <li>Деца</li>
              <li>Учители</li>
              <li>Курсове</li>
              <li>Записвания</li>
              <li>Плащания</li>
              <li>График на часовете</li>
              <li>Задачи</li>
              <li>Потребителски акаунти</li>
              <li>Всички други данни</li>
            </ul>
          </div>

          <Button
            onClick={() => importMutation.mutate()}
            disabled={importMutation.isPending || status === 'success'}
            size="lg"
            className="w-full"
            data-testid="button-import-data"
          >
            {importMutation.isPending ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                Импортиране...
              </>
            ) : status === 'success' ? (
              <>
                <CheckCircle2 className="h-5 w-5 mr-2" />
                Импортирано успешно
              </>
            ) : (
              <>
                <Upload className="h-5 w-5 mr-2" />
                Импортирай данни в Production
              </>
            )}
          </Button>

          {message && (
            <Alert variant={status === 'error' ? 'destructive' : 'default'}>
              {status === 'success' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
