# Contrat d’échange KOMPO → KAMPEON

## Objectif
KOMPO reste la source canonique de la composition d’équipe. KAMPEON récupère une composition validée pour une rencontre, puis enrichit uniquement les événements de match et les statistiques.

## Clé de liaison
- `match_id` stable partagé par les deux applications.
- `competition_id` et `competition_type` : `phase1`, `phase2`, `tournament` ou `friendly`.
- Une composition importée est versionnée par `composition_updated_at`.

## Donnée attendue de KOMPO
Chaque joueur sélectionné contient obligatoirement :
```json
{
  "player_id": "identifiant-stable",
  "last_name": "NOM",
  "first_name": "Prénom",
  "photo_off_url": "URL photo off",
  "starting": true,
  "shirt_number": 8
}
```

## Règles
1. KOMPO écrit la composition ; KAMPEON ne la modifie pas à la source.
2. KAMPEON crée ou met à jour une copie de lecture rattachée au match.
3. Dans KAMPEON, un but ou une passe est toujours attribué par `player_id`.
4. Les classements buteurs/passeurs sont filtrables par compétition et n’additionnent jamais des périmètres différents sans choix explicite.
5. La photo affichée dans KAMPEON est `photo_off_url` fournie par KOMPO ; aucun doublon photo n’est nécessaire.

## Écriture future KAMPEON
- `match_events` : `match_id`, `player_id`, `event_type` (`goal` | `assist`), minute facultative.
- Vues calculées : buteurs et passeurs par `competition_id`.
- Les amicaux ont leur propre compétition de type `friendly` et n’affectent aucun classement de championnat.

## Sécurité
La liaison utilisera le même projet Supabase, mais des tables et politiques RLS séparées : KOMPO publie les compositions autorisées ; KAMPEON lit ces compositions et écrit ses seuls événements de match.
