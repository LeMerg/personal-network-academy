---
id: auto.ps.bases
title: PowerShell — objets et cmdlets
order: 1
xp: 70
estimatedMinutes: 35
summary: La révolution PowerShell — des objets au lieu du texte, des cmdlets Verbe-Nom, et les trois commandes qui permettent de tout découvrir seul.
skills:
  - id: auto.powershell
    weight: 1
prerequisites: [win.srv.fondations]
---

## Introduction

Dans tes labs Windows, tu as créé des utilisateurs, des groupes, des partages — à la souris. Trois clics par-ci, cinq clics par-là. Maintenant imagine : 50 nouveaux embauchés lundi, ou 30 serveurs à configurer à l'identique. La souris ne passe pas à l'échelle. **PowerShell**, si.

PowerShell n'est pas « l'invite de commandes en bleu ». C'est un langage d'administration complet, bâti sur une idée révolutionnaire : les commandes n'échangent pas du **texte** (comme cmd ou le shell Linux), elles échangent des **objets** — des structures riches avec des propriétés et des méthodes. Cette idée change tout, et c'est elle qu'on installe dans ta tête aujourd'hui. Bonus considérable pour ta carrière : PowerShell est LA compétence qui distingue un technicien d'un administrateur moderne.

:::objectifs
- Comprendre la différence fondamentale : PowerShell manipule des **objets**, pas du texte.
- Lire et écrire des **cmdlets** grâce à la convention **Verbe-Nom**.
- Découvrir n'importe quelle commande seul avec le trio **Get-Command, Get-Help, Get-Member**.
- Distinguer Windows PowerShell 5.1 et PowerShell 7, et choisir son éditeur.
- Utiliser les paramètres et la complétion pour écrire vite et juste.
:::

## Théorie

### La grande idée : des objets, pas du texte

Sur un shell classique (cmd, bash), une commande produit du **texte**. Pour en extraire une information, il faut découper des chaînes de caractères — fragile, dépendant de la langue et du format d'affichage.

En PowerShell, `Get-Service` ne renvoie pas des lignes de texte : il renvoie une collection d'**objets Service**, chacun portant des propriétés (`Name`, `Status`, `DisplayName`…) et des méthodes (`Start()`, `Stop()`). Ce que tu vois à l'écran n'est qu'une *représentation* ; l'objet complet circule derrière.

```powershell
$service = Get-Service -Name "DNS"
$service.Status        # → Running  (une propriété, pas du texte découpé)
$service.DisplayName   # → Serveur DNS
```

Conséquence : plus jamais de découpage de texte hasardeux. Tu demandes une propriété par son **nom**, et elle arrive typée, fiable, identique quelle que soit la langue du système.

### La convention Verbe-Nom

Toutes les commandes PowerShell (les **cmdlets**) suivent le même schéma : `Verbe-Nom`, au singulier.

| Cmdlet | Traduction |
|---|---|
| `Get-Service` | Obtenir les services |
| `Stop-Service` | Arrêter un service |
| `Get-Process` | Obtenir les processus |
| `New-ADUser` | Créer un utilisateur AD |
| `Get-ChildItem` | Lister le contenu d'un dossier |
| `Restart-Computer` | Redémarrer la machine |

Les verbes sont **normalisés** (Get, Set, New, Remove, Start, Stop, Add, Test…) : une fois la logique comprise, tu *devines* les commandes que tu n'as jamais vues. Besoin de créer un partage ? Probablement `New-SmbShare`. De tester une connexion ? `Test-NetConnection`. Neuf fois sur dix, c'est exact.

### Le trio de la découverte

PowerShell contient des milliers de cmdlets — personne ne les mémorise. Les pros s'appuient sur trois commandes qui permettent de **tout retrouver seul** :

```powershell
Get-Command *service*        # 1. Quelles commandes parlent de services ?
Get-Help Get-Service -Examples   # 2. Comment s'utilise celle-ci ? (exemples concrets)
Get-Service | Get-Member     # 3. Que contient l'objet renvoyé ? (propriétés, méthodes)
```

1. **`Get-Command`** cherche les cmdlets par mot-clé.
2. **`Get-Help`** affiche la documentation ; avec `-Examples`, des cas d'usage prêts à adapter (lance une fois `Update-Help` pour télécharger l'aide complète).
3. **`Get-Member`** — le plus important des trois — révèle le **type** de l'objet et toutes ses propriétés/méthodes, y compris celles que l'affichage par défaut cache.

Retiens la philosophie : PowerShell ne s'apprend pas par cœur, il **s'explore**. Ces trois commandes sont ta boussole permanente.

## Explication détaillée

### Paramètres, alias et complétion

Les cmdlets se pilotent par **paramètres nommés** :

```powershell
Get-Service -Name "DNS"
Get-ChildItem -Path C:\Partages -Recurse
Stop-Service -Name "Spooler" -Force
```

