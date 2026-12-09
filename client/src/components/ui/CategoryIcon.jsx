import {
  Bike,
  Camera,
  Dumbbell,
  Footprints,
  Gamepad2,
  Guitar,
  Palette,
  PartyPopper,
  Puzzle,
  Snowflake,
  Sparkles,
  Tent,
  Trophy,
  Waves,
  Wrench,
} from 'lucide-react';

const ICONS = {
  footprints: Footprints,
  guitar: Guitar,
  camera: Camera,
  tent: Tent,
  trophy: Trophy,
  gamepad: Gamepad2,
  palette: Palette,
  bike: Bike,
  waves: Waves,
  snowflake: Snowflake,
  dumbbell: Dumbbell,
  wrench: Wrench,
  'party-popper': PartyPopper,
  puzzle: Puzzle,
  sparkles: Sparkles,
};

export default function CategoryIcon({ name, size = 20, className = '' }) {
  const Icon = ICONS[name] || Footprints;
  return <Icon size={size} className={className} strokeWidth={1.8} />;
}
