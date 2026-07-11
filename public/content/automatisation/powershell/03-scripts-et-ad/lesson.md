---
id: auto.ps.scripts
title: Scripts et administration AD
order: 3
xp: 80
estimatedMinutes: 45
summary: Du one-liner au script — variables, boucles, -WhatIf, et les cmdlets Active Directory qui créent 50 comptes pendant ta pause café.
skills:
  - id: auto.powershell
    weight: 0.75
  - id: win.ad
    weight: 0.25
prerequisites: [auto.ps.pipeline]
---

## Introduction

Tes one-liners répondent à des questions. Les **scripts** exécutent des chantiers : créer les 20 comptes de la nouvelle agence, désactiver les comptes dormants chaque mois, produire le rapport d'audit chaque lundi. Un script, c'est un one-liner qui a grandi : des variables, des boucles, des décisions — et surtout, la **reproductibilité**. Écrit une fois, testé une fois, il s'exécute cent fois sans erreur de fatigue.

Cette leçon t'apporte les briques minimales du script (pas un cours de programmation — juste ce qu'un administrateur utilise vraiment), puis les branche sur le module **Active Directory** : les cmdlets qui pilotent ton annuaire. À la fin, le lab te fera vivre le moment fondateur de tout administrateur : regarder son script créer des comptes plus vite qu'on ne peut cliquer.

:::objectifs
- Utiliser variables, conditions (`if`) et boucles (`foreach`) dans un fichier `.ps1`.
- Comprendre la **politique d'exécution** — et pourquoi ce n'est pas une mesure de sécurité.
- Tester sans risque avec **`-WhatIf`** avant toute action de masse.
- Piloter l'annuaire : `Get-ADUser`, `New-ADUser`, `Add-ADGroupMember`.
- Industrialiser avec **`Import-Csv`** : un fichier RH en entrée, des comptes en sortie.
:::

## Théorie

### Les briques du script

Un script PowerShell est un fichier texte `.ps1`. Les trois structures qui couvrent 90 % des besoins d'administration :

```powershell
# Variables : $nom = valeur
$ou = "OU=Utilisateurs,OU=Delacroix,DC=ad,DC=delacroix,DC=fr"
$compteur = 0

# Condition : agir selon le cas
if ($service.Status -eq 'Stopped') {
    Start-Service $service.Name
} else {
    Write-Output "Déjà démarré"
}

# Boucle : répéter pour chaque objet
foreach ($utilisateur in $listeUtilisateurs) {
    Write-Output "Traitement de $($utilisateur.Nom)"
}
```

Note la syntaxe `$($utilisateur.Nom)` dans une chaîne : les **sous-expressions** permettent d'insérer une propriété dans du texte. Et le `#` ouvre un commentaire — un script sans commentaires est un script qu'on réécrira dans un an faute de le comprendre.

### La politique d'exécution

Premier contact avec un `.ps1` : Windows refuse de l'exécuter. C'est la **politique d'exécution**, un garde-fou contre les double-clics accidentels :

```powershell
Get-ExecutionPolicy                        # Restricted par défaut sur un poste
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
```

`RemoteSigned` est le réglage courant : tes scripts locaux s'exécutent, ceux téléchargés d'Internet doivent être signés. Point important, souvent mal compris : **ce n'est pas une frontière de sécurité** (elle se contourne trivialement) — c'est une protection contre les *accidents*, pas contre les attaquants. La vraie sécurité des scripts, c'est de savoir ce qu'ils font avant de les lancer.

### -WhatIf : le filet de sécurité

La cmdlet la plus précieuse de cette leçon n'en est pas une — c'est un **paramètre**. Presque toutes les cmdlets qui modifient quelque chose acceptent `-WhatIf` : elles *décrivent* ce qu'elles feraient, **sans le faire**.

```powershell
Remove-ADUser a.martin -WhatIf
# WhatIf : opération « Remove » en cours sur la cible « CN=a.martin,OU=... »

Get-Service Spool* | Stop-Service -WhatIf
# WhatIf : opération « Arrêter le service » sur « Spouleur d'impression »
```

