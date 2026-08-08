import { createServerSupabase } from '@/lib/supabase-server'

export const CHECKLIST_STATUSES = ['DONE', 'OPEN'] as const
export type ChecklistStatus = (typeof CHECKLIST_STATUSES)[number]

export const CHECKLIST_PAY_STATUSES = ['payed', 'not_yet_payed', 'no_payment_required'] as const
export type ChecklistPayStatus = (typeof CHECKLIST_PAY_STATUSES)[number]

export const CHECKLIST_PICKUP_STATUSES = [
  'picked_up',
  'not_yet_picked_up',
  'no_pickup_required',
] as const
export type ChecklistPickupStatus = (typeof CHECKLIST_PICKUP_STATUSES)[number]

export const CHECKLIST_ORDERED_STATUSES = [
  'ordered',
  'not_yet_ordered',
  'order_not_required',
] as const
export type ChecklistOrderedStatus = (typeof CHECKLIST_ORDERED_STATUSES)[number]

export const CHECKLIST_PRIORITIES = ['low', 'medium', 'high', 'very_high', 'after_wedding'] as const
export type ChecklistPriority = (typeof CHECKLIST_PRIORITIES)[number]

/** Filter chips omit “not required” values; `partial` is derived from down payment */
export const CHECKLIST_PAY_FILTERS = ['payed', 'not_yet_payed', 'partial'] as const
export type ChecklistPayFilter = (typeof CHECKLIST_PAY_FILTERS)[number] | 'all'
export const CHECKLIST_PICKUP_FILTERS = ['picked_up', 'not_yet_picked_up'] as const
export const CHECKLIST_ORDERED_FILTERS = ['ordered', 'not_yet_ordered'] as const

export const CHECKLIST_BUCKET = 'checklist-files'

export type ChecklistCategory = {
  id: string
  slug: string
  name: string
  description: string
  sort_order: number
  created_at: string
  updated_at: string
}

export type ChecklistItem = {
  id: string
  category_id: string
  name: string
  description: string
  status: ChecklistStatus
  priority: ChecklistPriority
  pay_status: ChecklistPayStatus
  pick_up_status: ChecklistPickupStatus
  ordered_status: ChecklistOrderedStatus
  costs: number
  down_payment: number | null
  sort_order: number
  created_at: string
  updated_at: string
}

export type ChecklistFile = {
  id: string
  checklist_item_id: string | null
  storage_path: string
  file_name: string
  mime_type: string
  size_bytes: number
  created_at: string
}

export type ChecklistItemWithMeta = ChecklistItem & {
  category?: ChecklistCategory | null
  files: ChecklistFile[]
}

function db() {
  return createServerSupabase()
}

export function isChecklistStatus(v: string): v is ChecklistStatus {
  return (CHECKLIST_STATUSES as readonly string[]).includes(v)
}

/** Map legacy PENDING (and unknown) to OPEN for display/toggles. */
export function normalizeChecklistStatus(v: string): ChecklistStatus {
  return v === 'DONE' ? 'DONE' : 'OPEN'
}

export function isChecklistPayStatus(v: string): v is ChecklistPayStatus {
  return (CHECKLIST_PAY_STATUSES as readonly string[]).includes(v)
}

export function isChecklistPickupStatus(v: string): v is ChecklistPickupStatus {
  return (CHECKLIST_PICKUP_STATUSES as readonly string[]).includes(v)
}

export function isChecklistOrderedStatus(v: string): v is ChecklistOrderedStatus {
  return (CHECKLIST_ORDERED_STATUSES as readonly string[]).includes(v)
}

export function isChecklistPriority(v: string): v is ChecklistPriority {
  return (CHECKLIST_PRIORITIES as readonly string[]).includes(v)
}

export function normalizeChecklistPriority(v: string | null | undefined): ChecklistPriority {
  return isChecklistPriority(String(v || '')) ? (v as ChecklistPriority) : 'low'
}

