import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, Users } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { format } from "date-fns";

interface MyChildRecord {
  childId: string;
  childName: string;
  birthDate: string;
  contractNumber: string | null;
  parentId: string | null;
  parentName: string | null;
  gsm: string | null;
  email: string | null;
}

export default function MyChildren() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: myChildren, isLoading } = useQuery<MyChildRecord[]>({
    queryKey: ["/api/my-children"],
  });

  const filteredData = myChildren?.filter((record) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      record.childName?.toLowerCase().includes(searchLower) ||
      record.contractNumber?.toLowerCase().includes(searchLower) ||
      record.parentName?.toLowerCase().includes(searchLower) ||
      record.gsm?.toLowerCase().includes(searchLower) ||
      record.email?.toLowerCase().includes(searchLower)
    );
  });

  const calculateAge = (birthDate: string) => {
    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <div className="flex items-center gap-3">
        <Users className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold" data-testid="text-my-children-title">
            Мой деца
          </h1>
          <p className="text-sm text-muted-foreground">
            Деца на които преподавам
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Търси по име, телефон или имейл..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
              data-testid="input-search-my-children"
            />
          </div>
          {filteredData && (
            <div className="text-sm text-muted-foreground whitespace-nowrap">
              Общо: <span className="font-semibold text-foreground">{filteredData.length}</span>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Зареждане...
            </div>
          ) : filteredData && filteredData.length > 0 ? (
            <>
              {/* Desktop view */}
              <div className="hidden md:block rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Име на дете</TableHead>
                      <TableHead>Възраст</TableHead>
                      <TableHead>Номер договор</TableHead>
                      <TableHead>Име на родител</TableHead>
                      <TableHead>Телефон</TableHead>
                      <TableHead>Email</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredData.map((record) => (
                      <TableRow key={record.childId} data-testid={`row-my-child-${record.childId}`}>
                        <TableCell className="font-medium" data-testid={`text-child-name-${record.childId}`}>
                          {record.childName}
                        </TableCell>
                        <TableCell data-testid={`text-age-${record.childId}`}>
                          {calculateAge(record.birthDate)} г.
                        </TableCell>
                        <TableCell data-testid={`text-contract-${record.childId}`}>
                          {record.contractNumber || "-"}
                        </TableCell>
                        <TableCell data-testid={`text-parent-${record.childId}`}>
                          {record.parentName || "-"}
                        </TableCell>
                        <TableCell data-testid={`text-phone-${record.childId}`}>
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

              {/* Mobile view */}
              <div className="md:hidden space-y-4">
                {filteredData.map((record) => (
                  <Card key={record.childId} data-testid={`card-my-child-${record.childId}`}>
                    <CardContent className="p-4 space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-semibold text-lg" data-testid={`mobile-child-name-${record.childId}`}>
                            {record.childName}
                          </div>
                          <div className="text-sm text-muted-foreground" data-testid={`mobile-age-${record.childId}`}>
                            {calculateAge(record.birthDate)} години
                          </div>
                        </div>
                      </div>
                      
                      {record.contractNumber && (
                        <div className="text-sm">
                          <span className="text-muted-foreground">Договор:</span>{" "}
                          <span data-testid={`mobile-contract-${record.childId}`}>{record.contractNumber}</span>
                        </div>
                      )}
                      
                      <div className="pt-2 border-t space-y-1">
                        <div className="text-sm">
                          <span className="text-muted-foreground">Родител:</span>{" "}
                          <span className="font-medium" data-testid={`mobile-parent-${record.childId}`}>
                            {record.parentName || "-"}
                          </span>
                        </div>
                        {record.gsm && (
                          <div className="text-sm">
                            <span className="text-muted-foreground">Тел:</span>{" "}
                            <a 
                              href={`tel:${record.gsm}`} 
                              className="text-primary hover:underline"
                              data-testid={`mobile-phone-${record.childId}`}
                            >
                              {record.gsm}
                            </a>
                          </div>
                        )}
                        {record.email && (
                          <div className="text-sm">
                            <span className="text-muted-foreground">Email:</span>{" "}
                            <a 
                              href={`mailto:${record.email}`} 
                              className="text-primary hover:underline"
                              data-testid={`mobile-email-${record.childId}`}
                            >
                              {record.email}
                            </a>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              {searchTerm ? "Няма намерени резултати" : "Все още не преподавате на деца"}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
