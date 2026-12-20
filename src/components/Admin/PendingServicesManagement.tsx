import { ArrowUpDown } from "lucide-react";
import { categories } from "@/components/FindService/ServiceCategories";
import { useAdminFunctionality, usePendingServices, type AdminSort } from "@/hooks/useAdminFunctionality";
import { useAdminTableState } from "@/hooks/useAdminTableState";
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Button } from '../ui/button';
import { Edit, Trash2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Badge } from '../ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../ui/alert-dialog';
import PendingServiceData from './ui/PendingServiceData';
import { useTranslation } from 'react-i18next';
import TablePagination from '../PagePagination';
import SearchComponent from './ui/SearchComponent';



const PendingServicesManagement = () => {
  const { t } = useTranslation("admin");
  const lang = localStorage.getItem("language") || "en";
  const table = useAdminTableState();
  const { pendingServicesList: services, totalCount } = usePendingServices(table.query);
  useEffect(() => table.clampPage(totalCount), [totalCount]); // eslint-disable-line react-hooks/exhaustive-deps
const [serviceToAccept, setServiceToAccept] = useState(null);
  

  const { deleteService } = useAdminFunctionality();

  const handleDeleteService = async (serviceId: string, provdierId: string) => {
    try {
      deleteService.mutate({
        id: serviceId,
        provider_id: provdierId
      });

      toast(t("table.pending_services_management.toasts.deleted_title"), {
        description: t("table.pending_services_management.toasts.deleted_description"),
      });
    } catch (error: unknown) {
      toast.error(t("table.pending_services_management.toasts.error_title"), {
        description: error instanceof Error ? error.message : t("table.pending_services_management.toasts.error_description"),
      });
    }
  };

  return (
    <Card>
      <CardHeader className='flex flex-col gap-3'>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-start" dir={lang === "en" ? "ltr" : "rtl"}>{t("table.pending_services_management.title")}</CardTitle>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <SearchComponent page="pending-services" search={table.search} setSearch={table.setSearch} />
          <Select value={table.sort} onValueChange={(value) => table.setSort(value as AdminSort)}>
            <SelectTrigger aria-label={t("table.pending_services_management.sort.label")}>
              <div className="flex min-w-0 items-center gap-2">
                <ArrowUpDown className="size-4 shrink-0 text-muted-foreground" />
                <SelectValue className="min-w-0 truncate" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date-desc">{t("table.pending_services_management.sort.newest")}</SelectItem>
              <SelectItem value="date-asc">{t("table.pending_services_management.sort.oldest")}</SelectItem>
              <SelectItem value="name-asc">{t("table.pending_services_management.sort.name_asc")}</SelectItem>
              <SelectItem value="name-desc">{t("table.pending_services_management.sort.name_desc")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
      </CardHeader>
      <CardContent>
        <Table aria-busy={table.isStale} className="min-w-[640px] transition-opacity aria-busy:opacity-60 [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
          <TableHeader>
            <TableRow>
              <TableHead>{t("table.pending_services_management.table.title")}</TableHead>
              <TableHead>{t("table.pending_services_management.table.category")}</TableHead>
              <TableHead>{t("table.pending_services_management.table.provider")}</TableHead>
              <TableHead>{t("table.pending_services_management.table.views")}</TableHead>
              <TableHead>{t("table.pending_services_management.table.status")}</TableHead>
              <TableHead className="w-px text-end">{t("table.pending_services_management.table.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {services?.length > 0 ? (services?.map((service) => (
              <TableRow key={service.id}>
                <TableCell className="max-w-[16rem] truncate font-medium">
                  {service.title}
                </TableCell>
                <TableCell>{t(categories.find((cat) => cat.value === service.category)?.label ?? service.category, { ns: "services" })}</TableCell>
                <TableCell>{service.publisher?.full_name || "-"}</TableCell>
                <TableCell>{service.views}</TableCell>
                <TableCell>
                  <Badge variant='outline'>
                    {service.status === 'pending-approval' ? t("table.pending_services_management.status.pending") : t("table.pending_services_management.status.approved")}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Dialog open={serviceToAccept?.id === service.id} onOpenChange={(open) => !open && setServiceToAccept(null)}>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="outline" onClick={() => setServiceToAccept(service)} aria-label={t("table.pending_services_management.dialogs.edit_title")}>
                          <Edit className="size-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>{t("table.pending_services_management.dialogs.edit_title")}</DialogTitle>
                        </DialogHeader>
                        <PendingServiceData
                          service={serviceToAccept || null}
                          setServiceToAccept={setServiceToAccept}
                        />
                      </DialogContent>
                    </Dialog>


                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="destructive" aria-label={t("table.pending_services_management.dialogs.delete_title")}>
                          <Trash2 className="size-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t("table.pending_services_management.dialogs.delete_title")}</AlertDialogTitle>
                          <AlertDialogDescription>
                            {t("table.pending_services_management.dialogs.delete_description", { title: service.title })}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t("table.pending_services_management.dialogs.cancel")}</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteService(service.id, service.user_id)} className="bg-destructive text-destructive-foreground">
                            {t("table.pending_services_management.dialogs.confirm_delete")}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  {t("table.pending_services_management.empty_state")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <TablePagination
          page={table.page}
          totalCount={totalCount}
          onPageChange={table.setPage}
        />
      </CardContent>
    </Card>
  );
};

export default PendingServicesManagement;