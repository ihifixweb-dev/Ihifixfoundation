/**
 * Sends a form submission to the Google Apps Script web app that writes it into the forms Google Sheet.
 * Server-only: called from app/actions.ts. Needs GOOGLE_SHEETS_WEBHOOK_URL and GOOGLE_SHEETS_SECRET
 * (see google-apps-script/README.md).
 */

export type SheetForm = 'newsletter' | 'contact' | 'partnership' | 'interest' | 'volunteer' | 'donation'

export async function sendToSheet(form: SheetForm, data: Record<string, string>): Promise<boolean> {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL
  const secret = process.env.GOOGLE_SHEETS_SECRET
  if (!url || !secret) {
    console.error(`[sheets] Not configured: set GOOGLE_SHEETS_WEBHOOK_URL and GOOGLE_SHEETS_SECRET (form: ${form}).`)
    return false
  }
  try {
    // Apps Script answers with a redirect to the result; fetch follows it.
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ secret, form, data }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    })
    const out = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null
    if (!res.ok || !out?.ok) {
      console.error(`[sheets] ${form} rejected: HTTP ${res.status} ${out?.error ?? 'no JSON reply'}`)
      return false
    }
    return true
  } catch (err) {
    console.error(`[sheets] ${form} failed:`, err)
    return false
  }
}
