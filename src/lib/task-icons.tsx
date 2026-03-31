/**
 * Icon resolver — maps string icon names from task-library.ts to actual Lucide components.
 */
import {
  Rocket, Baby, Heart, Church, GraduationCap, Flower2, Trophy, Megaphone,
  Dog, Sparkles, PartyPopper, Cake, Users, Utensils, Music, Tent, Camera,
  Palette, Plane, CalendarDays, ShoppingCart, Home, FileText, DollarSign,
  TreePine, Dumbbell, Phone, Mail, Gift, Car, Stethoscope, Shield, Crown,
  Settings2, Globe, MessageCircle, Search, Star, Shirt, BookOpen,
  Briefcase, Calendar, HardDrive, Clock, MessageSquare, Zap, MapPin,
  TrendingUp, Newspaper, Laugh, Flame, Award, Code2, Download,
  ExternalLink, Package, FileCode, PenTool, GitFork, Bot, ClipboardCheck,
  FileEdit,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Rocket, Baby, Heart, Church, GraduationCap, Flower2, Trophy, Megaphone,
  Dog, Sparkles, PartyPopper, Cake, Users, Utensils, Music, Tent, Camera,
  Palette, Plane, CalendarDays, ShoppingCart, Home, FileText, DollarSign,
  TreePine, Dumbbell, Phone, Mail, Gift, Car, Stethoscope, Shield, Crown,
  Settings2, Globe, MessageCircle, Search, Star, Shirt, BookOpen,
  Briefcase, Calendar, HardDrive, Clock, MessageSquare, Zap, MapPin,
  TrendingUp, Newspaper, Laugh, Flame, Award, Code2, Download,
  ExternalLink, Package, FileCode, PenTool, GitFork, Bot, ClipboardCheck,
  FileEdit,
};

export function resolveIcon(name: string): LucideIcon {
  return ICON_MAP[name] || Sparkles;
}
