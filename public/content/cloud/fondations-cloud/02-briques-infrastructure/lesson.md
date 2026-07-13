---
id: cloud.f.briques
title: Les briques d'une infrastructure cloud
order: 2
xp: 80
estimatedMinutes: 45
summary: Chaque brique que tu connais a son équivalent cloud — calcul, stockage, réseau virtuel, identités. Le pont entre tout ton parcours et Azure/AWS.
skills:
  - id: cloud.network
    weight: 0.6
  - id: cloud.aws
    weight: 0.2
  - id: cloud.azure
    weight: 0.2
prerequisites: [cloud.f.concepts]
---

## Introduction

Voici la leçon qui va te faire réaliser à quel point tu es déjà prêt pour le cloud. Car construire une infrastructure cloud, c'est assembler exactement les mêmes briques que dans tes labs — des serveurs, des disques, des sous-réseaux, des pare-feu, des identités — sauf qu'elles se créent en quelques clics et se facturent à l'heure. Chaque concept que tu as appris depuis le module réseau a son **jumeau cloud**.

On va parcourir les quatre grandes familles de services (calcul, stockage, réseau, identité), en montrant systématiquement le pont avec ce que tu sais déjà. À la fin, une architecture cloud ne te semblera plus un monde étranger, mais une version « à la demande » de ton datacenter Delacroix. Et comme les noms diffèrent entre AWS et Azure, tu auras la table de correspondance qui te permet de passer de l'un à l'autre.

:::objectifs
- Identifier les quatre familles : **calcul, stockage, réseau, identité**.
- Faire le pont entre chaque brique cloud et son équivalent de tes labs.
- Comprendre le **réseau virtuel** (VPC/VNet), les sous-réseaux et les groupes de sécurité.
- Distinguer les types de **stockage** (objet, bloc, fichier).
- Traduire entre le vocabulaire **AWS** et **Azure**.
:::

## Théorie

### Les quatre familles de services

Toute infrastructure, cloud ou non, repose sur quatre piliers — tu les connais tous :

| Famille | Rôle | Tu l'as vu en... |
|---|---|---|
| **Calcul** (compute) | Faire tourner du code : VM, conteneurs, fonctions | Virtualisation, Docker |
| **Stockage** (storage) | Conserver les données : disques, fichiers, objets | Serveur de fichiers, sauvegardes |
| **Réseau** (networking) | Relier et isoler : réseaux virtuels, pare-feu, DNS | Tout ton domaine Réseaux ! |
| **Identité** (identity) | Qui a le droit de faire quoi | Active Directory, permissions |

Le cloud n'invente aucune de ces familles — il les rend instantanées et facturées à l'usage. Ton parcours entier était, sans que tu le saches, une préparation au cloud.

### Le calcul : la VM cloud

La brique la plus directe. Une **VM cloud** (AWS **EC2**, Azure **Virtual Machine**), c'est exactement ta VM VirtualBox — sauf qu'elle tourne dans un datacenter, se crée en trois minutes, et se facture à l'heure d'allumage. On choisit :

- Une **image** (Ubuntu, Windows Server, Debian…) — comme ton ISO de lab.
- Une **taille** (nombre de vCPU, RAM) — appelée « type d'instance » chez AWS, « taille » chez Azure.
- Un **stockage** attaché (le disque système).
- Un **réseau** et des règles de pare-feu.

Puis on s'y connecte… en **SSH** (Linux) ou **RDP** (Windows) — exactement tes réflexes du lab Ubuntu. Tout ce que tu sais faire sur une VM, tu le fais sur une VM cloud. Au-dessus des VM, on trouve aussi les conteneurs managés et les **fonctions** (*serverless* : ton code s'exécute à la demande, sans même gérer de serveur — le sommet de l'abstraction).

### Le stockage : trois formes

Le cloud distingue trois types de stockage, une nuance qui tombe aux certifications :

- **Stockage objet** (AWS **S3**, Azure **Blob**) : des fichiers (« objets ») rangés dans des « buckets/conteneurs », accessibles par URL. Idéal pour les sauvegardes, les images, les sites statiques, les gros volumes. **Le stockage emblématique du cloud** — infiniment extensible, peu coûteux.
- **Stockage bloc** (AWS **EBS**, Azure **Managed Disks**) : des disques durs virtuels qu'on attache à une VM. C'est le disque système ou de données de ton serveur cloud — l'équivalent du disque virtuel de VirtualBox.
- **Stockage fichier** (AWS **EFS**, Azure **Files**) : un partage réseau (SMB/NFS) managé — le pendant cloud de ton serveur de fichiers Windows, sans serveur à gérer.

Règle mentale : **objet** pour les fichiers accessibles par le web et les gros volumes, **bloc** pour le disque d'une VM, **fichier** pour un partage réseau classique.

## Explication détaillée

### Le réseau virtuel : ton module réseau, dans le cloud

C'est ici que tout ton domaine Réseaux paie ses dividendes. Le **réseau virtuel** — AWS **VPC** (*Virtual Private Cloud*), Azure **VNet** — est ton réseau privé et isolé dans le cloud. Et on y retrouve, à l'identique, ce que tu as appris :

- On lui donne une **plage d'adresses** en CIDR (ex. `10.0.0.0/16`) — ton module subnetting, tel quel.
- On le découpe en **sous-réseaux** (ex. `10.0.1.0/24` public, `10.0.2.0/24` privé) — ton VLSM.
- On sépare **sous-réseau public** (exposé à Internet, pour le serveur web) et **privé** (isolé, pour la base de données) — l'esprit de ta DMZ.
- On filtre avec des **groupes de sécurité** (AWS *Security Groups*, Azure *NSG*) : des règles « autoriser TCP 443 depuis Internet », « autoriser TCP 22 depuis mon IP » — **ce sont tes ACL et ton pare-feu stateful**, en console web.
- Une **passerelle Internet** connecte le réseau au monde ; des **tables de routage** dirigent le trafic — ton module routage.

