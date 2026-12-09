import { describe, expect, it } from 'vitest'
import { CLIENT_THEME_COLORS, PARTNER_THEME_COLORS, SEMANTIC_COLORS } from './colors'

function srgbToLinear(channel: number): number {
  const c = channel / 255
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '')
  const r = Number.parseInt(clean.slice(0, 2), 16)
  const g = Number.parseInt(clean.slice(2, 4), 16)
  const b = Number.parseInt(clean.slice(4, 6), 16)
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b)
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex)
  const l2 = relativeLuminance(bgHex)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

describe('StayHub color system WCAG AA compliance', () => {
  const aaPairs: Array<[string, string, string]> = [
    // Partner & Admin Console
    ['partner primary CTA text', SEMANTIC_COLORS.onAccent, PARTNER_THEME_COLORS.primary],
    ['partner primary CTA hover', SEMANTIC_COLORS.onAccent, PARTNER_THEME_COLORS.primaryHover],
    ['partner primary pill text on soft bg', PARTNER_THEME_COLORS.primary, PARTNER_THEME_COLORS.primarySoft],
    ['partner ink on canvas', PARTNER_THEME_COLORS.ink, PARTNER_THEME_COLORS.canvas],
    ['partner secondary ink on surface', PARTNER_THEME_COLORS.inkSecondary, PARTNER_THEME_COLORS.surface],
    ['partner muted ink on surface', PARTNER_THEME_COLORS.muted, PARTNER_THEME_COLORS.surface],
    ['partner muted ink on canvas', PARTNER_THEME_COLORS.muted, PARTNER_THEME_COLORS.canvas],

    // Customer Portal
    ['client primary CTA text', SEMANTIC_COLORS.onAccent, CLIENT_THEME_COLORS.primary],
    ['client primary CTA hover', SEMANTIC_COLORS.onAccent, CLIENT_THEME_COLORS.primaryHover],
    ['client ink on surface', CLIENT_THEME_COLORS.ink, CLIENT_THEME_COLORS.surface],
    ['client muted on soft surface', CLIENT_THEME_COLORS.muted, CLIENT_THEME_COLORS.surfaceSoft],
    ['client meta on surface', CLIENT_THEME_COLORS.meta, CLIENT_THEME_COLORS.surface],
    ['client meta on soft surface', CLIENT_THEME_COLORS.meta, CLIENT_THEME_COLORS.surfaceSoft],

    // Shared Semantic Statuses
    ['success on surface', SEMANTIC_COLORS.success, PARTNER_THEME_COLORS.surface],
    ['success on successBg', SEMANTIC_COLORS.success, SEMANTIC_COLORS.successBg],
    ['successText on successBg', SEMANTIC_COLORS.successText, SEMANTIC_COLORS.successBg],
    ['warning on warningBg', SEMANTIC_COLORS.warning, SEMANTIC_COLORS.warningBg],
    ['warningText on warningBg', SEMANTIC_COLORS.warningText, SEMANTIC_COLORS.warningBg],
    ['warningBody on warningBg', SEMANTIC_COLORS.warningBody, SEMANTIC_COLORS.warningBg],
    ['danger on surface', SEMANTIC_COLORS.danger, PARTNER_THEME_COLORS.surface],
    ['danger on dangerBg', SEMANTIC_COLORS.danger, SEMANTIC_COLORS.dangerBg],
    ['dangerText on dangerBg', SEMANTIC_COLORS.dangerText, SEMANTIC_COLORS.dangerBg],
    ['info on infoBg', SEMANTIC_COLORS.info, SEMANTIC_COLORS.infoBg],
    ['infoText on infoBg', SEMANTIC_COLORS.infoText, SEMANTIC_COLORS.infoBg],
  ]

  it.each(aaPairs)('%s (%s on %s) satisfies WCAG AA >= 4.5:1', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5)
  })
})
