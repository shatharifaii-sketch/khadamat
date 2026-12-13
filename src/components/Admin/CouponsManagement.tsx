import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Button } from '../ui/button';
import { Plus, Trash2 } from 'lucide-react';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '../ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Badge } from '../ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import CouponForm from './ui/CouponForm';
import { useAdminFunctionality, useCoupons } from '@/hooks/useAdminFunctionality';
import { useTranslation } from 'react-i18next';
import PaginationComponent from '../PaginationComponent';
import SearchComponent from './ui/SearchComponent';
import { useDebounce } from '@/hooks/useDebounce';

interface Props {
    count?: number;
}

type SortOption = "code-name" | "date-asc" | "date-desc";

const CouponsManagement = ({
    count
}: Props) => {
    const { t } = useTranslation("admin");
    const lang = localStorage.getItem("language") || "en";

    const [page, setPage] = useState<number>(0);
    const [cursorHistory, setCursorHistory] = useState<number[]>([0]);
    const cursor = cursorHistory[page - 1];
    const [sortOption, setSortOption] = useState<SortOption>('date-asc');

    const [search, setSearch] = useState<string>("");
      const debouncedSearch = useDebounce(search, 400);
    
      const filterKey = `${sortOption}|${debouncedSearch}`;
      const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
      if (prevFilterKey !== filterKey) {
        setPrevFilterKey(filterKey);
        setPage(1);
        setCursorHistory([null]);
      }

    const { couponsList: coupons, hasNextPage, nextCursor, couponCount } = useCoupons({
        couponsCursor: cursor,
        sort: sortOption,
        search: debouncedSearch
    })

    const { toast } = useToast();
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    
    const { deleteCoupon } = useAdminFunctionality();

    const handleDeleteCoupon = async (couponId: string) => {
        try {
            deleteCoupon.mutateAsync(couponId);

            toast({
                title: t("table.coupons_management.toasts.deleted_title"),
                description: t("table.coupons_management.toasts.deleted_description"),
            });
        } catch (error: unknown) {
            toast({
                title: t("table.coupons_management.toasts.error_title"),
                description: error instanceof Error ? error.message : t("table.coupons_management.toasts.error_description"),
                variant: "destructive",
            });
        }
    };

    return (
        <Card>
            <CardHeader className='flex flex-col gap-3'>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <CardTitle className="text-start" dir={lang === "en" ? "ltr" : "rtl"}>{t("table.coupons_management.title")}</CardTitle>
                    <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                        <DialogTrigger asChild>
                            <Button className="flex items-center gap-2 text-xs md:text-md">
                                <Plus className="h-4 w-4" />
                                {t("table.coupons_management.create_coupon")}
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                            <DialogHeader>
                                <DialogTitle>{t("table.coupons_management.create_coupon_title")}</DialogTitle>
                            </DialogHeader>
                            <CouponForm closeForm={() => setIsCreateModalOpen(false)} />
                        </DialogContent>
                    </Dialog>
                </div>
                <div className='grid grid-cols-2 gap-4'>
                    <SearchComponent page='coupons' search={search} setSearch={setSearch} />
                    <Select value={sortOption} onValueChange={(value: SortOption) => setSortOption(value)}>
                    <SelectTrigger disabled={true}>
                        <SelectValue placeholder={t("table.coupons_management.sort.label")} />
                        <span>under fixing</span>
                    </SelectTrigger>
                    <SelectContent>
                        <SelectGroup>
                            <SelectLabel className='text-start px-3 text-muted-foreground'>{t("table.coupons_management.sort.label")}</SelectLabel>
                            <SelectItem value="date-desc">{t("table.coupons_management.sort.newest")}</SelectItem>
                            <SelectItem value="date-asc">{t("table.coupons_management.sort.oldest")}</SelectItem>
                            <SelectItem value="code-name">{t("table.coupons_management.sort.code")}</SelectItem> 
                        </SelectGroup>
                    </SelectContent>
                </Select>
                </div>
                
            </CardHeader>
            <CardContent>
                <Table className="min-w-[640px] [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t("table.coupons_management.table.code")}</TableHead>
                            <TableHead>{t("table.coupons_management.table.type")}</TableHead>
                            <TableHead>{t("table.coupons_management.table.fixed_value")}</TableHead>
                            <TableHead>{t("table.coupons_management.table.percentage")}</TableHead>
                            <TableHead>{t("table.coupons_management.table.usage_limit")}</TableHead>
                            <TableHead>{t("table.coupons_management.table.status")}</TableHead>
                            {/* <TableHead>الوصف</TableHead> */}
                            <TableHead>{t("table.coupons_management.table.used_count")}</TableHead>
                            <TableHead className="w-px text-end">{t("table.coupons_management.table.actions")}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {!coupons?.length && (
                            <TableRow>
                                <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                                    {t("table.empty")}
                                </TableCell>
                            </TableRow>
                        )}
                        {coupons?.map((coupon) => (
                            <TableRow key={coupon.id}>
                                <TableCell className="max-w-[16rem] truncate font-mono font-medium" dir="ltr">
                                    {coupon.code}
                                </TableCell>
                                <TableCell>{t(`table.coupons_management.types.${coupon.type}`, { defaultValue: coupon.type })}</TableCell>
                                <TableCell>{coupon.discount_amount || t("table.coupons_management.empty.value")}</TableCell>
                                <TableCell>{coupon.discount_percentage || t("table.coupons_management.empty.value")}</TableCell>
                                <TableCell>
                                    {coupon.usage_limit || t("table.coupons_management.empty.value")}
                                </TableCell>
                                <TableCell>
                                    {coupon.active ? <Badge variant='success'>{t("table.coupons_management.status.active")}</Badge> : <Badge variant='outline' className='text-muted-foreground'>{t("table.coupons_management.status.inactive")}</Badge>}
                                </TableCell>
                                {/* <TableCell>
                                    {coupon.description || 'لا يوجد'}
                                </TableCell> */}
                                <TableCell>
                                    {coupon.used_count || 0}
                                </TableCell>
                                <TableCell>
                                    <div className="flex justify-end gap-2">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button size="sm" variant="destructive" aria-label={t("table.coupons_management.dialogs.delete_title")}>
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>{t("table.coupons_management.dialogs.delete_title")}</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        {t("table.coupons_management.dialogs.delete_description", { code: coupon.code })}
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>
                                                        {t("table.coupons_management.dialogs.cancel")}
                                                    </AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleDeleteCoupon(coupon.id)} className="bg-destructive text-destructive-foreground">
                                                        {t("table.coupons_management.dialogs.confirm_delete")}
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
                <PaginationComponent
          cursor={nextCursor}
          page={page}
          setPage={setPage}
          setCursorHistory={setCursorHistory}
          hasNextPage={hasNextPage}
          count={couponCount}
          cursorHistory={cursorHistory}
        />
            </CardContent>
        </Card>
    )
}

export default CouponsManagement