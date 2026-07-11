---
id: win.srv.fondations
title: Windows Server — les fondations
order: 1
xp: 60
estimatedMinutes: 30
summary: Rôles et fonctionnalités, Server Core vs Desktop Experience, et les bons outils d'administration — le socle avant Active Directory.
skills:
  - id: win.services
    weight: 1
prerequisites: [net.srv.dns]
---

## Introduction

Tu quittes le monde des routeurs pour celui qui fait tourner le quotidien des entreprises : **Windows Server**. Fichiers partagés, impression, comptes utilisateurs, DHCP, DNS, applications métier — dans l'immense majorité des PME et des grands comptes, tout cela vit sur des serveurs Windows. Un administrateur système passe sa vie dedans, et les offres d'emploi le confirment : Windows Server + Active Directory est le duo le plus demandé du métier.

Bonne nouvelle : tu n'arrives pas les mains vides. Le DHCP et le DNS que tu maîtrises côté réseau sont exactement les mêmes protocoles ici — Windows Server ne fait que leur donner une console. Cette première leçon pose le vocabulaire et les réflexes d'administration ; les deux suivantes t'emmènent au cœur du sujet : l'annuaire et les stratégies de groupe.

:::objectifs
- Distinguer **rôles** et **fonctionnalités**, et citer les rôles majeurs d'une infrastructure.
- Choisir entre **Server Core** et **Desktop Experience** — et savoir pourquoi la production préfère Core.
- Connaître les éditions (Standard, Datacenter) et ce qu'elles impliquent pour la virtualisation.
- Administrer proprement : Gestionnaire de serveur, RSAT, consoles MMC — et pourquoi le RDP quotidien est un anti-réflexe.
:::

## Théorie

### Un serveur = des rôles

Windows Server sort du carton presque nu : il ne « sert » rien tant qu'on ne lui a pas installé des **rôles** — les grandes fonctions serveur. Les incontournables :

| Rôle | Ce qu'il fait | Tu le connais déjà ? |
|---|---|---|
| **AD DS** (Active Directory Domain Services) | L'annuaire d'entreprise : comptes, machines, authentification | Leçon suivante |
| **DNS** | La résolution de noms | Oui — mêmes zones, mêmes enregistrements qu'au module réseau |
| **DHCP** | La distribution d'adresses | Oui — étendues, réservations, options : tout pareil |
| **Serveur de fichiers** | Partages, quotas, autorisations NTFS | Plus tard dans ton parcours |
| **Services d'impression** | Files d'impression centralisées | — |
| **Hyper-V** | La virtualisation Microsoft | Domaine virtualisation |

À côté des rôles, les **fonctionnalités** sont des briques d'appoint (sauvegarde Windows Server, clustering, .NET…). Retiens la nuance d'examen : *un rôle rend service au réseau ; une fonctionnalité aide le serveur ou un rôle*.

### Server Core vs Desktop Experience

Au moment de l'installation, un choix structurant :

- **Desktop Experience** : l'interface graphique complète, familière. Confortable… et plus lourde : plus de composants = plus de mises à jour, plus de redémarrages, plus de **surface d'attaque**.
- **Server Core** : pas de bureau, pas d'explorateur — une invite de commandes et c'est tout. On l'administre **à distance**. Moins de RAM, moins de correctifs, moins de failles exploitables.

La doctrine moderne : **Server Core par défaut en production**, Desktop Experience quand un outil l'exige ou pour apprendre. Dans ton lab tu prendras Desktop Experience — on apprend mieux en voyant — mais sache que les serveurs sérieux tournent de plus en plus « sans tête ».

### Les éditions, en deux lignes utiles

- **Standard** : tous les rôles, mais des droits de virtualisation limités (2 machines virtuelles Windows Server par licence).
- **Datacenter** : virtualisation illimitée + fonctions avancées de stockage. L'édition des hôtes de virtualisation.

Pour apprendre : l'**ISO d'évaluation** (180 jours, gratuite sur le site Microsoft Evaluation Center) — c'est elle que tu utiliseras au lab.

## Explication détaillée

### La boîte à outils de l'administrateur

- **Gestionnaire de serveur** (Server Manager) : le tableau de bord central — installation des rôles, état des services, alertes. Il s'ouvre tout seul à chaque session, tu vas apprendre à l'aimer.
- **Les consoles MMC** : chaque rôle a la sienne — `dsa.msc` (Utilisateurs et ordinateurs AD), `dnsmgmt.msc` (DNS), `gpmc.msc` (stratégies de groupe)… Retenir les noms `.msc` fait gagner un temps fou : Win+R, le nom, Entrée.
- **RSAT** (*Remote Server Administration Tools*) : les mêmes consoles, installées sur **ton poste** Windows 10/11. On administre les serveurs depuis son poste, pas assis dessus.
- **PowerShell** : l'outil qui monte — tout ce que font les consoles se scripte (`Get-ADUser`, `Install-WindowsFeature`…). Tu y consacreras un module entier au domaine automatisation ; ici, retiens qu'il existe et qu'il est l'avenir du métier.

