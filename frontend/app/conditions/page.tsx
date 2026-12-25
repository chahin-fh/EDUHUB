import { LegalPage, type LegalSection } from "@/components/layout/legal-page";

const sections: LegalSection[] = [
  {
    id: "acceptation",
    title: "1. Acceptation des conditions",
    content: [
      "En accédant à la plateforme EDUHUB et en créant un compte, vous acceptez d'être lié par les présentes Conditions d'utilisation, notre Politique de confidentialité et toutes les lois et réglementations applicables.",
      "Si vous n'acceptez pas l'une de ces conditions, vous êtes invité à ne pas utiliser nos services. Le simple fait d'utiliser la plateforme vaut acceptation pleine et entière de ces conditions.",
    ],
  },
  {
    id: "compte",
    title: "2. Compte utilisateur",
    content: [
      "Pour accéder à la plupart des fonctionnalités, vous devez créer un compte avec des informations exactes et à jour. Vous êtes responsable de la confidentialité de vos identifiants de connexion.",
      "EDUHUB se réserve le droit de suspendre ou supprimer tout compte en cas de violation des présentes conditions, de comportement abusif ou d'utilisation frauduleuse de la plateforme.",
    ],
  },
  {
    id: "usage",
    title: "3. Utilisation de la plateforme",
    content: [
      "La plateforme permet aux étudiants et aux moniteurs d'échanger des connaissances de manière collaborative : consultation de cours, mise en relation, messagerie, appels vidéo et partage de documents.",
      "Il est strictement interdit de partager du contenu illégal, diffamatoire, portant atteinte aux droits d'auteur, ou de harceler d'autres utilisateurs. Tout contenu signalé sera examiné par notre équipe de modération.",
    ],
  },
  {
    id: "cours",
    title: "4. Cours et contenu pédagogique",
    content: [
      "Les moniteurs publient des cours sous forme de documents et de modules de leçons. Ils garantissent détenir les droits nécessaires sur le contenu qu'ils partagent.",
      "EDUHUB peut vérifier les contenus avant publication. Les cours signalés comme contrefaits ou inappropriés peuvent être retirés sans préavis.",
    ],
  },
  {
    id: "paiements",
    title: "5. Paiements et inscriptions",
    content: [
      "Certains cours sont gratuits, d'autres sont payants et réglés via notre prestataire de paiement sécurisé Stripe, en euros (€).",
      "L'inscription à un cours payant est effective après confirmation du paiement. En cas de litige, notre équipe support se tient à votre disposition via la page Contact.",
    ],
  },
  {
    id: "responsabilites",
    title: "6. Responsabilités",
    content: [
      "EDUHUB agit comme intermédiaire entre les étudiants et les moniteurs. Nous ne pouvons pas garantir les résultats d'apprentissage, qui dépendent de l'implication de chacun.",
      "La plateforme s'efforce de maintenir un service fiable mais ne saurait être tenue responsable des interruptions temporaires, pertes de données ou dommages indirects liés à son utilisation.",
    ],
  },
  {
    id: "limitations",
    title: "7. Limitation de responsabilité",
    content: [
      "Dans toute la mesure permise par la loi, EDUHUB ne pourra être tenu responsable des dommages directs, indirects, accessoires ou consécutifs résultant de l'utilisation ou de l'impossibilité d'utiliser la plateforme.",
      "Les utilisateurs sont responsables du contenu qu'ils publient et des interactions qu'ils entretiennent avec les autres membres de la communauté.",
    ],
  },
  {
    id: "resiliation",
    title: "8. Résiliation",
    content: [
      "Vous pouvez cesser d'utiliser la plateforme et supprimer votre compte à tout moment. Certaines données peuvent être conservées conformément à nos obligations légales.",
      "Nous nous réservons le droit de suspendre un compte en cas de non-respect des présentes conditions.",
    ],
  },
  {
    id: "modifications",
    title: "9. Modifications des conditions",
    content: [
      "EDUHUB peut mettre à jour les présentes conditions à tout moment. Les modifications prennent effet dès leur publication sur cette page, avec une mise à jour de la date de dernière révision.",
      "Votre utilisation continue de la plateforme après une modification vaut acceptation des nouvelles conditions.",
    ],
  },
  {
    id: "contact",
    title: "10. Contact",
    content: [
      "Pour toute question relative aux présentes conditions, vous pouvez nous contacter via la page Contact ou par email à malekfhima1@gmail.com.",
    ],
  },
];

export default function ConditionsPage() {
  return (
    <LegalPage
      title="Conditions d'utilisation"
      description="Les règles qui régissent l'utilisation de la plateforme EDUHUB par les étudiants, les moniteurs et les administrateurs."
      updated="1er août 2026"
      sections={sections}
    />
  );
}
