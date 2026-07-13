---
id: net.adr.vlsm
title: VLSM et plan d'adressage
order: 3
xp: 70
estimatedMinutes: 35
summary: Découper avec des masques de tailles différentes et concevoir un plan d'adressage d'entreprise complet, documenté et prêt à grandir.
skills:
  - id: net.subnetting
    weight: 0.75
  - id: net.ipv4
    weight: 0.25
prerequisites: [net.adr.subnetting]
---

## Introduction

Dans la leçon précédente, tu as découpé un réseau en sous-réseaux **tous identiques**. Problème : la vraie vie n'est pas identique. Une entreprise a besoin de 250 adresses pour la bureautique, 50 pour les serveurs, et 2 pour chaque liaison entre routeurs. Découper tout en /24 gaspillerait des centaines d'adresses ; tout en /30 serait impossible.

La réponse s'appelle **VLSM** (*Variable Length Subnet Masking*) : des masques de longueurs différentes dans le même plan d'adressage, chaque sous-réseau taillé au plus près de son besoin. C'est comme ça que tous les réseaux modernes sont conçus, et c'est ce que tu vas faire, pour de vrai, dans le lab qui suit cette leçon.

:::objectifs
- Expliquer ce qu'est le VLSM et le problème qu'il résout.
- Appliquer la règle d'or : allouer du **plus grand besoin au plus petit**.
- Construire un plan d'adressage complet : besoins → masques → allocations → documentation.
- Éviter les chevauchements et réserver de la place pour la croissance.
:::

## Théorie

### Le principe VLSM

Avec VLSM, on découpe un bloc en sous-blocs de tailles différentes, chaque sous-réseau commençant là où le précédent s'arrête (aligné sur son propre incrément). La seule contrainte absolue : **aucun chevauchement**.

### La règle d'or : du plus grand au plus petit

On alloue **toujours en ordre décroissant de taille**. Pourquoi ? Parce qu'un sous-réseau ne peut commencer que sur un multiple de sa propre taille. Si tu places d'abord un petit bloc au début de l'espace, tu « casses » l'alignement des gros blocs suivants et tu crées des trous inutilisables.

```
BON ordre  : /24 → /25 → /26 → /27 → /30
MAUVAIS    : /30 en premier → le /24 suivant devra sauter
             jusqu'au prochain multiple de 256 → gaspillage
```

### La méthode en 5 étapes

1. **Recenser les besoins** : chaque réseau nécessaire et son nombre d'hôtes (+ marge de croissance, typiquement 20-30 %).
2. **Convertir en masques** : pour chaque besoin, le plus petit masque tel que 2ⁿ − 2 ≥ besoin.
3. **Trier** par taille décroissante.
4. **Allouer** séquentiellement depuis le début du bloc parent.
5. **Documenter** : nom, réseau, plage, passerelle, usage, dans un tableau que tout collègue peut lire.

## Explication détaillée

### Exemple complet : Delacroix Assurances

Reprenons l'entreprise de ta première mission. La DSI te confie le bloc **172.16.0.0/22** (1024 adresses, de 172.16.0.0 à 172.16.3.255) pour re-concevoir l'adressage du siège :

| Besoin | Hôtes | Masque choisi | Capacité |
|---|---|---|---|
| Postes bureautique | 250 | /24 | 254 |
| Téléphonie IP | 120 | /25 | 126 |
| Wi-Fi invités | 60 | /26 | 62 |
| Serveurs | 50 | /26 | 62 |
| Management (switchs, ILO…) | 20 | /27 | 30 |
| 2 liens vers le bâtiment 2 | 2 × 2 | 2 × /30 | 2 chacun |

Allocation en ordre décroissant, chaque bloc collé au précédent :

| # | Réseau | Usage | Plage utilisable | Broadcast |
|---|---|---|---|---|
| 1 | 172.16.0.0/24 | Bureautique | .0.1 → .0.254 | 172.16.0.255 |
| 2 | 172.16.1.0/25 | Téléphonie IP | .1.1 → .1.126 | 172.16.1.127 |
| 3 | 172.16.1.128/26 | Wi-Fi invités | .1.129 → .1.190 | 172.16.1.191 |
| 4 | 172.16.1.192/26 | Serveurs | .1.193 → .1.254 | 172.16.1.255 |
| 5 | 172.16.2.0/27 | Management | .2.1 → .2.30 | 172.16.2.31 |
| 6 | 172.16.2.32/30 | Lien bât. 2 (n°1) | .2.33 → .2.34 | 172.16.2.35 |
| 7 | 172.16.2.36/30 | Lien bât. 2 (n°2) | .2.37 → .2.38 | 172.16.2.39 |

