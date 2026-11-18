import type { Theme } from './theme'

export interface ChartPalette {
  brand: string
  grid: string
  text: string
  tooltipBg: string
  tooltipBorder: string
  slices: string[]
}

const DARK: ChartPalette = {
  brand: '#2dd4bf',
  grid: 'rgba(148, 163, 184, 0.14)',
  text: '#8ba0ba',
  tooltipBg: '#0d1626',
  tooltipBorder: 'rgba(148, 163, 184, 0.18)',
  slices: ['#2dd4bf', '#fb7185', '#a78bfa', '#38bdf8', '#fbbf24'],
}

const LIGHT: ChartPalette = {
  brand: '#0d9488',
  grid: 'rgba(15, 23, 42, 0.08)',
  text: '#5b6b82',
  tooltipBg: '#ffffff',
  tooltipBorder: 'rgba(15, 23, 42, 0.12)',
  slices: ['#0d9488', '#e11d48', '#7c3aed', '#0284c7', '#d97706'],
}

export function chartPalette(theme: Theme): ChartPalette {
  return theme === 'dark' ? DARK : LIGHT
}
