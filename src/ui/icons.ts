import {
  createElement,
  Circle,
  Bomb,
  Trophy,
  Hammer,
  Axe,
  ShieldCheck,
  Map as MapGlyph,
  Search,
  ScrollText,
  BookOpen,
  Settings,
  Plus,
  LocateFixed,
  Minus,
  Swords,
  UsersRound,
  ChevronRight,
  ShoppingBasket,
  X,
  Move,
  Heart,
  ArrowBigUp,
  ArrowBigDown,
  Compass,
  Flag,
  MousePointer2,
  Tent,
  Users,
  Clock3,
  Star,
  LockKeyhole,
  ArrowRight,
  Save,
  Download,
  Upload,
  Coins,
  Castle,
  House,
  Pencil,
  Undo2,
  Redo2,
  LayoutGrid,
  Info,
  Sparkles,
  Wind,
  Timer,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ArrowLeft,
  Check,
  Layers,
  TriangleAlert,
  FlaskConical,
  RotateCcw,
  RotateCw,
  Zap,
  Target,
  Gauge,
  Radar,
  Ban,
  Anvil,
  PawPrint,
  Eye,
  Gem,
  Scan,
  HeartPulse,
  Waves,
  FastForward,
  Crown,
  Landmark,
  List,
  ListChecks,
  Camera,
  SkipForward as NextIcon,
} from 'lucide';
import { resourceEmblemSvg } from './clash-emblems';
const icons = {
  Circle,
  Bomb,
  Camera,
  Pause,
  SkipBack,
  SkipForward,
  NextIcon,
  ArrowLeft,
  Landmark,
  List,
  ListChecks,
  FastForward,
  Crown,
  Trophy,
  Hammer,
  Axe,
  ShieldCheck,
  Map: MapGlyph,
  Search,
  ScrollText,
  BookOpen,
  Settings,
  Plus,
  LocateFixed,
  Minus,
  Swords,
  UsersRound,
  ChevronRight,
  ShoppingBasket,
  X,
  Move,
  Heart,
  ArrowBigUp,
  ArrowBigDown,
  Compass,
  Flag,
  MousePointer2,
  Tent,
  Users,
  Clock3,
  Star,
  LockKeyhole,
  ArrowRight,
  Save,
  Download,
  Upload,
  Coins,
  Castle,
  House,
  Pencil,
  Undo2,
  Redo2,
  LayoutGrid,
  Info,
  Sparkles,
  Wind,
  Timer,
  Play,
  Check,
  Layers,
  TriangleAlert,
  FlaskConical,
  RotateCcw,
  RotateCw,
  Zap,
  Target,
  Gauge,
  Radar,
  Ban,
  Anvil,
  PawPrint,
  Eye,
  Gem,
  Scan,
  HeartPulse,
  Waves,
};
const cache = new Map<string, string>();
/**
 * Serialized Lucide glyph. Rendering builds a real SVG element, so each
 * (name, size) pair is built once and reused by every later HUD render.
 */
export function icon(name: string, size = 22) {
  const key = `${name}:${size}`;
  let markup = cache.get(key);
  if (markup !== undefined) return markup;
  let component = icons[name as keyof typeof icons];
  if (!component) {
    if (import.meta.env?.DEV) console.warn(`Unknown icon "${name}"; drawing a circle instead.`);
    component = icons.Circle;
  }
  const el = createElement(component);
  el.setAttribute('width', String(size));
  el.setAttribute('height', String(size));
  el.setAttribute('stroke-width', '2.4');
  el.setAttribute('aria-hidden', 'true');
  markup = el.outerHTML;
  cache.set(key, markup);
  return markup;
}
/** Whether a glyph name is registered (used by tests to catch silent fallbacks). */
export const hasIcon = (name: string) => name in icons;
type Currency = 'gold' | 'elixir' | 'dark' | 'gem';

// Use the control's own export where one exists. General quotes reuse the
// wallet artwork, which is already loaded on village entry.
export function currencyImage(kind: Currency, face = `wallet-${kind === 'gem' ? 'gems' : kind}`) {
  return `<img class="currency-image" data-currency="${kind}" src="/assets/hud-native/v19/${face}.png" alt="" draggable="false">`;
}

export function currencyFallback(event: Event) {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.matches('.currency-image')) return;
  const kind = image.dataset.currency;
  if (kind === 'gold' || kind === 'elixir' || kind === 'dark' || kind === 'gem')
    image.outerHTML = resourceEmblemSvg(kind);
}

function emblem(kind: Currency) {
  return `<span class="resource-icon ${kind === 'gold' ? 'coin' : kind}" aria-hidden="true">${currencyImage(kind)}</span>`;
}

export const coin = emblem('gold');
export const elixir = emblem('elixir');
export const darkElixir = emblem('dark');
export const gem = emblem('gem');
export const resource = (k: string) =>
  k === 'gold' ? coin : k === 'elixir' ? elixir : k === 'dark' ? darkElixir : gem;