La touche **Tab** complète tout : noms de cmdlets, de paramètres, de fichiers, et même les valeurs possibles. Prends le réflexe immédiatement — elle élimine les fautes de frappe et t'apprend les paramètres disponibles.

PowerShell accepte aussi des **alias** hérités des autres mondes : `dir`, `ls`, `cd`, `cat` fonctionnent (ce sont des raccourcis vers `Get-ChildItem`, `Set-Location`, `Get-Content`). Pratiques en interactif, ils sont **proscrits dans les scripts** : un script se relit dans six mois, par toi ou un collègue — `Get-ChildItem` se comprend, `gci` se devine, `ls` trompe un habitué de Linux.

### 5.1 ou 7 ? Les deux PowerShell

- **Windows PowerShell 5.1** : préinstallé sur tout Windows (la console bleue). C'est lui que tu utiliseras sur tes serveurs — tous les modules d'administration Windows (AD, DNS, DHCP…) y fonctionnent.
- **PowerShell 7** (`pwsh`) : la version moderne, open source et **multiplateforme** (Windows, Linux, macOS), installée en parallèle. Plus rapide, plus riche, c'est l'avenir — et un pont vers le monde Linux de ton parcours.

Les deux cohabitent sans conflit. Pour ce module, 5.1 suffit largement ; sache juste que `$PSVersionTable` te dit toujours où tu es.

### L'éditeur : VS Code

Pour écrire des scripts, l'outil moderne est **Visual Studio Code + l'extension PowerShell** : coloration, complétion, débogage pas à pas, et analyse de code qui signale les mauvaises pratiques pendant la frappe. L'ISE (l'ancien éditeur intégré) fonctionne encore mais n'évolue plus. Dans le lab, la console suffira pour commencer ; installe VS Code dès que tu écriras tes premiers vrais scripts.

## Exemples réels

### Le rapport impossible à la souris

« Liste-moi tous les services arrêtés dont le démarrage est automatique » — le genre de demande d'audit classique. À la souris : ouvrir services.msc, trier, recopier à la main dans Excel, 30 minutes et des erreurs. En PowerShell :

```powershell
Get-Service | Where-Object { $_.Status -eq 'Stopped' -and $_.StartType -eq 'Automatic' }
```

Une ligne, zéro erreur, reproductible demain et sur tous les serveurs. (Le `Where-Object` t'attend à la leçon suivante — mais tu vois déjà où tout cela mène.)

### La commande devinée

Un admin doit vérifier si le port 445 d'un serveur répond. Il n'a jamais appris la commande… mais il connaît la convention : tester → `Test-`, une connexion réseau → `Test-NetConnection`. Il vérifie : `Get-Help Test-NetConnection -Examples` — et y trouve exactement `Test-NetConnection SRV-FIC -Port 445`. Deux minutes, sans Google. C'est la convention Verbe-Nom + le trio de découverte en action : PowerShell récompense la logique, pas la mémoire.

## Erreurs fréquentes

:::erreur
**Traiter la sortie comme du texte.** Chercher à « découper la colonne 2 » à la mode Linux, c'est passer à côté de PowerShell. La sortie est un objet : demande la propriété par son nom (`$service.Status`), et utilise `Get-Member` pour découvrir ce qui existe.
:::

:::erreur
**Croire que ce qui s'affiche est tout ce qui existe.** L'affichage par défaut ne montre que quelques propriétés choisies. L'objet en contient souvent des dizaines d'autres — `| Get-Member` les révèle toutes. Ne conclus jamais « cette info n'existe pas » sans l'avoir vérifié.
:::

:::erreur
**Utiliser les alias dans les scripts.** `ls`, `gci`, `%`, `?` sont pratiques en interactif et illisibles dans un script. Règle simple : en console, fais court ; dans un fichier `.ps1`, écris les noms complets.
:::

## Résumé

:::resume
- PowerShell échange des **objets** (propriétés + méthodes), pas du texte : on demande une propriété par son nom, jamais de découpage de chaînes.
- Les cmdlets suivent **Verbe-Nom** avec des verbes normalisés : on peut *deviner* les commandes inconnues.
- Le trio de découverte : **`Get-Command`** (chercher), **`Get-Help -Examples`** (apprendre), **`Get-Member`** (explorer l'objet).
- **Windows PowerShell 5.1** sur les serveurs, **PowerShell 7** (pwsh) pour l'avenir multiplateforme ; éditeur : **VS Code**.
- Alias en console, noms complets dans les scripts ; et **Tab** partout.
:::

## Validation

Tu es prêt pour le pipeline si tu peux : expliquer à un habitué de Linux ce qui change avec les objets, deviner le nom probable de trois cmdlets que tu n'as jamais vues, et retrouver seul — avec le trio — comment lister les processus qui consomment le plus de mémoire. La leçon suivante assemble ces objets en chaînes de traitement : le pipeline, là où PowerShell devient magique.
