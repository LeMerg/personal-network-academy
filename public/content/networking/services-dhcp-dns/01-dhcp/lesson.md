---
id: net.srv.dhcp
title: DHCP — distribuer les adresses
order: 1
xp: 70
estimatedMinutes: 35
summary: Le processus DORA, les baux, les réservations, et le relais DHCP qui fait traverser les VLAN — plus jamais d'IP à la main.
skills:
  - id: net.dhcp
    weight: 1
  - id: net.ipv4
    weight: 0.25
prerequisites: [net.comm.trunk]
---

## Introduction

Dans ta maquette du bâtiment 2, chaque PC a reçu son adresse **à la main** : IP, masque, passerelle, un par un. Multiplie par 200 employés, ajoute les portables des visiteurs qui vont et viennent, les changements de VLAN, les erreurs de saisie et les conflits d'adresses… configurer l'IPv4 manuellement à l'échelle d'une entreprise n'est pas pénible : c'est **impossible**.

**DHCP** (*Dynamic Host Configuration Protocol*) automatise tout : une machine qui démarre reçoit adresse, masque, passerelle, serveurs DNS — en moins d'une seconde, sans intervention. Tu l'utilises depuis toujours sans le voir ; aujourd'hui, tu passes de l'autre côté : c'est toi qui va le servir.

:::objectifs
- Dérouler le processus **DORA** trame par trame (et le reconnaître dans une capture).
- Expliquer le cycle de vie d'un bail : attribution, renouvellement T1/T2, expiration.
- Distinguer étendue, exclusion et **réservation**, et savoir quand utiliser chacune.
- Faire traverser les VLAN aux requêtes DHCP avec le **relais** (`ip helper-address`).
- Identifier le risque du serveur DHCP pirate et sa parade (DHCP snooping).
:::

## Théorie

### DORA : quatre trames pour une identité

Une machine sans adresse doit joindre un serveur… sans avoir d'adresse pour le faire. DHCP résout ce paradoxe à coups de **broadcasts** (UDP, client port 68 → serveur port 67) :

| # | Message | Sens | Contenu |
|---|---|---|---|
| 1 | **D**iscover | Client → broadcast | « Quelqu'un peut me donner une adresse ? » (source 0.0.0.0) |
| 2 | **O**ffer | Serveur → client | « Je te propose 10.20.0.53, bail 8 jours, passerelle 10.20.0.1, DNS… » |
| 3 | **R**equest | Client → broadcast | « Je prends l'offre du serveur X » (broadcast : les autres serveurs savent qu'ils ont perdu) |
| 4 | **A**ck | Serveur → client | « C'est acté, le bail court » |

```mermaid
flowchart TD
    A["1 — Discover (broadcast)<br/>« qui peut me servir ? »"] --> B["2 — Offer<br/>« je te propose 10.20.0.53 »"]
    B --> C["3 — Request (broadcast)<br/>« je prends cette offre »"]
    C --> D["4 — Ack<br/>« bail accordé : 8 jours »"]
```

Retiens l'ordre — DORA — et le détail qui fait pro : le Request est **aussi** un broadcast, pour prévenir les serveurs non retenus.

### Le bail : une adresse prêtée, jamais donnée

L'adresse est louée pour une durée (le **bail**, souvent 8 jours en entreprise, quelques heures pour un Wi-Fi invités). Le client renouvelle de lui-même :

- À **T1 = 50 %** du bail : demande de renouvellement **en unicast** au serveur d'origine — discret, invisible.
- À **T2 = 87,5 %** : pas de réponse ? Le client s'inquiète et repasse en **broadcast** (n'importe quel serveur fera l'affaire).
- À **100 %** : bail expiré, l'adresse est rendue — retour à DORA (et à APIPA si personne ne répond, ton fameux 169.254).

### Étendue, exclusions, réservations

- L'**étendue** (*scope*, *pool*) : la plage distribuable + les options (passerelle, DNS, domaine, durée du bail). Une étendue **par sous-réseau**.
- Les **exclusions** : des adresses de la plage que le serveur ne distribue jamais — ta zone statique (passerelles, serveurs) définie au plan d'adressage.
- Les **réservations** : le meilleur des deux mondes — l'imprimante reçoit *toujours* 10.20.0.31, liée à son adresse MAC, mais gérée centralement par DHCP. Fini les IP statiques saisies sur l'équipement (et oubliées de tous).

:::astuce
La règle d'or héritée de ton plan d'adressage : réserve le début de chaque sous-réseau au statique/réservé (.1 à .49 par exemple), et fais démarrer le pool DHCP après (.50 →). Documenté dans le plan, appliqué dans l'étendue — les deux documents racontent la même histoire.
:::

## Explication détaillée

### Le problème des VLAN : le broadcast ne passe pas

Piège classique : ton serveur DHCP est dans le VLAN management, tes clients dans les VLAN 20 et 23. Or le Discover est un **broadcast**… et tu sais depuis le module commutation que les broadcasts **ne traversent ni les VLAN ni les routeurs**. Sans intervention, aucun client ne trouvera jamais le serveur : un serveur DHCP par VLAN ? Absurde.

