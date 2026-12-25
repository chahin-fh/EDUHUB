import Link from "next/link";
import Logo from "@/components/logo";

const sections = [
  {
    title: "Plateforme",
    links: [
      { label: "Cours", href: "/cours" },
      { label: "Apprendre", href: "/apprendre" },
      { label: "Mentors", href: "/mentors" },
    ],
  },
  {
    title: "Compte",
    links: [
      { label: "Se connecter", href: "/connexion" },
      { label: "Créer un compte", href: "/inscription" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Légal",
    links: [
      { label: "Confidentialité", href: "/privacy" },
      { label: "Conditions d'utilisation", href: "/conditions" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:px-8">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">
            L&apos;entraide entre étudiants, matière par matière.
          </p>
        </div>
        {sections.map((section) => (
          <nav key={section.title} aria-label={section.title}>
            <h2 className="text-sm font-semibold">{section.title}</h2>
            <ul className="mt-3 space-y-2">
              {section.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className="mx-auto max-w-6xl border-t px-4 py-6 text-sm text-muted-foreground sm:px-6 lg:px-8">
        © {new Date().getFullYear()} EduHub. Fait en Tunisie.
      </p>
    </footer>
  );
}