Il reste **172.16.2.40 → 172.16.3.255** de libre pour la croissance : presque la moitié du bloc. Un bon plan d'adressage n'est jamais plein.

Vérifie l'alignement : le /25 commence à 1.0 (multiple de 128 ✓), le /26 à 1.128 (multiple de 64 ✓), le /27 à 2.0 (multiple de 32 ✓), les /30 à 2.32 et 2.36 (multiples de 4 ✓). Aucun chevauchement : chaque réseau commence exactement après le broadcast du précédent.

### Les conventions qui sauvent des heures

Un plan d'adressage n'est pas qu'un calcul, c'est un **langage** pour ton équipe future (y compris toi dans deux ans) :

- **Passerelle = première adresse utilisable** (.1), partout, sans exception.
- **Une logique lisible** : par exemple 3ᵉ octet = fonction (0 = utilisateurs, 1 = voix/invités, 2 = infra), ou 2ᵉ octet = site. Quelqu'un qui voit `172.16.2.x` doit deviner « infra » sans ouvrir la doc.
- **Réserver des plages** dans chaque sous-réseau : .1 à .10 pour les équipements réseau, .11 à .30 pour les serveurs/imprimantes en statique, le reste en pool DHCP.
- **Documenter dans un outil** (même un simple tableau au début, un IPAM ensuite) : réseau, VLAN associé, usage, passerelle, contact.

## Schémas

```mermaid
flowchart TD
    A["172.16.0.0/22, 1024 adresses"] --> B["172.16.0.0/24<br/>Bureautique (254)"]
    A --> C["172.16.1.0/25<br/>Téléphonie (126)"]
    A --> D["172.16.1.128/26<br/>Wi-Fi invités (62)"]
    A --> E["172.16.1.192/26<br/>Serveurs (62)"]
    A --> F["172.16.2.0/27<br/>Management (30)"]
    A --> G["172.16.2.32/30 et .36/30<br/>Liens inter-bâtiments"]
    A --> H["172.16.2.40 → 172.16.3.255<br/>Réserve de croissance"]
```

## Exemples réels

### Le chevauchement qui a coûté un week-end

Deux administrateurs ajoutent chacun un sous-réseau sans consulter la doc (inexistante) : l'un crée `10.1.16.0/22` (couvre 16→19), l'autre `10.1.18.0/24`. Chevauchement. Résultat : routage incohérent, certaines machines joignables une fois sur deux selon le chemin. Deux jours de diagnostic pour une erreur qu'un tableau à jour aurait rendue impossible. Moralité : le plan d'adressage EST la documentation, pas une option.

### Pourquoi les liens routeurs sont en /30

Entre deux routeurs, il n'y aura jamais que 2 équipements. Un /30 (2 adresses utilisables) est taillé exact. Utiliser un /24 par lien « pour faire simple » gaspille 252 adresses par lien, sur une infrastructure de 50 liens, c'est un /18 entier parti en fumée. La rigueur VLSM n'est pas de l'élégance gratuite : c'est de la capacité préservée.

## Erreurs fréquentes

:::erreur
**Allouer dans le désordre.** Placer un /30 avant un /24 casse l'alignement et crée des trous. Toujours trier du plus grand au plus petit avant d'allouer.
:::

:::erreur
**Commencer un sous-réseau sur une adresse non alignée.** Un /26 ne peut commencer que sur un multiple de 64 (.0, .64, .128, .192). « 172.16.1.100/26 » comme adresse de réseau n'existe pas, 100 n'est pas un multiple de 64.
:::

:::erreur
**Tailler au plus juste sans marge.** 60 hôtes aujourd'hui → /26 (62) semble parfait… jusqu'à l'arrivée de 5 stagiaires. En conception réelle, calcule sur le besoin × 1,3 minimum, et garde des blocs libres dans le plan.
:::

## Résumé

:::resume
- **VLSM** = des masques de tailles différentes dans un même plan : chaque sous-réseau taillé à son besoin.
- Règle d'or : allouer **du plus grand au plus petit**, chaque bloc aligné sur un multiple de sa taille.
- Méthode : besoins → masques (2ⁿ − 2 ≥ besoin) → tri décroissant → allocation séquentielle → **documentation**.
- Conventions : passerelle en .1, logique d'octets lisible, plages réservées, réserve de croissance.
- Liens point à point = **/30** (2 hôtes), jamais plus.
:::

## Validation

Tu maîtrises ce chapitre si tu peux concevoir un plan pour 4 besoins hétérogènes sans chevauchement ni trou, et justifier chaque frontière. C'est exactement l'objet du **lab de conception** : la DSI de Delacroix t'attend.
