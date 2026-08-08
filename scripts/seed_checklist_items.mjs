import fs from 'fs'
import { createClient } from '@supabase/supabase-js'

const env = fs.readFileSync('.env', 'utf8')
const get = (k) =>
  (env.match(new RegExp('^' + k + '=(.*)$', 'm')) || [])[1]
    ?.trim()
    .replace(/^["']|["']$/g, '')

const url = get('PUBLIC_SUPABASE_URL')
const key = get('SUPABASE_SERVICE_ROLE_KEY')
if (!url || !key) {
  console.error('missing env')
  process.exit(1)
}

const sb = createClient(url, key, { auth: { persistSession: false } })
const { data: cats, error } = await sb.from('checklist_categories').select('id,slug')
if (error) {
  console.error(error)
  process.exit(1)
}
const bySlug = Object.fromEntries(cats.map((c) => [c.slug, c.id]))
const inserts = []
const re =
  /select c\.id, '([^']*(?:''[^']*)*)', '', 'OPEN', 'no_payment_required', 'no_pickup_required', (\d+) from public\.checklist_categories c where c\.slug = '([^']+)'/g
let m
const raw = fs.readFileSync('supabase/migrations/20260808180000_wedding_checklist.sql', 'utf8')
while ((m = re.exec(raw))) {
  inserts.push({
    category_id: bySlug[m[3]],
    name: m[1].replace(/''/g, "'"),
    description: '',
    status: 'OPEN',
    pay_status: 'no_payment_required',
    pick_up_status: 'no_pickup_required',
    sort_order: Number(m[2]),
  })
}
console.log('parsed', inserts.length, 'cats', cats.length)
const { data: existing } = await sb.from('checklist_items').select('category_id,name')
const have = new Set((existing || []).map((e) => e.category_id + '|' + e.name))
const fresh = inserts.filter((i) => i.category_id && !have.has(i.category_id + '|' + i.name))
console.log('to insert', fresh.length)
for (let i = 0; i < fresh.length; i += 50) {
  const chunk = fresh.slice(i, i + 50)
  const { error: e } = await sb.from('checklist_items').insert(chunk)
  if (e) {
    console.error(e)
    process.exit(1)
  }
}
const { count } = await sb.from('checklist_items').select('*', { count: 'exact', head: true })
console.log('total items', count)
