---
id: net.rt.ospf-pro
title: OSPF en pratique — concevoir et diagnostiquer
order: 3
xp: 60
estimatedMinutes: 30
summary: Les gestes de pro — router-id maîtrisé, interfaces passives, coûts ajustés, sécurité, et une méthode de diagnostic en trois étages.
skills:
  - id: net.routing
    weight: 0.75
  - id: sec.hardening
    weight: 0.25
prerequisites: [net.rt.ospf]
---

## Introduction

Faire « marcher » OSPF, tu sais maintenant. Le faire tourner **proprement** en production, c'est une autre discipline — celle qui distingue un réseau qui converge en silence d'un réseau plein de surprises. Cette leçon rassemble les gestes que tout administrateur applique par réflexe : maîtriser le router-id, taire les interfaces qui n'ont pas à parler OSPF, ajuster les coûts, sécuriser les adjacences, et surtout **diagnostiquer méthodiquement** quand ça ne converge pas.

Pas de nouveau concept lourd ici : de l'outillage et de la méthode, directement réutilisables dans le lab et en poste.

:::objectifs
- Fixer et maîtriser le **router-id** (et comprendre son élection par défaut).
- Utiliser les **interfaces passives** pour n'annoncer OSPF que là où il le faut.
- Ajuster les **coûts** et la bande passante de référence pour maîtriser les chemins.
- Sécuriser OSPF (authentification, passif) — les réflexes du domaine sécurité appliqués au routage.
- Appliquer une méthode de diagnostic OSPF en trois étages : voisins → base → routes.
:::

## Théorie

### Maîtriser le router-id

Chaque routeur OSPF a un **router-id** : un identifiant unique au format IP, qui le désigne dans tous les échanges. Par défaut, OSPF l'élit ainsi, dans l'ordre : l'IP la plus haute d'une interface **loopback**, sinon l'IP la plus haute d'une interface physique active. Le problème de l'automatique : le router-id peut **changer** à un redémarrage (si l'interface qui l'a fourni est down), ce qui perturbe la base et complique le diagnostic.

La pratique pro : **le fixer explicitement**, souvent avec une loopback dédiée (stable car jamais physiquement down) :

```
R-BAT2(config)# interface loopback0
R-BAT2(config-if)# ip address 2.2.2.2 255.255.255.255
R-BAT2(config)# router ospf 1
R-BAT2(config-router)# router-id 2.2.2.2
```

Convention lisible : `1.1.1.1` pour R-BAT1, `2.2.2.2` pour R-BAT2. On lit la topologie d'un coup d'œil dans `show ip ospf neighbor`.

### Les interfaces passives : parler juste ce qu'il faut

Une commande `network` active OSPF sur *toutes* les interfaces couvertes — y compris celles qui donnent sur des **postes utilisateurs**. Or annoncer OSPF vers un LAN d'utilisateurs est à la fois **inutile** (aucun routeur en face) et **dangereux** (un attaquant pourrait injecter de fausses routes). La parade : déclarer ces interfaces **passives** — elles participent au routage (leur réseau est annoncé) mais **n'envoient plus de Hello** :

```
R-BAT2(config-router)# passive-interface default
R-BAT2(config-router)# no passive-interface gi0/0.99
```

Ici : tout est passif par défaut, sauf le lien vers l'autre routeur (là où une vraie adjacence doit se former). C'est la bonne posture : OSPF ne « parle » que vers d'autres routeurs, jamais vers les utilisateurs.

### Maîtriser les chemins par le coût

Deux leviers pour décider par où passe le trafic :

- **La référence globale** : `auto-cost reference-bandwidth 10000` (cohérente sur tous les routeurs) pour qu'OSPF distingue les liens au-delà de 100 Mbps.
- **Le coût par interface** : `ip ospf cost 50` force un coût précis sur un lien — utile pour préférer une fibre à une autre, ou dégrader volontairement un lien de secours.

Pour rendre un lien secondaire réellement « secours », on lui donne un coût plus élevé : le principal porte tout, le secours attend son heure — et OSPF bascule quand même automatiquement s'il le faut.

### Sécuriser OSPF

Le module sécurité s'invite dans le routage. Deux mesures :

- **Interfaces passives** (ci-dessus) : la première ligne de défense — pas de Hello vers les LAN utilisateurs.
- **Authentification des adjacences** : exiger une clé pour former un voisinage, afin qu'un routeur pirate ne puisse pas s'injecter et empoisonner les routes. Le principe compte plus que la syntaxe exacte à ce stade : **une adjacence OSPF non authentifiée est une confiance accordée à qui se branche.**

## Explication détaillée

### La méthode de diagnostic en trois étages

OSPF construit ses routes en trois temps ; on le diagnostique donc dans le **même ordre**. Ne jamais commencer par les routes.

