---
id: win.fs.ntfs
title: Les permissions NTFS
order: 1
xp: 70
estimatedMinutes: 40
summary: Qui peut faire quoi sur chaque fichier — permissions de base, cumul, refus, héritage, et les pièges du copier/déplacer.
skills:
  - id: win.services
    weight: 1
  - id: win.ad
    weight: 0.25
prerequisites: [win.srv.ad]
---

## Introduction

« Je n'arrive pas à ouvrir le dossier », « quelqu'un a supprimé mon fichier », « pourquoi la stagiaire voit-elle les salaires ? » — bienvenue dans le quotidien du support. Derrière chacun de ces tickets : les **permissions NTFS**, le système qui décide, fichier par fichier, qui peut lire, écrire, modifier ou supprimer.

NTFS est le système de fichiers de Windows, et ses permissions sont d'une puissance redoutable — donc d'une complexité réelle quand on les improvise. Cette leçon te donne le modèle mental complet : les six permissions de base, la règle du cumul, la priorité des refus, l'héritage, et les deux pièges légendaires (le refus mal placé, et le déplacement qui garde ses permissions). C'est le prérequis absolu avant de partager quoi que ce soit sur le réseau.

:::objectifs
- Connaître les **six permissions de base** et la différence critique entre Modification et Contrôle total.
- Appliquer les règles de calcul : **cumul** des autorisations, priorité des **refus**, et l'ordre exact de préséance.
- Maîtriser l'**héritage** : où il aide, où on le rompt, et comment.
- Prévoir le comportement des permissions lors d'un **copier** ou d'un **déplacer**.
- Vérifier les droits réels d'un utilisateur avec l'onglet **Accès effectif**.
:::

## Théorie

### Les six permissions de base

Chaque fichier et dossier NTFS porte une liste de contrôle d'accès (**ACL**) : une liste d'entrées (« tel groupe → telle permission → autoriser ou refuser »). Les six niveaux de base, du plus large au plus étroit :

| Permission | Ce qu'elle permet |
|---|---|
| **Contrôle total** | Tout — y compris **modifier les permissions** et devenir propriétaire |
| **Modification** | Lire, écrire, **supprimer** — le niveau de travail quotidien |
| **Lecture et exécution** | Lire le contenu et lancer les programmes |
| **Affichage du contenu du dossier** | Voir la liste des fichiers (dossiers uniquement) |
| **Lecture** | Lire le contenu et les attributs |
| **Écriture** | Créer des fichiers et écrire — sans pouvoir les relire |

:::attention
**Modification suffit pour 99 % des utilisateurs.** Contrôle total permet de *changer les permissions elles-mêmes* : un utilisateur en Contrôle total peut s'approprier le dossier, exclure ses collègues, ou tout verrouiller. Réserve Contrôle total aux administrateurs — donner « Full Control » aux utilisateurs « pour être tranquille » est l'anti-pratique n°1.
:::

### Le calcul des droits : cumul, puis refus

Un utilisateur appartient à plusieurs groupes, chacun avec ses permissions. Comment Windows tranche-t-il ?

