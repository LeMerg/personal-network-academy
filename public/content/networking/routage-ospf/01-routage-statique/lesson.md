---
id: net.rt.statique
title: Le routage statique
order: 1
xp: 70
estimatedMinutes: 35
summary: Comment un routeur décide — table de routage, longest prefix match, routes statiques, route par défaut et distance administrative.
skills:
  - id: net.routing
    weight: 1
  - id: net.subnetting
    weight: 0.25
prerequisites: [net.comm.trunk]
---

## Introduction

Jusqu'ici, ton routeur du bâtiment 2 n'avait qu'un travail facile : router entre ses propres sous-interfaces. Tout était **directement connecté** — il connaissait chaque réseau parce qu'il y avait une patte. Mais que se passe-t-il quand un paquet vise un réseau que le routeur **ne connaît pas** ? Le bâtiment 1, un autre site, Internet ?

Réponse brutale : il le **jette**. Un routeur ne devine jamais — il consulte sa **table de routage**, et ce qui n'y figure pas n'existe pas. Toute la discipline du routage consiste à remplir cette table intelligemment : à la main (routage **statique**, cette leçon) ou automatiquement (routage **dynamique**, la prochaine). Comprendre le statique d'abord n'est pas un détour : c'est le socle sur lequel OSPF prendra tout son sens.

:::objectifs
- Lire une table de routage (`show ip route`) : codes, préfixes, prochains sauts.
- Expliquer la règle du **longest prefix match** et l'appliquer à des cas concrets.
- Configurer routes statiques, route par défaut et route statique flottante.
- Comprendre la **distance administrative** et son rôle d'arbitre.
- Savoir quand le statique est le bon choix — et quand il devient un piège.
:::

## Théorie

### La table de routage : la seule vérité du routeur

Pour chaque paquet, le routeur pose une seule question : « vers quel réseau de ma table la destination correspond-elle ? ». La table contient des entrées de plusieurs origines, identifiées par un code dans `show ip route` :

| Code | Origine | Exemple |
|---|---|---|
| `C` | **Connecté** — le routeur a une interface dans ce réseau | `C 10.20.0.0/24, GigabitEthernet0/0.20` |
| `L` | **Local** — l'adresse propre de l'interface (/32) | `L 10.20.0.1/32` |
| `S` | **Statique** — écrit à la main par l'admin | `S 10.10.0.0/24 via 10.20.2.34` |
| `S*` | **Statique par défaut** — la sortie de secours | `S* 0.0.0.0/0 via 203.0.113.254` |
| `O` | **OSPF** — appris dynamiquement (prochaine leçon) | `O 10.10.0.0/24 [110/2] via 10.20.2.34` |

### Le longest prefix match : la règle qui tranche tout

Quand plusieurs entrées correspondent à une destination, le routeur choisit **la plus précise** — celle au préfixe le plus long. Exemple : un paquet pour `10.20.1.50`, avec ces trois entrées en table :

```
S  10.0.0.0/8      via routeur A
S  10.20.0.0/22    via routeur B
C  10.20.1.0/25    interface gi0/0.21
```

Les trois correspondent, mais `/25` > `/22` > `/8` : le paquet sort par **gi0/0.21**. C'est cette règle qui permet à une route par défaut (`/0`, la moins précise de toutes) de coexister avec des routes précises : elle n'attrape que ce que personne d'autre ne réclame. Ton entraînement de subnetting sert ici une troisième fois : lire des préfixes doit être instantané.

### Écrire une route statique

La syntaxe dit simplement : « pour joindre ce réseau, passe par là » :

```
R-BAT2(config)# ip route 10.10.0.0 255.255.255.0 10.20.2.34
```

Lecture : « le réseau 10.10.0.0/24 est joignable via le prochain saut 10.20.2.34 ». Attention aux détails qui comptent : ici c'est le **masque**, pas le wildcard (piège classique après le module ACL !), et le prochain saut doit être **joignable directement** (dans un réseau connecté).

La **route par défaut** est le cas particulier ultime — le « tout le reste » :

```
R-BAT2(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.254
```

Réseau 0.0.0.0/0 : correspond à tout, ne gagne contre rien. C'est la route vers Internet de la quasi-totalité des réseaux d'entreprise.

## Explication détaillée

### La distance administrative : l'arbitre des sources

Le longest prefix match départage des préfixes **différents**. Mais si deux sources proposent **le même préfixe** — une route statique et une route OSPF vers 10.10.0.0/24 ? Entre en scène la **distance administrative** (AD) : un score de confiance par source, **le plus bas gagne** :

| Source | AD |
|---|---|
| Connecté | 0 |
| Statique | **1** |
| EIGRP | 90 |
| **OSPF** | **110** |
| RIP | 120 |

Un routeur croit d'abord ce qu'il voit (connecté), puis ce que l'admin a écrit (statique), puis ce que les protocoles racontent. Dans `show ip route`, l'AD apparaît entre crochets : `O 10.10.0.0/24 [110/2]` = OSPF, AD 110, métrique 2.

