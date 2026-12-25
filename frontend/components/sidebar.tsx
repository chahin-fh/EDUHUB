"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  GraduationCap,
  Home,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import Logo from "@/components/logo";
import ThemeToggle from "@/components/theme-toggle";
import { cn, displayName, initials } from "@/lib/utils";

interface NavLink {
  name: string;
  href: string;
  icon: LucideIcon;
}

const exploreLinks: NavLink[] = [
  { name: "Accueil", href: "/", icon: Home },
  { name: "Cours", href: "/cours", icon: BookOpen },
  { name: "Apprendre", href: "/apprendre", icon: GraduationCap },
  { name: "Mentors", href: "/mentors", icon: Search },
  { name: "Contact", href: "/contact", icon: Mail },
];

const accountLinks: NavLink[] = [
  { name: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard },
  { name: "Messages", href: "/messages", icon: MessageSquare },
  { name: "Demandes", href: "/demandes", icon: Inbox },
  { name: "Profil", href: "/profile", icon: User },
  { name: "Paramètres", href: "/settings", icon: Settings },
];

const adminLinks: NavLink[] = [
  { name: "Administration", href: "/admin", icon: ShieldCheck },
  { name: "Utilisateurs", href: "/users", icon: Users },
];

function NavSection({
  title,
  links,
  pathname,
}: {
  title: string;
  links: NavLink[];
  pathname: string;
}) {
  return (
    <div>
      <p className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">
        {title}
      </p>
      <ul className="space-y-0.5">
        {links.map(({ name, href, icon: Icon }) => {
          const isActive =
            pathname === href ||
            (href !== "/" && pathname.startsWith(`${href}/`));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors lg:py-2",
                  isActive
                    ? "bg-primary/10 text-link"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                <span className="truncate">{name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const { user, isAuthenticated, logout } = useAuth();
  const pathname = usePathname() || "/";
  const name = displayName(user);

  return (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <Logo />
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </Button>
        )}
      </div>

      <nav
        aria-label="Navigation principale"
        className="flex-1 space-y-6 overflow-y-auto px-3 py-4"
      >
        <NavSection title="Explorer" links={exploreLinks} pathname={pathname} />
        {isAuthenticated && (
          <NavSection
            title="Mon espace"
            links={accountLinks}
            pathname={pathname}
          />
        )}
        {isAuthenticated && user?.role === "admin" && (
          <NavSection title="Gestion" links={adminLinks} pathname={pathname} />
        )}
      </nav>

      <div className="shrink-0 space-y-3 border-t p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Thème</span>
          <ThemeToggle />
        </div>

        {isAuthenticated && user ? (
          <div className="flex items-center gap-2">
            <Link
              href="/profile"
              className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1.5 transition-colors hover:bg-muted"
            >
              <Avatar className="h-9 w-9">
                <AvatarImage src={user.avatar} />
                <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                  {initials(name)}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {name}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {user.email}
                </span>
              </span>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                onClose?.();
                logout();
              }}
              aria-label="Se déconnecter"
              title="Se déconnecter"
              className="text-muted-foreground hover:text-destructive"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="grid gap-2">
            <Button asChild>
              <Link href="/inscription">Créer un compte</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/connexion">Se connecter</Link>
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Menu mobile ouvert : Échap le ferme et la page derrière ne défile pas
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b bg-card px-3 lg:hidden">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(true)}
          aria-label="Ouvrir le menu"
          aria-expanded={isOpen}
        >
          <Menu className="h-5 w-5" />
        </Button>
        <Logo />
      </header>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-card lg:flex">
        <SidebarContent />
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 animate-in fade-in duration-200"
            onClick={() => setIsOpen(false)}
            aria-hidden
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r bg-card shadow-xl animate-in slide-in-from-left duration-200"
          >
            <SidebarContent onClose={() => setIsOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
