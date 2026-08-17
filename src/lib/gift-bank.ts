export const GIFT_BANK_REGIONS = ['co', 'de'] as const
export type GiftBankRegion = (typeof GIFT_BANK_REGIONS)[number]

export const GIFT_BANK_DE_FIELDS = ['name', 'iban', 'bic', 'purpose'] as const
export type GiftBankDeField = (typeof GIFT_BANK_DE_FIELDS)[number]

export const GIFT_BANK_CO_FIELDS = [
  'name',
  'bankName',
  'accountType',
  'accountNumber',
  'documentType',
  'documentNumber',
  'phone',
  'email',
  'llave',
  'purpose',
] as const
export type GiftBankCoField = (typeof GIFT_BANK_CO_FIELDS)[number]

export type GiftBankField = GiftBankDeField | GiftBankCoField

export const GIFT_CO_ACCOUNT_TYPES = ['ahorros', 'corriente'] as const
export type GiftCoAccountType = (typeof GIFT_CO_ACCOUNT_TYPES)[number]

export const GIFT_CO_DOCUMENT_TYPES = ['CC', 'CE', 'NIT', 'PA'] as const
export type GiftCoDocumentType = (typeof GIFT_CO_DOCUMENT_TYPES)[number]

export type GiftBankSettings = {
  accountName: string | null
  iban: string | null
  bic: string | null
  purpose: string | null
  coAccountName: string | null
  coBankName: string | null
  coAccountType: GiftCoAccountType | null
  coAccountNumber: string | null
  coDocumentType: GiftCoDocumentType | null
  coDocumentNumber: string | null
  coPhone: string | null
  coEmail: string | null
  coLlave: string | null
  coPurpose: string | null
}

export const EMPTY_GIFT_BANK: GiftBankSettings = {
  accountName: null,
  iban: null,
  bic: null,
  purpose: null,
  coAccountName: null,
  coBankName: null,
  coAccountType: null,
  coAccountNumber: null,
  coDocumentType: null,
  coDocumentNumber: null,
  coPhone: null,
  coEmail: null,
  coLlave: null,
  coPurpose: null,
}

export const GIFT_BANK_SELECT =
  'gift_account_name, gift_iban, gift_bic, gift_purpose, gift_co_account_name, gift_co_bank_name, gift_co_account_type, gift_co_account_number, gift_co_document_type, gift_co_document_number, gift_co_phone, gift_co_email, gift_co_llave, gift_co_purpose'

const DE_COLUMNS: Record<GiftBankDeField, string> = {
  name: 'gift_account_name',
  iban: 'gift_iban',
  bic: 'gift_bic',
  purpose: 'gift_purpose',
}

const CO_COLUMNS: Record<GiftBankCoField, string> = {
  name: 'gift_co_account_name',
  bankName: 'gift_co_bank_name',
  accountType: 'gift_co_account_type',
  accountNumber: 'gift_co_account_number',
  documentType: 'gift_co_document_type',
  documentNumber: 'gift_co_document_number',
  phone: 'gift_co_phone',
  email: 'gift_co_email',
  llave: 'gift_co_llave',
  purpose: 'gift_co_purpose',
}

export function isGiftBankRegion(value: string): value is GiftBankRegion {
  return (GIFT_BANK_REGIONS as readonly string[]).includes(value)
}

export function isGiftBankDeField(value: string): value is GiftBankDeField {
  return (GIFT_BANK_DE_FIELDS as readonly string[]).includes(value)
}

export function isGiftBankCoField(value: string): value is GiftBankCoField {
  return (GIFT_BANK_CO_FIELDS as readonly string[]).includes(value)
}

export function isGiftBankField(region: GiftBankRegion, value: string): boolean {
  return region === 'de' ? isGiftBankDeField(value) : isGiftBankCoField(value)
}

export function giftBankColumn(region: GiftBankRegion, field: GiftBankField): string {
  if (region === 'de' && isGiftBankDeField(field)) return DE_COLUMNS[field]
  if (region === 'co' && isGiftBankCoField(field)) return CO_COLUMNS[field]
  throw new Error(`invalid bank field: ${region}.${field}`)
}

