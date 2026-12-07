/**
 * Ihifix Innovation Foundation: website forms → Google Sheets.
 *
 * Paste this into the Apps Script editor of the Google Sheet that should collect submissions
 * (Extensions → Apps Script), then follow google-apps-script/README.md.
 *
 * The website sends: { secret, form, data } as JSON. Each form writes to its own tab; tabs and headers are created
 * on first use. The shared secret lives in Script properties (SHARED_SECRET), never in this file.
 */

const FORMS = {
  newsletter: {
    tab: 'Newsletter',
    columns: [['email', 'Email']],
  },
  contact: {
    tab: 'Contact',
    columns: [
      ['reference', 'Reference'],
      ['name', 'Name'],
      ['email', 'Email'],
      ['subject', 'Subject'],
      ['message', 'Message'],
    ],
  },
  partnership: {
    tab: 'Partnerships',
    columns: [
      ['reference', 'Reference'],
      ['organisation', 'Organisation'],
      ['name', 'Contact name'],
      ['email', 'Email'],
      ['type', 'Partner type'],
      ['focus', 'Focus area'],
      ['message', 'Goals'],
    ],
  },
  interest: {
    tab: 'Programme interest',
    columns: [
      ['reference', 'Reference'],
      ['name', 'Name'],
      ['contact', 'Phone or email'],
      ['state', 'State / LGA'],
      ['age', 'Age band'],
      ['programme', 'Programme'],
      ['consent', 'Consent to contact'],
    ],
  },
  volunteer: {
    tab: 'Volunteers',
    columns: [
      ['reference', 'Reference'],
      ['name', 'Name'],
      ['email', 'Email'],
      ['role', 'Role'],
      ['cv_link', 'CV / LinkedIn'],
      ['motivation', 'Motivation'],
      ['consent', 'Consent'],
    ],
  },
  donation: {
    tab: 'Donation pledges',
    columns: [
      ['reference', 'Reference'],
      ['name', 'Name'],
      ['email', 'Email'],
      ['frequency', 'Frequency'],
      ['currency', 'Currency'],
      ['amount', 'Amount'],
      ['designation', 'Designation'],
      ['status', 'Status'],
    ],
  },
}

/** Receives a submission from the website. */
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}')
    const secret = PropertiesService.getScriptProperties().getProperty('SHARED_SECRET')
    if (!secret || body.secret !== secret) return reply({ ok: false, error: 'unauthorised' })

    const spec = FORMS[body.form]
    if (!spec) return reply({ ok: false, error: 'unknown form' })
    const data = body.data || {}

    const lock = LockService.getScriptLock()
    lock.waitLock(20000)
    try {
      const sheet = sheetFor(spec)
      if (body.form === 'newsletter' && isSubscribed(sheet, data.email)) return reply({ ok: true, duplicate: true })
      sheet.appendRow([new Date()].concat(spec.columns.map((c) => clean(data[c[0]]))))
    } finally {
      lock.releaseLock()
    }
    return reply({ ok: true })
  } catch (err) {
    console.error(err)
    return reply({ ok: false, error: 'server error' })
  }
}

/** Open the web app URL in a browser to check it is live. */
function doGet() {
  return reply({ ok: true, service: 'Ihifix forms' })
}

/** Run once from the editor: creates every tab with its headers (and asks for permission to edit the sheet). */
function setup() {
  Object.keys(FORMS).forEach((key) => sheetFor(FORMS[key]))
}

function sheetFor(spec) {
  const book = SpreadsheetApp.getActiveSpreadsheet()
  let sheet = book.getSheetByName(spec.tab)
  if (!sheet) sheet = book.insertSheet(spec.tab)
  if (sheet.getLastRow() === 0) {
    const headers = ['Submitted at'].concat(spec.columns.map((c) => c[1]))
    sheet.appendRow(headers)
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#05145a').setFontColor('#ffffff')
    sheet.setFrozenRows(1)
    sheet.getRange('A:A').setNumberFormat('yyyy-mm-dd hh:mm')
  }
  return sheet
}

function isSubscribed(sheet, email) {
  const rows = sheet.getLastRow()
  if (rows < 2 || !email) return false
  const wanted = String(email).trim().toLowerCase()
  return sheet
    .getRange(2, 2, rows - 1, 1)
    .getValues()
    .some((r) => String(r[0]).replace(/^'/, '').trim().toLowerCase() === wanted)
}

/** Plain text only: values that start like a formula are stored as text so they can never run. */
function clean(value) {
  const s = value == null ? '' : String(value).slice(0, 5000)
  return /^[=+\-@]/.test(s) ? "'" + s : s
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON)
}
