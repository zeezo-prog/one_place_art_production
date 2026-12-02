// ==========================================================
// One Place Art Production — Supabase Helpers
// ==========================================================

const SUPABASE_URL    = 'https://kedyasshzdeihelnnnjo.supabase.co';
const SUPABASE_KEY    = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtlZHlhc3NoemRlaWhlbG5ubmpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE5NTI1NTQsImV4cCI6MjEwNzUyODU1NH0.eUJSHlOaPMBIzgJE1PNV0CoJAlY5dZCXV_gpr4dab_Q';
const SUPABASE_TABLE  = 'partners';
const SUPABASE_BUCKET = 'partner-logos';

const _sbHeaders = {
  'apikey': SUPABASE_KEY,
  'Authorization': 'Bearer ' + SUPABASE_KEY
};

// ---------- SELECT ----------
async function sbSelect(orderBy = 'created_at.desc') {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?select=*&order=${orderBy}`,
      { headers: _sbHeaders }
    );
    if (!res.ok) {
      const err = await res.text();
      console.error('[sbSelect]', res.status, err);
      return { ok: false, status: res.status, error: err, data: [] };
    }
    return { ok: true, status: res.status, data: await res.json() };
  } catch (e) {
    console.error('[sbSelect] exception', e);
    return { ok: false, status: 0, error: String(e), data: [] };
  }
}

// ---------- INSERT ----------
async function sbInsert(row) {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`,
      {
        method: 'POST',
        headers: {
          ..._sbHeaders,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify(row)
      }
    );
    if (!res.ok) {
      const err = await res.text();
      console.error('[sbInsert]', res.status, err);
      return { ok: false, status: res.status, error: err, data: null };
    }
    const data = await res.json();
    return { ok: true, status: res.status, data: Array.isArray(data) ? data[0] : data };
  } catch (e) {
    console.error('[sbInsert] exception', e);
    return { ok: false, status: 0, error: String(e), data: null };
  }
}

// ---------- DELETE ----------
async function sbDelete(id) {
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${encodeURIComponent(id)}`,
      { method: 'DELETE', headers: _sbHeaders }
    );
    if (!res.ok) {
      const err = await res.text();
      console.error('[sbDelete]', res.status, err);
      return { ok: false, status: res.status, error: err };
    }
    return { ok: true, status: res.status };
  } catch (e) {
    console.error('[sbDelete] exception', e);
    return { ok: false, status: 0, error: String(e) };
  }
}

// ---------- UPLOAD FILE ----------
async function sbUploadFile(file, folder = 'logos') {
  try {
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2,8)}.${ext}`;

    const res = await fetch(
      `${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${fileName}`,
      {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': 'Bearer ' + SUPABASE_KEY,
          'x-upsert': 'true'
        },
        body: file
      }
    );

    if (!res.ok) {
      const err = await res.text();
      console.error('[sbUploadFile]', res.status, err);
      return { ok: false, status: res.status, error: err, url: null };
    }

    return {
      ok: true,
      url: `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_BUCKET}/${fileName}`
    };
  } catch (e) {
    console.error('[sbUploadFile] exception', e);
    return { ok: false, status: 0, error: String(e), url: null };
  }
}
