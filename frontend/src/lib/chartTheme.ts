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
  brand: '#6dc4b4',
  grid: 'rgba(237, 240, 231, 0.12)',
  text: '#a9b5aa',
  tooltipBg: '#202f29',
  tooltipBorder: '#3b4a42',
  slices: ['#6dc4b4', '#fb7185', '#a78bfa', '#3e8f83', '#fbbf24'],
}

const LIGHT: ChartPalette = {
  brand: '#205e56',
  grid: 'rgba(38, 59, 55, 0.1)',
  text: '#687872',
  tooltipBg: '#fffdf8',
  tooltipBorder: '#ded8ca',
  slices: ['#205e56', '#dc2626', '#7c3aed', '#2f8c7d', '#d97706'],
}

export function chartPalette(theme: Theme): ChartPalette {
  return theme === 'dark' ? DARK : LIGHT
}
