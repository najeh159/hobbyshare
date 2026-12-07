import {
  Bike,
  Camera,
  Footprints,
  Gamepad2,
  Guitar,
  Palette,
  Tent,
} from 'lucide-react';

const ICONS = {
  footprints: Footprints,
  guitar: Guitar,
  camera: Camera,
  tent: Tent,
  bike: Bike,
  gamepad: Gamepad2,
  palette: Palette,
};

export default function CategoryIcon({ name, size = 20, className = '' }) {
  const Icon = ICONS[name] || Footprints;
  return <Icon size={size} className={className} strokeWidth={1.8} />;
}
