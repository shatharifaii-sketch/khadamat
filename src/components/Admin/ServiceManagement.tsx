import { ArrowUpDown } from "lucide-react";
import { categories } from "@/components/FindService/ServiceCategories";
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Plus, Edit, Trash2, Eye } from 'lucide-react';
import { useAdminFunctionality, useServices, type AdminSort } from "@/hooks/useAdminFunctionality";
import { useAdminTableState } from "@/hooks/useAdminTableState";
import ServiceForm from './ui/ServiceForm';
import { NavLink } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import TablePagination from '../PagePagination';
import SearchComponent from './ui/SearchComponent';


export interface UserProfile {
  id: string;
  full_name: string;
  is_service_provider: boolean;
}



export const ServiceManagement = () => {
  const { t } = useTranslation("admin");
  const lang = localStorage.getItem("language") || "en";
  const table = useAdminTableState();
  const { servicesList: services, totalCount } = useServices(table.query);
  useEffect(() => table.clampPage(totalCount), [totalCount]); // eslint-disable-line react-hooks/exhaustive-deps


  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);

  const { deleteService } = useAdminFunctionality();

  const handleDeleteService = async (serviceId: string, provider_id: string) => {
    try {
      deleteService.mutate({ id: serviceId, provider_id });

      toast(t("table.service_management.toasts.deleted_title"), {
        description: t("table.service_management.toasts.deleted_description"),
      });
    } catch (error: unknown) {
      toast.error(t("table.service_management.toasts.error_title"), {
        description: error instanceof Error ? error.message : t("table.service_management.toasts.error_description"),
      });
    }
  };

  return (
    <Card>
      <CardHeader className='flex flex-col gap-3'>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-start" dir={lang === "en" ? "ltr" : "rtl"}>{t("table.service_management.title")}</CardTitle>
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2 text-xs md:text-md">
                <Plus className="h-4 w-4" />
                {t("table.service_management.create_service")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t("table.service_management.create_service_title")}</DialogTitle>
              </DialogHeader>
              <ServiceForm closeForm={() => setIsCreateModalOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <SearchComponent page='services' search={table.search} setSearch={table.setSearch} />
          <Select value={table.sort} onValueChange={(value) => table.setSort(value as AdminSort)}>
            <SelectTrigger aria-label={t("table.service_management.sort.label")}>
              <div className="flex min-w-0 items-center gap-2">
                <ArrowUpDown className="size-4 shrink-0 text-muted-foreground" />
                <SelectValue className="min-w-0 truncate" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date-desc">{t("table.service_management.sort.newest")}</SelectItem>
              <SelectItem value="date-asc">{t("table.service_management.sort.oldest")}</SelectItem>
              <SelectItem value="name-asc">{t("table.service_management.sort.name_asc")}</SelectItem>
              <SelectItem value="name-desc">{t("table.service_management.sort.name_desc")}</SelectItem>
              <SelectItem value="views-desc">{t("table.service_management.sort.most_viewed")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
      </CardHeader>
      <CardContent>
        <Table aria-busy={table.isStale} className="min-w-[640px] transition-opacity aria-busy:opacity-60 [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
          <TableHeader>
            <TableRow>
              <TableHead>{t("table.service_management.table.title")}</TableHead>
              <TableHead>{t("table.service_management.table.category")}</TableHead>
              <TableHead>{t("table.service_management.table.provider")}</TableHead>
              <TableHead>{t("table.service_management.table.views")}</TableHead>
              <TableHead>{t("table.service_management.table.status")}</TableHead>
              <TableHead className="w-px text-end">{t("table.service_management.table.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!services?.length && (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  {t("table.empty")}
                </TableCell>
              </TableRow>
            )}
            {services?.map((service) => (
              <TableRow key={service.id}>
                <TableCell className="max-w-[16rem] truncate font-medium">
                  {service.title}
                </TableCell>
                <TableCell>{t(categories.find((cat) => cat.value === service.category)?.label ?? service.category, { ns: "services" })}</TableCell>
                <TableCell>{service.publisher?.full_name || "-"}</TableCell>
                <TableCell>{service.views}</TableCell>
                <TableCell>
                  <Badge variant={service.status === 'published' ? 'default' : 'secondary'}>
                    {service.status === 'published' ? t("table.service_management.status.published") : service.status === 'draft' ? t("table.service_management.status.draft") : t("table.service_management.status.disabled")}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button asChild size="sm" variant="outline" aria-label={service.title}>
                      <NavLink to={`/find-service/${service.id}`}>
                        <Eye className="size-4" />
                      </NavLink>
                    </Button>
                    <Dialog open={editingService?.id === service.id} onOpenChange={(open) => !open && setEditingService(null)}>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="outline" onClick={() => setEditingService(service)} aria-label={t("table.service_management.edit_service")}>
                          <Edit className="size-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>{t("table.service_management.edit_service")}</DialogTitle>
                        </DialogHeader>
                        <ServiceForm isEdit={true} service={editingService} closeForm={() => setEditingService(null)} />
                      </DialogContent>
                    </Dialog>


                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="destructive" aria-label={t("table.service_management.delete_dialog.title")}>
                          <Trash2 className="size-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t("table.service_management.delete_dialog.title")}</AlertDialogTitle>
                          <AlertDialogDescription>
                            {t("table.service_management.delete_dialog.description", { title: service.title })}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t("table.service_management.delete_dialog.cancel")}</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteService(service.id, service.user_id)} className="bg-destructive text-destructive-foreground">
                            {t("table.service_management.delete_dialog.confirm")}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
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