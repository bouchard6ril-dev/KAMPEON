# Architecture KAMPEON

## Statut

KAMPEON est une application distincte de Coach U13 et de KOMPO. Son code est maintenu dans ce dépôt.

## Hébergement des données

KAMPEON utilise le projet Supabase `Coach U13 26/27 — PROD` uniquement comme socle technique partagé, faute de troisième projet actif dans l’offre Free.

- Tables réservées : `public.kp_shared_state` et `public.kp_sync_config`
- Données : état KAMPEON sérialisé (phase 1 historique, D2, tournois) et empreinte du code d’accès
- Isolation : préfixe `kp_`, aucune clé étrangère vers les tables Coach U13, RLS active
- Accès : exclusivement via la fonction Edge `kampeon-sync` ; aucun droit client sur ces tables

## Frontières

- Coach U13 conserve ses tables et règles actuelles, sans modification par KAMPEON.
- KOMPO est le dépôt canonique `bouchard6ril-dev/KOMPO`.
- Une future transmission de composition de KOMPO vers KAMPEON devra passer par une interface dédiée et explicite ; aucun partage implicite de données n’est autorisé.

## Points de contrôle avant mise en production

1. Vérifier l’activation par code d’accès KAMPEON sur chaque appareil.
2. Vérifier un aller-retour entre deux appareils.
3. Vérifier que les données Coach U13 restent inaccessibles depuis l’interface KAMPEON.
4. Publier et contrôler visuellement la branche avant fusion vers `main`.
# Synchronisation sans e-mail — 6 décembre 2026

KAMPEON utilise désormais un code d'accès local à chaque appareil. Le code est vérifié par la fonction Edge `kampeon-sync`; il ne donne accès qu'à l'état KAMPEON des tables préfixées `kp_`.

- `public.kp_shared_state` : état commun de l'application ; RLS activée, aucun droit `anon` ou `authenticated`.
- `public.kp_sync_config` : empreinte SHA-256 du code ; RLS activée, aucun droit client.
- `kampeon-sync` : seul point d'accès aux deux tables ; origines autorisées limitées à GitHub Pages et RawGitHack.
- Les tables Coach U13 et les données de KOMPO ne sont pas interrogées par cette fonction.



## Parcours D2 et tournois - 6 décembre 2026

La branche de travail adopte un parcours volontairement guidé.

- La Phase 1 reste une archive indépendante ; la D2 démarre à zéro.
- L’installation D2 demande d’abord la liste des équipes. Les affiches précises restent facultatives.
- Sans affiches, KAMPEON génère un calendrier provisoire par rotation, à vérifier avant utilisation.
- Les cinq fenêtres proposées sont issues du calendrier jeunes 2026-2027 : 31 janvier, 7 février, 7 mars, 14 mars et 21 mars 2027. Source : fichier Google Drive `16yS_Ahpc0KHTaVDYKhmXX3F0W_EP95pS`.
- Les tournois commencent par trois scénarios : poules + phase finale, poules + repêchage, ou triangulaire. Le réglage détaillé des phases est optionnel.
