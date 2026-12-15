import {
  Bus,
  Clapperboard,
  GraduationCap,
  HeartPulse,
  House,
  type LucideIcon,
  Plane,
  Receipt,
  Repeat,
  ShoppingBag,
  ShoppingBasket,
  Tag,
  UtensilsCrossed,
  Zap,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  groceries: ShoppingBasket,
  food: UtensilsCrossed,
  transport: Bus,
  rent: House,
  utilities: Zap,
  subscriptions: Repeat,
  shopping: ShoppingBag,
  health: HeartPulse,
  education: GraduationCap,
  entertainment: Clapperboard,
  travel: Plane,
  other: Tag,
};

/** The category's line icon in a fixed-width box, so rows line up. Quiet on purpose. */
export function CategoryIcon({ category, size = "md" }: { category: string | null; size?: "md" | "lg" }) {
  const Icon = (category && ICONS[category]) || Receipt;
  return (
    <span aria-hidden className={`flex shrink-0 justify-center text-muted ${size === "lg" ? "w-7 [&>svg]:size-6" : "w-5 [&>svg]:size-[18px]"}`}>
      <Icon strokeWidth={1.6} />
    </span>
  );
}
