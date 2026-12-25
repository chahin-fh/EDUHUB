import { redirect } from "next/navigation";

// Cette page affichait des mentors fictifs : l'annuaire réel est sur /mentors.
export default function MoniteursPage() {
  redirect("/mentors");
}
