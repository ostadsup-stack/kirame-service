const { sendText, sendButtons, sendList } = require('./send');
const dbWhatsapp = require('../db/whatsapp');

async function ensureDb() {
  await dbWhatsapp.ensureDb();
}

const SCRIPT = {
  welcome: {
    action: 'buttons',
    body: 'Bonjour ! Bienvenue chez Kirame Service. Comment pouvons-nous vous aider ?',
    buttons: [
      { id: 'services', title: 'Nos services' },
      { id: 'devis', title: 'Demander un devis' },
      { id: 'contact', title: 'Parler à un conseiller' },
    ],
    next: { services: 'services', devis: 'devis', contact: 'contact' },
  },
  services: {
    action: 'list',
    body: 'Voici nos services. Sélectionnez celui qui vous intéresse :',
    buttonText: 'Voir les services',
    sections: [{
      title: 'Services',
      rows: [
        { id: 's1', title: 'Nettoyage locaux industriels', description: 'Nettoyage des locaux industriels et commerciaux' },
        { id: 's2', title: 'Désinfection', description: 'Désinfection des installations de production' },
        { id: 's3', title: 'Nettoyage zones de stockage', description: 'Nettoyage des zones de stockage' },
        { id: 's4', title: 'Entretien bureaux', description: 'Entretien des bureaux et espaces de travail' },
        { id: 's5', title: 'Gestion déchets', description: 'Gestion des déchets industriels et alimentaires' },
        { id: 's6', title: 'Négoces', description: 'Distribution & Marketing de produits alimentaires' },
      ],
    }],
    next: { default: 'apres_service' },
  },
  apres_service: {
    action: 'text',
    body: 'Merci pour votre intérêt. Un conseiller vous contactera rapidement. Souhaitez-vous demander un devis ? Répondez OUI ou NON.',
    next: { oui: 'devis', non: 'fin', default: 'welcome' },
  },
  devis: {
    action: 'buttons',
    body: 'Pour votre demande de devis, préférez-vous :',
    buttons: [
      { id: 'devis_site', title: 'Remplir le formulaire en ligne' },
      { id: 'devis_whatsapp', title: 'Décrire ma demande ici' },
      { id: 'retour', title: 'Retour au menu' },
    ],
    next: { devis_site_msg: 'devis_site_msg', devis_site: 'devis_site_msg', devis_whatsapp: 'devis_describe', devis_describe: 'devis_describe', retour: 'welcome' },
  },
  devis_site_msg: {
    action: 'text',
    body: 'Cliquez sur le lien pour remplir le formulaire de devis sur notre site (section Devis).\nNous vous recontacterons dans les plus brefs délais.',
    next: { default: 'welcome' },
  },
  devis_describe: {
    action: 'text',
    body: 'Décrivez votre besoin (services, quantités, dates) et nous vous enverrons une proposition sous 48h.',
    next: { default: 'devis_received' },
  },
  devis_received: {
    action: 'text',
    body: 'Merci ! Nous avons bien reçu votre demande. Un conseiller vous contactera très prochainement.',
    next: { default: 'welcome' },
  },
  contact: {
    action: 'text',
    body: 'Un conseiller vous rappellera rapidement.\nTél : 0701087373 — 0601080548\nEmail : fhmd.berrechid@gmail.com',
    next: { default: 'welcome' },
  },
  fin: {
    action: 'text',
    body: 'Merci de nous avoir contactés. À bientôt !',
    next: { default: 'welcome' },
  },
};

function getStep(stepKey) {
  return SCRIPT[stepKey] || SCRIPT.welcome;
}

function resolveNextStep(stepKey, userReply) {
  const step = getStep(stepKey);
  const next = step.next || {};
  const reply = (userReply || '').toString().toLowerCase().trim();
  const replyId = reply.replace(/\s+/g, '_');
  return next[replyId] || next[reply] || next.default || 'welcome';
}

async function runStep(phone, stepKey, userReply = null) {
  await ensureDb();
  const step = getStep(stepKey);
  if (!step) return;

  if (step.action === 'text') {
    await sendText(phone, step.body);
    await dbWhatsapp.saveMessage(phone, 'out', step.body, 'text');
    const next = resolveNextStep(stepKey, userReply);
    await dbWhatsapp.setConversationStep(phone, next);
  } else if (step.action === 'buttons') {
    await sendButtons(phone, step.body, step.buttons);
    await dbWhatsapp.saveMessage(phone, 'out', step.body, 'buttons', { buttons: step.buttons });
    await dbWhatsapp.setConversationStep(phone, stepKey);
  } else if (step.action === 'list') {
    await sendList(phone, step.body, step.buttonText, step.sections);
    await dbWhatsapp.saveMessage(phone, 'out', step.body, 'list', { sections: step.sections });
    await dbWhatsapp.setConversationStep(phone, stepKey);
  }
}

async function handleIncoming(phone, body, msgType = 'text', metadata = null) {
  await ensureDb();
  const { getConversation, setConversationStep } = dbWhatsapp;
  const conv = getConversation(phone);
  const currentStep = conv ? conv.current_step : 'welcome';

  if (msgType === 'button_reply' && metadata?.id) {
    const nextStep = resolveNextStep(currentStep, metadata.id);
    await dbWhatsapp.setConversationStep(phone, nextStep);
    await runStep(phone, nextStep, metadata.id);
    return;
  }

  if (msgType === 'list_reply' && metadata?.id) {
    const nextStep = resolveNextStep(currentStep, metadata.id);
    await dbWhatsapp.setConversationStep(phone, nextStep);
    await runStep(phone, nextStep, metadata.id);
    return;
  }

  const nextStep = resolveNextStep(currentStep, body);
  if (nextStep !== currentStep) {
    await dbWhatsapp.setConversationStep(phone, nextStep);
    await runStep(phone, nextStep, body);
  } else {
    await runStep(phone, 'welcome');
    await dbWhatsapp.setConversationStep(phone, 'welcome');
  }
}

module.exports = { handleIncoming, runStep, getStep, SCRIPT };
