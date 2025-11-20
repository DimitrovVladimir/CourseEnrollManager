import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileSpreadsheet, AlertCircle, Users, Baby, GraduationCap, BookOpen, FileEdit, Calendar } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const templates = [
  {
    id: "parents",
    title: "Родители",
    description: "Шаблон за въвеждане на родители - име, телефон, email, съгласия",
    icon: Users,
  },
  {
    id: "children",
    title: "Деца",
    description: "Шаблон за въвеждане на деца - име, рождена дата, близнаци, номер на договор, родител",
    icon: Baby,
  },
  {
    id: "teachers",
    title: "Учители",
    description: "Шаблон за въвеждане на учители - име на учител",
    icon: GraduationCap,
  },
  {
    id: "courses",
    title: "Курсове",
    description: "Шаблон за въвеждане на курсове - име, месечна такса, префикс за сертификат",
    icon: BookOpen,
  },
  {
    id: "enrollments",
    title: "Записвания",
    description: "Шаблон за въвеждане на записвания - дете, курс, учител, статус, дати",
    icon: FileEdit,
  },
  {
    id: "schedules",
    title: "График",
    description: "Шаблон за въвеждане на график - дете, учител, курс, ден, час",
    icon: Calendar,
  },
];

export default function Templates() {
  const handleDownload = (templateId: string) => {
    // Create a link and trigger download
    const link = document.createElement("a");
    link.href = `/api/templates/${templateId}`;
    link.download = `shablon_${templateId}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold" data-testid="text-templates-title">
          Excel Шаблони
        </h1>
        <p className="text-muted-foreground mt-1">
          Свалете шаблони за организиране на данни преди въвеждане в системата
        </p>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Как да използвам шаблоните:</strong>
          <ol className="list-decimal list-inside mt-2 space-y-1">
            <li>Свалете нужните Excel шаблони от долните бутони</li>
            <li>Попълнете данните във Excel файловете</li>
            <li>Използвайте попълнените файлове като reference при ръчно въвеждане в системата</li>
            <li>Препоръчителен ред: Родители → Деца → Учители → Курсове → Записвания → График</li>
          </ol>
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((template) => (
          <Card key={template.id} data-testid={`card-template-${template.id}`}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <template.icon className="h-8 w-8 text-primary" />
                  <div>
                    <CardTitle className="text-lg">{template.title}</CardTitle>
                  </div>
                </div>
                <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />
              </div>
              <CardDescription className="mt-2">
                {template.description}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={() => handleDownload(template.id)}
                className="w-full gap-2"
                data-testid={`button-download-${template.id}`}
              >
                <Download className="h-4 w-4" />
                Свали шаблон
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Alert>
        <AlertDescription className="text-sm">
          <strong>Важно:</strong> Шаблоните съдържат примерни редове и инструкции. 
          След попълване използвайте данните за ръчно въвеждане в съответните страници на системата.
        </AlertDescription>
      </Alert>
    </div>
  );
}