function cleanText(value: unknown): string | null {
  const text = String(value || '').trim()
  return text || null
}

function normalizeAccountType(value: unknown): GiftCoAccountType | null {
  const text = String(value || '')
    .trim()
    .toLowerCase()
  if ((GIFT_CO_ACCOUNT_TYPES as readonly string[]).includes(text)) return text as GiftCoAccountType
  return null
}

function normalizeDocumentType(value: unknown): GiftCoDocumentType | null {
  const text = String(value || '')
    .trim()
    .toUpperCase()
  if ((GIFT_CO_DOCUMENT_TYPES as readonly string[]).includes(text)) return text as GiftCoDocumentType
  return null
}

export function normalizeGiftBankValue(
  region: GiftBankRegion,
  field: GiftBankField,
  value: string | null,
): string | null {
  let next = String(value || '').trim() || null
  if (!next) return null
  if (region === 'de' && (field === 'iban' || field === 'bic')) {
    return next.replace(/\s+/g, '').toUpperCase()
  }
  if (region === 'co' && field === 'accountType') return normalizeAccountType(next)
  if (region === 'co' && field === 'documentType') return normalizeDocumentType(next)
  if (region === 'co' && field === 'accountNumber') return next.replace(/\s+/g, '')
  if (region === 'co' && field === 'phone') return next.replace(/[^\d+]/g, '') || next
  if (region === 'co' && field === 'email') return next.toLowerCase()
  return next
}

export function normalizeGiftBank(row: {
  gift_account_name?: string | null
  gift_iban?: string | null
  gift_bic?: string | null
  gift_purpose?: string | null
  gift_co_account_name?: string | null
  gift_co_bank_name?: string | null
  gift_co_account_type?: string | null
  gift_co_account_number?: string | null
  gift_co_document_type?: string | null
  gift_co_document_number?: string | null
  gift_co_phone?: string | null
  gift_co_email?: string | null
  gift_co_llave?: string | null
  gift_co_purpose?: string | null
} | null): GiftBankSettings {
  if (!row) return { ...EMPTY_GIFT_BANK }
  return {
    accountName: cleanText(row.gift_account_name),
    iban: cleanText(row.gift_iban),
    bic: cleanText(row.gift_bic),
    purpose: cleanText(row.gift_purpose),
    coAccountName: cleanText(row.gift_co_account_name),
    coBankName: cleanText(row.gift_co_bank_name),
    coAccountType: normalizeAccountType(row.gift_co_account_type),
    coAccountNumber: cleanText(row.gift_co_account_number),
    coDocumentType: normalizeDocumentType(row.gift_co_document_type),
    coDocumentNumber: cleanText(row.gift_co_document_number),
    coPhone: cleanText(row.gift_co_phone),
    coEmail: cleanText(row.gift_co_email),
    coLlave: cleanText(row.gift_co_llave),
    coPurpose: cleanText(row.gift_co_purpose),
  }
}

export function giftBankFieldValue(
  bank: GiftBankSettings,
  region: GiftBankRegion,
  field: GiftBankField,
): string {
  if (region === 'de') {
    if (field === 'name') return bank.accountName || ''
    if (field === 'iban') return bank.iban || ''
    if (field === 'bic') return bank.bic || ''
    if (field === 'purpose') return bank.purpose || ''
    return ''
  }
  if (field === 'name') return bank.coAccountName || ''
  if (field === 'bankName') return bank.coBankName || ''
  if (field === 'accountType') return bank.coAccountType || ''
  if (field === 'accountNumber') return bank.coAccountNumber || ''
  if (field === 'documentType') return bank.coDocumentType || ''
  if (field === 'documentNumber') return bank.coDocumentNumber || ''
  if (field === 'phone') return bank.coPhone || ''
  if (field === 'email') return bank.coEmail || ''
  if (field === 'llave') return bank.coLlave || ''
  if (field === 'purpose') return bank.coPurpose || ''
  return ''
}