### La route statique flottante : le plan B

L'AD étant configurable route par route, on peut créer une **statique flottante** : une route de secours volontairement affaiblie :

```
R-BAT2(config)# ip route 10.10.0.0 255.255.255.0 10.20.2.38 200
```

AD 200 > 110 : tant qu'OSPF fournit la route, la flottante dort. Si OSPF perd la sienne (lien coupé), la flottante prend le relais automatiquement. C'est le premier mécanisme de **secours** que tu rencontres — OSPF fera bien mieux, mais le principe est posé.

### Les limites du statique : l'arithmétique est cruelle

Le statique est parfait pour un **site en antenne** (*stub*) : une seule sortie, une route par défaut, terminé. Mais fais grandir le réseau :

- **Le volume** : 10 sites interconnectés = jusqu'à 90 routes à écrire à la main (chaque routeur doit connaître les 9 autres réseaux). 20 sites ? 380. Chaque nouveau site = retoucher **tous** les routeurs.
- **Aucune réaction aux pannes** : une route statique pointe vers un saut, qu'il fonctionne ou non. Lien coupé = trou noir silencieux, jusqu'à intervention humaine.
- **L'erreur humaine** : une faute de frappe dans un masque et le trafic part ailleurs — sans alerte.

C'est exactement le mur que Delacroix va rencontrer en reliant ses bâtiments par **deux liens redondants** : le statique ne sait pas basculer proprement. Le routage dynamique, si.

## Schémas

```mermaid
flowchart TD
    P["Paquet pour 10.20.1.50"] --> T{"Table de routage :<br/>quelles entrées correspondent ?"}
    T --> A["10.0.0.0/8 — correspond"]
    T --> B["10.20.0.0/22 — correspond"]
    T --> C["10.20.1.0/25 — correspond"]
    A --> D{"Longest prefix match :<br/>/25 est le plus précis"}
    B --> D
    C --> D
    D --> E["Sortie par l'interface<br/>de la route /25"]
```

## Exemples réels

### Le trou noir du vendredi soir

Un site distant devient injoignable après une intervention de l'opérateur. Le lien de secours 4G est actif, testé, opérationnel… mais rien ne bascule : toutes les routes sont **statiques**, figées vers le lien principal mort. Il faut se connecter en console à distance, réécrire les routes à la main, puis tout refaire dans l'autre sens lundi. Une flottante (ou OSPF) aurait basculé seule en quelques secondes. Le coût du statique ne se voit jamais à l'installation — toujours pendant la panne.

### La route trop large qui aspire tout

Un admin ajoute `ip route 10.0.0.0 255.0.0.0 via <VPN>` pour joindre le réseau d'un partenaire en 10.99.0.0/16. Résultat : *tout* le 10.0.0.0/8 non connu localement part dans le VPN — y compris des sous-réseaux internes prévus pour plus tard, qui deviendront mystérieusement injoignables à leur création. La règle pro : router **précis** (le /16 du partenaire, pas le /8), et laisser la route par défaut faire son travail de filet.

## Erreurs fréquentes

:::erreur
**Confondre masque et wildcard.** `ip route` utilise le **masque** (255.255.255.0) ; les ACL et OSPF utilisent le **wildcard** (0.0.0.255). Après le module sécurité, l'inversion réflexe est le piège n°1 — relis-toi systématiquement.
:::

:::erreur
**Croire qu'une route suffit dans un sens.** Le ping part… mais la réponse doit revenir. Si le routeur d'en face n'a pas de route vers **ton** réseau, l'aller fonctionne et le retour meurt. Le routage se pense toujours **dans les deux sens** — première question du diagnostic : « et la route retour ? »
:::

:::erreur
**Poser une route par défaut sur chaque routeur… qui pointent l'une vers l'autre.** R1 dit « tout vers R2 », R2 dit « tout vers R1 » : les paquets inconnus rebondissent jusqu'à épuisement du TTL. Une route par défaut a un sens : vers la sortie réelle du réseau.
:::

## Résumé

:::resume
- La table de routage est la seule vérité : ce qui n'y figure pas est **jeté**. Codes : C (connecté), S (statique), S* (défaut), O (OSPF).
- **Longest prefix match** : l'entrée la plus précise gagne, toujours — c'est ce qui permet à la route par défaut (/0) de coexister avec le reste.
- `ip route <réseau> <masque> <prochain saut>` — masque, pas wildcard ; et penser **aller ET retour**.
- **Distance administrative** = confiance par source (connecté 0, statique 1, OSPF 110) ; une **flottante** (AD élevée) fait un plan B passif.
- Le statique brille sur un site en antenne ; il s'effondre à l'échelle : volume de routes, zéro réaction aux pannes. D'où OSPF.
:::

## Validation

Tu es prêt pour OSPF si tu peux : trancher trois cas de longest prefix match sans hésiter, écrire de tête une route par défaut et une flottante, et expliquer à ta responsable pourquoi relier 10 sites en statique est une dette technique. La suite : le protocole qui remplit les tables tout seul — et qui répare tout seul.
