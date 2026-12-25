"use client";

import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { api, errorMessage } from "@/lib/api";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Plus,
  Edit,
  Trash2,
  Search,
  MapPin,
  Phone,
  Mail,
  Globe,
  Star,
  Building,
  GraduationCap,
  Award,
  Users,
  CheckCircle,
  XCircle,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { StaggerContainer, StaggerItem, AnimatedCard } from "@/components/animated-section";
import { toast } from "sonner";

interface Establishment {
  _id: string;
  name: string;
  type: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  contact: {
    phone: string;
    email: string;
    website?: string;
  };
  description: string;
  logo?: string;
  images: string[];
  rating: number;
  reviews?: Array<{
    user: string;
    rating: number;
    comment: string;
    createdAt: string;
  }>;
  isActive: boolean;
  isVerified: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

const establishmentTypes = [
  { value: "all", label: "Tous les types" },
  { value: "university", label: "Université" },
  { value: "school", label: "École" },
  { value: "college", label: "Collège" },
  { value: "training_center", label: "Centre de formation" },
  { value: "other", label: "Autre" },
];

const validEstablishmentTypes = establishmentTypes.slice(1);

const typeConfig: Record<string, { icon: any; color: string }> = {
  university: { icon: GraduationCap, color: "bg-purple-500/15 text-purple-700 dark:text-purple-300" },
  school: { icon: Building, color: "bg-primary/10 text-link" },
  college: { icon: Award, color: "bg-green-500/15 text-green-700 dark:text-green-300" },
  training_center: { icon: Users, color: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  other: { icon: Building, color: "bg-muted text-muted-foreground" },
};

export default function EstablishmentManager() {
  const [establishments, setEstablishments] = useState<Establishment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebouncedValue(searchTerm.trim());
  const [filterType, setFilterType] = useState<"all" | "university" | "school" | "college" | "training_center" | "other">("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEstablishment, setEditingEstablishment] = useState<Establishment | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteTargetName, setDeleteTargetName] = useState("");
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    type: "",
    description: "",
    address: { street: "", city: "", state: "", postalCode: "", country: "Tunisia" },
    contact: { phone: "", email: "", website: "" },
    isActive: true,
    isVerified: false,
    featured: false,
  });

  const fetchEstablishments = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (debouncedSearch) params.append("search", debouncedSearch);
      if (filterType !== "all") params.append("type", filterType);
      const data = await api(`/api/establishments?${params}`);
      setEstablishments(data.establishments || []);
    } catch (error) {
      toast.error(errorMessage(error, "Impossible de charger les établissements."));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filterType]);

  useEffect(() => {
    fetchEstablishments();
  }, [fetchEstablishments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.type) {
      toast.error("Choisissez un type d'établissement.");
      return;
    }
    setSaving(true);
    try {
      await api(
        editingEstablishment
          ? `/api/establishments/${editingEstablishment._id}`
          : "/api/establishments",
        { method: editingEstablishment ? "PUT" : "POST", body: formData }
      );
      toast.success(
        editingEstablishment ? "Établissement modifié." : "Établissement ajouté."
      );
      setIsDialogOpen(false);
      resetForm();
      await fetchEstablishments();
    } catch (error) {
      toast.error(errorMessage(error, "L'établissement n'a pas été enregistré."));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (establishment: Establishment) => {
    setEditingEstablishment(establishment);
    setFormData({
      name: establishment.name,
      type: establishment.type,
      description: establishment.description || "",
      address: {
        street: establishment.address?.street || "",
        city: establishment.address?.city || "",
        state: establishment.address?.state || "",
        postalCode: establishment.address?.postalCode || "",
        country: establishment.address?.country || "",
      },
      contact: {
        phone: establishment.contact?.phone || "",
        email: establishment.contact?.email || "",
        website: establishment.contact?.website || "",
      },
      isActive: establishment.isActive,
      isVerified: establishment.isVerified,
      featured: establishment.featured,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string, name: string) => {
    setDeleteTargetId(id);
    setDeleteTargetName(name);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await api(`/api/establishments/${deleteTargetId}`, { method: "DELETE" });
      toast.success(`« ${deleteTargetName} » supprimé.`);
      setDeleteConfirmOpen(false);
      setDeleteTargetId(null);
      setDeleteTargetName("");
      await fetchEstablishments();
    } catch (error) {
      toast.error(errorMessage(error, "L'établissement n'a pas été supprimé."));
    }
  };

  const resetForm = () => {
    setFormData({
      name: "", type: "", description: "",
      address: { street: "", city: "", state: "", postalCode: "", country: "Tunisia" },
      contact: { phone: "", email: "", website: "" },
      isActive: true, isVerified: false, featured: false,
    });
    setEditingEstablishment(null);
  };

  const getTypeLabel = (type: string) => establishmentTypes.find((t) => t.value === type)?.label || type;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-10 w-10 animate-spin text-link" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Établissements</h2>
          <p className="text-muted-foreground">G&eacute;rer tous les &eacute;tablissements &eacute;ducatifs</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => { if (!open) resetForm(); setIsDialogOpen(open); }}>
          <DialogTrigger asChild>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button onClick={resetForm} className="gap-2 bg-primary hover:bg-primary/90 rounded-xl shadow-sm">
                <Plus className="h-4 w-4" />
                Ajouter un établissement
              </Button>
            </motion.div>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {editingEstablishment ? "Modifier" : "Ajouter"} un établissement
              </DialogTitle>
              <DialogDescription>
                {editingEstablishment
                  ? "Modifiez les informations de l'établissement"
                  : "Ajoutez un nouvel établissement à la plateforme"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nom de l&apos;&eacute;tablissement *</Label>
                  <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className="rounded-xl border-border" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="type">Type d&apos;&eacute;tablissement *</Label>
                  <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                    <SelectTrigger className="rounded-xl border-border">
                      <SelectValue placeholder="Sélectionnez un type" />
                    </SelectTrigger>
                    <SelectContent>
                      {validEstablishmentTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea id="description" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} required className="rounded-xl border-border" />
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold text-foreground flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  Adresse
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="street">Rue *</Label>
                    <Input id="street" value={formData.address.street} onChange={(e) => setFormData({ ...formData, address: { ...formData.address, street: e.target.value } })} required className="rounded-xl border-border" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="city">Ville *</Label>
                    <Input id="city" value={formData.address.city} onChange={(e) => setFormData({ ...formData, address: { ...formData.address, city: e.target.value } })} required className="rounded-xl border-border" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">Région *</Label>
                    <Input id="state" value={formData.address.state} onChange={(e) => setFormData({ ...formData, address: { ...formData.address, state: e.target.value } })} required className="rounded-xl border-border" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="postalCode">Code postal *</Label>
                    <Input id="postalCode" value={formData.address.postalCode} onChange={(e) => setFormData({ ...formData, address: { ...formData.address, postalCode: e.target.value } })} required className="rounded-xl border-border" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="country">Pays</Label>
                    <Input id="country" value={formData.address.country} onChange={(e) => setFormData({ ...formData, address: { ...formData.address, country: e.target.value } })} className="rounded-xl border-border" />
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-semibold text-foreground flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  Contact
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Téléphone *</Label>
                    <Input id="phone" value={formData.contact.phone} onChange={(e) => setFormData({ ...formData, contact: { ...formData.contact, phone: e.target.value } })} required className="rounded-xl border-border" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <Input id="email" type="email" value={formData.contact.email} onChange={(e) => setFormData({ ...formData, contact: { ...formData.contact, email: e.target.value } })} required className="rounded-xl border-border" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website">Site web</Label>
                  <Input id="website" value={formData.contact.website} onChange={(e) => setFormData({ ...formData, contact: { ...formData.contact, website: e.target.value } })} className="rounded-xl border-border" />
                </div>
              </div>

              {/* Toggles */}
              <div className="grid gap-3 pt-2 sm:grid-cols-3">
                {[
                  { label: "Actif", key: "isActive" as const },
                  { label: "Vérifié", key: "isVerified" as const },
                  { label: "Vedette", key: "featured" as const },
                ].map(({ label, key }) => (
                  <div key={key} className="flex items-center justify-between gap-2 p-3 bg-muted rounded-xl">
                    <span className="text-sm font-medium text-foreground/80">{label}</span>
                    <Switch
                      aria-label={label}
                      checked={formData[key]}
                      onCheckedChange={(checked) => setFormData({ ...formData, [key]: checked })}
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }} className="rounded-xl border-border">
                  Annuler
                </Button>
                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button type="submit" disabled={saving} className="rounded-xl bg-primary hover:bg-primary/90 gap-2">
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {editingEstablishment ? "Modifier" : "Ajouter"}
                  </Button>
                </motion.div>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher un établissement..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 rounded-xl border-border"
          />
        </div>
        <Select value={filterType} onValueChange={(value) => setFilterType(value as any)}>
          <SelectTrigger className="w-48 rounded-xl border-border">
            <SelectValue placeholder="Tous les types" />
          </SelectTrigger>
          <SelectContent>
            {establishmentTypes.map((type) => (
              <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Establishments Grid */}
      <AnimatePresence mode="wait">
        {establishments.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-16 bg-card rounded-2xl border border-dashed border-border"
          >
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <Building className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Aucun établissement trouvé</h3>
            <p className="text-muted-foreground mb-6">
              {searchTerm || filterType !== "all"
                ? "Essayez de modifier vos filtres de recherche"
                : "Commencez par ajouter votre premier établissement"}
            </p>
            <Button onClick={() => setIsDialogOpen(true)} className="gap-2 rounded-xl bg-primary">
              <Plus className="h-4 w-4" />
              Ajouter un établissement
            </Button>
          </motion.div>
        ) : (
          <motion.div key="grid" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <StaggerContainer className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {establishments.map((est) => {
                const config = typeConfig[est.type] || typeConfig.other;
                const Icon = config.icon;
                return (
                  <StaggerItem key={est._id}>
                    <AnimatedCard>
                      <Card className="group bg-card backdrop-blur-sm border border-border hover:shadow-md transition-all duration-300 rounded-2xl overflow-hidden h-full hover:-translate-y-1">
                        <CardHeader className="pb-3 border-b border-border">
                          <div className="flex justify-between items-start">
                            <div className="flex items-center gap-3">
                              <motion.div
                                whileHover={{ scale: 1.1, rotate: 5 }}
                                className={`p-2.5 rounded-xl ${config.color}`}
                              >
                                <Icon className="h-5 w-5" />
                              </motion.div>
                              <div>
                                <CardTitle className="text-lg">{est.name}</CardTitle>
                                <CardDescription>{getTypeLabel(est.type)}</CardDescription>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              {est.featured && (
                                <span className="px-2 py-0.5 bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs rounded-full font-medium flex items-center gap-1">
                                  <Star className="h-3 w-3" />
                                  Mis en avant
                                </span>
                              )}
                              {est.isVerified && (
                                <motion.span
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  className="px-2 py-0.5 bg-green-500/15 text-green-700 dark:text-green-300 text-xs rounded-full font-medium flex items-center gap-1"
                                >
                                  <CheckCircle className="h-3 w-3" />
                                  Vérifié
                                </motion.span>
                              )}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3 pt-4">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            {[est.address?.city, est.address?.state].filter(Boolean).join(", ") || "Adresse non renseignée"}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            {est.contact?.phone || "–"}
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            {est.contact?.email || "–"}
                          </div>
                          {est.contact?.website && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Globe className="h-4 w-4 text-muted-foreground" />
                              <a href={/^https?:\/\//i.test(est.contact.website) ? est.contact.website : `https://${est.contact.website}`} target="_blank" rel="noopener noreferrer" className="text-link hover:underline">
                                Site web
                              </a>
                            </div>
                          )}
                          <div className="flex items-center gap-1.5 text-sm">
                            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                            <span className="font-medium text-foreground">{(est.rating || 0).toFixed(1)}</span>
                            <span className="text-muted-foreground">({est.reviews?.length || 0} avis)</span>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">{est.description}</p>

                          <div className="flex items-center gap-2 pt-2 border-t border-border">
                            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }}>
                              <Button size="sm" variant="outline" onClick={() => handleEdit(est)} className="gap-1.5 rounded-xl border-border hover:border-primary/50 hover:bg-primary/5">
                                <Edit className="h-3.5 w-3.5" />
                                Modifier
                              </Button>
                            </motion.div>
                            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }}>
                              <Button size="sm" variant="outline" onClick={() => handleDelete(est._id, est.name)} className="gap-1.5 rounded-xl border-border hover:border-red-500/25 hover:bg-red-500/10 text-red-700 dark:text-red-300 hover:text-red-700 dark:hover:text-red-300">
                                <Trash2 className="h-3.5 w-3.5" />
                                Supprimer
                              </Button>
                            </motion.div>
                            {!est.isActive && (
                              <span className="text-xs text-muted-foreground flex items-center gap-1 ml-auto">
                                <XCircle className="h-3 w-3" />
                                Inactif
                              </span>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </AnimatedCard>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-red-500/15">
                <AlertTriangle className="h-5 w-5 text-red-700 dark:text-red-300" />
              </div>
              <DialogTitle>Confirmer la suppression</DialogTitle>
            </div>
            <DialogDescription>
              &Ecirc;tes-vous s&ucirc;r de vouloir supprimer l&apos;&eacute;tablissement <strong>{deleteTargetName}</strong> ? Cette action est irr&eacute;versible.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)} className="rounded-xl border-border">
              Annuler
            </Button>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.95 }}>
              <Button onClick={confirmDelete} className="rounded-xl bg-red-600 hover:bg-red-700 gap-2">
                <Trash2 className="h-4 w-4" />
                Supprimer
              </Button>
            </motion.div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
