const dbWhatsapp = require('../db/whatsapp');
const { handleIncoming, runStep } = require('./script');

function verifyWebhook(query) {
  const mode = query['hub.mode'];
  const token = query['hub.verify_token'];
  const challenge = query['hub.challenge'];
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN;
  if (mode === 'subscribe' && token === expectedToken) {
    return challenge;
  }
  return null;
}

async function handleWebhook(body) {
  if (body.object !== 'whatsapp_business_account') return;
  await dbWhatsapp.ensureDb();
  const { saveMessage, getConversation } = dbWhatsapp;
  const entries = body.entry || [];
  for (const entry of entries) {
    const changes = entry.changes || [];
    for (const change of changes) {
      if (change.field !== 'messages') continue;
      const value = change.value || {};
      const messages = value.messages || [];
      const contacts = (value.contacts || {});
      for (const msg of messages) {
        const from = msg.from;
        const phone = from;
        const contactName = contacts[from]?.profile?.name || '';
        const msgType = msg.type || 'text';
        let bodyText = '';
        let metadata = null;

        if (msgType === 'text') {
          bodyText = msg.text?.body || '';
        } else if (msgType === 'interactive') {
          const interactive = msg.interactive || {};
          if (interactive.type === 'button_reply') {
            bodyText = interactive.button_reply?.title || '';
            metadata = { id: interactive.button_reply?.id, type: 'button_reply' };
          } else if (interactive.type === 'list_reply') {
            bodyText = interactive.list_reply?.title || '';
            metadata = { id: interactive.list_reply?.id, type: 'list_reply' };
          }
        } else if (msgType === 'poll') {
          const poll = msg.poll || {};
          metadata = { poll_id: poll.id, type: 'poll' };
          bodyText = msg.poll?.name || '[Sondage]';
        }

        await dbWhatsapp.saveMessage(phone, 'in', bodyText, msgType, metadata);

        const conv = dbWhatsapp.getConversation(phone);
        if (!conv) {
          await runStep(phone, 'welcome');
        } else {
          await handleIncoming(
            phone,
            bodyText,
            metadata?.type === 'button_reply' ? 'button_reply' : metadata?.type === 'list_reply' ? 'list_reply' : 'text',
            metadata
          );
        }
      }
    }
  }
}

module.exports = { verifyWebhook, handleWebhook };
