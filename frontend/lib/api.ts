import { API_BASE } from "@/lib/api-config";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ApiError";
    // Cible ES5 : nécessaire pour que « instanceof ApiError » fonctionne
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

type ApiOptions = Omit<RequestInit, "body"> & { body?: unknown };

// Texte d'une réponse d'erreur. Un proxy ou un autre service peut répondre
// { error: { code, message } } au lieu du { message } de notre backend.
function responseMessage(data: any, status: number): string {
  for (const value of [data?.message, data?.error, data?.errors?.[0]]) {
    if (typeof value === "string" && value) return value;
    const nested = value?.message ?? value?.msg;
    if (typeof nested === "string" && nested) return `${nested} (${status})`;
  }
  return `Erreur ${status}`;
}

// Appel à l'API avec le token de session, le JSON et les erreurs gérés
// au même endroit. Un objet passé dans `body` est converti en JSON.
export async function api<T = any>(
  path: string,
  { body, headers, ...init }: ApiOptions = {}
): Promise<T> {
  const requestHeaders = new Headers(headers);
  const token = localStorage.getItem("authToken");
  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);

  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) {
    requestHeaders.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: requestHeaders,
      body:
        body === undefined
          ? undefined
          : isForm
          ? (body as FormData)
          : JSON.stringify(body),
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new ApiError(
      "Le serveur est injoignable. Vérifiez votre connexion.",
      0
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      responseMessage(data, response.status),
      response.status
    );
  }
  return data as T;
}

export const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;
