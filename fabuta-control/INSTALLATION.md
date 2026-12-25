# Fabuta Control — installation et connexion

## Important : où placer les secrets

Le token du bot Discord **ne doit pas être placé dans l'APK**. Une application Android peut être décompilée : un token intégré pourrait être récupéré et utilisé par quelqu'un d'autre.

- `TOKEN` : variable d'environnement du processus Node.js qui héberge le bot.
- `FABUTA_API_KEY` : clé longue et aléatoire, configurée uniquement sur l'hébergement et saisie dans l'écran de connexion de l'application.
- `FABUTA_PORT` : port local de l'API, par défaut 8787.

Exemple de configuration serveur (ne pas commiter le vrai fichier) :

```env
TOKEN=COLLER_LE_TOKEN_DU_BOT_SUR_L_HEBERGEUR
FABUTA_API_KEY=REMPLACER_PAR_UNE_CLE_ALEATOIRE_LONGUE
FABUTA_PORT=8787
```

Générer une clé aléatoire avec `openssl rand -hex 32`. Ne pas envoyer le token ou la clé dans un chat ni dans un ticket.

## Démarrage

1. Installer Node.js 20 ou plus récent.
2. Installer les dépendances : `npm install`.
3. Définir les trois variables ci-dessus dans les secrets/variables de l'hébergeur.
4. Déployer le projet et démarrer avec `npm start`.
5. Publier le port 8787 derrière un reverse proxy HTTPS (Caddy, Nginx ou service équivalent). Ne pas exposer l'API en HTTP public.
6. Ouvrir Fabuta Control, saisir l'URL HTTPS et `FABUTA_API_KEY`, puis appuyer sur Connecter.

Le token Discord reste exclusivement sur l'hébergement du bot. L'application n'en a pas besoin.

## Invitation du bot

Renseigner l'ID de l'application Discord dans le générateur OAuth2 du panneau. Pour l'instant, le générateur produit un lien de base sans permissions : dans le portail développeur Discord, choisir les permissions réellement nécessaires (View Channels, Send Messages, Read Message History, Mute Members, Move Members, Moderate Members, Manage Messages si tu utilises la suppression), sans activer Administrator par défaut.

Le bot doit avoir les intents Guilds, Guild Members et Guild Voice States activés selon les fonctions utilisées. Le rôle du bot doit être placé assez haut pour les actions autorisées.

## Fonctions actuellement câblées dans l'API

- État du bot et liste des serveurs.
- Liste des membres (jusqu'à 100 chargés, résultats filtrés).
- Liste des salons textuels et vocaux.
- Mute/unmute vocal ponctuel.
- Déplacement vocal ponctuel.
- Timeout de 1 à 60 minutes.
- Envoi manuel d'un message, sans parsing de mentions.
- Suppression d'un message uniquement avec son identifiant précis (l'interface actuelle ne l'expose pas encore).

Toutes les actions vérifient les permissions et la hiérarchie du bot. Les actions de modération doivent être utilisées uniquement par les personnes autorisées dans le serveur.

## Limites de cette version

- Pas de spam DM, de harcèlement automatisé, de mute en boucle, de déplacement cyclique ou de suppression automatique de tous les messages d'une personne.
- Le contrôle d'accès de l'API repose sur une clé privée partagée : ne la communique pas. Pour une installation publique multi-utilisateur, ajouter OAuth2 Discord avec contrôle de rôle avant toute exposition.
- La clé saisie dans l'application reste en mémoire pendant la session et n'est pas enregistrée volontairement.
- Le panneau Android charge son interface locale et communique avec l'API via HTTPS.