Le réflexe professionnel, non négociable pour toute action de masse : **on exécute d'abord avec `-WhatIf`, on lit chaque ligne, puis on retire le paramètre**. Un script qui crée 50 comptes se teste ainsi ; un script qui en *supprime* 50, mille fois plus encore. `-Confirm` existe aussi (demande une validation à chaque objet) pour les opérations sensibles.

## Explication détaillée

### Le module Active Directory

Sur un contrôleur de domaine (ou un poste avec RSAT), le module `ActiveDirectory` expose l'annuaire entier en cmdlets. Les indispensables :

```powershell
# Lire : -Filter est obligatoire (jamais Get-ADUser tout seul)
Get-ADUser -Filter *                                # tous les comptes
Get-ADUser -Filter "Surname -eq 'Martin'"           # recherche
Get-ADUser a.martin -Properties MemberOf            # détails d'un compte

# Groupes
Get-ADGroupMember GG_Comptabilite
Add-ADGroupMember -Identity GG_Comptabilite -Members a.martin

# Créer un compte
New-ADUser -Name "Julie Perrin" -GivenName "Julie" -Surname "Perrin" `
  -SamAccountName "j.perrin" -UserPrincipalName "j.perrin@ad.delacroix.fr" `
  -Path "OU=Utilisateurs,OU=Delacroix,DC=ad,DC=delacroix,DC=fr" `
  -AccountPassword (Read-Host -AsSecureString "Mot de passe initial") `
  -Enabled $true -ChangePasswordAtLogon $true
```

