const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;
const TOKEN = process.env.WHATSAPP_TOKEN;
const API_URL = `https://graph.facebook.com/v18.0/${PHONE_NUMBER_ID}/messages`;

function sendMessage(to, payload) {
  if (!TOKEN || !PHONE_NUMBER_ID) {
    console.warn('WhatsApp API non configuré (WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID)');
    return null;
  }
  let num = to.replace(/\D/g, '');
  if (num.startsWith('0')) num = '212' + num.slice(1);
  else if (!num.startsWith('212')) num = '212' + num;
  const body = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: num,
    ...payload,
  };
  return fetch(API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  }).then((r) => r.json());
}

function sendText(to, text) {
  return sendMessage(to, { type: 'text', text: { body: text } });
}

function sendButtons(to, bodyText, buttons) {
  return sendMessage(to, {
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: bodyText },
      action: {
        buttons: buttons.slice(0, 3).map((b, i) => ({
          type: 'reply',
          reply: { id: b.id || `btn_${i}`, title: b.title.substring(0, 20) },
        })),
      },
    },
  });
}

function sendList(to, bodyText, buttonText, sections) {
  return sendMessage(to, {
    type: 'interactive',
    interactive: {
      type: 'list',
      body: { text: bodyText },
      action: {
        button: buttonText.substring(0, 20),
        sections: sections.map((s) => ({
          title: s.title?.substring(0, 24),
          rows: s.rows.map((r, i) => ({
            id: r.id || `opt_${i}`,
            title: r.title.substring(0, 24),
            description: (r.description || '').substring(0, 72),
          })),
        })),
      },
    },
  });
}

module.exports = { sendText, sendButtons, sendList, sendMessage };
