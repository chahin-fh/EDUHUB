"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import SubjectManager from "@/components/admin/subject-manager";
import { Page, PageLoader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { useRequireAuth } from "@/hooks/use-require-auth";

// Même gestion des matières que l'onglet « Matières » de l'administration
export default function AdminSettingsPage() {
  const admin = useRequireAuth({ adminOnly: true });
  if (!admin) return <PageLoader />;

  return (
    <Page>
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/admin">
          <ArrowLeft className="h-4 w-4" /> Administration
        </Link>
      </Button>
      <SubjectManager />
    </Page>
  );
}