1. **Les autorisations se cumulent.** Membre d'un groupe en Lecture et d'un autre en Modification → tu as Modification (l'union des droits).
2. **Un refus l'emporte sur une autorisation** de même niveau. Un « Refuser » explicite bloque, même si dix groupes autorisent.
3. L'ordre complet de préséance, pour les cas tordus : **refus explicite > autorisation explicite > refus hérité > autorisation héritée**. Oui, une autorisation *explicite* sur un dossier bat un refus *hérité* du parent — le détail qui explique des heures de perplexité.

La conséquence pratique : **on n'utilise presque jamais « Refuser »**. Une bonne arborescence fonctionne par absence d'autorisation (pas dans le groupe = pas d'accès), pas par refus. Le refus est un scalpel pour cas exceptionnels, pas un outil de conception.

### L'héritage : la gravité des permissions

Par défaut, les permissions **descendent** : ce qui est défini sur `D:\Partages` s'applique à tous ses sous-dossiers et fichiers. C'est l'héritage — et c'est lui qui rend une arborescence gérable : on définit en haut, tout suit.

Parfois il faut le rompre (le dossier RH ne doit pas hériter des droits « tout le monde » du niveau supérieur). Dans Propriétés → Sécurité → Avancé → **Désactiver l'héritage**, deux choix :

- **Convertir** les permissions héritées en permissions explicites (on garde une copie, puis on élague) — le choix habituel.
- **Supprimer** toutes les permissions héritées (repartir de zéro) — attention à ne pas s'enfermer dehors.

Règle d'architecte : on rompt l'héritage **le moins souvent possible**, et à des endroits **prévus** (typiquement : la racine de chaque dossier de service). Une arborescence percée de ruptures ad hoc devient indiagnosticable.

## Explication détaillée

### Copier ou déplacer : le piège légendaire

Que deviennent les permissions quand on copie ou déplace un fichier ? La règle tient en deux lignes, et elle tombe à tous les examens (et dans tous les incidents réels) :

| Opération | Résultat |
|---|---|
| **Copie** (n'importe où) | Le fichier **hérite des permissions de la destination** |
| **Déplacement vers un autre volume** | Idem : héritage de la destination (c'est une copie + suppression) |
| **Déplacement sur le même volume** | Le fichier **garde ses permissions d'origine** ⚠️ |

Le cas piège est le troisième : un fichier déplacé de `D:\Partages\Direction` vers `D:\Partages\Commun` **garde** ses permissions Direction — et voilà un fichier confidentiel invisible pour la moitié de l'équipe, ou l'inverse. Symptôme classique : « ce fichier a des droits bizarres, différents de tout le dossier ». Cause : un déplacement intra-volume.

### Le propriétaire et l'accès effectif

- Chaque objet a un **propriétaire**, qui peut toujours modifier les permissions (même s'il s'est exclu). Les administrateurs peuvent **prendre possession** d'un objet — le recours quand un dossier est verrouillé par des droits cassés.
- L'onglet **Accès effectif** (Propriétés → Sécurité → Avancé) calcule les droits *réels* d'un utilisateur ou d'un groupe sur l'objet, cumul et refus compris. C'est ton outil de diagnostic n°1 : plus fiable que la lecture manuelle de dix entrées d'ACL.

En ligne de commande, `icacls` affiche et manipule les ACL (`icacls D:\Partages\Compta`), et permet de les **sauvegarder/restaurer** — précieux avant une réorganisation.

### Le lien avec AGDLP

Souviens-toi du module AD : les permissions ne s'attribuent **jamais** à un utilisateur, ni même directement à un groupe métier. Le schéma complet sur un dossier :

```
D:\Partages\Compta
  ← DL_Compta_M   : Modification   (groupe local de domaine)
  ← DL_Compta_L   : Lecture
  ← Administrateurs : Contrôle total
```

Et côté annuaire : `GG_Comptabilite` (les comptables) est membre de `DL_Compta_M` ; `GG_Direction` est membre de `DL_Compta_L`. Donner accès = un ajout de groupe dans l'annuaire, **zéro clic sur le serveur de fichiers**. C'est exactement ce que tu mettras en place dans le lab.

## Exemples réels

### Le ticket « droits bizarres »

Un utilisateur signale qu'un seul fichier d'un dossier commun lui est inaccessible, alors que tout le reste fonctionne. Accès effectif : refusé. L'ACL du fichier ne ressemble en rien à celle du dossier. Diagnostic : le fichier a été **déplacé** depuis le dossier Direction (même volume), permissions d'origine conservées. Correction : re-appliquer l'héritage du parent (Avancé → Remplacer toutes les entrées d'autorisation des objets enfants) — et expliquer à l'équipe Direction le piège du glisser-déposer intra-volume.

### Le stagiaire en Contrôle total

Audit avant migration : sur le dossier Projets, le groupe « Utilisateurs du domaine » est en **Contrôle total**, « parce qu'un jour une appli ne marchait pas ». N'importe quel compte — stagiaire compris — pouvait modifier les permissions, s'approprier les dossiers, ou tout supprimer. Personne n'avait exploité la faille, mais personne n'aurait pu le détecter non plus. Remédiation : Modification pour les groupes DL légitimes, Contrôle total aux seuls administrateurs, et un `icacls` de sauvegarde avant chaque changement.

## Erreurs fréquentes

:::erreur
**Donner Contrôle total au lieu de Modification.** Contrôle total = pouvoir changer les permissions et devenir propriétaire. Les utilisateurs travaillent très bien en Modification ; Contrôle total est réservé aux administrateurs.
:::

:::erreur
**Résoudre les problèmes à coups de « Refuser ».** Le refus explicite prime sur tout et transforme l'ACL en champ de mines. Concevoir par absence d'autorisation (pas dans le groupe = pas d'accès), et garder le refus pour les cas d'exception documentés.
:::

:::erreur
**Oublier la règle du déplacement intra-volume.** Un fichier déplacé sur le même volume garde ses permissions d'origine — source des « droits bizarres ». En cas de réorganisation, re-appliquer l'héritage depuis le parent.
:::

:::erreur
**Attribuer des permissions à des utilisateurs nommés.** Au premier mouvement de personnel, l'ACL devient un cimetière de comptes. AGDLP, toujours : l'ACL ne contient que des groupes DL (et les administrateurs).
:::

## Résumé

:::resume
- Six permissions de base ; **Modification** pour les utilisateurs, **Contrôle total** réservé aux admins (il permet de changer les permissions).
- Les autorisations se **cumulent** ; préséance : refus explicite > autorisation explicite > refus hérité > autorisation héritée. Concevoir **sans** refus.
- L'**héritage** descend ; on le rompt rarement, à des endroits prévus (racine des dossiers de service).
- **Copie = héritage de la destination ; déplacement intra-volume = permissions conservées** — le piège classique.
- Diagnostic : onglet **Accès effectif** ; audit et sauvegarde d'ACL avec `icacls`. Et sur l'ACL : des groupes **DL** uniquement (AGDLP).
:::

## Validation

Tu es prêt pour les partages si tu peux : expliquer pourquoi Modification suffit aux utilisateurs, calculer l'accès effectif d'un utilisateur membre de deux groupes dont un refusé, et prédire le sort des permissions dans les trois cas de copie/déplacement. La suite : exposer tout ça sur le réseau — proprement.
