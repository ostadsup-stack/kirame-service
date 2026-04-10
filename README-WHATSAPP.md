# WhatsApp Business API — Kirame Service

Ce projet inclut une intégration **WhatsApp Business API** pour :
- **Enregistrer toutes les conversations** dans une base SQLite (`whatsapp.db`)
- **Répondre automatiquement** selon un script avec **boutons** et **listes**
- Permettre au client de choisir des options (services, devis, contact conseiller)

## Prérequis

- **Compte Meta (Facebook) pour développeurs**
- **WhatsApp Business Account**
- **Numéro de téléphone** vérifié pour WhatsApp Business API

## Configuration sur Meta

### 1. Créer une application Meta

1. Allez sur [developers.facebook.com](https://developers.facebook.com/)
2. **My Apps** → **Create App** → **Business**
3. Ajoutez le produit **WhatsApp** à votre application

### 2. Obtenir les identifiants

- **Phone Number ID** : dans WhatsApp → API Setup
- **Access Token** : générez un token temporaire ou configurez un token permanent (système utilisateur)
- **Verify Token** : une chaîne secrète que vous choisissez (ex: `kirame_verify_2024`)

### 3. Configurer le Webhook

1. Dans WhatsApp → Configuration → Webhook, cliquez **Modifier**
2. **URL du callback** : `https://VOTRE-DOMAINE.com/webhooks/whatsapp`  
   (en local, utilisez ngrok : `https://xxxx.ngrok.io/webhooks/whatsapp`)
3. **Verify Token** : la même valeur que dans `.env`
4. Abonnez-vous aux champs : **messages**

### 4. Variables d'environnement

Ajoutez dans `.env` :

```
WHATSAPP_TOKEN=EAAGxxxx...votre_token_meta
WHATSAPP_PHONE_NUMBER_ID=123456789012345
WHATSAPP_VERIFY_TOKEN=kirame_verify_2024
```

## Base de données

Les conversations sont stockées dans `whatsapp.db` (SQLite) :

- **conversations** : état actuel de chaque numéro (étape du script)
- **messages** : toutes les messages entrants et sortants (direction, body, type, metadata)

### API locale

- `GET /api/whatsapp/messages/:phone` — récupérer les messages d’un numéro (ex: `/api/whatsapp/messages/212601080548`)

## Script de conversation

Le script est défini dans `whatsapp/script.js` :

1. **Bienvenue** → 3 boutons : Nos services | Demander un devis | Parler à un conseiller
2. **Services** → liste déroulante des 6 services Kirame
3. **Devis** → boutons : Formulaire en ligne | Décrire ici | Retour
4. **Contact** → texte avec coordonnées

Vous pouvez modifier `whatsapp/script.js` pour adapter le flux et les réponses.

## Test en local

1. Installez [ngrok](https://ngrok.com/) : `ngrok http 3000`
2. Utilisez l’URL ngrok (ex: `https://abc123.ngrok.io`) comme URL du webhook dans Meta
3. Envoyez un message au numéro WhatsApp Business → le script répond automatiquement
