// ==========================================================
// One Place Art Production — Supabase + Auth Helpers
// ==========================================================

const SUPABASE_URL    = 'https://kedyasshzdeihelnnnjo.supabase.co';
const SUPABASE_KEY    = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtlZHlhc3NoemRlaWhlbG5ubmpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE5NTI1NTQsImV4cCI6MjEwNzUyODU1NH0.eUJSHlOaPMBIzgJE1PNV0CoJAlY5dZCXV_gpr4dab_Q';
const SUPABASE_TABLE  = 'partners';
const SUPABASE_BUCKET = 'partner-logos';
const CRM_TABLE       = 'crm_companies';
const AUTH_KEY        = 'op_auth_session';

// ---------- AUTH ----------
function getSession(){
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s.access_token) return null;
    return s;
  } catch(e){ return null; }
}

async function sbSignIn(email, password){
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok:false, error: data.error_description || data.msg || data.error || 'Login failed' };
    }
    const session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + ((data.expires_in || 3600) * 1000),
      user: data.user
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(session));
    return { ok:true, session };
  } catch(e){ return { ok:false, error:String(e) }; }
}

async function sbRefresh(){
  const s = getSession();
  if (!s || !s.refresh_token) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token })
    });
    if (!res.ok) { localStorage.removeItem(AUTH_KEY); return null; }
    const data = await res.json();
    const session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + ((data.expires_in || 3600) * 1000),
      user: data.user
    };
    localStorage.setItem(AUTH_KEY, JSON.stringify(session));
    return session;
  } catch(e){ return null; }
}

async function sbSignOut(){
  const s = getSession();
  if (s && s.access_token) {
    try {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + s.access_token }
      });
    } catch(e){}
  }
  localStorage.removeItem(AUTH_KEY);
}

async function ensureSession(){
  let s = getSession();
  if (!s) return null;
  if (s.expires_at && s.expires_at < Date.now() + 60000) {
    s = await sbRefresh();
  }
  return s;
}

function authHeaders(){
  const s = getSession();
  return {
    'apikey': SUPABASE_KEY,
    'Authorization': 'Bearer ' + (s && s.access_token ? s.access_token : SUPABASE_KEY)
  };
}

// ---------- GENERIC REQUEST ----------
async function sbRequest(path, options = {}){
  try {
    const res = await fetch(SUPABASE_URL + path, {
      ...options,
      headers: { ...authHeaders(), ...(options.headers || {}) }
    });
    if (!res.ok){
      const err = await res.text();
      console.error('[sbRequest]', res.status, path, err);
      return { ok:false, status: res.status, error: err, data: null };
    }
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('application/json') ? await res.json() : null;
    return { ok:true, status: res.status, data };
  } catch(e){
    console.error('[sbRequest] exception', e);
    return { ok:false, status:0, error: String(e), data: null };
  }
}

// ---------- PARTNERS ----------
async function sbSelect(orderBy = 'created_at.desc'){
  return sbRequest(`/rest/v1/${SUPABASE_TABLE}?select=*&order=${orderBy}`);
}
async function sbInsert(row){
  const r = await sbRequest(`/rest/v1/${SUPABASE_TABLE}`, {
    method: 'POST',
    headers: { 'Content-Type':'application/json', 'Prefer':'return=representation' },
    body: JSON.stringify(row)
  });
  if (r.ok && Array.isArray(r.data)) r.data = r.data[0];
  return r;
}
async function sbDelete(id){
  return sbRequest(`/rest/v1/${SUPABASE_TABLE}?id=eq.${encodeURIComponent(id)}`, { method:'DELETE' });
}
async function sbUploadFile(file, folder = 'logos'){
  try {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2,8)}.${ext}`;
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${fileName}`, {
      method:'POST',
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': 'Bearer ' + (getSession()?.access_token || SUPABASE_KEY),
        'x-upsert': 'true'
      },
      body: file
    });
    if (!res.ok) return { ok:false, error: await res.text(), url:null };
    return { ok:true, url: `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${fileName}` };
  } catch(e){ return { ok:false, error:String(e), url:null }; }
}

// ---------- CRM ----------
async function crmSelectAll(){ return sbRequest(`/rest/v1/${CRM_TABLE}?select=*&order=created_at.desc`); }
async function crmInsert(row){
  const r = await sbRequest(`/rest/v1/${CRM_TABLE}`, {
    method:'POST',
    headers: { 'Content-Type':'application/json', 'Prefer':'return=representation' },
    body: JSON.stringify(row)
  });
  if (r.ok && Array.isArray(r.data)) r.data = r.data[0];
  return r;
}
async function crmUpdate(id, patch){
  const r = await sbRequest(`/rest/v1/${CRM_TABLE}?id=eq.${encodeURIComponent(id)}`, {
    method:'PATCH',
    headers: { 'Content-Type':'application/json', 'Prefer':'return=representation' },
    body: JSON.stringify(patch)
  });
  if (r.ok && Array.isArray(r.data)) r.data = r.data[0];
  return r;
}
async function crmDelete(id){
  return sbRequest(`/rest/v1/${CRM_TABLE}?id=eq.${encodeURIComponent(id)}`, { method:'DELETE' });
}
async function crmBulkInsert(rows){
  return sbRequest(`/rest/v1/${CRM_TABLE}`, {
    method:'POST',
    headers: { 'Content-Type':'application/json', 'Prefer':'return=representation' },
    body: JSON.stringify(rows)
  });
}
function crmSeedToRows(seed){
  return seed.map(c => ({
    name: c.name, category: c.category, country: c.country, priority: c.priority,
    website: c.website, email: c.email, phone: c.phone, linkedin: c.linkedin,
    address: c.address, contact_name: c.contact_name, works: c.works, notes: c.notes,
    status: c.status, assigned_to: c.assigned_to || null,
    contact_date: c.contact_date || null, contact_notes: c.contact_notes || null
  }));
}