### Le réflexe pro : administrer à distance

Le débutant ouvre une session RDP sur le serveur pour la moindre tâche. Le problème : chaque session ouverte sur un serveur est un risque (session oubliée, outils installés au fil de l'eau, redémarrages hasardeux), et ça ne passe pas à l'échelle — on ne « visite » pas trente serveurs. La bonne posture, celle que tu prendras dès le lab : le serveur est un service, pas un poste de travail. On le pilote depuis les outils distants (RSAT, PowerShell), et on ne s'y connecte directement que pour ce qui l'exige vraiment.

### Avant tout rôle : les prérequis d'identité

Un serveur qui va porter des rôles d'infrastructure doit être **irréprochable sur trois points**, à régler juste après l'installation :

1. **Un nom définitif** (ex. `SRV-AD01`) — renommer un contrôleur de domaine après coup est une plaie.
2. **Une adresse IP statique** — un serveur DHCP ou DNS dont l'adresse change casse tout le réseau. Ton plan d'adressage a une zone statique précisément pour ça.
3. **L'heure juste** — l'authentification Kerberos (leçon suivante) tolère 5 minutes d'écart maximum. Un serveur à l'heure fausse = des connexions qui échouent « mystérieusement ».

Ces trois gestes seront les premières étapes de ton lab. Ils paraissent triviaux ; les négliger est la source de pannes légendaires.

## Exemples réels

### Le serveur « presse-papiers »

Audit dans une PME : le serveur de fichiers a 14 sessions RDP déconnectées mais jamais fermées, un navigateur installé « pour télécharger un driver », et trois utilitaires douteux. Chacune de ces traces est née d'un « je me connecte deux minutes ». Résultat : mémoire saturée, surface d'attaque énorme, et personne ne sait ce qui est légitime. La règle d'or issue de ce genre d'audit : **rien ne s'installe ni ne se navigue sur un serveur** — l'administration se fait à distance, le serveur reste un moteur propre.

### Le rôle DHCP à cheval sur deux mondes

Une entreprise migre son DHCP du routeur Cisco vers Windows Server. L'administrateur réseau qui connaît DORA, les étendues et les réservations (toi, dans quelques mois) fait la bascule en une heure : les concepts sont identiques, seule la console change — et il gagne les réservations gérées en interface graphique, les statistiques de baux, et l'intégration à l'annuaire. Tes acquis réseau ne sont pas un chapitre séparé : ils sont le socle du monde Windows.

## Erreurs fréquentes

:::erreur
**Confondre le serveur et son rôle.** « Le serveur DNS est en panne » : la machine Windows va très bien, c'est le **service** DNS qui est arrêté. Réflexe : `services.msc` (ou `Get-Service`) avant de redémarrer toute la machine — on redémarre un service en secondes, un serveur en minutes (et avec des dégâts collatéraux).
:::

:::erreur
**Installer un rôle d'infrastructure sur une machine en DHCP.** Un serveur AD/DNS/DHCP dont l'adresse change rend le réseau fou (les clients cherchent l'ancienne adresse). IP statique d'abord, rôle ensuite — toujours.
:::

:::erreur
**Tout faire en RDP sur le serveur.** Sessions oubliées, outils parasites, erreurs de « mauvaise fenêtre » (la commande destinée au poste tapée sur le serveur…). RSAT et PowerShell depuis ton poste : plus sûr, plus rapide, plus scalable.
:::

## Résumé

:::resume
- Windows Server = un socle + des **rôles** (AD DS, DNS, DHCP, fichiers, Hyper-V…) et des **fonctionnalités** d'appoint.
- **Server Core** (sans interface) est la référence en production : moins de surface d'attaque, moins de maintenance ; Desktop Experience pour apprendre et pour les cas qui l'exigent.
- Éditions : **Standard** (2 VM) vs **Datacenter** (illimité) ; pour apprendre : l'**ISO d'évaluation 180 jours**.
- Administration : Gestionnaire de serveur, consoles **MMC** (`dsa.msc`, `gpmc.msc`…), **RSAT** depuis ton poste, **PowerShell** pour scripter — le RDP quotidien est un anti-réflexe.
- Avant tout rôle : **nom définitif, IP statique, heure juste** — les trois prérequis non négociables.
:::

## Validation

Tu es prêt pour Active Directory si tu peux : expliquer rôle vs fonctionnalité avec deux exemples, défendre Server Core face à un collègue attaché à l'interface graphique, et réciter les trois prérequis d'identité d'un serveur d'infrastructure. L'annuaire t'attend — c'est le cœur du monde Windows.
