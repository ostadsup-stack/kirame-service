const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '..', 'whatsapp-data.json');

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    return { conversations: {}, messages: [] };
  }
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    return { conversations: {}, messages: [] };
  }
}

function saveDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

let _initialized = false;
function ensureDb() {
  if (_initialized) return Promise.resolve();
  _initialized = true;
  return Promise.resolve();
}

async function saveMessage(phone, direction, body, msgType = 'text', metadata = null) {
  const data = loadDb();
  data.messages = data.messages || [];
  data.messages.push({
    id: Date.now() + Math.random(),
    phone,
    direction,
    body: body || '',
    msg_type: msgType,
    metadata,
    created_at: Math.floor(Date.now() / 1000),
  });
  saveDb(data);
  try {
    const supabase = require('../lib/supabase');
    if (supabase.isConfigured()) {
      await supabase.saveWhatsappMessage({ phone, direction, body, msg_type: msgType, metadata });
    }
  } catch (e) {
    const supabase = require('../lib/supabase');
    console.error('Supabase whatsapp message:', supabase.formatSupabaseError(e));
  }
}

function getConversation(phone) {
  const data = loadDb();
  data.conversations = data.conversations || {};
  return data.conversations[phone] || null;
}

async function setConversationStep(phone, step) {
  const data = loadDb();
  data.conversations = data.conversations || {};
  data.conversations[phone] = {
    phone,
    current_step: step,
    updated_at: Math.floor(Date.now() / 1000),
  };
  saveDb(data);
  try {
    const supabase = require('../lib/supabase');
    if (supabase.isConfigured()) {
      await supabase.saveWhatsappConversation({ phone, current_step: step });
    }
  } catch (e) {
    const supabase = require('../lib/supabase');
    console.error('Supabase whatsapp conversation:', supabase.formatSupabaseError(e));
  }
}

function getMessages(phone, limit = 50) {
  const data = loadDb();
  data.messages = data.messages || [];
  return data.messages
    .filter((m) => m.phone === phone)
    .sort((a, b) => (b.created_at || 0) - (a.created_at || 0))
    .slice(0, limit);
}

module.exports = {
  ensureDb,
  saveMessage,
  getConversation,
  setConversationStep,
  getMessages,
};
