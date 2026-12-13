import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Edit, Trash2, Eye, ShieldUser } from "lucide-react";
import { useAdminFunctionality, useUsers } from "@/hooks/useAdminFunctionality";
import { NavLink } from "react-router-dom";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import UserForm from "./ui/UserForm";
import { useTranslation } from "react-i18next";
import PaginationComponent from "../PaginationComponent";
import SearchComponent from "./ui/SearchComponent";
import { useDebounce } from "@/hooks/useDebounce";

export interface UserProfile {
  id: string;
  full_name: string;
  email?: string;
  phone?: string;
  password?: string;
  location?: string;
  bio?: string;
  is_service_provider: boolean;
  created_at: string;
  profile_image_url?: string;
  experience_years?: number;
  is_admin?: boolean;
  verify_email?: boolean;
  verify_phone?: boolean;
}

interface UserManagementProps {
  count?: number;
}

type SortOption = "name-asc" | "name-desc" | "date-asc" | "date-desc";

export const UserManagement = ({ count }: UserManagementProps) => {
  const { t } = useTranslation("admin");
  const lang = localStorage.getItem("language") || "en";

  const [sortOption, setSortOption] = useState<SortOption>("date-asc");
  const [page, setPage] = useState(1);
  const [cursorHistory, setCursorHistory] = useState<(number | null)[]>([null]);
  const cursor = cursorHistory[page - 1];

  const [search, setSearch] = useState<string>("");
  const debouncedSearch = useDebounce(search, 400);

  const filterKey = `${sortOption}|${debouncedSearch}`;
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (prevFilterKey !== filterKey) {
    setPrevFilterKey(filterKey);
    setPage(1);
    setCursorHistory([null]);
  }

  const {
    usersList: users,
    nextCursor,
    hasNextPage,
    numOfUsers,
  } = useUsers({ usersCursor: cursor, sort: sortOption, search: debouncedSearch });

  const { toast } = useToast();
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);

  const [formData, setFormData] = useState({
    id: editingUser?.id || "",
    email: "",
    full_name: "",
    phone: "",
    location: "",
    bio: "",
    is_service_provider: false,
    experience_years: 0,
  });
  const { deleteUser, updateUser } = useAdminFunctionality();

  useEffect(() => {
    setPage(1);
    setCursorHistory([null]);
  }, [sortOption]);

  const handleDeleteUser = async (userId: string) => {
    try {
      deleteUser.mutate(userId);
    } catch (error: unknown) {
      toast({
        title: t("table.user_management.toasts.error_title"),
        description:
          error instanceof Error
            ? error.message
            : t("table.user_management.toasts.error_description"),
        variant: "destructive",
      });
    }
  };

  const openEditModal = (user: UserProfile) => {
    console.log(user, editingUser);
    setEditingUser(user);
    setFormData({
      id: editingUser?.id || "",
      email: editingUser?.email || "",
      full_name: user.full_name || "",
      phone: user.phone || "",
      location: user.location || "",
      bio: user.bio || "",
      is_service_provider: user.is_service_provider || false,
      experience_years: user.experience_years || 0,
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-start" dir={lang === "en" ? "ltr" : "rtl"}>
            {t("table.user_management.title")}
          </CardTitle>
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2 text-xs md:text-md">
                <UserPlus className="h-4 w-4" />
                {t("table.user_management.create_user")}
              </Button>
            </DialogTrigger>
            <DialogContent className="px-5">
              <DialogHeader>
                <DialogTitle>
                  {t("table.user_management.create_user_title")}
                </DialogTitle>
              </DialogHeader>
              <UserForm closeForm={() => setIsCreateModalOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <SearchComponent page={"users"} search={search} setSearch={setSearch} />
          <Select
          value={sortOption}
          onValueChange={(value) => setSortOption(value as SortOption)}
        >
          <SelectTrigger disabled={true}>
            <SelectValue
              placeholder={t("table.user_management.sort_placeholder")}
            />
            <span>under fixing</span>
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel className="text-start px-3 text-muted-foreground">
                {t("table.user_management.sort.label")}
              </SelectLabel>
              <SelectItem value="date-desc">
                {t("table.user_management.sort.newest")}
              </SelectItem>
              <SelectItem value="date-asc">
                {t("table.user_management.sort.oldest")}
              </SelectItem>
              <SelectItem value="name-asc">
                {t("table.user_management.sort.name_asc")}
              </SelectItem>
              <SelectItem value="name-desc">
                {t("table.user_management.sort.name_desc")}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
        </div>
      </CardHeader>
      <CardContent>
        <Table className="min-w-[640px] [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
          <TableHeader>
            <TableRow>
              <TableHead>
                {t("table.user_management.table.name")}
              </TableHead>
              <TableHead>
                {t("table.user_management.table.phone")}
              </TableHead>
              <TableHead>
                {t("table.user_management.table.location")}
              </TableHead>
              <TableHead>
                {t("table.user_management.table.type")}
              </TableHead>
              <TableHead>
                {t("table.user_management.table.created_at")}
              </TableHead>
              <TableHead className="w-px text-end">
                {t("table.user_management.table.actions")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!users?.length && (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  {t("table.empty")}
                </TableCell>
              </TableRow>
            )}
            {users?.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">
                  <NavLink
                    className="flex items-center gap-2 hover:text-primary-ink"
                    to={user.id ? `/profile/${user.id}` : "#"}
                  >
                    {user.full_name || t("table.user_management.empty.name")}{" "}
                    {user.is_admin && (
                      <span
                        className="size-2 shrink-0 rounded-full bg-primary"
                        title="admin"
                      />
                    )}
                  </NavLink>
                </TableCell>
                <TableCell>
                  <span dir="ltr">{user.phone || "-"}</span>
                </TableCell>
                <TableCell>{user.location ? t(user.location, { ns: "services" }) : "-"}</TableCell>
                <TableCell>
                  <Badge
                    variant={user.is_service_provider ? "default" : "secondary"}
                  >
                    {user.is_service_provider
                      ? t("table.user_management.type.provider")
                      : t("table.user_management.type.client")}
                  </Badge>
                </TableCell>
                <TableCell>
                  {new Date(user.created_at).toLocaleDateString(
                    lang === "en" ? "en-US" : "ar-SA",
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button asChild size="sm" variant="outline" aria-label={user.full_name || "profile"}>
                      <NavLink to={`/profile/${user.id}`}>
                        {user.is_admin ? (
                          <ShieldUser className="size-4" />
                        ) : (
                          <Eye className="size-4" />
                        )}
                      </NavLink>
                    </Button>

                    <Dialog
                      open={editingUser?.id === user.id}
                      onOpenChange={(open) => !open && setEditingUser(null)}
                    >
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditModal(user)}
                          aria-label={t("table.user_management.dialogs.edit_title")}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-md">
                        <DialogHeader>
                          <DialogTitle>
                            {t("table.user_management.dialogs.edit_title")}
                          </DialogTitle>
                        </DialogHeader>
                        <UserForm
                          editingUser={editingUser}
                          closeForm={() => setEditingUser(null)}
                        />
                      </DialogContent>
                    </Dialog>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="destructive" aria-label={t("table.user_management.dialogs.delete_title")}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            {t("table.user_management.dialogs.delete_title")}
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            {t(
                              "table.user_management.dialogs.delete_description",
                              { name: user.full_name },
                            )}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>
                            {t("table.user_management.dialogs.cancel")}
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteUser(user.id)}
                            className="bg-destructive text-destructive-foreground"
                          >
                            {t("table.user_management.dialogs.confirm_delete")}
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
          cursorHistory={cursorHistory}
          setCursorHistory={setCursorHistory}
          hasNextPage={hasNextPage}
          count={numOfUsers}
        />
      </CardContent>
    </Card>
  );
};
