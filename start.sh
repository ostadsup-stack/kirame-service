#!/bin/bash

# Script de démarrage pour Kirame Service
# Usage: ./start.sh

# Couleurs pour les messages
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Kirame Service - Démarrage${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

# Aller au répertoire du script
cd "$(dirname "$0")"

# Vérifier si Node.js est installé
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js n'est pas installé !${NC}"
    echo "Installez Node.js depuis https://nodejs.org"
    exit 1
fi

# Vérifier si npm est installé
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm n'est pas installé !${NC}"
    exit 1
fi

# Vérifier si .env existe
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠ Fichier .env non trouvé${NC}"
fi

# Vérifier si node_modules existe
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installation des dépendances...${NC}"
    npm install
fi

# Arrêter le processus existant sur le port 3000 si nécessaire
if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo -e "${YELLOW}Arrêt du processus existant sur le port 3000...${NC}"
    lsof -ti:3000 | xargs -r kill -9
    sleep 1
fi

# Démarrer le serveur
echo -e "${GREEN}Démarrage du serveur...${NC}"
echo ""
npm start
