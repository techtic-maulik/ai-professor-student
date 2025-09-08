import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(minutes: number, t?: any): string {
  const t_ = t || ((key: string, params?: any) => {
    // Better fallback that returns English text with parameter substitution
    const fallbacks: { [key: string]: string } = {
      'utils.minutes': '{{count}} min',
      'utils.hours': '{{count}} hr',
      'utils.hours_minutes': '{{hours}} hr {{minutes}} min',
      'utils.days': '{{count}} day',
      'utils.days_hours': '{{days}} day {{hours}} hr',
      'weeks': '{{count}} week',
      'utils.weeks_days': '{{weeks}} week {{days}} day'
    };
    let text = fallbacks[key] || key;

    // Simple parameter substitution
    if (params) {
      Object.entries(params).forEach(([param, value]) => {
        text = text.replace(new RegExp(`{{${param}}}`, 'g'), String(value));
      });
    }

    return text;
  });

  if (minutes < 60) return t_('utils.minutes', { count: Math.ceil(minutes) });
  const hours = Math.floor(minutes / 60);
  const mins = Math.ceil(minutes % 60);
  if (hours < 24) return mins ? t_('utils.hours_minutes', { hours, minutes: mins }) : t_('utils.hours', { count: hours });
  const days = Math.floor(hours / 24);
  const hrs = hours % 24;
  if (days < 7)
    return hrs
      ? t_('utils.days_hours', { days, hours: hrs })
      : t_('utils.days', { count: days });
  const weeks = Math.floor(days / 7);
  const d = days % 7;
  return d
    ? t_('utils.weeks_days', { weeks, days: d })
    : t_('utils.weeks', { count: weeks });
}

export function getDifficultyColor(difficulty: string): string {
    switch (difficulty) {
      case "Beginner":
        return "bg-green-100 text-green-800"
      case "Intermediate":
        return "bg-yellow-100 text-yellow-800"
      case "Advanced":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

export function toCamelCaseLabel(str: string): string {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

// Date formatting utilities for chat
export function formatChatTime(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function formatChatDate(dateString: string, t?: any, locale?: string): string {
  const t_ = t || ((key: string, params?: any) => {
    // Better fallback that returns English text
    const fallbacks: { [key: string]: string } = {
      'utils.today': 'Today',
      'utils.yesterday': 'Yesterday'
    };
    return fallbacks[key] || key;
  });

  const date = new Date(dateString)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  if (date.toDateString() === today.toDateString()) {
    return t_('utils.today')
  } else if (date.toDateString() === yesterday.toDateString()) {
    return t_('utils.yesterday')
  } else {
    // Use the provided locale or fallback to user's locale
    return date.toLocaleDateString(locale || undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }
}

export function shouldShowDateSeparator(currentMessageDate: string, previousMessageDate?: string): boolean {
  if (!previousMessageDate) return true

  const currentDate = new Date(currentMessageDate).toDateString()
  const previousDate = new Date(previousMessageDate).toDateString()

  return currentDate !== previousDate
}
