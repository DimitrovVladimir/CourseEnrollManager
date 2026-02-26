import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useLanguage } from "@/lib/i18n";

interface InfoRecord {
  childId: string;
  childName: string;
  contractNumber: string | null;
  parentId: string | null;
  parentName: string | null;
  gsm: string | null;
  email: string | null;
}

export default function Info() {
  const [searchTerm, setSearchTerm] = useState("");
  const { t } = useLanguage();

  const { data: infoData, isLoading } = useQuery<InfoRecord[]>({
    queryKey: ["/api/info"],
  });

  const filteredData = infoData?.filter((record) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      record.childName?.toLowerCase().includes(searchLower) ||
      record.contractNumber?.toLowerCase().includes(searchLower) ||
      record.parentName?.toLowerCase().includes(searchLower) ||
      record.gsm?.toLowerCase().includes(searchLower) ||
      record.email?.toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold">{t("info.title")}</h1>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t("info.searchPlaceholder")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              data-testid="input-search-info"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">{t("loading")}</div>
          ) : filteredData && filteredData.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("info.childName")}</TableHead>
                    <TableHead>{t("label.contractNumber")}</TableHead>
                    <TableHead>{t("info.parentName")}</TableHead>
                    <TableHead>{t("info.parentPhone")}</TableHead>
                    <TableHead>{t("info.parentEmail")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredData.map((record) => (
                    <TableRow key={record.childId} data-testid={`row-info-${record.childId}`}>
                      <TableCell className="font-medium" data-testid={`text-child-name-${record.childId}`}>
                        {record.childName}
                      </TableCell>
                      <TableCell data-testid={`text-contract-number-${record.childId}`}>
                        {record.contractNumber || "-"}
                      </TableCell>
                      <TableCell data-testid={`text-parent-name-${record.childId}`}>
                        {record.parentName || "-"}
                      </TableCell>
                      <TableCell data-testid={`text-gsm-${record.childId}`}>
                        {record.gsm || "-"}
                      </TableCell>
                      <TableCell data-testid={`text-email-${record.childId}`}>
                        {record.email || "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm ? t("label.noResults") : t("label.noInfo")}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
