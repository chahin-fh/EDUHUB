"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { API_BASE } from "@/lib/api-config";

interface ExpertiseItem {
  subject: string | { _id: string; name: string; slug: string };
  level: string;
  verified?: boolean;
}

interface LearningGoal {
  subject: string | { _id: string; name: string; slug: string };
  level: string;
}

interface MonitorProfile {
  expertise: ExpertiseItem[];
  verified: boolean;
  rating: number;
  ratingsCount: number;
  coursesCreated: number;
}

interface User {
  _id?: string;
  id: string;
  email: string;
  username: string;
  avatar?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  birthdate?: string;
  city?: string;
  country?: string;
  github?: string;
  linkedin?: string;
  about?: string;
  bio?: string;
  emailVerified?: boolean;
  expertise?: string[];
  role?: string;
  isMonitor?: boolean;
  monitorProfile?: MonitorProfile;
  learningGoals?: LearningGoal[];
  name?: string;
  createdAt?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (token: string, userData: User) => void;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Vérification de la validité du token (simple validation)
const isTokenValid = (token: string): boolean => {
  if (!token) return false;
  try {
    const parts = token.split(".");
    return parts.length === 3;
  } catch {
    return false;
  }
};

// Vérification si le token est expiré (pour JWT)
const isTokenExpired = (token: string): boolean => {
  if (!token) return true;
  try {
    // Un JWT est encodé en base64url : « - » et « _ » ne sont pas acceptés par atob
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    const currentTime = Date.now() / 1000;
    return payload.exp < currentTime;
  } catch {
    return true;
  }
};

// L'API renvoie « _id » et parfois un seul des deux champs name / username :
// toute l'application peut compter sur id, name et username.
const normalizeUser = (user: User): User => {
  const id = user._id || user.id;
  const name = user.name || user.username || "Utilisateur";
  return { ...user, _id: id, id, name, username: user.username || name };
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const clearSession = () => {
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");
    };

    try {
      const storedUser = localStorage.getItem("user");
      const token = localStorage.getItem("authToken");

      if (
        !storedUser ||
        !token ||
        !isTokenValid(token) ||
        isTokenExpired(token)
      ) {
        clearSession();
        return;
      }

      setUser(normalizeUser(JSON.parse(storedUser)));

      // La copie locale peut être périmée (rôle changé, email vérifié, compte
      // suspendu) : on la rafraîchit en arrière-plan.
      fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (response) => {
          // L'utilisateur s'est déconnecté ou reconnecté entre-temps
          if (localStorage.getItem("authToken") !== token) return;
          if (response.status === 401) {
            clearSession();
            setUser(null);
          } else if (response.ok) {
            const fresh = normalizeUser(await response.json());
            localStorage.setItem("user", JSON.stringify(fresh));
            setUser(fresh);
          }
        })
        .catch(() => {
          // API injoignable : on garde la session locale
        });
    } catch (error) {
      console.error("Error checking auth status:", error);
      clearSession();
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = (token: string, userData: User) => {
    if (isTokenValid(token)) {
      localStorage.setItem("authToken", token);
      const normalized = normalizeUser(userData);
      localStorage.setItem("user", JSON.stringify(normalized));
      setUser(normalized);
    } else {
      console.error("Invalid token provided");
    }
  };

  const logout = () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    setUser(null);
    if (window.location.pathname !== "/connexion") {
      router.push("/connexion");
    }
  };

  const updateUser = (userData: Partial<User>) => {
    setUser((current) => {
      if (!current) return current;
      const updated = normalizeUser({ ...current, ...userData });
      localStorage.setItem("user", JSON.stringify(updated));
      return updated;
    });
  };

  const value = {
    user,
    isLoading,
    login,
    logout,
    updateUser,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