```mermaid
flowchart TD
    A["1 — Voisins<br/>show ip ospf neighbor"] -->|"pas FULL ?"| A2["Hello/Dead, area,<br/>sous-réseau, ACL, authentification"]
    A -->|"FULL"| B["2 — Base de données<br/>show ip ospf database"]
    B -->|"LSA manquant ?"| B2["network absent,<br/>interface non couverte"]
    B -->|"complète"| C["3 — Routes<br/>show ip route ospf"]
    C -->|"route absente/mauvaise ?"| C2["coût, statique concurrente (AD 1),<br/>route retour"]
```

1. **Les voisins d'abord** (`show ip ospf neighbor`). Pas d'état FULL = rien ne peut marcher en aval. Causes : timers, area, sous-réseau, authentification, ou une ACL bloquant OSPF (IP 89).
2. **La base ensuite** (`show ip ospf database`). Voisins FULL mais un réseau absent de la carte ? Une interface n'est probablement pas couverte par `network` — vérifie `show ip ospf interface brief`.
3. **Les routes enfin** (`show ip route ospf`). La route existe dans la base mais pas dans la table, ou pointe au mauvais endroit ? Suspecte un **coût** mal calculé, une **statique concurrente** (AD 1 qui écrase OSPF 110), ou l'éternelle **route retour** absente.

### Le piège de la route retour, version OSPF

Même en dynamique, le réflexe reste : un ping échoue, tu vois la route à l'aller… mais l'autre routeur a-t-il appris **ton** réseau ? Si une interface côté distant n'est pas dans OSPF (pas de `network`), ton réseau n'est jamais annoncé, et les réponses n'ont pas de chemin retour. `show ip route ospf` **des deux côtés** reste le juge de paix — le routage se pense toujours dans les deux sens, dynamique ou pas.

## Exemples réels

### Le router-id qui a déménagé

Après une coupure de courant, un routeur redémarre et… son router-id a changé : l'interface qui le fournissait était temporairement down au boot, OSPF en a élu un autre (une IP de LAN). Résultat : la base OSPF pleine d'incohérences, des logs illisibles, une demi-heure de confusion. La cause était évitable en une ligne — un router-id fixe, idéalement sur une loopback qui n'est jamais physiquement down. Depuis, c'est la première chose que cet admin configure.

### L'adjacence vers le poste de l'attaquant

Audit de sécurité : un routeur formait des adjacences OSPF sur **toutes** ses interfaces, y compris le LAN utilisateurs, sans authentification. Le pentesteur branche un portable avec un OSPF logiciel, s'adjacent, et injecte une route qui détourne le trafic sensible par sa machine. Deux lignes auraient tout empêché : `passive-interface` sur les LAN, et l'authentification des adjacences légitimes. Le routage dynamique est puissant — sa confiance par défaut est à encadrer.

## Erreurs fréquentes

:::erreur
**Laisser le router-id en automatique.** Il peut changer au redémarrage et déstabiliser la base OSPF. Fixe-le explicitement, de préférence via une loopback stable, avec une convention lisible (1.1.1.1, 2.2.2.2…).
:::

:::erreur
**Annoncer OSPF vers les LAN utilisateurs.** Inutile (aucun routeur en face) et risqué (injection de routes). `passive-interface default` puis réactivation ciblée sur les seuls liens inter-routeurs : OSPF ne parle qu'à des routeurs.
:::

:::erreur
**Diagnostiquer les routes avant les voisins.** Sans adjacence FULL, il ne peut y avoir ni base complète ni routes. On remonte les trois étages dans l'ordre : voisins → base → routes. Sauter le premier fait perdre un temps fou.
:::

:::erreur
**Oublier la cohérence globale.** `auto-cost reference-bandwidth` doit être identique sur tous les routeurs, sinon les coûts sont incohérents et les chemins deviennent imprévisibles. Ce qui se règle « par routeur » doit rester cohérent « par domaine ».
:::

## Résumé

:::resume
- **Router-id** : à fixer explicitement (loopback stable + convention lisible), jamais laisser l'élection automatique décider.
- **Interfaces passives** : OSPF ne parle qu'aux routeurs — `passive-interface default` puis réactivation ciblée sur les liens inter-routeurs.
- **Coûts** : `auto-cost reference-bandwidth` cohérente partout, `ip ospf cost` par lien pour maîtriser les chemins et graduer un secours.
- **Sécurité** : passif sur les LAN + **authentification** des adjacences — une adjacence non authentifiée est une confiance offerte.
- **Diagnostic en trois étages** : voisins (FULL ?) → base (LSA présents ?) → routes (coût / statique concurrente / route retour). Toujours dans cet ordre.
:::

## Validation

Tu es prêt pour le lab final du module si tu peux : expliquer pourquoi un router-id fixe évite des ennuis, justifier `passive-interface default` en une phrase de sécurité, et dérouler la méthode de diagnostic en trois étages dans le bon ordre. Place à la pratique : relie les deux bâtiments, puis débranche une fibre et regarde OSPF réparer sous tes yeux.
