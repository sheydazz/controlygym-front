import { useLayoutEffect } from 'react'

export const ACCENTS = [
  { name: 'Bosque', hex: '#1F4D3E' },
  { name: 'Tinta', hex: '#1C1C1C' },
  { name: 'Arcilla', hex: '#8E3D2F' },
  { name: 'Índigo', hex: '#243E73' },
  { name: 'Olivo', hex: '#3E4A28' },
  { name: 'Ciruela', hex: '#5C2E4A' },
  { name: 'Petróleo', hex: '#0F4C5C' },
  { name: 'Cobre', hex: '#7A4E2D' },
]

export function safeHex(hex: string) {
  const raw = hex.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    const h = raw.slice(1)
    return `#${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`
  }
  return '#1F4D3E'
}

export function rgb(hex: string): [number, number, number] {
  const full = safeHex(hex).slice(1)
  const n = Number.parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function mix(aHex: string, bHex: string, weightA: number) {
  const a = rgb(aHex)
  const b = rgb(bHex)
  const c = a.map((channel, index) => Math.round(channel * weightA + b[index] * (1 - weightA)))
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`
}

export function readableOn(hex: string) {
  const [r, g, b] = rgb(hex).map((channel) => {
    const s = channel / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminance > 0.45 ? '#1A1A1A' : '#FFFFFF'
}

export function accentVars(accent: string): Record<string, string> {
  const hex = safeHex(accent)
  return {
    '--accent': hex,
    '--on-accent': readableOn(hex),
    '--accent-soft': mix(hex, '#ffffff', 0.12),
    '--accent-wash': mix(hex, '#F4F3F1', 0.22),
    '--accent-line': mix(hex, '#ffffff', 0.35),
  }
}

export function useAccent(accent: string) {
  useLayoutEffect(() => {
    const root = document.documentElement
    const previous = new Map<string, string>()
    for (const [key, value] of Object.entries(accentVars(accent))) {
      previous.set(key, root.style.getPropertyValue(key))
      root.style.setProperty(key, value)
    }
    return () => {
      for (const [key, value] of previous) {
        if (value) root.style.setProperty(key, value)
        else root.style.removeProperty(key)
      }
    }
  }, [accent])
}
