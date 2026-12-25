import EmailRequestForm from "@/components/email-request-form";

export default function ForgotPasswordPage() {
  return (
    <EmailRequestForm
      title="Mot de passe oublié"
      description="Indiquez l'email de votre compte : vous recevrez un lien pour choisir un nouveau mot de passe."
      endpoint="/api/auth/forgot-password"
      submitLabel="Recevoir le lien"
      successText="Email envoyé. Ouvrez le lien qu'il contient pour choisir un nouveau mot de passe."
    />
  );
}
