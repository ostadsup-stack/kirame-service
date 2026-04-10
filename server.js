const path = require('path');
const fs = require('fs');

// ——— Chargement robuste de la config ———
const CONFIG = { GOOGLE_SHEET_ID: '', GOOGLE_APPLICATION_CREDENTIALS: '', PORT: 3000, GMAIL_USER: '', GMAIL_APP_PASSWORD: '', WHATSAPP_TOKEN: '', WHATSAPP_PHONE_NUMBER_ID: '', WHATSAPP_VERIFY_TOKEN: '', SUPABASE_URL: '', SUPABASE_ANON_KEY: '', SUPABASE_SERVICE_ROLE_KEY: '' };

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    if (key === 'GOOGLE_SHEET_ID') CONFIG.GOOGLE_SHEET_ID = val;
    if (key === 'GOOGLE_APPLICATION_CREDENTIALS') CONFIG.GOOGLE_APPLICATION_CREDENTIALS = val;
    if (key === 'PORT') CONFIG.PORT = parseInt(val, 10) || 3000;
    if (key === 'GMAIL_USER') CONFIG.GMAIL_USER = val;
    if (key === 'GMAIL_APP_PASSWORD') CONFIG.GMAIL_APP_PASSWORD = val;
    if (key === 'WHATSAPP_TOKEN') CONFIG.WHATSAPP_TOKEN = val;
    if (key === 'WHATSAPP_PHONE_NUMBER_ID') CONFIG.WHATSAPP_PHONE_NUMBER_ID = val;
    if (key === 'WHATSAPP_VERIFY_TOKEN') CONFIG.WHATSAPP_VERIFY_TOKEN = val;
    if (key === 'SUPABASE_URL') CONFIG.SUPABASE_URL = val;
    if (key === 'SUPABASE_ANON_KEY') CONFIG.SUPABASE_ANON_KEY = val;
    if (key === 'SUPABASE_SERVICE_ROLE_KEY') CONFIG.SUPABASE_SERVICE_ROLE_KEY = val;
  }
}

// Essayer dotenv puis parsing manuel si besoin
const envPaths = [path.join(__dirname, '.env'), path.join(process.cwd(), '.env')];
for (const p of envPaths) {
  if (fs.existsSync(p)) {
    require('dotenv').config({ path: p });
    loadEnv(p);
    break;
  }
}

// Utiliser process.env en priorité, sinon config chargée manuellement
CONFIG.GOOGLE_SHEET_ID = process.env.GOOGLE_SHEET_ID || CONFIG.GOOGLE_SHEET_ID;
CONFIG.GOOGLE_APPLICATION_CREDENTIALS = process.env.GOOGLE_APPLICATION_CREDENTIALS || CONFIG.GOOGLE_APPLICATION_CREDENTIALS;
CONFIG.PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : CONFIG.PORT;
CONFIG.GMAIL_USER = process.env.GMAIL_USER || CONFIG.GMAIL_USER;
CONFIG.GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD || CONFIG.GMAIL_APP_PASSWORD;
CONFIG.WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN || CONFIG.WHATSAPP_TOKEN;
CONFIG.WHATSAPP_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || CONFIG.WHATSAPP_PHONE_NUMBER_ID;
CONFIG.WHATSAPP_VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || CONFIG.WHATSAPP_VERIFY_TOKEN;
CONFIG.SUPABASE_URL = process.env.SUPABASE_URL || CONFIG.SUPABASE_URL;
CONFIG.SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || CONFIG.SUPABASE_ANON_KEY;
CONFIG.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || CONFIG.SUPABASE_SERVICE_ROLE_KEY;
if (CONFIG.SUPABASE_URL) process.env.SUPABASE_URL = CONFIG.SUPABASE_URL;
if (CONFIG.SUPABASE_ANON_KEY) process.env.SUPABASE_ANON_KEY = CONFIG.SUPABASE_ANON_KEY;
if (CONFIG.SUPABASE_SERVICE_ROLE_KEY) process.env.SUPABASE_SERVICE_ROLE_KEY = CONFIG.SUPABASE_SERVICE_ROLE_KEY;

