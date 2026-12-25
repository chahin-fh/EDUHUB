import EmailRequestForm from "@/components/email-request-form";

export default function ResendVerificationPage() {
  return (
    <EmailRequestForm
      title="Vérifier mon email"
      description="Le lien reçu a expiré ou s'est perdu ? Demandez-en un nouveau."
      endpoint="/api/auth/resend-verification"
      submitLabel="Renvoyer le lien"
      successText="Email envoyé. Ouvrez le lien qu'il contient pour vérifier votre adresse."
    />
  );
}
