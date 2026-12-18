import {
  AtSign,
  Calendar,
  ClipboardList,
  Gift,
  Heart,
  MailCheck,
  MessageSquare,
  PenLine,
  Rocket,
  Share2,
  Sparkles,
  Star,
  Trophy,
  UserPlus,
  Video,
  Clock3,
  Percent,
  KeyRound,
  Crown,
  BookOpen,
  GraduationCap,
  Package,
  Gem,
  type LucideIcon,
} from "lucide-react";
import type { ItemCategory, MissionIcon } from "@swaycall/shared/rewards";

export const MISSION_ICON: Record<MissionIcon, LucideIcon> = {
  sparkles: Sparkles,
  "mail-check": MailCheck,
  "user-plus": UserPlus,
  "clipboard-list": ClipboardList,
  "message-square": MessageSquare,
  "at-sign": AtSign,
  "share-2": Share2,
  "pen-line": PenLine,
  rocket: Rocket,
  star: Star,
  calendar: Calendar,
  video: Video,
  heart: Heart,
  trophy: Trophy,
  gift: Gift,
};
/** Icône d'une mission (nom choisi dans l'administration). */
export function MissionGlyph({ name, className }: { name: string; className?: string }) {
  const Icon = MISSION_ICON[name as MissionIcon] ?? Sparkles;
  return <Icon className={className} />;
}

export const CATEGORY_ICON: Record<ItemCategory, LucideIcon> = {
  abonnement: Gift,
  minutes: Clock3,
  reduction: Percent,
  acces: KeyRound,
  fondateur: Crown,
  ressource: BookOpen,
  coaching: GraduationCap,
  physique: Package,
  edition: Gem,
};