const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const { google } = require('googleapis');

const app = express();
const PORT = CONFIG.PORT;
const supabaseLib = require('./lib/supabase');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function getGoogleSheetClient() {
  let credentials = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const credPath = CONFIG.GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!credentials && credPath) {
    const fullPath = path.isAbsolute(credPath) ? credPath : path.join(__dirname, credPath);
    if (fs.existsSync(fullPath)) credentials = fs.readFileSync(fullPath, 'utf8');
  }
  if (!credentials) {
    throw new Error('Configurez GOOGLE_SERVICE_ACCOUNT_JSON ou GOOGLE_APPLICATION_CREDENTIALS dans .env');
  }
  const key = typeof credentials === 'string' ? JSON.parse(credentials) : credentials;
  const auth = new google.auth.GoogleAuth({
    credentials: key,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  return google.sheets({ version: 'v4', auth });
}

let sheetNamesCache = null;

const SHEET_HEADERS = {
  contact: ['Date', 'Nom', 'Email', 'Téléphone', 'Ville', 'Services', 'Message'],
  devis: ['Date', 'Nom', 'Email', 'Téléphone', 'Services', 'Marque', 'Quantité', 'Date souhaitée', 'Description'],
};

async function ensureSheetExists(sheetTitle, logicalName) {
  const sheetId = CONFIG.GOOGLE_SHEET_ID || process.env.GOOGLE_SHEET_ID;
  if (!sheetId) throw new Error('GOOGLE_SHEET_ID manquant');
  const api = getGoogleSheetClient();
  const { data } = await api.spreadsheets.get({
    spreadsheetId: sheetId,
    fields: 'sheets.properties(title)',
  });
  const titles = (data.sheets || []).map((s) => s.properties?.title).filter(Boolean);
  if (titles.includes(sheetTitle)) return sheetTitle;
  await api.spreadsheets.batchUpdate({
    spreadsheetId: sheetId,
    requestBody: {
      requests: [{ addSheet: { properties: { title: sheetTitle } } }],
    },
  });
  sheetNamesCache = null;
  const headers = SHEET_HEADERS[logicalName];
  if (headers) {
    await api.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: `'${sheetTitle}'!A1`,
      valueInputOption: 'USER_ENTERED',
      requestBody: { values: [headers] },
    });
  }
  return sheetTitle;
}

async function getSheetNameFor(logicalName) {
  const targetName = logicalName === 'contact' ? 'contact' : logicalName === 'devis' ? 'devis' : logicalName;
  if (sheetNamesCache && sheetNamesCache[logicalName]) return sheetNamesCache[logicalName];
  const name = await ensureSheetExists(targetName, logicalName);
  sheetNamesCache = sheetNamesCache || {};
  sheetNamesCache[logicalName] = name;
  return name;
}

async function appendToSheet(logicalName, values) {
  const sheetId = CONFIG.GOOGLE_SHEET_ID || process.env.GOOGLE_SHEET_ID;
  if (!sheetId) throw new Error('GOOGLE_SHEET_ID manquant — vérifiez le fichier .env');
  const actualSheetName = await getSheetNameFor(logicalName);
  const range = `'${actualSheetName}'!A:Z`;
  const sheets = getGoogleSheetClient();
  return sheets.spreadsheets.values.append({
    spreadsheetId: sheetId,
    range,
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: { values: [values] },
  });
}

// ——— Nodemailer : alertes et confirmations ———
function getMailTransporter() {
  const user = (CONFIG.GMAIL_USER || process.env.GMAIL_USER || '').trim();
  let pass = (CONFIG.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASSWORD || '').trim();
  pass = pass.replace(/\s/g, ''); // supprimer les espaces (format xxxx xxxx xxxx xxxx)
  if (!user || !pass) return null;
  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: { user, pass },
    tls: { rejectUnauthorized: true },
  });
}

