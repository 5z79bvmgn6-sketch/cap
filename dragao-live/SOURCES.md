# Sources, coûts et autorisations

Prix relevés en 2026 dans des articles, non vérifiés sur les sites des fournisseurs. À confirmer avant achat.

## Données

| Besoin | Source | Coût | État |
|---|---|---|---|
| Calendrier, résultats, archives depuis 2018 | openfootball (domaine public) | Gratuit | Branché. En retard : rien après le 20 septembre 2026 |
| Classement officiel, effectif | football-data.org | Gratuit avec clé ; offres dès 12 €/mois | Code prêt, clé à créer, non testé en réel |
| Direct, buteurs, compositions, cartons, VAR, statistiques, blessures | API-Football | Environ 19 $/mois pour 7 500 requêtes par jour | Code prêt, clé à acheter, non testé en réel |
| xG, carte des tirs | Sportmonks | Dès 29 €/mois, plus 29 € pour les xG | Affichage prêt, connecteur à écrire |
| Actualités | Flux RSS (`server/feeds.json`) | Gratuit | Code prêt, adresses à vérifier, conditions de chaque média à lire |
| Boutique | Flux produits de la FC Porto Store | Accord nécessaire | Code prêt |
| Assistant, traduction | API Claude | À l'usage | Code prêt, clé à créer |

Le relevé manuel (`data/supplement.json`) couvre les résultats, le classement et le calendrier au 1er janvier 2027. Il vieillit : sans fournisseur, l'app affichera « résultat non reçu » pour les prochains matchs.

## Sites officiels : lus à la main, pas collectés

Vérifié le 1er janvier 2027.

- **fcporto.pt** : « Nenhuma parte deste site pode ser reproduzida sem autorização do FC Porto ». Pas de flux RSS.
- **ligaportugal.pt** : les conditions interdisent copie, reproduction et travaux dérivés.

Aucun programme ne lit donc ces sites. Le relevé reprend seulement des faits (dates, scores, points, chaîne) avec un lien. Pour une collecte automatique, il faut demander un accord écrit au club et à la Liga. Avec cet accord, la page du club suffirait pour le calendrier, le classement et les communiqués.

## Sans source pour l'instant

- Chaînes de diffusion hors Portugal ; au Portugal, seulement les matchs déjà annoncés.
- Photos des joueurs, du stade et anciens maillots : licence d'agence ou accord du club.
- Âge, nationalité, contrat, valeur marchande et statistiques des anciennes saisons : fournisseur payant. Transfermarkt n'a pas d'API publique.
- Détail des équipes féminines, B, jeunes, basket, handball et hockey : seules les actualités sont triées par section.
- Résumés vidéo, notes et analyse tactique rédigée.
- Réseaux sociaux : API payantes ou soumises à validation.
- Domination minute par minute : l'app montre les temps forts connus, pas une mesure.

## Autorisations

- **Nom et marque.** « FC Porto », « Dragão » et l'écusson sont des marques. L'app n'utilise ni écusson ni logo et se dit indépendante. Le nom « Dragão Live » est à faire valider par un juriste avant publication.
- **Vie privée.** Le serveur garde un identifiant d'appareil, le jeton de notification et les préférences. L'utilisateur peut tout effacer. Une politique de confidentialité publiée est exigée par les deux magasins.
- **Comptes.** Apple Developer (99 $/an), Google Play (25 $ une fois), Expo.
- **Modération.** Il n'y a aucun texte public entre supporters : les votes portent sur une liste de joueurs. Ajouter des commentaires demandera signalement, blocage et modérateurs.

## Limites des téléphones

- Le son d'une notification dure 30 s au plus sur iPhone et suit le mode silencieux.
- Sur Android, le son appartient au canal : l'utilisateur peut le changer dans les réglages du système.
- L'animation du but ne se joue que l'app ouverte. App fermée : notification sonore et, sur iPhone, score sur l'écran verrouillé.
- Le direct vaut la cadence du fournisseur : le serveur relève toutes les 20 s.
- Une qualification aux tirs au but ne déclenche pas d'alerte : la source donne un score nul.