```mermaid
flowchart TD
    NET["Réseau virtuel (VPC / VNet) — 10.0.0.0/16"] --> PUB["Sous-réseau public 10.0.1.0/24<br/>serveur web, IP publique"]
    NET --> PRIV["Sous-réseau privé 10.0.2.0/24<br/>base de données, isolée"]
    IGW["Passerelle Internet"] --> PUB
    PUB -->|"groupe de sécurité : 443, 22"| PRIV
```

Quand tu déploieras ton serveur au lab, tu créeras exactement ce schéma. Rien de nouveau conceptuellement — juste une nouvelle console pour des idées que tu maîtrises déjà.

### L'identité : IAM, l'AD du cloud

La gestion des identités et des accès — **IAM** (*Identity and Access Management*) chez AWS, **Entra ID** + rôles chez Azure — décide **qui peut faire quoi** sur tes ressources cloud. Tu retrouves l'esprit d'Active Directory et d'AGDLP :

- Des **utilisateurs** et des **groupes** (comme dans AD).
- Des **rôles** et des **politiques** (*policies*) qui accordent des permissions précises (« ce groupe peut lire ce bucket », « ce rôle peut démarrer des VM »).
- Le principe du **moindre privilège**, exactement comme tu l'as appris en sécurité : on n'accorde que le strict nécessaire.

Détail crucial de sécurité : le compte initial (« root » chez AWS) est tout-puissant — on l'utilise le moins possible, on active l'**authentification multifacteur (MFA)** dessus, et on crée des utilisateurs/rôles limités pour le quotidien. C'est le « jamais de root permanent » de ton module Linux, transposé au cloud.

## Exemples réels

### L'architecture web classique en trois clics

Une application web standard dans le cloud reproduit ton lab VLAN/pare-feu : un **VPC**, un **sous-réseau public** avec le serveur web (VM ou conteneur) accessible sur 443, un **sous-réseau privé** avec la base de données injoignable depuis Internet, et un **groupe de sécurité** autorisant le web vers la base sur le port de la base uniquement. C'est exactement le cloisonnement que tu as conçu pour Delacroix — sauf qu'ici, il se crée en quelques minutes et se détruit tout aussi vite. Ton plan d'adressage et ta matrice de flux se transposent directement.

### Le site statique sur stockage objet

Héberger un site web sans serveur du tout : on dépose les fichiers HTML dans un **bucket S3** (ou Blob), on active l'option « site web statique », et c'est en ligne — pas de VM à patcher, pas d'OS à gérer, quelques centimes par mois. Ton application Network Academy, qui est justement un site statique, pourrait être hébergée ainsi en cinq minutes. Le stockage objet, ce n'est pas que des sauvegardes : c'est aussi le moyen le plus simple et le moins cher de publier du contenu web.

## Erreurs fréquentes

:::erreur
**Croire que le cloud est un monde totalement nouveau.** VM cloud = ta VM, VPC = ton réseau, groupe de sécurité = ton pare-feu, IAM = ton AD. Les noms changent (et diffèrent entre AWS et Azure), les concepts non. Aborde le cloud avec ce que tu sais déjà, pas comme une page blanche.
:::

:::erreur
**Confondre les trois types de stockage.** Objet (S3/Blob) pour les fichiers web et gros volumes, bloc (EBS/Disks) pour le disque d'une VM, fichier (EFS/Files) pour un partage réseau. Utiliser du stockage objet comme disque de VM (ou l'inverse) ne fonctionne pas.
:::

:::erreur
**Mettre la base de données dans le sous-réseau public.** Comme dans ta DMZ, seul le nécessaire est exposé à Internet (le serveur web) ; la base vit dans le sous-réseau privé, joignable uniquement depuis le web. Une base de données accessible depuis Internet est une invitation au désastre.
:::

:::erreur
**Utiliser le compte root/administrateur pour tout.** Le compte initial est tout-puissant : MFA obligatoire dessus, et utilisateurs/rôles limités pour le travail quotidien. C'est le « jamais de root permanent » de Linux et le moindre privilège d'AGDLP, appliqués au cloud.
:::

## Résumé

:::resume
- Quatre familles : **calcul** (VM/conteneurs/fonctions), **stockage**, **réseau**, **identité** — chacune a son équivalent dans tes labs.
- **VM cloud** (EC2 / Azure VM) = ta VM, connectée en SSH/RDP ; au-dessus : conteneurs managés et **serverless** (fonctions).
- Stockage : **objet** (S3/Blob, fichiers web + gros volumes), **bloc** (EBS/Disks, disque de VM), **fichier** (EFS/Azure Files, partage réseau).
- **Réseau virtuel** (VPC/VNet) = ton réseau : CIDR, sous-réseaux public/privé, **groupes de sécurité** = tes ACL/pare-feu, passerelle + routage.
- **IAM** (AWS) / Entra ID + rôles (Azure) = ton AD : utilisateurs, groupes, rôles, **moindre privilège**, **MFA** sur le compte root.
:::

## Validation

Tu es prêt pour la maîtrise des coûts si tu peux : associer trois briques cloud à leur équivalent de tes labs, dessiner une architecture web avec sous-réseaux public/privé, distinguer stockage objet/bloc/fichier, et traduire EC2/S3/VPC/IAM en leurs pendants Azure. La dernière leçon aborde le sujet le plus vital pour un débutant cloud : ne pas exploser sa facture — avant le lab, où tu déploieras pour de vrai.