async function sendContactAlertToOwner(data) {
  const transporter = getMailTransporter();
  if (!transporter) {
    console.warn('Email non envoyé (contact): GMAIL_USER ou GMAIL_APP_PASSWORD manquant dans .env');
    return;
  }
  const to = CONFIG.GMAIL_USER || process.env.GMAIL_USER;
  await transporter.sendMail({
    from: `"Kirame Service" <${to}>`,
    to,
    subject: 'Nouveau contact — Kirame Service',
    html: `
      <p><strong>Nouveau message depuis le site</strong></p>
      <p><strong>Nom :</strong> ${data.nom || '-'}</p>
      <p><strong>Email :</strong> ${data.email || '-'}</p>
      <p><strong>Téléphone :</strong> ${data.telephone || '-'}</p>
      <p><strong>Ville :</strong> ${data.ville || '-'}</p>
      <p><strong>Services :</strong> ${data.services || '-'}</p>
      <p><strong>Message :</strong></p>
      <p>${(data.message || '-').replace(/\n/g, '<br>')}</p>
      <hr><p><em>Données enregistrées dans Google Sheet « contact »</em></p>
    `,
  });
}

async function sendDevisAlertToOwner(data) {
  const transporter = getMailTransporter();
  if (!transporter) {
    console.warn('Email non envoyé (devis): GMAIL_USER ou GMAIL_APP_PASSWORD manquant dans .env');
    return;
  }
  const to = CONFIG.GMAIL_USER || process.env.GMAIL_USER;
  await transporter.sendMail({
    from: `"Kirame Service" <${to}>`,
    to,
    subject: 'Nouvelle demande de devis — Kirame Service',
    html: `
      <p><strong>Nouvelle demande de devis</strong></p>
      <p><strong>Nom :</strong> ${data.nom || '-'}</p>
      <p><strong>Email :</strong> ${data.email || '-'}</p>
      <p><strong>Téléphone :</strong> ${data.telephone || '-'}</p>
      <p><strong>Services :</strong> ${data.services || '-'}</p>
      <p><strong>Marque :</strong> ${data.marque || '-'}</p>
      <p><strong>Quantité :</strong> ${data.quantite || '-'}</p>
      <p><strong>Date souhaitée :</strong> ${data.date || '-'}</p>
      <p><strong>Description :</strong></p>
      <p>${(data.description || '-').replace(/\n/g, '<br>')}</p>
      <hr><p><em>Données enregistrées dans Google Sheet « devis »</em></p>
    `,
  });
}

async function sendDevisConfirmationToCustomer(nom, email) {
  const transporter = getMailTransporter();
  if (!transporter || !email) return;
  const from = CONFIG.GMAIL_USER || process.env.GMAIL_USER;
  await transporter.sendMail({
    from: `"Kirame Service" <${from}>`,
    to: email,
    subject: 'Votre demande de devis — Kirame Service',
    html: `
      <p>Bonjour <strong>${nom || 'Client'}</strong>,</p>
      <p>Nous avons bien reçu votre demande de devis.</p>
      <p>Nous vous contacterons dans les plus brefs délais.</p>
      <p>Cordialement,<br><strong>Kirame Service</strong></p>
    `,
  });
}

