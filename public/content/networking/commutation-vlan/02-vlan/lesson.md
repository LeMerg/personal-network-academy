---
id: net.comm.vlan
title: Les VLAN
order: 2
xp: 70
estimatedMinutes: 35
summary: Découper un switch en réseaux logiques étanches — le mécanisme qui donne vie à ton plan d'adressage.
skills:
  - id: net.vlan
    weight: 1
  - id: net.ethernet
    weight: 0.25
prerequisites: [net.comm.switching]
---

## Introduction

Tu sais depuis la leçon précédente qu'un switch entier = **un seul domaine de broadcast** : la compta, les caméras et le Wi-Fi invités s'entendent tous crier. Et tu as conçu, dans le module précédent, un plan d'adressage avec des sous-réseaux bien séparés : utilisateurs, téléphonie, caméras, invités, management.

Il manque le chaînon : comment faire respecter cette séparation **physiquement**, sur les switches ? Acheter un switch par service ? Ruineux et rigide. La réponse s'appelle **VLAN** (*Virtual LAN*) : découper logiquement un switch en plusieurs switches virtuels étanches. Un concept simple qui structure absolument tous les réseaux d'entreprise.

:::objectifs
- Expliquer ce qu'est un VLAN et le problème qu'il résout.
- Associer VLAN et sous-réseau IP (la règle « 1 VLAN = 1 sous-réseau »).
- Configurer des VLAN et des ports access (syntaxe Cisco IOS).
- Appliquer les bonnes pratiques : fuir le VLAN 1, gérer les ports inutilisés, nommer proprement.
- Savoir ce que les VLAN ne font PAS (routage, sécurité absolue).
:::

## Théorie

### Le principe

Un VLAN est un **domaine de broadcast logique**, identifié par un numéro (**VLAN ID**, de 1 à 4094). Chaque port d'accès du switch est affecté à un VLAN, et le switch applique alors une règle stricte : **une trame ne sort jamais de son VLAN**. Broadcasts, flooding, communications directes — tout reste confiné.

Résultat : un seul switch physique se comporte comme plusieurs switches indépendants. Le port 5 (VLAN 20, utilisateurs) et le port 6 (VLAN 23, invités) sont aussi étanches que s'ils étaient branchés sur deux équipements différents.

```mermaid
flowchart TD
    subgraph S["Un seul switch physique"]
        subgraph V20["VLAN 20 — Utilisateurs"]
            A["PC compta"] --- B["PC RH"]
        end
        subgraph V22["VLAN 22 — Caméras"]
            C["Caméra hall"] --- D["Badgeuse"]
        end
        subgraph V23["VLAN 23 — Invités"]
            E["Portable visiteur"]
        end
    end
```

### La règle d'or : 1 VLAN = 1 sous-réseau

Le VLAN sépare au niveau 2, le sous-réseau sépare au niveau 3 — et les deux doivent **coïncider**. Chaque VLAN reçoit exactement un sous-réseau de ton plan d'adressage :

| VLAN | Nom | Sous-réseau (plan du bâtiment 2) | Passerelle |
|---|---|---|---|
| 20 | UTILISATEURS | 10.20.0.0/24 | 10.20.0.1 |
| 21 | VOIX | 10.20.1.0/25 | 10.20.1.1 |
| 22 | CAMERAS | 10.20.1.128/26 | 10.20.1.129 |
| 23 | INVITES | 10.20.1.192/26 | 10.20.1.193 |
| 99 | MANAGEMENT | 10.20.2.0/27 | 10.20.2.1 |

Ton plan VLSM du lab précédent vient de trouver sa réalité physique. C'est exactement ce tableau que tu déploieras dans le lab Packet Tracer.

### Les VLAN types d'une entreprise

- **Data** : les postes utilisateurs, souvent un VLAN par service ou par étage.
- **Voix** : les téléphones IP — trafic prioritaire (QoS), isolé des PC.
- **Management** : les interfaces d'administration des équipements (switches, bornes, ILO). Jamais accessible aux utilisateurs.
- **Invités** : Internet et rien d'autre.
- Et un **VLAN « poubelle »** (blackhole) : un VLAN inutilisé où l'on parque les ports non brassés.

## Explication détaillée

### Configurer des VLAN (Cisco IOS)

La syntaxe que tu utiliseras dans Packet Tracer — et sur du vrai matériel, c'est la même :

```
Switch> enable
Switch# configure terminal
Switch(config)# vlan 20
Switch(config-vlan)# name UTILISATEURS
Switch(config-vlan)# vlan 22
Switch(config-vlan)# name CAMERAS
Switch(config-vlan)# exit
```

Puis on affecte les ports d'accès :

```
Switch(config)# interface range fa0/1 - 12
Switch(config-if-range)# switchport mode access
Switch(config-if-range)# switchport access vlan 20
```

