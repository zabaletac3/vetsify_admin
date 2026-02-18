import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formatea un numero grande en formato abreviado (K, M, B, etc.)
 * @param value - El numero a formatear
 * @param decimals - Numero de decimales a mostrar (por defecto 1)
 * @returns El numero formateado (ej: "1.5K", "2M", "1.2B")
 */
export function formatNumberAbbreviated(value: number, decimals: number = 1): string {
  if (value === 0) return '0';

  const absValue = Math.abs(value);
  const sign = value < 0 ? '-' : '';

  if (absValue >= 1_000_000_000) {
    const formatted = (absValue / 1_000_000_000).toFixed(decimals);
    return `${sign}${parseFloat(formatted)}B`;
  } else if (absValue >= 1_000_000) {
    const formatted = (absValue / 1_000_000).toFixed(decimals);
    return `${sign}${parseFloat(formatted)}M`;
  } else if (absValue >= 1_000) {
    const formatted = (absValue / 1_000).toFixed(decimals);
    return `${sign}${parseFloat(formatted)}K`;
  }

  return value.toLocaleString();
}