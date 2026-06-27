import { Crown, Eye, Flame, Gem, Medal, Rocket, Shuffle, Sparkles, Trophy, Zap } from "@/components/Icons";

const icons = {
  Sparkles,
  Trophy,
  Eye,
  Flame,
  Zap,
  Shuffle,
  Gem,
  Rocket,
  Crown,
  Medal
};

export function AchievementBadge({ name, icon }: { name: string; icon: string }) {
  const Icon = icons[icon as keyof typeof icons] || Sparkles;
  return (
    <span className="badge border-gold/30 bg-gold/10 text-gold" title={name}>
      <Icon className="size-3.5" />
      {name}
    </span>
  );
}
