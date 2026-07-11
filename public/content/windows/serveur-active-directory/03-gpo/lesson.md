---
id: win.srv.gpo
title: Les GPO — gouverner le parc
order: 3
xp: 70
estimatedMinutes: 40
summary: Stratégies de groupe — liaison, ordre LSDOU, héritage, filtrage, et le diagnostic avec gpresult. Une console pour mille postes.
skills:
  - id: win.gpo
    weight: 1
prerequisites: [win.srv.ad]
---

## Introduction

Ton domaine tourne, tes comptes existent. Nouvelle demande de la direction : « tous les postes doivent verrouiller leur session après 10 minutes d'inactivité, afficher le fond d'écran de l'entreprise, et interdire l'installation de logiciels ». Sur 200 postes.

Sans outil : 200 visites. Avec les **GPO** (*Group Policy Objects*, stratégies de groupe) : trois réglages dans une console, et l'ensemble du parc s'aligne au prochain rafraîchissement. Les GPO sont le bras armé d'Active Directory — c'est ce qui transforme un annuaire en **système de gouvernance** du parc informatique. Et c'est, avec AD lui-même, l'outil que tu manipuleras le plus en administration système.

:::objectifs
- Expliquer ce qu'est une GPO et distinguer ses deux moitiés : **Ordinateur** et **Utilisateur**.
- Maîtriser l'ordre d'application **LSDOU** et la règle « le dernier écrit gagne ».
- Utiliser à bon escient **héritage bloqué**, **appliqué (enforced)** et **filtrage de sécurité**.
- Connaître le rafraîchissement (90 min + aléa) et forcer avec `gpupdate /force`.
- Diagnostiquer avec `gpresult /r` et la modélisation — savoir *quelle* GPO a gagné et *pourquoi*.
:::

## Théorie

### Une GPO, deux moitiés

Une GPO est un ensemble de réglages, divisé en deux branches :

- **Configuration ordinateur** : s'applique à la **machine**, au démarrage — quel que soit l'utilisateur qui s'y connecte. (Ex. : politique de mot de passe, pare-feu, services.)
- **Configuration utilisateur** : s'applique à la **personne**, à l'ouverture de session — quel que soit le poste utilisé. (Ex. : lecteurs réseau, fond d'écran, redirection de dossiers.)

Corollaire crucial : une GPO liée à une OU **d'ordinateurs** n'appliquera jamais ses réglages « utilisateur » (et inversement), sauf configuration particulière (*loopback processing*). C'est la première cause de « ma GPO ne s'applique pas ».

### La liaison : GPO ≠ OU

On **crée** une GPO, puis on la **lie** à un conteneur : le site, le domaine, ou une **OU**. La GPO ne vit pas *dans* l'OU — elle y est rattachée. Une même GPO peut être liée à plusieurs OU (un seul objet à maintenir), ce qui est une excellente pratique.

### LSDOU : l'ordre d'application

Les GPO s'appliquent dans un ordre précis, et **la dernière appliquée écrase les précédentes** en cas de conflit :

```mermaid
flowchart TD
    L["1 — Local<br/>stratégie locale de la machine"] --> S["2 — Site<br/>site Active Directory"]
    S --> D["3 — Domaine<br/>toute l'entreprise"]
    D --> O["4 — OU<br/>de la plus haute à la plus profonde"]
    O --> R["La dernière appliquée gagne<br/>(la GPO de l'OU la plus proche de l'objet)"]
```

Retiens **LSDOU** (Local, Site, Domaine, OU) et sa conséquence : **la GPO liée à l'OU la plus profonde l'emporte** — celle qui est « la plus près » de l'objet. Si deux GPO sont liées à la même OU, l'ordre de liaison (priorité 1 en haut) tranche : la priorité 1 est appliquée en dernier et gagne.

### Modifier le jeu : héritage bloqué, enforced, filtrage

Trois leviers, à connaître pour l'examen *et* pour la vraie vie :

| Levier | Effet | Quand l'utiliser |
|---|---|---|
| **Bloquer l'héritage** (sur une OU) | L'OU ignore les GPO venues d'au-dessus | Rarement — une OU vraiment atypique (labo, DMZ) |
| **Appliqué / Enforced** (sur un lien) | La GPO s'impose malgré tout, et **traverse même un héritage bloqué** | Les règles non négociables de l'entreprise (sécurité) |
| **Filtrage de sécurité** | Restreint l'application à des groupes/comptes précis | Cibler un sous-ensemble sans créer une OU dédiée |

Règle d'or : **Enforced bat Bloquer l'héritage.** Une GPO de sécurité marquée « appliqué » au niveau du domaine s'imposera même à une OU qui bloque l'héritage — c'est exactement sa raison d'être.

## Explication détaillée

### Quand les GPO s'appliquent-elles ?

- **Configuration ordinateur** : au démarrage de la machine.
- **Configuration utilisateur** : à l'ouverture de session.
- Puis en **rafraîchissement automatique** toutes les **90 minutes**, avec un aléa de 0 à 30 minutes (pour ne pas que 200 postes interrogent le DC à la même seconde). Sur les contrôleurs de domaine : toutes les 5 minutes.

Pour ne pas attendre, en test ou en dépannage :

```
gpupdate /force
```

:::attention
Certains réglages n'entrent en vigueur qu'après un redémarrage (ordinateur) ou une reconnexion (utilisateur) : `gpupdate /force` te le proposera. Un « ça ne s'applique pas » est souvent un « ça s'appliquera au prochain démarrage ».
:::

### Diagnostiquer : quelle GPO a gagné ?

L'outil de diagnostic quotidien, à lancer **sur le poste concerné, avec le compte concerné** :

```
gpresult /r          → résumé : GPO appliquées, GPO filtrées et pourquoi
gpresult /h rap.html → un rapport HTML complet et lisible
```

La section **« Objets de stratégie de groupe refusés »** est la plus précieuse : elle dit *pourquoi* une GPO n'a pas été appliquée (filtrage de sécurité, GPO vide, mauvaise branche ordinateur/utilisateur…). Côté serveur, la console `gpmc.msc` offre la **modélisation** (simuler « que se passerait-il pour cet utilisateur sur ce poste ? ») et les **résultats** (constater ce qui s'est réellement appliqué).

