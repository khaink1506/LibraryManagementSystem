import {
  Atom,
  BookOpen,
  Brain,
  Briefcase,
  Feather,
  Folder,
  Globe,
  Heart,
  Landmark,
  Laptop,
  Music,
  Palette,
  Rocket,
  Scale,
  Sparkles,
  Utensils,
} from 'lucide-react'
import { createElement } from 'react'

// the backend stores the key (lowercase-dashed); unknown or missing keys fall back to a folder
export const GENRE_ICONS = {
  'book-open': BookOpen,
  feather: Feather,
  atom: Atom,
  brain: Brain,
  laptop: Laptop,
  rocket: Rocket,
  globe: Globe,
  landmark: Landmark,
  scale: Scale,
  briefcase: Briefcase,
  heart: Heart,
  palette: Palette,
  music: Music,
  utensils: Utensils,
  sparkles: Sparkles,
}

export const GenreIcon = ({ name, ...props }) => createElement(GENRE_ICONS[name] ?? Folder, props)

export const GENRE_COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#EF4444', '#F97316', '#EAB308', '#22C55E', '#14B8A6', '#0EA5E9', '#64748B']
