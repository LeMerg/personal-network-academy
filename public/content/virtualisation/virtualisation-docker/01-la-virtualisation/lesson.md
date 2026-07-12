---
id: virt.f.hyperviseurs
title: La virtualisation et les hyperviseurs
order: 1
xp: 60
estimatedMinutes: 35
summary: Ce qui se passe sous VirtualBox — hyperviseurs type 1 vs type 2, ressources, snapshots, et pourquoi la virtualisation a transformé l'informatique.
skills:
  - id: virt.hyperviseurs
    weight: 1
prerequisites: []
---

## Introduction

Depuis cinq labs, tu utilises VirtualBox sans vraiment savoir ce qu'il fait. Tu crées des « machines virtuelles », tu leur donnes de la RAM, un disque, une carte réseau — et elles se comportent comme de vrais ordinateurs, alors qu'elles n'existent que sous forme de fichiers sur ton PC. Comment est-ce possible ? Et pourquoi est-ce devenu le fondement de toute l'informatique moderne — datacenters, cloud, hébergement ?

Cette leçon lève le capot. La **virtualisation** est l'une des inventions les plus transformatrices de l'informatique : elle a permis de faire tourner dix serveurs là où il en fallait dix physiques, de cloner une infrastructure en un clic, de revenir en arrière après une erreur. Tu en as déjà goûté les bénéfices (les snapshots qui sauvent tes VM) ; il est temps de comprendre le mécanisme, avant de découvrir son évolution : les conteneurs.

:::objectifs
- Définir la virtualisation et le rôle de l'**hyperviseur**.
- Distinguer hyperviseur **type 1** (bare-metal) et **type 2** (hosted), et savoir lequel va où.
- Comprendre le partage des ressources (CPU, RAM, disque, réseau) entre VM.
- Expliquer l'intérêt des **snapshots**, du clonage et de la haute disponibilité.
- Situer les acteurs : VMware, Hyper-V, Proxmox, VirtualBox, KVM.
:::

## Théorie

### Qu'est-ce que virtualiser ?

Virtualiser, c'est faire tourner **plusieurs ordinateurs (virtuels) sur une seule machine physique**. Chaque machine virtuelle (VM) croit avoir son propre matériel — processeur, mémoire, disque, carte réseau — alors qu'elle partage en réalité le matériel de l'hôte. Le chef d'orchestre qui rend cela possible s'appelle l'**hyperviseur** : il crée les VM, leur distribue les ressources, et les isole les unes des autres.

Avant la virtualisation : un serveur physique = une fonction (le serveur mail, le serveur web, le serveur de fichiers…), chacun utilisé à 10 % de sa capacité, gaspillant énergie et argent. Après : un seul serveur physique puissant héberge dix VM, chacune isolée, exploitant enfin le matériel. C'est cette **consolidation** qui a déclenché la révolution des datacenters et rendu le cloud possible.

### Type 1 vs Type 2 : les deux familles d'hyperviseurs

La distinction fondamentale, celle qui tombe à tous les entretiens :

```mermaid
flowchart TD
    subgraph T1["Type 1 — bare-metal (production)"]
        M1["Matériel physique"] --> H1["Hyperviseur (installé directement)"]
        H1 --> V1["VM"]
        H1 --> V2["VM"]
        H1 --> V3["VM"]
    end
    subgraph T2["Type 2 — hosted (poste de travail)"]
        M2["Matériel physique"] --> OS["Système d'exploitation (Windows)"]
        OS --> H2["Hyperviseur (une application)"]
        H2 --> V4["VM"]
        H2 --> V5["VM"]
    end
```

- **Type 1 (bare-metal)** : l'hyperviseur s'installe **directement sur le matériel**, sans système d'exploitation en dessous. Il EST le système. Performances maximales, stabilité, sécurité — c'est ce qui tourne dans les datacenters. Exemples : **VMware ESXi, Microsoft Hyper-V (rôle), Proxmox VE, KVM**.
- **Type 2 (hosted)** : l'hyperviseur est une **application** installée sur ton système d'exploitation habituel (Windows, macOS). Pratique pour apprendre, tester, développer — mais avec la surcharge du système hôte en dessous. Exemples : **VirtualBox** (celui de tes labs !), VMware Workstation, Parallels.

Retiens la règle : **type 1 en production, type 2 sur le poste de travail**. VirtualBox est un type 2 — parfait pour ton apprentissage, jamais pour héberger les serveurs d'une entreprise.

### Le partage des ressources

L'hyperviseur distribue les ressources physiques aux VM, avec une subtilité clé — le **surengagement** (*overcommit*) : on peut allouer, au total, **plus** de ressources que le physique n'en possède, car toutes les VM ne les utilisent jamais à fond en même temps.

- **CPU** : les cœurs physiques sont partagés en « vCPU » ; 4 VM à 2 vCPU sur un hôte à 4 cœurs, ça fonctionne tant qu'elles ne calculent pas toutes à fond simultanément.
- **RAM** : c'est la ressource la plus critique et la moins « surengageable » (la mémoire, on l'a ou on ne l'a pas). C'est souvent elle qui limite le nombre de VM d'un hôte.
- **Disque** : les disques virtuels sont des fichiers, souvent en allocation **dynamique** (ils grossissent au fur et à mesure au lieu de réserver tout l'espace d'emblée).
- **Réseau** : des cartes réseau virtuelles reliées à des commutateurs virtuels — exactement les modes « accès par pont » / « réseau interne » que tu as choisis dans tes labs.

