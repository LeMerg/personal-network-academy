---
id: win.fs.arborescence
title: Concevoir une arborescence de fichiers
order: 3
xp: 60
estimatedMinutes: 30
summary: La méthode pour un serveur de fichiers qui tient dix ans — structure par service, groupes AGDLP, lecteurs par GPO, quotas et audit.
skills:
  - id: win.services
    weight: 0.75
  - id: win.ad
    weight: 0.25
prerequisites: [win.fs.smb]
---

## Introduction

Tu sais maintenant protéger un dossier (NTFS) et le publier (SMB). Reste le plus difficile — et le plus valorisé : **concevoir l'ensemble**. Un serveur de fichiers d'entreprise, c'est des dizaines de dossiers, des centaines d'utilisateurs, et une durée de vie qui se compte en années. Improvisé, il devient en dix-huit mois un labyrinthe de droits incohérents que plus personne n'ose toucher. Conçu avec méthode, il se gère en quelques minutes par mois.

Cette leçon assemble tout ce que tu as appris — NTFS, SMB, AGDLP, GPO — en une **méthode reproductible**. C'est le genre de compétence qui distingue immédiatement un administrateur junior d'un technicien : savoir *concevoir*, pas seulement *cliquer*.

:::objectifs
- Structurer une arborescence par **service** et par **usage**, à plat plutôt qu'en profondeur.
- Décliner **AGDLP** systématiquement, avec une convention de nommage des groupes.
- Déployer les lecteurs réseau par **GPO** selon l'appartenance aux groupes.
- Poser des **quotas** et un **audit** d'accès sur les données sensibles.
- Documenter — le livrable qui rend l'ensemble maintenable.
:::

## Théorie

### Structurer : par service, à plat

Le réflexe débutant est d'imbriquer profondément (`Compta\2024\Factures\Clients\A-M\...`). Le réflexe pro est de rester **plat en haut** et de structurer **par périmètre de droits** : chaque dossier de premier niveau correspond à une population et un jeu de permissions.

```
D:\Partages\
├── Commun\        (tout le monde : modification)
├── Compta\        (service compta : modification ; direction : lecture)
├── RH\            (service RH uniquement ; héritage rompu)
├── Direction\     (direction uniquement)
└── Projets\       (transverse, sous-dossiers par projet)
```

Le principe : **la frontière de sécurité est le dossier de premier niveau**. On rompt l'héritage une fois, à la racine de chaque service, et tout le contenu suit. Sous ce niveau, on laisse l'héritage travailler — pas de permissions ad hoc dispersées.

### AGDLP, avec une convention de nommage

