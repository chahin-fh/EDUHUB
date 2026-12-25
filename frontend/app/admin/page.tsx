"use client";

import AdminOverview from "@/components/admin/admin-overview";
import EstablishmentManager from "@/components/admin/establishment-manager";
// import PaymentManager from "@/components/admin/payment-manager"; // ⚠️ Paiement commenté
import ReviewManager from "@/components/admin/review-manager";
import SubjectManager from "@/components/admin/subject-manager";
import UserManager from "@/components/admin/user-manager";
import { Page, PageHeader, PageLoader } from "@/components/layout/page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRequireAuth } from "@/hooks/use-require-auth";

const tabs = [
  { id: "overview", label: "Vue d'ensemble", content: <AdminOverview /> },
  { id: "users", label: "Utilisateurs", content: <UserManager /> },
  { id: "reviews", label: "Avis", content: <ReviewManager /> },
  // { id: "payments", label: "Paiements", content: <PaymentManager /> }, // ⚠️ Paiement commenté
  {
    id: "establishments",
    label: "Établissements",
    content: <EstablishmentManager />,
  },
  { id: "subjects", label: "Matières", content: <SubjectManager /> },
];

export default function AdminPage() {
  const admin = useRequireAuth({ adminOnly: true });
  if (!admin) return <PageLoader />;

  return (
    <Page>
      <PageHeader
        title="Administration"
        description="Comptes, avis, établissements et matières de la plateforme."
      />
      <Tabs defaultValue="overview" className="gap-6">
        <TabsList>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent key={tab.id} value={tab.id}>
            {tab.content}
          </TabsContent>
        ))}
      </Tabs>
    </Page>
  );
}
