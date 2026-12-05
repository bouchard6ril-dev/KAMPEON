# Architecture KAMPEON

## Statut

KAMPEON est une application distincte de Coach U13 et de KOMPO. Son code est maintenu dans ce dépôt.

## Hébergement des données

KAMPEON utilise le projet Supabase `Coach U13 26/27 — PROD` uniquement comme socle technique partagé, faute de troisième projet actif dans l’offre Free.

- Table réservée : `public.kp_app_state`
- Données : état KAMPEON sérialisé (phase 1 historique, D2, tournois)
- Isolation : préfixe `kp_`, aucune clé étrangère vers les tables Coach U13, RLS active
- Accès : un utilisateur authentifié ne peut lire, créer, modifier ou supprimer que sa propre ligne

## Frontières

- Coach U13 conserve ses tables et règles actuelles, sans modification par KAMPEON.
- KOMPO est le dépôt canonique `bouchard6ril-dev/KOMPO`.
- Une future transmission de composition de KOMPO vers KAMPEON devra passer par une interface dédiée et explicite ; aucun partage implicite de données n’est autorisé.

## Points de contrôle avant mise en production

1. Vérifier la connexion e-mail de l’utilisateur KAMPEON.
2. Vérifier un aller-retour entre deux appareils.
3. Vérifier que les données Coach U13 restent inaccessibles depuis l’interface KAMPEON.
4. Publier et contrôler visuellement la branche avant fusion vers `main`.