### Les bonnes pratiques qui évitent le chaos

- **Une GPO = un objectif**, avec un nom parlant : `GPO-Verrouillage-Session-10min`, pas `Nouvelle stratégie (2)`. Une GPO fourre-tout est impossible à diagnostiquer et à retirer.
- **Ne pas modifier les GPO par défaut** (*Default Domain Policy*, *Default Domain Controllers Policy*). On les laisse tranquilles (à l'exception historique de la politique de mot de passe du domaine) et on crée les siennes.
- **Tester sur une OU pilote** avant de lier au domaine entier. Une GPO mal réglée à la racine peut bloquer tout le monde — y compris toi.
- **Documenter** chaque GPO : objectif, demandeur, date. Les GPO pourrissent exactement comme les règles de pare-feu.
- **Attention aux GPO utilisateur sur des OU d'ordinateurs** : c'est le grand classique du « ça ne marche pas ».

## Exemples réels

### Le fond d'écran qui ne s'applique pas

Ticket : « la GPO de fond d'écran ne fonctionne sur aucun poste ». Vérification : la GPO contient bien un réglage… en **Configuration utilisateur**, et elle est liée à l'OU **Postes**, qui ne contient que des objets ordinateur. Aucun utilisateur n'est dans cette OU : les réglages ne s'appliquent donc à personne. Correction : lier la GPO à l'OU des **utilisateurs**. Un `gpresult /r` sur le poste l'aurait montré en dix secondes, dans la liste des GPO utilisateur appliquées (elle était absente).

### La règle de sécurité contournée

Le service R&D obtient une OU avec **héritage bloqué** pour ses machines de test. Trois mois plus tard, l'audit révèle que la politique de mot de passe et le verrouillage de session n'y sont pas appliqués. La cause est structurelle, pas humaine : bloquer l'héritage bloque *tout*, y compris ce qui n'est pas négociable. La bonne réponse : marquer les GPO de sécurité en **Enforced** au niveau du domaine — elles traversent alors le blocage. La sécurité s'impose, le reste se négocie.

## Erreurs fréquentes

:::erreur
**Confondre les deux branches.** Un réglage de la Configuration **utilisateur** dans une GPO liée à une OU d'**ordinateurs** ne s'appliquera jamais. Toujours se demander : « cet objet cible est-il un compte ou une machine ? »
:::

:::erreur
**Abuser de « Bloquer l'héritage ».** C'est un instrument brutal qui coupe *toutes* les GPO parentes, sécurité comprise. Préfère un filtrage de sécurité, ou une OU dédiée. Et si une règle doit s'imposer partout : **Enforced**.
:::

:::erreur
**Modifier la Default Domain Policy pour tout et n'importe quoi.** Elle devient un fourre-tout impossible à auditer, et sa restauration est délicate. On crée ses propres GPO, nommées et documentées.
:::

:::erreur
**Conclure « ça ne marche pas » sans `gpresult`.** Neuf fois sur dix, la réponse (« GPO refusée : filtrage de sécurité ») est écrite noir sur blanc dans le rapport. Diagnostiquer, ce n'est pas deviner.
:::

## Résumé

:::resume
- Une **GPO** est un jeu de réglages, lié à un site, un domaine ou une **OU** ; deux branches : **Ordinateur** (au démarrage) et **Utilisateur** (à la connexion).
- Ordre **LSDOU** (Local → Site → Domaine → OU) : **la dernière appliquée gagne**, donc l'OU la plus profonde l'emporte.
- **Enforced bat Bloquer l'héritage** ; le **filtrage de sécurité** cible des groupes précis.
- Rafraîchissement toutes les **90 min (+ 0-30 min d'aléa)**, immédiat avec **`gpupdate /force`** ; certains réglages exigent un redémarrage.
- Diagnostic : **`gpresult /r`** (et `/h rapport.html`) sur le poste, avec le bon compte — la section des GPO refusées donne la raison.
- Hygiène : une GPO = un objectif, nommée et documentée ; ne pas toucher aux GPO par défaut ; tester sur une OU pilote.
:::

## Validation

Tu es prêt pour le lab si tu peux : réciter LSDOU et dire qui gagne en cas de conflit, expliquer la différence entre Enforced et Bloquer l'héritage, et citer la commande qui montre pourquoi une GPO a été refusée. Maintenant, la partie la plus excitante de ton parcours : tu vas monter ton propre contrôleur de domaine, de zéro, en machines virtuelles.