Trois détails de pro dans ce `New-ADUser` : le **`-Path`** place le compte dans la bonne OU dès la création (le fameux *distinguished name*, qui se lit de l'objet vers la racine) ; le mot de passe est demandé en **SecureString** plutôt qu'écrit en clair dans le script ; et **`-ChangePasswordAtLogon`** applique la pratique vue au lab AD. L'accent grave `` ` `` en fin de ligne coupe une commande longue en lignes lisibles.

### Import-Csv : le chaînon industriel

Voici le motif qui justifie tout le module. Les RH t'envoient un fichier `embauches.csv` :

```
Prenom;Nom;Service
Julie;Perrin;Comptabilite
Karim;Benali;Direction
```

`Import-Csv` le transforme en **objets** — une ligne = un objet, une colonne = une propriété :

```powershell
$embauches = Import-Csv C:\RH\embauches.csv -Delimiter ";"

foreach ($p in $embauches) {
    $sam = ($p.Prenom.Substring(0,1) + "." + $p.Nom).ToLower()
    New-ADUser -Name "$($p.Prenom) $($p.Nom)" -GivenName $p.Prenom -Surname $p.Nom `
      -SamAccountName $sam -UserPrincipalName "$sam@ad.delacroix.fr" `
      -Path $ou -AccountPassword $motDePasseInitial `
      -Enabled $true -ChangePasswordAtLogon $true
    Add-ADGroupMember -Identity "GG_$($p.Service)" -Members $sam
}
```

Douze lignes : les comptes se créent, nommés selon la convention (`j.perrin`), rangés dans la bonne OU, ajoutés au bon groupe métier — donc, par AGDLP, avec leurs droits et leurs lecteurs réseau dès la première connexion. Vingt embauches ou deux cents : le même script, la même durée de rédaction. **C'est ça, l'automatisation.**

:::attention
`-Delimiter ";"` : Excel en français exporte les CSV avec des points-virgules, pas des virgules. L'oublier donne un seul champ difforme par ligne — le premier bug de tout débutant francophone.
:::

### Aller plus loin : à distance et planifié

Deux portes que tu ouvriras plus tard, à connaître de nom :

- **`Invoke-Command -ComputerName SRV-FIC01 -ScriptBlock { ... }`** : exécuter du PowerShell **sur une autre machine** (via WinRM). C'est ainsi qu'on administre 50 serveurs depuis sa console — la promesse « gérer cinquante au prix d'un » tient dans cette cmdlet.
- **Le Planificateur de tâches** : un script + un déclencheur = un rapport qui arrive tout seul chaque lundi matin. L'automatisation complète, c'est un script que plus personne ne lance.

## Exemples réels

### La rentrée de septembre

Une collectivité accueille 120 saisonniers chaque été. Avant : trois jours de clics pour les créer, des fautes de frappe dans les noms, des comptes oubliés dans la mauvaise OU. Depuis le script CSV : les RH remplissent le fichier, l'admin lance le script avec `-WhatIf`, relit les 120 lignes annoncées, retire le `-WhatIf` — **huit minutes**, zéro erreur, et la sortie du script sert de compte-rendu. Le script a été écrit une fois, il y a trois ans.

### Le -WhatIf qui a sauvé la nuit

Un script de nettoyage devait désactiver les comptes inactifs depuis 90 jours. Lancé avec `-WhatIf` d'abord, il annonce… 340 désactivations, dont plusieurs comptes de service critiques. L'enquête révèle un filtre mal écrit (`-lt` au lieu de `-gt` sur la date). Correction, nouveau `-WhatIf` : 12 comptes, tous légitimes. Sans ce test à blanc, la moitié des applications de l'entreprise s'arrêtaient à minuit. **`-WhatIf` d'abord** n'est pas une habitude de prudent, c'est ce qui sépare l'automatisation d'un accident industriel à grande vitesse.

## Erreurs fréquentes

:::erreur
**Lancer une action de masse sans `-WhatIf`.** Un script qui modifie ou supprime s'exécute toujours d'abord à blanc, et on lit *chaque* ligne annoncée. L'automatisation amplifie tout — les réussites comme les catastrophes.
:::

:::erreur
**Écrire des mots de passe en clair dans les scripts.** Un `.ps1` avec `"P@ssw0rd2026"` dedans finira dans un partage, un mail, un dépôt Git. `Read-Host -AsSecureString` au minimum ; en production, un coffre à secrets. Les identifiants ne vivent jamais dans le code.
:::

:::erreur
**Oublier `-Delimiter ";"` sur un CSV français.** Import-Csv attend des virgules par défaut ; Excel FR exporte des points-virgules. Symptôme : une seule propriété au nom improbable. Vérifie toujours la première ligne importée avant la boucle.
:::

:::erreur
**Croire que la politique d'exécution protège des scripts malveillants.** Elle n'arrête que les accidents (double-clic), pas un attaquant. La sécurité réelle : lire les scripts avant de les lancer, et ne jamais exécuter du code téléchargé sans l'avoir compris.
:::

## Résumé

:::resume
- Un script = variables, `if`, `foreach` dans un `.ps1` commenté ; `$($objet.Propriete)` insère une propriété dans une chaîne.
- Politique d'exécution : `RemoteSigned` en usage courant — un garde-fou anti-accident, **pas** une frontière de sécurité.
- **`-WhatIf` avant toute action de masse** : la cmdlet décrit sans agir ; on lit, puis on retire le paramètre. `-Confirm` pour valider objet par objet.
- Module AD : `Get-ADUser -Filter`, `New-ADUser` (avec `-Path` vers l'OU, SecureString, `-ChangePasswordAtLogon`), `Add-ADGroupMember`.
- **`Import-Csv -Delimiter ";"`** transforme un fichier RH en objets → une boucle `foreach` crée les comptes, convention de nommage et groupes AGDLP compris.
- Plus loin : `Invoke-Command` (agir sur 50 serveurs) et le Planificateur (des scripts que personne ne lance).
:::

## Validation

Tu es prêt pour le lab si tu peux : expliquer `-WhatIf` et pourquoi il précède toute action de masse, écrire de tête la boucle `foreach` sur un `Import-Csv`, et construire le SamAccountName `j.perrin` à partir de « Julie Perrin ». Direction tes VM : les RH de Delacroix viennent d'envoyer leur fichier d'embauches.
