"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import MentorOverview from "@/components/dashboard/mentor-overview";
import StudentOverview from "@/components/dashboard/student-overview";
import EmailVerificationBanner from "@/components/email-verification-banner";
import { Page, PageHeader, PageLoader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { displayName } from "@/lib/utils";

export default function DashboardPage() {
  const user = useRequireAuth();
  const [view, setView] = useState("mentor");

  if (!user) return <PageLoader />;

  const isMentor = user.role === "admin" || !!user.isMonitor;

  return (
    <Page>
      <PageHeader
        title={`Bonjour, ${user.firstName || displayName(user)}`}
        description="Où vous en êtes aujourd'hui."
      >
        {isMentor && (
          <Button asChild>
            <Link href="/cours/upload">
              <Plus className="h-4 w-4" /> Nouveau cours
            </Link>
          </Button>
        )}
      </PageHeader>

      {user.emailVerified === false && user.role !== "admin" && (
        <EmailVerificationBanner email={user.email} />
      )}

      {isMentor ? (
        <Tabs value={view} onValueChange={setView} className="gap-6">
          <TabsList>
            <TabsTrigger value="mentor">J&apos;enseigne</TabsTrigger>
            <TabsTrigger value="student">J&apos;apprends</TabsTrigger>
          </TabsList>
          <TabsContent value="mentor">
            <MentorOverview />
          </TabsContent>
          <TabsContent value="student">
            <StudentOverview />
          </TabsContent>
        </Tabs>
      ) : (
        <StudentOverview />
      )}
    </Page>
  );
}
