# Kirame Service — Site web

Site vitrine avec formulaire **Contact** et formulaire **Devis**. Les données sont enregistrées en temps réel dans Google Sheets via l’API Google Sheets.

## Prérequis

- Node.js 18+
- Un tableur Google avec deux feuilles : **contact** et **devis**
- Un compte de service Google (clé JSON) avec accès à l’API Google Sheets

## Configuration Google Sheet

1. Créez un [tableur Google](https://sheets.google.com).
2. Renommez la première feuille en **contact** et ajoutez en première ligne les en-têtes :
   - `Date` | `Nom` | `Email` | `Téléphone` | `Ville` | `Services` | `Message`
3. Ajoutez une deuxième feuille nommée **devis** avec les en-têtes :
   - `Date` | `Nom` | `Email` | `Téléphone` | `Services` | `Marque` | `Quantité` | `Date souhaitée` | `Description`
4. Copiez l’**ID du tableur** dans l’URL :  
   `https://docs.google.com/spreadsheets/d/CET_ID/edit` → `GOOGLE_SHEET_ID=CET_ID`

## Compte de service Google

1. Allez dans [Google Cloud Console](https://console.cloud.google.com/) → Créez un projet (ou choisissez-en un).
2. Activez l’**API Google Sheets** (recherchez "Google Sheets API" → Activer).
3. **APIs et services** → **Identifiants** → **Créer des identifiants** → **Compte de service**.
4. Donnez un nom au compte, validez. Puis ouvrez le compte → **Clés** → **Ajouter une clé** → **Créer une clé** → JSON. Téléchargez le fichier.
5. Ouvrez le tableur Google, **Partager**, et ajoutez l’adresse email du compte de service (du type `xxx@xxx.iam.gserviceaccount.com`) en **Éditeur**.

## Variables d’environnement

Copiez `.env.example` vers `.env` et renseignez :

```bash
cp .env.example .env
```

- **GOOGLE_SHEET_ID** : l’ID du tableur (voir ci-dessus).
- **GOOGLE_SERVICE_ACCOUNT_JSON** : contenu du fichier JSON du compte de service (collé sur une seule ligne),  
  **ou**
- **GOOGLE_APPLICATION_CREDENTIALS** : chemin absolu vers le fichier JSON (ex. `./credentials.json`).

Optionnel : **PORT** (défaut `3000`).

## Installation et lancement

```bash
npm install
npm start
```

Ouvrez [http://localhost:3000](http://localhost:3000).

## Contenu du site

- **Accueil** : présentation, adresse, CTA vers contact.
- **Services** : liste des prestations (nettoyage industriel, désinfection, déchets, négoces, etc.).
- **Engagements** : HACCP, produits écologiques, flexibilité.
- **Références** : partenaires (Ayoub Food, Agdz Food, Grande Mouline Florida, Edita, Chawiya Poly Service, Firdawsse B1).
- **Contact** : formulaire (nom, email, téléphone, ville, un ou plusieurs services, message) → enregistrement dans la feuille **contact**.
- **Devis** : formulaire (nom, email, téléphone, services, marque, quantité, date, description) → enregistrement dans la feuille **devis**.

Les deux formulaires envoient les données au serveur qui les écrit immédiatement dans le tableur.

## Vérifier le lien avec Google Sheets (en arrière-plan)

Le serveur expose deux routes pour contrôler la connexion à l’API Google Sheets :

- **GET /api/sheets/status** — Indique si la configuration est présente (Sheet ID et identifiants).
  - Exemple : `http://localhost:3000/api/sheets/status`
  - Réponse : `{ "configured": true, "hasSheetId": true, "hasCredentials": true }`

- **GET /api/sheets/test** — Teste la connexion réelle au tableur (lecture des métadonnées).
  - Exemple : `http://localhost:3000/api/sheets/test`
  - En cas de succès : titre du tableur et noms des feuilles. En cas d’erreur : message d’erreur.

Utile pour vérifier que le site est bien relié à Google Sheets sans envoyer de formulaire.