// GET /api/supabase/public-config — URL + clé anon pour insert navigateur (RLS requis). Jamais la service_role.
app.get('/api/supabase/public-config', (_req, res) => {
  const url = (CONFIG.SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
  const anonKey = (CONFIG.SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
  if (!url || !anonKey) {
    return res.json({ ok: false });
  }
  res.json({ ok: true, url, anonKey });
});

// POST /api/contact — formulaire contact
app.post('/api/contact', async (req, res) => {
  try {
    const { nom, email, telephone, ville, services, message, skipSupabase } = req.body;
    const servicesStr = Array.isArray(services) ? services.join(', ') : (services || '');
    const row = [
      new Date().toISOString(),
      nom || '',
      email || '',
      telephone || '',
      ville || '',
      servicesStr,
      message || '',
    ];
    await appendToSheet('contact', row);
    try {
      if (!skipSupabase && supabaseLib.isConfigured()) {
        await supabaseLib.saveContact({ nom, email, telephone, ville, services: servicesStr, message });
      }
    } catch (e) {
      console.error('Supabase contact:', supabaseLib.formatSupabaseError(e));
    }
    try {
      await sendContactAlertToOwner({ nom, email, telephone, ville, services: servicesStr, message });
    } catch (e) {
      console.error('Erreur envoi email contact:', e.message || e);
    }
    return res.status(200).json({ ok: true, message: 'Demande enregistrée.' });
  } catch (err) {
    console.error('Erreur contact:', err);
    return res.status(500).json({ ok: false, message: err.message || 'Erreur serveur' });
  }
});

// POST /api/devis — formulaire devis
app.post('/api/devis', async (req, res) => {
  try {
    const { nom, email, telephone, services, marque, quantite, date, description } = req.body;
    const servicesStr = Array.isArray(services) ? services.join(', ') : (services || '');
    const row = [
      new Date().toISOString(),
      nom || '',
      email || '',
      telephone || '',
      servicesStr,
      marque || '',
      quantite || '',
      date || '',
      description || '',
    ];
    await appendToSheet('devis', row);
    try {
      if (supabaseLib.isConfigured()) {
        await supabaseLib.saveDevis({ nom, email, telephone, services: servicesStr, marque, quantite, date, description });
      }
    } catch (e) {
      console.error('Supabase devis:', supabaseLib.formatSupabaseError(e));
    }
    try {
      await sendDevisAlertToOwner({ nom, email, telephone, services: servicesStr, marque, quantite, date, description });
      await sendDevisConfirmationToCustomer(nom, email);
    } catch (e) {
      console.error('Erreur envoi email devis:', e.message || e);
    }
    return res.status(200).json({ ok: true, message: 'Demande de devis enregistrée.' });
  } catch (err) {
    console.error('Erreur devis:', err);
    return res.status(500).json({ ok: false, message: err.message || 'Erreur serveur' });
  }
});

// ——— Google Sheets API : état et test de connexion (en arrière-plan) ———

// GET /api/sheets/status — indique si la configuration Google Sheet est présente
app.get('/api/sheets/status', (_req, res) => {
  const sheetId = CONFIG.GOOGLE_SHEET_ID || process.env.GOOGLE_SHEET_ID;
  let hasCredentials = !!process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const credPath = CONFIG.GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!hasCredentials && credPath) {
    try {
      const p = path.isAbsolute(credPath) ? credPath : path.join(__dirname, credPath);
      hasCredentials = fs.existsSync(p) && fs.statSync(p).isFile();
    } catch {
      hasCredentials = false;
    }
  }
  res.json({
    configured: !!(sheetId && hasCredentials),
    hasSheetId: !!sheetId,
    hasCredentials,
  });
});

// GET /api/email/test — teste l'envoi d'un email (vérifie Gmail)
app.get('/api/email/test', async (_req, res) => {
  const user = CONFIG.GMAIL_USER || process.env.GMAIL_USER;
  const pass = CONFIG.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    return res.status(400).json({ ok: false, message: 'GMAIL_USER et GMAIL_APP_PASSWORD requis dans .env' });
  }
  try {
    const transporter = getMailTransporter();
    await transporter.sendMail({
      from: `"Kirame Service" <${user}>`,
      to: user,
      subject: 'Test — Kirame Service',
      html: '<p>L\'envoi d\'emails fonctionne correctement.</p>',
    });
    return res.json({ ok: true, message: 'Email de test envoyé à ' + user });
  } catch (err) {
    console.error('Test email:', err);
    return res.status(500).json({ ok: false, message: err.message || 'Erreur envoi email' });
  }
});

// GET /api/supabase/test — teste la connexion Supabase
app.get('/api/supabase/test', async (_req, res) => {
  try {
    if (!supabaseLib.isConfigured()) {
      return res.status(400).json({
        ok: false,
        message: 'Configurez SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY (recommandé) ou SUPABASE_ANON_KEY dans .env',
      });
    }
    const sb = supabaseLib.getSupabase();
    const { error } = await sb.from('contact').select('id').limit(1);
    if (error) throw error;
    return res.json({
      ok: true,
      message: 'Connexion Supabase OK',
      authMode: supabaseLib.getAuthMode(),
      tables: ['contact', 'devis', 'whatsapp_messages', 'whatsapp_conversations'],
    });
  } catch (err) {
    const hint = err.details || err.hint || '';
    return res.status(500).json({ ok: false, message: err.message || 'Erreur Supabase', hint: hint || undefined });
  }
});