/** Parse money input; empty optional fields become null. */
export function parseChecklistMoney(
  value: FormDataEntryValue | null | undefined,
  optional?: false,
): { ok: true; value: number } | { ok: false; error: string }
export function parseChecklistMoney(
  value: FormDataEntryValue | null | undefined,
  optional: true,
): { ok: true; value: number | null } | { ok: false; error: string }
export function parseChecklistMoney(
  value: FormDataEntryValue | null | undefined,
  optional = false,
): { ok: true; value: number | null } | { ok: false; error: string } {
  const raw = String(value ?? '').trim().replace(',', '.')
  if (!raw) {
    return optional ? { ok: true as const, value: null } : { ok: true as const, value: 0 }
  }
  const num = Number(raw)
  if (!Number.isFinite(num) || num < 0) {
    return { ok: false as const, error: 'Invalid amount' }
  }
  return { ok: true as const, value: Math.round(num * 100) / 100 }
}

export function checklistItemCosts(item: Pick<ChecklistItem, 'costs'>): number {
  const n = Number(item.costs)
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function checklistItemDownPayment(
  item: Pick<ChecklistItem, 'down_payment'>,
): number | null {
  if (item.down_payment === null || item.down_payment === undefined) return null
  const n = Number(item.down_payment)
  return Number.isFinite(n) ? n : null
}

/** Outstanding: costs − down_payment when down payment set, else full costs. Fully paid → 0. */
export function checklistItemOutstanding(
  item: Pick<ChecklistItem, 'costs' | 'down_payment' | 'pay_status'>,
): number {
  if (item.pay_status === 'no_payment_required' || item.pay_status === 'payed') return 0
  const costs = checklistItemCosts(item)
  if (costs <= 0) return 0
  const down = checklistItemDownPayment(item)
  if (down === null) return costs
  return Math.max(0, Math.round((costs - down) * 100) / 100)
}

/** Partially paid: still open, some down payment made, amount still outstanding. */
export function isChecklistPartiallyPaid(
  item: Pick<ChecklistItem, 'costs' | 'down_payment' | 'pay_status'>,
): boolean {
  if (item.pay_status !== 'not_yet_payed') return false
  const down = checklistItemDownPayment(item) ?? 0
  return down > 0 && checklistItemOutstanding(item) > 0
}

export function isChecklistPayFilter(value: string): value is ChecklistPayFilter {
  return value === 'all' || (CHECKLIST_PAY_FILTERS as readonly string[]).includes(value)
}

/** `not_yet_payed` includes unpaid and partially paid; `partial` is only partial. */
export function matchesChecklistPayFilter(
  item: Pick<ChecklistItem, 'costs' | 'down_payment' | 'pay_status'>,
  filter: ChecklistPayFilter,
): boolean {
  if (filter === 'all') return true
  if (filter === 'payed') return item.pay_status === 'payed'
  if (filter === 'partial') return isChecklistPartiallyPaid(item)
  if (filter === 'not_yet_payed') return item.pay_status === 'not_yet_payed'
  return true
}

export function checklistItemPaid(
  item: Pick<ChecklistItem, 'costs' | 'down_payment' | 'pay_status'>,
): number {
  if (item.pay_status === 'no_payment_required') return 0
  const costs = checklistItemCosts(item)
  if (costs <= 0) return 0
  if (item.pay_status === 'payed') return costs
  const down = checklistItemDownPayment(item)
  if (down === null) return 0
  return Math.min(costs, Math.max(0, down))
}

export function computeChecklistCostStats(
  items: Pick<ChecklistItem, 'costs' | 'down_payment' | 'pay_status'>[],
) {
  let totalCosts = 0
  let paidAlready = 0
  let outstanding = 0
  for (const item of items) {
    if (item.pay_status === 'no_payment_required') continue
    const costs = checklistItemCosts(item)
    if (costs <= 0) continue
    totalCosts += costs
    paidAlready += checklistItemPaid(item)
    outstanding += checklistItemOutstanding(item)
  }
  return {
    totalCosts: Math.round(totalCosts * 100) / 100,
    paidAlready: Math.round(paidAlready * 100) / 100,
    outstanding: Math.round(outstanding * 100) / 100,
  }
}

export function formatChecklistMoney(amount: number, locale = 'de-DE') {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

export async function listChecklistCategories(): Promise<ChecklistCategory[]> {
  const supabase = db()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('checklist_categories')
    .select('*')
    .order('sort_order', { ascending: true })
  if (error) {
    console.error('listChecklistCategories', error.message)
    return []
  }
  return (data || []) as ChecklistCategory[]
}

export async function listChecklistItems(): Promise<ChecklistItem[]> {
  const supabase = db()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('checklist_items')
    .select('*')
    .order('sort_order', { ascending: true })
  if (error) {
    console.error('listChecklistItems', error.message)
    return []
  }
  return (data || []) as ChecklistItem[]
}

export async function listChecklistFiles(): Promise<ChecklistFile[]> {
  const supabase = db()
  if (!supabase) return []
  const { data, error } = await supabase
    .from('checklist_files')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) {
    console.error('listChecklistFiles', error.message)
    return []
  }
  return (data || []) as ChecklistFile[]
}

export async function createChecklistCategory(input: {
  name: string
  description?: string
  slug?: string
  sort_order?: number
}) {
  const supabase = db()
  if (!supabase) return { ok: false as const, error: 'Supabase not configured' }
  const name = input.name.trim()
  if (!name) return { ok: false as const, error: 'Name required' }
  const slug =
    (input.slug || name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `cat-${Date.now()}`
  const existing = await listChecklistCategories()
  const maxPos = existing.length + 1
  let sort_order =
    typeof input.sort_order === 'number' && Number.isFinite(input.sort_order)
      ? Math.floor(input.sort_order)
      : maxPos
  if (sort_order < 1) sort_order = 1
  if (sort_order > maxPos) sort_order = maxPos

  // Insert at position N: bump current N, N+1, … by +1 (high → low)
  const toBump = existing
    .filter((c) => c.sort_order >= sort_order)
    .sort((a, b) => b.sort_order - a.sort_order)
  for (const cat of toBump) {
    const { error: bumpErr } = await supabase
      .from('checklist_categories')
      .update({ sort_order: cat.sort_order + 1, updated_at: new Date().toISOString() })
      .eq('id', cat.id)
    if (bumpErr) return { ok: false as const, error: bumpErr.message }
  }

  const { data, error } = await supabase
    .from('checklist_categories')
    .insert({
      name,
      slug,
      description: (input.description || '').trim(),
      sort_order,
      updated_at: new Date().toISOString(),
    })
    .select('*')
    .single()
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const, category: data as ChecklistCategory }
}

export async function updateChecklistCategory(
  id: string,
  input: { name: string; description?: string },
) {
  const supabase = db()
  if (!supabase) return { ok: false as const, error: 'Supabase not configured' }
  const name = input.name.trim()
  if (!name) return { ok: false as const, error: 'Name required' }
  const { error } = await supabase
    .from('checklist_categories')
    .update({
      name,
      description: (input.description || '').trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export async function moveChecklistCategory(id: string, direction: 'up' | 'down') {
  const supabase = db()
  if (!supabase) return { ok: false as const, error: 'Supabase not configured' }
  const categories = await listChecklistCategories()
  const index = categories.findIndex((c) => c.id === id)
  if (index < 0) return { ok: false as const, error: 'Category not found' }
  const swapIndex = direction === 'up' ? index - 1 : index + 1
  if (swapIndex < 0 || swapIndex >= categories.length) {
    return { ok: false as const, error: 'Cannot move further' }
  }
  const current = categories[index]
  const neighbor = categories[swapIndex]
  const now = new Date().toISOString()
  const { error: errA } = await supabase
    .from('checklist_categories')
    .update({ sort_order: neighbor.sort_order, updated_at: now })
    .eq('id', current.id)
  if (errA) return { ok: false as const, error: errA.message }
  const { error: errB } = await supabase
    .from('checklist_categories')
    .update({ sort_order: current.sort_order, updated_at: now })
    .eq('id', neighbor.id)
  if (errB) return { ok: false as const, error: errB.message }
  return { ok: true as const }
}

export async function deleteChecklistCategory(id: string) {
  const supabase = db()
  if (!supabase) return { ok: false as const, error: 'Supabase not configured' }
  const { count } = await supabase
    .from('checklist_items')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', id)
  if ((count || 0) > 0) {
    return { ok: false as const, error: 'Category still has items' }
  }
  const { error } = await supabase.from('checklist_categories').delete().eq('id', id)
  if (error) return { ok: false as const, error: error.message }

  // Keep positions contiguous 1..n
  const remaining = await listChecklistCategories()
  const now = new Date().toISOString()
  for (let i = 0; i < remaining.length; i++) {
    const desired = i + 1
    if (remaining[i].sort_order === desired) continue
    const { error: renumberErr } = await supabase
      .from('checklist_categories')
      .update({ sort_order: desired, updated_at: now })
      .eq('id', remaining[i].id)
    if (renumberErr) return { ok: false as const, error: renumberErr.message }
  }
  return { ok: true as const }
}

export async function createChecklistItem(input: {
  category_id: string
  name: string
  description?: string
  status?: ChecklistStatus
  priority?: ChecklistPriority
  pay_status?: ChecklistPayStatus
  pick_up_status?: ChecklistPickupStatus
  ordered_status?: ChecklistOrderedStatus
  costs?: number
  down_payment?: number | null
}) {
  const supabase = db()
  if (!supabase) return { ok: false as const, error: 'Supabase not configured' }
  const name = input.name.trim()
  if (!name) return { ok: false as const, error: 'Name required' }
  if (!input.category_id) return { ok: false as const, error: 'Category required' }
  const costs = input.costs ?? 0
  const down_payment = input.down_payment ?? null
  if (costs < 0 || (down_payment !== null && down_payment < 0)) {
    return { ok: false as const, error: 'Invalid amount' }
  }
  const { data: siblings } = await supabase
    .from('checklist_items')
    .select('sort_order')
    .eq('category_id', input.category_id)
  const sort_order = siblings?.length
    ? Math.max(...siblings.map((s: { sort_order: number }) => s.sort_order)) + 1
    : 1
  const { data, error } = await supabase
    .from('checklist_items')
    .insert({
      category_id: input.category_id,
      name,
      description: (input.description || '').trim(),
      status: input.status || 'OPEN',
      priority: input.priority || 'low',
      pay_status: input.pay_status || 'no_payment_required',
      pick_up_status: input.pick_up_status || 'no_pickup_required',
      ordered_status: input.ordered_status || 'order_not_required',
      costs,
      down_payment,
      sort_order,
      updated_at: new Date().toISOString(),
    })
    .select('*')
    .single()
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const, item: data as ChecklistItem }
}

export async function updateChecklistItem(
  id: string,
  input: {
    category_id: string
    name: string
    description?: string
    status: ChecklistStatus
    priority: ChecklistPriority
    pay_status: ChecklistPayStatus
    pick_up_status: ChecklistPickupStatus
    ordered_status: ChecklistOrderedStatus
    costs: number
    down_payment: number | null
  },
) {
  const supabase = db()
  if (!supabase) return { ok: false as const, error: 'Supabase not configured' }
  const name = input.name.trim()
  if (!name) return { ok: false as const, error: 'Name required' }
  if (input.costs < 0 || (input.down_payment !== null && input.down_payment < 0)) {
    return { ok: false as const, error: 'Invalid amount' }
  }
  const { error } = await supabase
    .from('checklist_items')
    .update({
      category_id: input.category_id,
      name,
      description: (input.description || '').trim(),
      status: input.status,
      priority: input.priority,
      pay_status: input.pay_status,
      pick_up_status: input.pick_up_status,
      ordered_status: input.ordered_status,
      costs: input.costs,
      down_payment: input.down_payment,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export async function toggleChecklistItemStatus(id: string) {
  const supabase = db()
  if (!supabase) return { ok: false as const, error: 'Supabase not configured' }
  const { data, error } = await supabase
    .from('checklist_items')
    .select('status')
    .eq('id', id)
    .maybeSingle()
  if (error) return { ok: false as const, error: error.message }
  if (!data) return { ok: false as const, error: 'Item not found' }
  const next: ChecklistStatus = normalizeChecklistStatus(String(data.status)) === 'DONE' ? 'OPEN' : 'DONE'
  const { error: upErr } = await supabase
    .from('checklist_items')
    .update({ status: next, updated_at: new Date().toISOString() })
    .eq('id', id)
  if (upErr) return { ok: false as const, error: upErr.message }
  return { ok: true as const, status: next }
}

export async function deleteChecklistItem(id: string) {
  const supabase = db()
  if (!supabase) return { ok: false as const, error: 'Supabase not configured' }
  const files = await listChecklistFiles()
  const itemFiles = files.filter((f) => f.checklist_item_id === id)
  if (itemFiles.length) {
    await supabase.storage.from(CHECKLIST_BUCKET).remove(itemFiles.map((f) => f.storage_path))
  }
  const { error } = await supabase.from('checklist_items').delete().eq('id', id)
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}

export async function bulkDeleteChecklistItems(ids: string[]) {
  const unique = [...new Set(ids.map((id) => id.trim()).filter(Boolean))]
  if (!unique.length) return { ok: false as const, error: 'No selection' }
  for (const id of unique) {
    const result = await deleteChecklistItem(id)
    if (!result.ok) return result
  }
  return { ok: true as const, count: unique.length }
}

export async function uploadChecklistFile(input: {
  file: File
  checklist_item_id?: string | null
}) {
  const supabase = db()
  if (!supabase) return { ok: false as const, error: 'Supabase not configured' }
  const file = input.file
  if (!file || !file.size) return { ok: false as const, error: 'No file' }
  const safeName = file.name.replace(/[^\w.\-()+ ]+/g, '_').slice(0, 120) || 'file'
  const folder = input.checklist_item_id || 'general'
  const storage_path = `${folder}/${Date.now()}-${safeName}`
  const buffer = Buffer.from(await file.arrayBuffer())
  const { error: upErr } = await supabase.storage.from(CHECKLIST_BUCKET).upload(storage_path, buffer, {
    contentType: file.type || 'application/octet-stream',
    upsert: false,
  })
  if (upErr) return { ok: false as const, error: upErr.message }
  const { data, error } = await supabase
    .from('checklist_files')
    .insert({
      checklist_item_id: input.checklist_item_id || null,
      storage_path,
      file_name: file.name || safeName,
      mime_type: file.type || 'application/octet-stream',
      size_bytes: file.size,
    })
    .select('*')
    .single()
  if (error) {
    await supabase.storage.from(CHECKLIST_BUCKET).remove([storage_path])
    return { ok: false as const, error: error.message }
  }
  return { ok: true as const, file: data as ChecklistFile }
}

export async function deleteChecklistFile(id: string) {
  const supabase = db()
  if (!supabase) return { ok: false as const, error: 'Supabase not configured' }
  const { data, error } = await supabase.from('checklist_files').select('*').eq('id', id).maybeSingle()
  if (error) return { ok: false as const, error: error.message }
  if (!data) return { ok: false as const, error: 'File not found' }
  const row = data as ChecklistFile
  await supabase.storage.from(CHECKLIST_BUCKET).remove([row.storage_path])
  const { error: delErr } = await supabase.from('checklist_files').delete().eq('id', id)
  if (delErr) return { ok: false as const, error: delErr.message }
  return { ok: true as const }
}

export async function getChecklistFile(id: string) {
  const supabase = db()
  if (!supabase) return null
  const { data } = await supabase.from('checklist_files').select('*').eq('id', id).maybeSingle()
  return (data as ChecklistFile) || null
}

export function buildChecklistItemsWithMeta(
  items: ChecklistItem[],
  categories: ChecklistCategory[],
  files: ChecklistFile[],
): ChecklistItemWithMeta[] {
  const catMap = new Map(categories.map((c) => [c.id, c]))
  return items.map((item) => ({
    ...item,
    category: catMap.get(item.category_id) || null,
    files: files.filter((f) => f.checklist_item_id === item.id),
  }))
}
