import Link from "next/link";
import { Page, PageHeader } from "@/components/layout/page";

export interface LegalSection {
  id: string;
  title: string;
  content: string[];
}

// Conditions d'utilisation et politique de confidentialité
export function LegalPage({
  title,
  description,
  updated,
  sections,
}: {
  title: string;
  description: string;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <Page>
      <PageHeader title={title} description={description} />
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <article className="max-w-[68ch] space-y-10">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-20">
              <h2 className="text-lg font-semibold">{section.title}</h2>
              {section.content.map((paragraph) => (
                <p
                  key={paragraph}
                  className="mt-3 leading-relaxed text-muted-foreground"
                >
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
          <p className="border-t pt-6 text-sm text-muted-foreground">
            Dernière mise à jour : {updated}.{" "}
            <Link href="/contact" className="text-link hover:underline">
              Nous contacter
            </Link>
          </p>
        </article>
        <nav
          aria-label="Sommaire"
          className="order-first text-sm lg:sticky lg:top-8 lg:order-none"
        >
          <h2 className="font-semibold">Sommaire</h2>
          <ul className="mt-3 space-y-2">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="text-muted-foreground hover:text-link"
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </Page>
  );
}
