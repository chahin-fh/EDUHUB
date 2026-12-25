"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  Page,
  PageHeader,
  PageLoader,
} from "@/components/layout/page";
import Pager from "@/components/layout/pager";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { api, errorMessage } from "@/lib/api";
import {
  cn,
  displayName,
  getExpertiseLabel,
  initials,
  type ExpertiseItem,
} from "@/lib/utils";

interface UserRow {
  _id: string;
  name?: string;
  username?: string;
  email: string;
  avatar?: string;
  role: "admin" | "user";
  isMonitor: boolean;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  monitorProfile?: { expertise?: ExpertiseItem[] };
}

const NO_FILTERS = {
  subject: "",
  role: "",
  status: "",
  sort: "createdAt-desc",
};

export default function UsersPage() {
  const admin = useRequireAuth({ adminOnly: true });
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const search = useDebouncedValue(query.trim());

  const adminId = admin?.id;
  useEffect(() => {
    if (!adminId) return;
    const controller = new AbortController();
    const { sort, ...rest } = filters;
    const [sortBy, sortOrder] = sort.split("-");
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
      sortBy,
      sortOrder,
    });
    Object.entries({ search, ...rest }).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    setLoading(true);
    api(`/api/usersList?${params}`, { signal: controller.signal })
      .then((data) => {
        setUsers(data.users);
        setSubjects(data.subjects || []);
        setPagination(data.pagination);
        setError("");
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(errorMessage(err, "Impossible de charger les utilisateurs."));
        setLoading(false);
      });
    return () => controller.abort();
  }, [adminId, search, filters, page, attempt]);

  if (!admin) return <PageLoader />;

  const select = (
    key: keyof typeof NO_FILTERS,
    label: string,
    options: [string, string][]
  ) => (
    <NativeSelect
      aria-label={label}
      value={filters[key]}
      onChange={(event) => {
        setFilters((prev) => ({ ...prev, [key]: event.target.value }));
        setPage(1);
      }}
    >
      {options.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </NativeSelect>
  );

  return (
    <Page>
      <PageHeader
        title="Utilisateurs"
        description="Tous les comptes de la plateforme."
      >
        <Button asChild variant="outline">
          <Link href="/admin">Gérer les comptes</Link>
        </Button>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Nom, email ou matière"
            aria-label="Rechercher un utilisateur"
            className="h-10 bg-card pl-9"
          />
        </div>
        {select("role", "Rôle", [
          ["", "Tous les rôles"],
          ["user", "Utilisateurs"],
          ["monitor", "Mentors"],
          ["admin", "Administrateurs"],
        ])}
        {select("status", "Statut", [
          ["", "Tous les statuts"],
          ["active", "Actifs"],
          ["inactive", "Suspendus"],
          ["verified", "Email vérifié"],
        ])}
        {select("subject", "Matière", [
          ["", "Toutes les matières"],
          ...subjects.map((s): [string, string] => [s, s]),
        ])}
        {select("sort", "Tri", [
          ["createdAt-desc", "Plus récents"],
          ["createdAt-asc", "Plus anciens"],
          ["name-asc", "Nom A à Z"],
          ["name-desc", "Nom Z à A"],
        ])}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} />
      ) : !loading && users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aucun utilisateur trouvé"
          description="Modifiez la recherche ou les filtres."
        />
      ) : (
        <div
          aria-busy={loading}
          className={cn("space-y-4 transition-opacity", loading && "opacity-60")}
        >
          <p className="text-sm text-muted-foreground">
            {pagination.total} compte{pagination.total > 1 ? "s" : ""}
          </p>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Compte</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Matières</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="pr-4">Inscription</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => {
                  const name = displayName(user);
                  const taught = (user.monitorProfile?.expertise || [])
                    .map(getExpertiseLabel)
                    .filter(Boolean);
                  return (
                    <TableRow key={user._id}>
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={user.avatar} />
                            <AvatarFallback className="bg-primary/15 text-xs font-semibold text-link">
                              {initials(name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <Link
                              href={`/users/${user._id}`}
                              className="font-medium hover:underline"
                            >
                              {name}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {user.role === "admin"
                          ? "Administrateur"
                          : user.isMonitor
                          ? "Mentor"
                          : "Utilisateur"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {taught.slice(0, 2).join(", ") || "–"}
                        {taught.length > 2 && ` +${taught.length - 2}`}
                      </TableCell>
                      <TableCell>
                        {!user.isActive ? (
                          <span className="text-destructive">Suspendu</span>
                        ) : user.emailVerified ? (
                          "Actif"
                        ) : (
                          <span className="text-muted-foreground">
                            Email non vérifié
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="pr-4 text-muted-foreground">
                        {new Date(user.createdAt).toLocaleDateString("fr-FR")}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          <Pager page={page} pages={pagination.pages} onChange={setPage} />
        </div>
      )}
    </Page>
  );
}
