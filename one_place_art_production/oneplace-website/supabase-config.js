// ==========================================================
// One Place Art Production — Supabase Helpers
// ==========================================================

const SUPABASE_URL    = 'https://kedyasshzdeihelnnnjo.supabase.co';
const SUPABASE_KEY    = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtlZHlhc3NoemRlaWhlbG5ubmpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE5NTI1NTQsImV4cCI6MjEwNzUyODU1NH0.eUJSHlOaPMBIzgJE1PNV0CoJAlY5dZCXV_gpr4dab_Q';
const SUPABASE_TABLE  = 'partners';
const SUPABASE_BUCKET = 'partner-logos';
const CRM_TABLE       = 'crm_companies';

const _sbHeaders = {
  'apikey': SUPABASE_KEY,
  'Authorization': 'Bearer ' + SUPABASE_KEY
};

// ---------- Generic helpers ----------
async function sbRequest(path, options = {}) {
  try {
    const res = await fetch(SUPABASE_URL + path, {
      ...options,
      headers: { ..._sbHeaders, ...(options.headers || {}) }
    });
    if (!res.ok) {
      const err = await res.text();
      console.error('[sbRequest]', res.status, path, err);
      return { ok: false, status: res.status, error: err, data: null };
    }
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('application/json') ? await res.json() : null;
    return { ok: true, status: res.status, data };
  } catch (e) {
    console.error('[sbRequest] exception', e);
    return { ok: false, status: 0, error: String(e), data: null };
  }
}

// ---------- PARTNERS ----------
async function sbSelect(orderBy = 'created_at.desc') {
  return sbRequest(`/rest/v1/${SUPABASE_TABLE}?select=*&order=${orderBy}`);
}
async function sbInsert(row) {
  const r = await sbRequest(`/rest/v1/${SUPABASE_TABLE}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
    body: JSON.stringify(row)
  });
  if (r.ok && Array.isArray(r.data)) r.data = r.data[0];
  return r;
}
async function sbDelete(id) {
  return sbRequest(`/rest/v1/${SUPABASE_TABLE}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
}
async function sbUploadFile(file, folder = 'logos') {
  try {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2,8)}.${ext}`;
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${fileName}`, {
      method: 'POST',
      headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY, 'x-upsert': 'true' },
      body: file
    });
    if (!res.ok) return { ok: false, status: res.status, error: await res.text(), url: null };
    return { ok: true, url: `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${fileName}` };
  } catch (e) { return { ok: false, status: 0, error: String(e), url: null }; }
}

// ---------- CRM ----------
async function crmSelectAll() {
  return sbRequest(`/rest/v1/${CRM_TABLE}?select=*&order=created_at.desc`);
}

async function crmInsert(row) {
  const r = await sbRequest(`/rest/v1/${CRM_TABLE}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
    body: JSON.stringify(row)
  });
  if (r.ok && Array.isArray(r.data)) r.data = r.data[0];
  return r;
}

async function crmUpdate(id, patch) {
  const r = await sbRequest(`/rest/v1/${CRM_TABLE}?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
    body: JSON.stringify(patch)
  });
  if (r.ok && Array.isArray(r.data)) r.data = r.data[0];
  return r;
}

async function crmDelete(id) {
  return sbRequest(`/rest/v1/${CRM_TABLE}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
}

async function crmBulkInsert(rows) {
  return sbRequest(`/rest/v1/${CRM_TABLE}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
    body: JSON.stringify(rows)
  });
}

// ---------- تحويل بيانات SEED القديمة إلى صفوف صالحة ----------
function crmSeedToRows(seedArray) {
  return seedArray.map(c => ({
    name: c.name,
    category: c.category,
    country: c.country,
    priority: c.priority,
    website: c.website,
    email: c.email,
    phone: c.phone,
    linkedin: c.linkedin,
    address: c.address,
    contact_name: c.contact_name,
    works: c.works,
    notes: c.notes,
    status: c.status,
    assigned_to: c.assigned_to,
    contact_date: c.contact_date || null,
    contact_notes: c.contact_notes
  }));
}
