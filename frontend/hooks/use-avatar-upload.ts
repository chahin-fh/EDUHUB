"use client";

import { useState, type ChangeEvent } from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { api, errorMessage } from "@/lib/api";

export function useAvatarUpload() {
  const { updateUser } = useAuth();
  const [uploading, setUploading] = useState(false);

  const onFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("avatar", file);
      const { url } = await api<{ url: string }>("/api/auth/upload-avatar", {
        method: "POST",
        body: form,
      });
      updateUser({ avatar: url });
      toast.success("Photo mise à jour.");
    } catch (err) {
      toast.error(errorMessage(err, "La photo n'a pas été envoyée."));
    } finally {
      setUploading(false);
    }
  };

  return { uploading, onFileChange };
}
