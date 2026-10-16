import React from 'react';
import {
  Utensils,
  ShoppingCart,
  Home,
  Bus,
  Zap,
  Film,
  BookOpen,
  HeartPulse,
  ShoppingBag,
  Sparkles,
  Briefcase,
  Laptop,
  GraduationCap,
  TrendingUp,
  Gift,
  PlusCircle,
  Tag,
  DollarSign,
  HelpCircle,
  MoreHorizontal,
} from 'lucide-react';

const iconMap: Record<string, React.FC<any>> = {
  Utensils,
  ShoppingCart,
  Home,
  Bus,
  Zap,
  Film,
  BookOpen,
  HeartPulse,
  ShoppingBag,
  Sparkles,
  Briefcase,
  Laptop,
  GraduationCap,
  TrendingUp,
  Gift,
  PlusCircle,
  Tag,
  DollarSign,
  MoreHorizontal,
};

interface CategoryIconProps {
  name?: string;
  size?: number;
  color?: string;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  name = 'Tag',
  size = 18,
  color,
  className = '',
}) => {
  const IconComponent = iconMap[name] || HelpCircle;
  return <IconComponent size={size} color={color} className={className} />;
};