## Explication détaillée

### Snapshots : le voyage dans le temps

Le **snapshot** (instantané) capture l'état complet d'une VM à un moment donné — disque, mémoire, configuration. Tu peux ensuite y **revenir** en quelques secondes. C'est ce que je t'ai fait faire à la fin de tes labs Linux : prendre un snapshot « état propre » avant d'expérimenter.

L'usage professionnel est un filet de sécurité inestimable : snapshot **avant** une mise à jour risquée, on teste, et si ça casse → retour arrière instantané, comme si de rien n'était. Attention cependant : un snapshot n'est **pas une sauvegarde**. Il vit dans le même fichier que la VM ; si le disque physique meurt, le snapshot meurt avec. C'est un « annuler » temporaire, pas une protection contre la perte de données (pour ça, tu as ton lab de sauvegarde Bash !).

### Clonage et modèles

- **Cloner** une VM crée une copie identique en quelques minutes — bien plus rapide que réinstaller un système de zéro.
- Mieux : on prépare une VM **modèle** (*template*), configurée aux petits oignons, et on en déploie des dizaines de copies. C'est ainsi qu'un hébergeur crée cent serveurs identiques en une soirée. La logique de ton `Import-Csv` PowerShell, appliquée aux machines entières.

### La haute disponibilité

En datacenter, plusieurs hôtes physiques forment un **cluster**. Si un hôte tombe en panne, ses VM **redémarrent automatiquement** sur un autre hôte (haute disponibilité), voire migrent **à chaud** sans interruption (*live migration* / vMotion). Tu retrouves l'esprit de la redondance OSPF de ton module réseau, transposé aux serveurs entiers : la panne d'un élément ne doit jamais arrêter le service.

## Exemples réels

### La consolidation qui a vidé la salle serveurs

Une PME avait huit serveurs physiques bruyants et énergivores, chacun dédié à une fonction, chacun à 15 % d'utilisation. Migration vers deux hôtes VMware en cluster : les huit fonctions deviennent huit VM, réparties sur les deux hôtes. Résultat : facture électrique divisée par trois, un hôte peut tomber sans arrêter le service (les VM basculent sur l'autre), et déployer un neuvième serveur ne demande plus d'acheter du matériel — juste de créer une VM. C'est l'argumentaire qui a convaincu toutes les entreprises de virtualiser.

### Le snapshot qui a sauvé la mise à jour

Un administrateur doit appliquer une grosse mise à jour sur un serveur applicatif critique. Réflexe : snapshot avant. La mise à jour casse une dépendance, l'application ne démarre plus. Au lieu d'une nuit blanche de réparation, il restaure le snapshot : trois minutes, et le serveur est exactement comme avant. Il investigue tranquillement le lendemain, en environnement de test. Le snapshot a transformé une catastrophe potentielle en simple contretemps.

## Erreurs fréquentes

:::erreur
**Confondre type 1 et type 2.** Type 1 = directement sur le matériel (datacenter, performances) ; type 2 = application sur un OS existant (poste, apprentissage). Utiliser VirtualBox (type 2) pour héberger des serveurs de production est une erreur d'architecture classique.
:::

:::erreur
**Prendre un snapshot pour une sauvegarde.** Le snapshot vit sur le même disque physique que la VM : si ce disque meurt, tout disparaît ensemble. C'est un « annuler » temporaire, pas une protection. Une vraie sauvegarde est ailleurs (autre disque, autre site).
:::

:::erreur
**Sur-allouer la RAM sans prudence.** Le CPU et le disque se surengagent facilement, la RAM beaucoup moins : si toutes les VM réclament leur mémoire en même temps et qu'elle manque, l'hôte se met à « swapper » sur disque et tout ralentit dramatiquement. La RAM est la ressource à surveiller en premier.
:::

:::erreur
**Laisser traîner les snapshots.** Un snapshot conservé des mois grossit sans cesse (il accumule toutes les modifications depuis sa création), consomme l'espace disque et dégrade les performances. Un snapshot est temporaire : on l'utilise, puis on le supprime ou on le valide.
:::

## Résumé

:::resume
- La **virtualisation** fait tourner plusieurs VM sur une machine physique ; l'**hyperviseur** les crée, distribue les ressources et les isole.
- **Type 1** (bare-metal : ESXi, Hyper-V, Proxmox, KVM) = production ; **Type 2** (hosted : VirtualBox, Workstation) = poste et apprentissage.
- Ressources partagées avec **surengagement** possible (CPU/disque oui, **RAM** avec prudence — la ressource critique) ; disques en allocation dynamique.
- **Snapshot** = retour arrière instantané (mais PAS une sauvegarde) ; **clonage/modèles** = déploiement en masse ; **cluster/HA** = les VM survivent à la panne d'un hôte.
- Acteurs : VMware, Hyper-V, Proxmox, KVM (type 1) ; VirtualBox (type 2, tes labs).
:::

## Validation

Tu es prêt pour les conteneurs si tu peux : expliquer type 1 vs type 2 avec un exemple de chaque, dire pourquoi un snapshot ne remplace pas une sauvegarde, et décrire ce qu'apporte la consolidation à une entreprise. La leçon suivante introduit la révolution d'après la VM : les conteneurs, qui virtualisent non plus le matériel, mais le système lui-même.
