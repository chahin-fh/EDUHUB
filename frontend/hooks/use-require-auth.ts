"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

// Protège une page. Renvoie l'utilisateur, ou null tant que la session se
// charge ou que la redirection est en cours (afficher alors <PageLoader />).
export function useRequireAuth({ adminOnly = false } = {}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const allowed = !!user && (!adminOnly || user.role === "admin");

  useEffect(() => {
    if (isLoading || allowed) return;
    router.replace(user ? "/dashboard" : "/connexion");
  }, [isLoading, allowed, user, router]);

  return allowed ? user : null;
}