// GET /api/sheets/test — teste la connexion réelle à Google Sheets (lecture du tableur)
app.get('/api/sheets/test', async (_req, res) => {
  try {
    const sheetId = CONFIG.GOOGLE_SHEET_ID || process.env.GOOGLE_SHEET_ID;
    if (!sheetId) {
      return res.status(400).json({ ok: false, message: 'GOOGLE_SHEET_ID manquant — vérifiez .env' });
    }
    const sheets = getGoogleSheetClient();
    const { data } = await sheets.spreadsheets.get({
      spreadsheetId: sheetId,
      fields: 'properties.title,sheets.properties.title',
    });
    const sheetNames = (data.sheets || []).map(s => s.properties?.title).filter(Boolean);
    return res.json({
      ok: true,
      message: 'Connexion Google Sheets OK',
      spreadsheetTitle: data.properties?.title || null,
      sheets: sheetNames,
    });
  } catch (err) {
    console.error('Test Google Sheets:', err);
    return res.status(500).json({
      ok: false,
      message: err.message || 'Erreur de connexion Google Sheets',
    });
  }
});

// ——— WhatsApp Business API webhook ———
const whatsappWebhook = (() => {
  try {
    return require('./whatsapp/webhook');
  } catch (e) {
    return null;
  }
})();

if (whatsappWebhook) {
  app.get('/webhooks/whatsapp', (req, res) => {
    const challenge = whatsappWebhook.verifyWebhook(req.query);
    if (challenge) return res.status(200).send(challenge);
    return res.status(403).send('Verification failed');
  });
  app.post('/webhooks/whatsapp', async (req, res) => {
    try {
      await whatsappWebhook.handleWebhook(req.body);
      return res.sendStatus(200);
    } catch (err) {
      console.error('Webhook WhatsApp:', err);
      return res.sendStatus(500);
    }
  });
  app.get('/api/whatsapp/messages/:phone', async (req, res) => {
    try {
      const db = require('./db/whatsapp');
      await db.ensureDb();
      const msgs = db.getMessages(req.params.phone, 100);
      return res.json({ ok: true, messages: msgs });
    } catch (e) {
      return res.status(500).json({ ok: false, message: e.message });
    }
  });
}

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

function hasGoogleCredentials() {
  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) return true;
  const p = CONFIG.GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!p) return false;
  const fullPath = path.isAbsolute(p) ? p : path.join(__dirname, p);
  try { return fs.existsSync(fullPath) && fs.statSync(fullPath).isFile(); } catch { return false; }
}

app.listen(PORT, () => {
  const sheetId = CONFIG.GOOGLE_SHEET_ID || process.env.GOOGLE_SHEET_ID;
  const hasCreds = hasGoogleCredentials();
  console.log(`Kirame Service — serveur sur http://localhost:${PORT}`);
  if (!sheetId) console.error('⚠ GOOGLE_SHEET_ID manquant ! Consultez TROUBLESHOOTING.md');
  else if (!hasCreds) console.error('⚠ Identifiants Google manquants ! Consultez TROUBLESHOOTING.md');
  else console.log('✓ Google Sheets configuré');
  const gmailUser = CONFIG.GMAIL_USER || process.env.GMAIL_USER;
  const gmailPass = CONFIG.GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASSWORD;
  if (!gmailUser || !gmailPass) console.warn('⚠ Email (Gmail) non configuré — ajoutez GMAIL_USER et GMAIL_APP_PASSWORD dans .env');
  else console.log('✓ Email (Gmail) configuré');
  if (!supabaseLib.isConfigured()) {
    console.warn('⚠ Supabase non configuré — SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (serveur) ou SUPABASE_ANON_KEY dans .env');
  } else {
    console.log(`✓ Supabase configuré (${supabaseLib.getAuthMode()})`);
  }
});