La solution : le **relais DHCP**. Sur chaque passerelle de VLAN, une ligne :

```
R-BAT2(config)# interface gi0/0.20
R-BAT2(config-subif)# ip helper-address 10.20.2.20
```

Le routeur intercepte le broadcast Discover, le **transforme en unicast** vers le serveur, en y glissant une information capitale : le champ **giaddr** = l'adresse de la sous-interface d'origine (10.20.0.1). C'est grâce à giaddr que le serveur sait **quelle étendue utiliser** : une demande relayée depuis 10.20.0.1 reçoit une adresse du pool 10.20.0.0/24. Un seul serveur sert ainsi tous les VLAN du site.

### Serveur DHCP : où le faire tourner ?

- **Windows Server** (rôle DHCP) : le standard en entreprise — étendues, réservations, haute disponibilité par bascule, intégration AD. Tu le retrouveras au domaine Windows.
- **Un routeur/switch Cisco** peut servir de dépannage pour un petit site (`ip dhcp pool …`) — correct en agence, pas au siège.
- Dans ton lab : le serveur générique de Packet Tracer, qui suffit à comprendre tous les mécanismes.

### Le serveur pirate (rogue DHCP)

N'importe qui peut brancher une box ou lancer un serveur DHCP sur son PC — et voilà un **deuxième** serveur qui répond aux Discover, souvent plus vite que le tien. Les victimes reçoivent une passerelle bidon : au mieux plus d'Internet, au pire **tout leur trafic transite par la machine de l'attaquant** (interception dite *man-in-the-middle*).

La parade se configure sur les switches : **DHCP snooping**. Le principe tient en une phrase : seuls les ports déclarés *trusted* (celui du serveur, les trunks) ont le droit d'émettre des réponses DHCP ; une Offer arrivant d'un port utilisateur est jetée, et le port peut être coupé. Même philosophie que BPDU Guard : le réseau se défend seul contre les branchements sauvages.

## Exemples réels

### La panne du lundi matin

8 h 55, vingt tickets d'un coup : « pas d'Internet », tous au 2ᵉ étage, toutes les machines en **169.254.x.x**. Tu connais la signature depuis le module IPv4 — mais maintenant tu sais remonter la chaîne complète : les clients broadcastent dans le VLAN 20, le relais est-il en place (`ip helper-address` sur la passerelle) ? Le serveur répond-il (service démarré, étendue active) ? L'étendue est-elle **pleine** ? Ce matin-là : étendue épuisée — un bail de 8 jours sur un plateau où 60 visiteurs se connectent chaque semaine. Correction : bail raccourci sur ce VLAN, plage élargie. Deux réglages, plus jamais revu.

### L'imprimante fantôme

L'imprimante de la compta « disparaît » toutes les deux semaines : IP saisie en dur par un prestataire… à l'intérieur de la plage DHCP. Régulièrement, le serveur loue la même adresse à un portable — conflit, imprimante KO, ticket. La bonne pratique qui évite tout ça : l'IP statique hors plage, ou mieux, une **réservation** DHCP. L'adressage se gère au serveur, pas équipement par équipement.

## Erreurs fréquentes

:::erreur
**Oublier que le Discover est un broadcast.** « Le serveur DHCP est joignable en ping depuis le VLAN 20, donc ça devrait marcher » — non : le ping est de l'unicast routé, le Discover ne quitte jamais son VLAN sans `ip helper-address` sur la passerelle. C'est LE piège des réseaux segmentés.
:::

:::erreur
**Faire chevaucher plage DHCP et adresses statiques.** Tôt ou tard, le serveur louera l'adresse du NAS. Les statiques vivent hors plage (ou en exclusion), les équipements « fixes » passent en réservation — et tout est écrit dans le plan d'adressage.
:::

:::erreur
**Un bail unique pour tous les usages.** 8 jours pour les postes fixes : parfait. 8 jours pour un Wi-Fi invités à fort passage : étendue pleine garantie. La durée du bail se règle par étendue, selon la rotation de la population.
:::

## Résumé

:::resume
- **DORA** : Discover (broadcast), Offer, Request (broadcast aussi), Ack — UDP 67/68.
- Le **bail** se renouvelle à T1 (50 %, unicast) puis T2 (87,5 %, broadcast) ; expiration → DORA, et 169.254 si personne ne répond.
- Une **étendue par sous-réseau**, statiques hors plage, équipements fixes en **réservation** (liée à la MAC).
- Les broadcasts ne traversent pas les VLAN : **`ip helper-address`** sur chaque passerelle relaie en unicast, et **giaddr** dit au serveur quelle étendue servir.
- **Rogue DHCP** = interception de trafic ; parade : **DHCP snooping** (ports trusted/untrusted) sur les switches.
:::

## Validation

Tu tiens la leçon si tu peux : réciter DORA avec le type de chaque trame, expliquer à un collègue pourquoi son serveur DHCP « joignable en ping » ne sert personne dans les autres VLAN, et décider en une seconde qui mérite une réservation plutôt qu'une IP en dur. Au quiz — puis le DNS t'attend.
