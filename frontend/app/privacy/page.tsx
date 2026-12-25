import { LegalPage, type LegalSection } from "@/components/layout/legal-page";

const sections: LegalSection[] = [
  {
    id: "collecte",
    title: "1. Données que nous collectons",
    content: [
      "Lors de la création de votre compte, nous collectons les informations que vous nous fournissez : nom, adresse email, mot de passe (haché), photo de profil facultative et informations de profil (bio, matières, disponibilités).",
      "Lors de votre utilisation de la plateforme, nous collectons automatiquement des données telles que votre progression dans les cours, vos demandes de mise en relation, vos conversations et vos statistiques d'activité.",
    ],
  },
  {
    id: "utilisation",
    title: "2. Utilisation de vos données",
    content: [
      "Vos données sont utilisées pour : vous authentifier, personnaliser votre expérience, suivre votre progression pédagogique, faciliter la mise en relation avec les moniteurs, et assurer la sécurité de la plateforme.",
      "Nous utilisons également vos données pour vous envoyer des notifications importantes (vérification d'email, réinitialisation de mot de passe, mises à jour de vos demandes) et, avec votre consentement, des communications marketing.",
    ],
  },
  {
    id: "cookies",
    title: "3. Cookies et technologies similaires",
    content: [
      "EDUHUB utilise des cookies et le stockage local de votre navigateur pour maintenir votre session de connexion, mémoriser vos préférences et améliorer les performances de la plateforme.",
      "Vous pouvez configurer votre navigateur pour refuser les cookies, mais certaines fonctionnalités de la plateforme pourraient ne plus fonctionner correctement.",
    ],
  },
  {
    id: "partage",
    title: "4. Partage des données",
    content: [
      "Nous ne vendons jamais vos données personnelles à des tiers. Vos informations visibles (nom, photo, profil) sont partagées avec la communauté pour permettre les interactions entre étudiants et moniteurs.",
      "Pour les paiements de cours, nous transmettons les informations nécessaires à notre prestataire de paiement sécurisé Stripe, qui traite vos données conformément à sa propre politique de confidentialité.",
    ],
  },
  {
    id: "securite",
    title: "5. Sécurité des données",
    content: [
      "La sécurité de vos données est une priorité. Vos mots de passe sont hachés avec bcrypt, votre session est protégée par des tokens JWT, et les communications sont chiffrées.",
      "Nous appliquons des mesures techniques et organisationnelles appropriées pour protéger vos données contre tout accès non autorisé, modification, divulgation ou destruction.",
    ],
  },
  {
    id: "droits",
    title: "6. Vos droits",
    content: [
      "Conformément au Règlement Général sur la Protection des Données (RGPD), vous disposez de droits d'accès, de rectification, d'effacement, de limitation et de portabilité sur vos données personnelles.",
      "Vous pouvez exercer ces droits en nous contactant via la page Contact. Nous nous engageons à répondre à votre demande dans un délai raisonnable.",
    ],
  },
  {
    id: "conservation",
    title: "7. Conservation des données",
    content: [
      "Nous conservons vos données aussi longtemps que votre compte est actif et que cela est nécessaire aux finalités décrites dans cette politique.",
      "En cas de suppression de votre compte, vos données personnelles sont supprimées ou anonymisées, sauf lorsque la loi exige leur conservation.",
    ],
  },
  {
    id: "contact",
    title: "8. Contact et responsable des données",
    content: [
      "Pour toute question relative à cette politique de confidentialité ou au traitement de vos données, vous pouvez nous contacter à l'adresse malekfhima1@gmail.com ou via la page Contact de la plateforme.",
      "Nous mettons à jour cette politique régulièrement pour refléter nos pratiques et les exigences légales. La date de dernière révision est indiquée en haut de cette page.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Politique de confidentialité"
      description="Comment EDUHUB collecte, utilise et protège vos données personnelles."
      updated="1er août 2026"
      sections={sections}
    />
  );
}
