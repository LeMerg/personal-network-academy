---
id: win.fs.smb
title: Les partages SMB
order: 2
xp: 70
estimatedMinutes: 35
summary: Exposer un dossier sur le réseau — SMB, permissions de partage vs NTFS, la règle du plus restrictif, partages cachés et bonnes pratiques.
skills:
  - id: win.services
    weight: 1
prerequisites: [win.fs.ntfs]
---

## Introduction

Un dossier bien protégé par NTFS ne sert à rien tant qu'il reste sur le disque du serveur, invisible du réseau. Pour que `a.martin` accède à ses fichiers depuis son poste, il faut **partager** le dossier : le publier via **SMB** (*Server Message Block*), le protocole de partage de fichiers de Windows.

Et là surgit la confusion la plus tenace de l'administration Windows : il existe **deux jeux de permissions** qui se superposent — celles du **partage** et celles de **NTFS**. Les mélanger, c'est passer des heures à chercher pourquoi un utilisateur n'a pas les droits qu'on lui a « pourtant donnés ». Cette leçon dissipe la confusion une fois pour toutes, avec une règle simple que tu appliqueras partout.

:::objectifs
- Expliquer ce qu'est SMB et le rôle du chemin **UNC** (`\\serveur\partage`).
- Distinguer permissions de **partage** et permissions **NTFS**, et appliquer la règle du **plus restrictif**.
- Adopter la stratégie professionnelle : partage large, NTFS fin.
- Connaître les **partages cachés** (`$`) et administratifs.
- Cartographier un lecteur réseau et connaître les bonnes pratiques (accès basé sur l'énumération, chiffrement SMB).
:::

## Théorie

### SMB et le chemin UNC

SMB est le protocole (couche application, souvent sur le port TCP 445) qui permet à un client Windows d'accéder aux fichiers d'un serveur comme s'ils étaient locaux. On y accède par un chemin **UNC** :

```
\\SRV-FIC\Compta
  └ serveur ─┘ └ nom du partage
```

Le nom du partage n'a **aucune obligation** de correspondre au nom du dossier sur le disque : `D:\Donnees\Comptabilite-2024` peut être partagé sous le nom `Compta`. Le client ne voit que le nom de partage, jamais le chemin réel — première brique de sécurité (on ne révèle pas l'arborescence du serveur).

### Les deux jeux de permissions

C'est LE point de la leçon. Quand un utilisateur accède à `\\SRV-FIC\Compta`, il franchit **deux portes successives** :

```mermaid
flowchart LR
    U["Utilisateur<br/>sur le réseau"] --> P1["Porte 1 — Permissions de PARTAGE<br/>(ne s'appliquent qu'en accès réseau)"]
    P1 --> P2["Porte 2 — Permissions NTFS<br/>(s'appliquent réseau ET en local)"]
    P2 --> F["Accès au fichier"]
    P1 -.->|"la plus restrictive des deux gagne"| P2
```

- **Permissions de partage** : définies sur le partage lui-même. Trois niveaux seulement (Lecture, Modification, Contrôle total). Elles ne s'appliquent **qu'aux accès réseau** — quelqu'un connecté localement au serveur les ignore totalement.
- **Permissions NTFS** : celles de la leçon précédente. Fines, elles s'appliquent **toujours** (réseau et local).

### La règle d'or : le plus restrictif gagne

Le droit effectif sur le réseau est **l'intersection** des deux — le plus restrictif des deux niveaux :

| Partage | NTFS | Résultat réseau |
|---|---|---|
| Modification | Lecture | **Lecture** |
| Lecture | Contrôle total | **Lecture** |
| Contrôle total | Modification | **Modification** |

L'utilisateur qui a « Modification » côté partage mais « Lecture » côté NTFS ne pourra que **lire** : la porte la plus stricte l'emporte. C'est la source n°1 des tickets « je devrais pouvoir écrire mais je ne peux pas ».

## Explication détaillée

### La stratégie professionnelle : partage large, NTFS fin

Gérer deux jeux de permissions fins en parallèle est ingérable — on ne sait jamais lequel bloque. La pratique universelle simplifie radicalement :

> **Sur le partage : on ouvre large.** Groupe « Utilisateurs authentifiés » (ou le groupe concerné) en **Contrôle total** (ou Modification).
> **Sur NTFS : on fait toute la finesse.** C'est là, et là seulement, qu'on définit qui lit, qui modifie, qui n'a rien.

Résultat : le partage ne bloque jamais (il laisse passer), et NTFS — le seul jeu de permissions fin, hérité, et actif aussi en local — porte toute la sécurité. Un seul endroit à raisonner, un seul endroit à diagnostiquer. C'est la convention que tu appliqueras au lab.