Et on vérifie — la commande que tu taperas mille fois :

```
Switch# show vlan brief

VLAN Name          Status    Ports
---- ------------- --------- -------------------------
1    default       active    Fa0/24
20   UTILISATEURS  active    Fa0/1 - Fa0/12
22   CAMERAS       active    Fa0/13 - Fa0/18
```

`switchport mode access` fige le port en mode accès (une machine, un VLAN) — on verra le mode trunk dans la prochaine leçon.

### Pourquoi fuir le VLAN 1

Le VLAN 1 est le VLAN **par défaut** : à la sortie du carton, tous les ports y sont, et beaucoup de protocoles internes du switch y circulent. Le laisser en production, c'est mélanger le trafic utilisateur avec la tuyauterie du réseau et offrir une surface d'attaque connue de tous. Règle professionnelle : **aucun port utilisateur dans le VLAN 1**, management dans son propre VLAN dédié, et VLAN 1 vidé de tout usage.

### L'hygiène des ports

Un port de switch brassé vers une prise murale libre est une porte d'entrée dans ton réseau depuis la salle d'attente. L'hygiène standard :

```
Switch(config)# interface range fa0/19 - 24
Switch(config-if-range)# switchport mode access
Switch(config-if-range)# switchport access vlan 999    ← VLAN blackhole
Switch(config-if-range)# shutdown
```

Ports inutilisés : **éteints** et parqués dans un VLAN mort. On les réactive à la demande, tracé à l'appui.

### Ce que les VLAN ne font pas

Deux machines de VLAN différents ne peuvent pas se parler — même en connaissant leurs IP, même sur le même switch. Pour communiquer, il faut **remonter en couche 3** : un routeur ou un switch L3. C'est l'objet de la prochaine leçon (routage inter-VLAN). Un VLAN n'est donc pas un pare-feu : il isole, mais dès que le routage inter-VLAN existe, ce sont les **ACL / règles de pare-feu** qui décident qui parle à qui.

## Exemples réels

### Le Wi-Fi invités réellement isolé

Sans VLAN : la borne Wi-Fi invités branchée sur le switch met les visiteurs **dans le même domaine de broadcast** que les serveurs — un scan réseau depuis un téléphone visiteur voit tout. Avec VLAN 23 + sous-réseau dédié + règle de pare-feu « invités → Internet uniquement », le visiteur ne voit rien d'autre que sa passerelle. C'est la différence entre un réseau d'amateur et un réseau d'entreprise.

### La prise « morte » qui n'en est pas une

Ticket : « la prise 2.17 ne marche pas ». Sur le switch : `show interface fa0/17 status` → port up, VLAN 999. Rien de cassé : le port est parqué dans le blackhole, conformément à la procédure. Tu le bascules dans le VLAN 20, tu documentes, 30 secondes. L'hygiène des ports transforme les mystères en procédures.

## Erreurs fréquentes

:::erreur
**Croire qu'un VLAN suffit sans plan d'adressage (ou l'inverse).** VLAN = séparation L2, sous-réseau = séparation L3 : il faut les **deux**, alignés. Deux VLAN partageant le même sous-réseau = passerelle ambiguë et pannes bizarres ; un VLAN avec deux sous-réseaux = broadcast partagé entre populations censées être isolées.
:::

:::erreur
**Laisser les ports (et le management) dans le VLAN 1.** C'est la configuration d'usine, pas une configuration de production. VLAN management dédié, VLAN 1 abandonné, ports inutilisés éteints dans un blackhole.
:::

:::erreur
**Vendre le VLAN comme une mesure de sécurité suffisante.** L'isolation L2 est réelle, mais dès qu'un routeur relie les VLAN, tout circule — sauf si des ACL le filtrent. La segmentation est le squelette de la sécurité ; le filtrage en est le muscle.
:::

## Résumé

:::resume
- Un VLAN = un **domaine de broadcast logique** (ID 1-4094) : les trames ne sortent jamais de leur VLAN.
- **1 VLAN = 1 sous-réseau IP** — ton plan d'adressage et ton plan VLAN sont les deux faces du même document.
- Config Cisco : `vlan 20` + `name`, puis `switchport mode access` + `switchport access vlan 20` ; vérification : `show vlan brief`.
- Hygiène : VLAN 1 banni, management dédié, ports inutilisés en shutdown dans un VLAN blackhole.
- Les VLAN isolent mais **ne routent pas et ne filtrent pas** : inter-VLAN = couche 3 (leçon suivante) + ACL.
:::

## Validation

Tu es prêt pour les trunks si tu peux : réciter la règle 1 VLAN = 1 sous-réseau avec l'exemple du bâtiment 2, écrire de tête la config d'un port access dans le VLAN 20, et expliquer pourquoi le visiteur du Wi-Fi invités ne verra jamais les caméras.
