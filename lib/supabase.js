const { createClient } = require('@supabase/supabase-js');

let supabase = null;
let clientSignature = '';

/** Clé serveur : service_role (contourne RLS, usage exclusif backend) ou anon si absente. */
function getKeyAndMode() {
  const service = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (service) return { key: service, mode: 'service_role' };
  const anon = (process.env.SUPABASE_ANON_KEY || '').trim();
  if (anon) return { key: anon, mode: 'anon' };
  return null;
}

function getSupabase() {
  const url = (process.env.SUPABASE_URL || '').trim();
  const keyInfo = getKeyAndMode();
  if (!url || !keyInfo) return null;
  const sig = `${url}\0${keyInfo.mode}\0${keyInfo.key.slice(0, 12)}`;
  if (!supabase || clientSignature !== sig) {
    supabase = createClient(url, keyInfo.key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    clientSignature = sig;
  }
  return supabase;
}

function isConfigured() {
  const url = (process.env.SUPABASE_URL || '').trim();
  return !!(url && getKeyAndMode());
}

function getAuthMode() {
  return getKeyAndMode()?.mode || null;
}

function formatSupabaseError(err) {
  if (!err || typeof err !== 'object') return err;
  const parts = [err.message || String(err)];
  if (err.details) parts.push(err.details);
  if (err.hint) parts.push(err.hint);
  if (err.code) parts.push(`code=${err.code}`);
  return parts.filter(Boolean).join(' — ');
}

async function saveContact(data) {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from('contact').insert({
    nom: data.nom || '',
    email: data.email || '',
    telephone: data.telephone || '',
    ville: data.ville || '',
    services: data.services || '',
    message: data.message || '',
  });
  if (error) throw error;
}

async function saveDevis(data) {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from('devis').insert({
    nom: data.nom || '',
    email: data.email || '',
    telephone: data.telephone || '',
    services: data.services || '',
    marque: data.marque || '',
    quantite: data.quantite || '',
    date_souhaitee: data.date || '',
    description: data.description || '',
  });
  if (error) throw error;
}

async function saveWhatsappMessage(data) {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.from('whatsapp_messages').insert({
    phone: data.phone || '',
    direction: data.direction || '',
    body: data.body || '',
    msg_type: data.msg_type || 'text',
    metadata: data.metadata || null,
  });
  if (error) throw error;
}

async function saveWhatsappConversation(data) {
  const sb = getSupabase();
  if (!sb) return;
  const row = {
    phone: data.phone,
    current_step: data.current_step || 'welcome',
    updated_at: new Date().toISOString(),
  };
  const { error } = await sb.from('whatsapp_conversations').upsert(row, { onConflict: 'phone' });
  if (error) throw error;
}

module.exports = {
  getSupabase,
  isConfigured,
  getAuthMode,
  formatSupabaseError,
  saveContact,
  saveDevis,
  saveWhatsappMessage,
  saveWhatsappConversation,
};