:::attention
« Partage en Contrôle total » n'ouvre pas tout : NTFS reste la deuxième porte. Un utilisateur absent des groupes NTFS n'accède à rien, quel que soit le niveau de partage. Ouvrir le partage ne fait que « déléguer » toute la décision à NTFS — ce qui est exactement le but.
:::

### Les partages cachés

Un partage dont le nom se termine par **`$`** est **caché** : il n'apparaît pas quand on parcourt le serveur (`\\SRV-FIC`), mais reste accessible si on tape son chemin exact (`\\SRV-FIC\Compta$`). Utile pour ne pas encombrer la liste ou décourager la curiosité — mais ce n'est **pas** une mesure de sécurité (le nom se devine ou se découvre). La sécurité, c'est toujours NTFS.

Windows crée aussi des **partages administratifs** automatiques : `C$`, `D$` (chaque volume) et `ADMIN$`, accessibles aux seuls administrateurs, pour l'administration à distance. On ne les supprime pas.

### Se connecter et durcir

- **Cartographier un lecteur réseau** : associer une lettre (P:) à un UNC, souvent déployé par GPO (« lecteur P: = \\SRV-FIC\Compta pour le groupe compta »). L'utilisateur voit un disque, pas un chemin.
- **Énumération basée sur l'accès (ABE)** : à activer sur le serveur — l'utilisateur ne **voit** que les dossiers auxquels il a droit. Les autres deviennent invisibles au lieu d'afficher un « accès refusé » frustrant. Confort *et* discrétion.
- **Chiffrement SMB** : SMB 3 chiffre le trafic à la volée — indispensable dès que des données sensibles transitent, et de rigueur face aux vieilles versions (SMB 1, à désactiver absolument : c'est le vecteur de WannaCry).

## Exemples réels

### « Je peux lire mais pas enregistrer »

Ticket récurrent : un utilisateur ouvre les fichiers du partage mais ne peut pas sauvegarder ses modifications. NTFS dit « Modification »… mais le partage était resté en **Lecture** (créé à la va-vite via l'assistant). Le plus restrictif gagne : Lecture. Correction : passer le partage en Contrôle total pour le groupe, laisser NTFS gérer le reste. Exactement le cas que la stratégie « partage large, NTFS fin » élimine par conception.

### Le partage SMB 1 qui traîne

Audit : un vieux serveur expose encore SMB 1 pour une imprimante réseau antique. C'est précisément le protocole qu'exploitaient WannaCry et NotPetya en 2017 pour se propager de machine en machine. Remédiation : désactiver SMB 1 partout (fonctionnalité Windows à retirer), remplacer ou isoler l'équipement fautif. Une leçon qui rejoint ton module durcissement : les vieux protocoles ne meurent que si on les tue.

## Erreurs fréquentes

:::erreur
**Chercher le blocage du mauvais côté.** « NTFS dit Modification, pourquoi ça bloque ? » — regarde le **partage**. Le droit réseau est l'intersection des deux ; le plus restrictif gagne. La stratégie « partage large, NTFS fin » supprime la question à la racine.
:::

:::erreur
**Croire qu'un partage caché (`$`) est sécurisé.** Le `$` masque, il ne protège pas : le chemin se devine. Seul NTFS sécurise. Le partage caché est du rangement visuel, pas du contrôle d'accès.
:::

:::erreur
**Faire toute la finesse côté partage.** Les permissions de partage sont grossières (3 niveaux), sans héritage, et inactives en local. Toute la finesse va dans NTFS — le partage ne fait qu'autoriser le passage réseau.
:::

:::erreur
**Laisser SMB 1 activé.** Protocole obsolète et dangereux (WannaCry). À désactiver partout ; n'utiliser que SMB 2/3, et chiffrer SMB pour les données sensibles.
:::

## Résumé

:::resume
- **SMB** publie un dossier sur le réseau, accessible par chemin **UNC** `\\serveur\partage` (le nom de partage ≠ chemin disque).
- Deux jeux de permissions : **partage** (3 niveaux, réseau uniquement) et **NTFS** (fin, réseau + local). Le droit réseau = **le plus restrictif des deux**.
- Stratégie pro : **partage large** (Contrôle total au groupe), **NTFS fin** (toute la sécurité) — un seul endroit à raisonner.
- Partages **cachés** (`$`) = discrétion, pas sécurité ; partages **administratifs** (C$, ADMIN$) réservés aux admins.
- Durcir : **ABE** (ne voir que ses dossiers), **chiffrement SMB 3**, et **SMB 1 désactivé** (WannaCry).
:::

## Validation

Tu es prêt pour la conception si tu peux : expliquer les deux portes et la règle du plus restrictif à un débutant, justifier « partage large, NTFS fin » en une phrase, et dire pourquoi un partage en `$` n'est pas une protection. Dernière leçon du module : assembler tout ça en une arborescence qui tient dans le temps.