/** EPC QR / Girocode payload for SEPA transfers. Needs name + IBAN. Unused on the public site for now. */
export function buildEpcQrPayload(bank: GiftBankSettings): string | null {
  const name = (bank.accountName || '').slice(0, 70)
  const iban = (bank.iban || '').replace(/\s+/g, '').toUpperCase()
  if (!name || !iban) return null
  const bic = (bank.bic || '').replace(/\s+/g, '').toUpperCase()
  const purpose = (bank.purpose || '').slice(0, 140)
  return ['BCD', '002', '1', 'SCT', bic, name, iban, '', '', '', purpose].join('\n')
}

export function giftBankQrImageUrl(bank: GiftBankSettings, size = 220): string | null {
  const payload = buildEpcQrPayload(bank)
  if (!payload) return null
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=12&ecc=M&data=${encodeURIComponent(payload)}`
}

export function formatIbanDisplay(iban: string): string {
  return iban.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim()
}

export function formatCoAccountNumber(value: string): string {
  return value.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim()
}

const CO_QR_REQUIRED: GiftBankCoField[] = [
  'name',
  'bankName',
  'accountType',
  'accountNumber',
  'documentType',
  'documentNumber',
  'phone',
]

export const GIFT_CO_QR_FIELDS = CO_QR_REQUIRED

export function isGiftCoTransferComplete(bank: GiftBankSettings): boolean {
  return CO_QR_REQUIRED.every((field) => Boolean(giftBankFieldValue(bank, 'co', field)))
}

function tlv(tag: string, value: string): string {
  const bytes = new TextEncoder().encode(value)
  return `${tag}${String(bytes.length).padStart(2, '0')}${value}`
}

function crc16ccitt(payload: string): string {
  const bytes = new TextEncoder().encode(payload)
  let crc = 0xffff
  for (const byte of bytes) {
    crc ^= byte << 8
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

function clipBytes(value: string, max: number): string {
  const encoder = new TextEncoder()
  const decoder = new TextDecoder()
  const bytes = encoder.encode(value)
  if (bytes.length <= max) return value
  return decoder.decode(bytes.slice(0, max)).replace(/\uFFFD$/g, '').trim()
}

function colombianMobile(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('57')) return digits.slice(2)
  return digits
}

/** EMVCo merchant-presented QR with Bre-B llaves and transfer reference. */
export function buildCoTransferQrPayload(bank: GiftBankSettings): string | null {
  if (!isGiftCoTransferComplete(bank)) return null

  const name = clipBytes(bank.coAccountName || '', 25)
  const city = clipBytes('Barranquilla', 15)
  const purpose = clipBytes(bank.coPurpose || '', 25)
  const phone = colombianMobile(bank.coPhone || '')
  const documentNumber = (bank.coDocumentNumber || '').replace(/\s+/g, '')
  const accountTypeCode = bank.coAccountType === 'corriente' ? '02' : '01'
  const accountRef = clipBytes(
    [bank.coBankName, accountTypeCode === '02' ? 'Corriente' : 'Ahorros', bank.coAccountNumber].join(' '),
    25,
  )

  const llaveParts = [
    tlv('00', 'CO.COM.RBM.LLA'),
    tlv('01', documentNumber),
    tlv('02', phone),
  ]
  if (bank.coEmail) llaveParts.push(tlv('03', clipBytes(bank.coEmail, 99)))
  if (bank.coLlave) llaveParts.push(tlv('04', clipBytes(bank.coLlave, 99)))

  const extraParts = [tlv('05', accountRef)]
  if (purpose) extraParts.push(tlv('08', purpose))

  const payload =
    tlv('00', '01') +
    tlv('01', '11') +
    tlv('26', llaveParts.join('')) +
    tlv('52', '0000') +
    tlv('53', 'COP') +
    tlv('58', 'CO') +
    tlv('59', name) +
    tlv('60', city) +
    tlv('62', extraParts.join('')) +
    '6304'

  return payload + crc16ccitt(payload)
}

export function giftCoQrImageUrl(bank: GiftBankSettings, size = 240): string | null {
  const payload = buildCoTransferQrPayload(bank)
  if (!payload) return null
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=12&ecc=M&data=${encodeURIComponent(payload)}`
}
