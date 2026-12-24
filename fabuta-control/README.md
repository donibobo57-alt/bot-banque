# Fabuta Control

Interface web mobile-first pour piloter les fonctions de modération du bot Discord existant.

## État du projet

Cette première livraison prépare l'interface et la configuration. Elle ne modifie pas encore le comportement du bot existant et ne lance aucune action Discord.

## Configuration prévue

- Le bot existant conserve ses commandes et modules.
- L'interface sera servie par le processus Node.js existant.
- Le token Discord reste uniquement dans `.env` sur l'hébergement du bot.
- Le navigateur mobile ne reçoit jamais le token du bot.
- L'accès au panneau doit être protégé par une authentification dédiée et des vérifications de permissions Discord côté serveur.

## Installation

Le projet existant utilise Node.js et discord.js 14. Après intégration complète :
1. Installer les dépendances avec `npm install`.
2. Créer le fichier `.env` côté hébergement, avec `TOKEN=...` et une clé d'accès dédiée pour le panneau.
3. Démarrer avec `npm start`.

Ne jamais publier `.env`, un token Discord ou une clé d'accès dans GitHub.

## Fonctions prévues

- Sélection d'un serveur auquel le bot est connecté.
- Affichage des salons et membres avec leurs identifiants.
- Actions explicites de modération : mute vocal, fin du mute, timeout limité, déplacement vocal ponctuel, suppression de messages sélectionnés.
- Prévisualisation et confirmation avant action.
- Messages humoristiques non répétitifs, déclenchés manuellement dans un salon.
- Journal des actions et contrôle des permissions.

Aucun envoi massif de DM, spam, boucle de mute, suppression automatisée des messages d'une cible ou déplacement continu n'est prévu.

## Invitation du bot

Le lien OAuth2 doit être généré depuis les identifiants de l'application Discord et demander uniquement les scopes `bot` et `applications.commands`, avec les permissions minimales réellement utilisées. L'invitation ne doit pas demander `Administrator` par défaut.

## Design

Thème Fabuta inspiré de l'image fournie : crème, blanc cassé, beige, brun doux et rose poudré. Interface en français, pensée pour écran mobile.