Pour chaque dossier de service, deux groupes locaux de domaine (un par niveau d'accès), alimentés par des groupes globaux métier. Une convention de nommage claire est ce qui rend l'ensemble lisible six mois plus tard :

| Élément | Convention | Exemple |
|---|---|---|
| Groupe global (métier) | `GG_<Service>` | `GG_Comptabilite` |
| Groupe local — modification | `DL_<Dossier>_M` | `DL_Compta_M` |
| Groupe local — lecture | `DL_<Dossier>_L` | `DL_Compta_L` |

Sur le dossier `Compta` : `DL_Compta_M` en Modification, `DL_Compta_L` en Lecture, Administrateurs en Contrôle total. Dans l'annuaire : `GG_Comptabilite` ∈ `DL_Compta_M`. Donner à la direction un accès en lecture ? `GG_Direction` ∈ `DL_Compta_L`. Toujours des groupes, jamais un utilisateur sur une ACL.

### Les lecteurs réseau par GPO

L'utilisateur ne doit pas taper de chemin UNC : il trouve ses dossiers sous forme de **lecteurs** (P: pour le commun, S: pour son service…). On les déploie par **GPO de préférences** (Préférences → Paramètres Windows → Mappages de lecteurs), avec un **ciblage au niveau de l'élément** sur le groupe : « mapper S: vers `\\SRV-FIC\Compta` **si** membre de `GG_Comptabilite` ».

Résultat : chacun voit exactement les lecteurs de ses services, automatiquement, sans script de connexion à l'ancienne. C'est la convergence de ce module et du module GPO.

## Explication détaillée

### Quotas : borner l'espace

Sans limite, un serveur de fichiers se remplit toujours — souvent de doublons et de vidéos personnelles. Le **Gestionnaire de ressources du serveur de fichiers** (FSRM) permet de poser des **quotas** (par dossier, souple ou strict, avec alertes par palier) et du **filtrage de fichiers** (interdire les `.mp4`, `.exe`… dans certains dossiers). Un quota souple à 80 % qui prévient l'utilisateur évite le grand classique du « disque plein le vendredi soir ».

### Audit : savoir qui a fait quoi

Sur les données sensibles (RH, paie, direction), on active l'**audit d'accès** : Windows journalise qui a lu, modifié ou supprimé quoi. Cela combine une GPO (activer l'audit des accès aux objets) et une entrée d'audit sur le dossier (onglet Sécurité → Avancé → Audit). Le jour où « un fichier de paie a disparu », le journal de sécurité répond — sinon, c'est parole contre parole. L'audit ne protège pas, il **trace** ; c'est le complément indispensable des permissions sur ce qui compte.

### La documentation : le vrai livrable

Un serveur de fichiers non documenté est une bombe à retardement. Le document de référence tient sur une page et liste, pour chaque dossier : son chemin, son partage, les groupes DL et leurs niveaux, les groupes GG membres, et le quota. C'est ce tableau — pas les clics dans les propriétés — qui constitue la vérité de ton infrastructure. Il se relit une fois par an, comme la matrice de flux du pare-feu.

## Exemples réels

### La reprise du serveur « historique »

Nouveau poste : tu hérites d'un serveur de fichiers monté il y a huit ans, sans documentation. 40 dossiers, des permissions attribuées à des utilisateurs partis depuis longtemps, des ruptures d'héritage partout, des « Refuser » incompréhensibles. Impossible de savoir qui doit accéder à quoi. La seule issue : reconstruire proprement à côté (structure à plat + AGDLP + doc), migrer dossier par dossier avec `icacls` et `robocopy` (qui préserve ou réinitialise les ACL au choix), et geler l'ancien. Ce chantier de plusieurs semaines aurait été **zéro travail** si le concepteur initial avait appliqué cette leçon.

### Le lecteur qui apparaît tout seul

Un comptable change de service pour rejoindre les RH. L'administrateur le retire de `GG_Comptabilite` et l'ajoute à `GG_RH`. À sa prochaine connexion : le lecteur S: (Compta) a disparu, un nouveau lecteur RH est apparu, ses accès ont suivi — le tout sans qu'on touche ni au serveur de fichiers, ni aux ACL, ni au poste. Une seule action dans l'annuaire a tout réorchestré. C'est la récompense d'une conception AGDLP + GPO rigoureuse : l'administration devient un jeu d'appartenances de groupes.

## Erreurs fréquentes

:::erreur
**Structurer en profondeur au lieu de par périmètre de droits.** Des dossiers imbriqués sur dix niveaux avec des permissions à chaque étage sont indiagnosticables. Rester plat en haut, une frontière de sécurité par dossier de service, l'héritage pour le reste.
:::

:::erreur
**Improviser les noms de groupes.** `Groupe1`, `Compta-new`, `Test_droits` : dans un an, personne ne sait à quoi ils servent. Une convention stricte (`GG_`, `DL_..._M/_L`) rend l'infrastructure auto-documentée.
:::

:::erreur
**Oublier les quotas et l'audit jusqu'à l'incident.** Le disque plein et le « qui a supprimé ça ? » arrivent toujours. Quotas souples avec alerte, et audit sur les données sensibles, se posent à la conception — pas dans l'urgence.
:::

:::erreur
**Ne rien documenter.** Sans le tableau de référence (dossier → partage → groupes → quota), l'infrastructure n'existe que dans la tête de celui qui l'a montée. Le jour où il part, elle devient un labyrinthe. Documenter EST le travail, pas un extra.
:::

## Résumé

:::resume
- Structurer **par service, à plat** : chaque dossier de premier niveau = une frontière de sécurité, héritage rompu une fois, contenu qui suit.
- **AGDLP systématique** avec convention de nommage : `GG_<Service>` ∈ `DL_<Dossier>_M`/`_L`, ACL avec des groupes DL uniquement.
- **Lecteurs par GPO** de préférences, ciblés sur l'appartenance aux groupes — chacun voit ses lecteurs, automatiquement.
- **Quotas** (FSRM, souples avec alerte) et **audit** d'accès sur les données sensibles, posés dès la conception.
- **Documenter** : le tableau dossier → partage → groupes → quota est la vraie vérité de l'infrastructure.
:::

## Validation

Tu maîtrises le module si tu peux : dessiner une arborescence à plat pour quatre services avec leurs groupes AGDLP, expliquer comment un simple changement de groupe reconfigure les accès et les lecteurs d'un utilisateur, et citer deux mesures (quota, audit) à poser dès la conception. Place au lab : tu montes le serveur de fichiers de Delacroix sur tes VM du contrôleur de domaine.
