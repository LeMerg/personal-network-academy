---
id: net.comm.switching
title: La commutation Ethernet
order: 1
xp: 60
estimatedMinutes: 35
summary: Comment un switch apprend, décide et transmet — table MAC, domaines de broadcast, et pourquoi Spanning Tree t'aurait sauvé au bâtiment 2.
skills:
  - id: net.ethernet
    weight: 1
prerequisites: [net.fond.osi]
---

## Introduction

Dans ta mission « bâtiment 2 », un simple switch à 20 € a mis à genoux le réseau de 200 personnes. Pour comprendre *vraiment* pourquoi — et savoir concevoir des réseaux qui ne s'effondrent pas — il faut entrer dans la tête d'un switch : comment il apprend qui est où, comment il décide où envoyer chaque trame, et ce qui se passe quand on le piège avec une boucle.

C'est la leçon la plus « mécanique » de ton parcours jusqu'ici, et l'une des plus rentables : la commutation est le socle des VLAN (leçons suivantes), et `show mac address-table` est l'une des commandes que tu taperas le plus souvent de ta carrière.

:::objectifs
- Décrire les champs essentiels d'une trame Ethernet.
- Expliquer le cycle apprentissage / diffusion / commutation de la table MAC d'un switch.
- Distinguer domaine de collision et domaine de broadcast, et situer hub, switch et routeur.
- Expliquer le rôle de Spanning Tree (STP) et des protections de ports (PortFast, BPDU Guard).
- Localiser une machine sur un réseau grâce à la table MAC.
:::

## Théorie

### La trame Ethernet

Tout ce qui circule sur un réseau local est emballé dans des trames. Les champs à connaître :

| Champ | Taille | Rôle |
|---|---|---|
| MAC destination | 6 octets | À qui la trame est destinée (ou FF:FF:FF:FF:FF:FF = broadcast) |
| MAC source | 6 octets | Qui l'envoie — c'est **ce champ que le switch lit pour apprendre** |
| EtherType | 2 octets | Ce qu'il y a dedans (0x0800 = IPv4, 0x0806 = ARP, 0x8100 = VLAN…) |
| Données | 46 à 1500 octets | Le paquet IP encapsulé |
| FCS | 4 octets | Somme de contrôle — trame corrompue = trame jetée |

### Le cerveau du switch : la table MAC

Un switch tient à jour une **table d'adresses MAC** (table CAM) : « telle adresse MAC se trouve derrière tel port ». Son algorithme complet tient en trois règles :

1. **Apprentissage** — à chaque trame reçue, le switch note la MAC *source* et le port d'arrivée dans sa table (avec une durée de vie, ~300 s).
2. **Commutation** — si la MAC *destination* est dans la table, la trame ne sort que par le bon port.
3. **Diffusion (flooding)** — si la destination est inconnue, ou si c'est un broadcast, la trame sort par **tous les ports** sauf celui d'origine.

C'est tout. Ces trois règles expliquent 100 % du comportement d'un réseau commuté — y compris ses pannes.

### Domaines de collision et de broadcast

Deux notions que les examens adorent et que le terrain exige :

- **Domaine de collision** : la zone où deux émissions simultanées se percutent. Chaque port d'un switch est son propre domaine de collision, et en **full duplex** (la norme aujourd'hui) les collisions n'existent plus du tout.
- **Domaine de broadcast** : la zone atteinte par une trame FF:FF:FF:FF:FF:FF. Un switch **ne bloque pas** les broadcasts : tout le switch (et tous les switches interconnectés) forment un seul domaine de broadcast. Seul un **routeur** — ou un VLAN, tu vas voir — le délimite.

| Équipement | Domaines de collision | Domaines de broadcast |
|---|---|---|
| Hub | 1 pour tous | 1 |
| Switch | 1 par port | 1 pour tout le switch |
| Routeur | 1 par interface | **1 par interface** |

## Explication détaillée

### Le cycle de vie d'une trame, pas à pas

PC-A (port 1) veut joindre PC-B (port 7) sur un switch fraîchement démarré, table vide :

1. PC-A ne connaît que l'IP de PC-B → il envoie une **requête ARP en broadcast** : « qui a 10.20.0.15 ? ».
2. Le switch reçoit la trame sur le port 1 → il **apprend** : MAC de A = port 1. Destination broadcast → **flood** sur tous les ports.
3. PC-B répond en unicast vers la MAC de A. Le switch apprend : MAC de B = port 7. Destination (A) connue → la réponse sort **uniquement** par le port 1.
4. À partir de là, tous les échanges A ↔ B sont commutés port à port : les autres machines ne voient plus rien.

Retiens la logique : le réseau commence « bavard » (broadcasts, flooding) puis devient chirurgical à mesure que la table se remplit.

### La boucle : pourquoi le bâtiment 2 s'est effondré

Relie deux ports d'un même réseau entre eux (ou deux switches par deux câbles) et tu crées une **boucle de couche 2**. Or une trame Ethernet **n'a pas de TTL** : rien ne la fait expirer. Le premier broadcast venu entre dans la boucle, ressort, re-rentre, se fait recopier à chaque tour… en quelques secondes, des dizaines de milliers de copies par seconde saturent les liens et les CPU : c'est la **tempête de broadcast**. Pire : la même MAC source apparaît alternativement sur plusieurs ports, et la table MAC devient folle (*MAC flapping*).

### Spanning Tree : l'assurance anti-boucle

**STP** (802.1D, et sa version moderne **RSTP**, 802.1w) résout le problème élégamment : les switches s'échangent des messages (BPDU), élisent un **root bridge** (priorité la plus basse), calculent le plus court chemin vers lui, et **bloquent logiquement** les liens redondants. La boucle physique existe toujours — comme secours — mais aucune trame n'y circule. Si un lien actif tombe, un port bloqué se réactive en quelques secondes.

Sur les ports où l'on branche des machines (pas des switches), deux protections complètent STP :

- **PortFast** : le port devient actif immédiatement (sans attendre le calcul STP) — pour les PC.
- **BPDU Guard** : si un BPDU arrive sur un port PortFast (= quelqu'un a branché un switch !), le port est **coupé automatiquement**. C'est exactement la protection qui aurait neutralisé le petit switch du bâtiment 2 en une milliseconde.

## Schémas

```mermaid
flowchart TD
    A["Trame reçue sur le port X"] --> B["Apprentissage :<br/>MAC source → port X"]
    B --> C{"MAC destination<br/>connue ?"}
    C -->|"Oui"| D["Commutation :<br/>sortie par le port appris"]
    C -->|"Non ou broadcast"| E["Flooding :<br/>sortie par tous les ports<br/>sauf X"]
```

## Exemples réels

### Retrouver une machine dans un bâtiment

« L'imprimante de la compta ne répond plus, elle est *quelque part* au 3ᵉ étage. » Le réflexe pro : `ping` vers l'imprimante depuis le cœur de réseau, puis `show mac address-table | include <MAC>` sur le switch d'étage → « MAC vue sur le port Gi0/14 » → l'étiquette du brassage dit « prise 3.42 » → tu sais physiquement où aller. Deux commandes, zéro fouille dans les faux plafonds.

### Le duplex mismatch, la panne « lente »

Un vieux serveur configuré en half duplex face à un switch en full : ça fonctionne… affreusement mal. Collisions tardives, retransmissions, débit divisé par dix, et des symptômes qui ressemblent à tout sauf à la vraie cause. `show interface` montre alors des compteurs `late collisions` qui grimpent — signature immédiate. Aujourd'hui l'auto-négociation évite ça, sauf quand quelqu'un a figé un côté à la main.

## Erreurs fréquentes

:::erreur
**Confondre domaine de collision et domaine de broadcast.** Le switch isole les collisions (un domaine par port) mais laisse passer **tous les broadcasts**. « On a mis un switch, donc le réseau est segmenté » est faux au sens broadcast — c'est le rôle des VLAN et des routeurs.
:::

:::erreur
**Croire que le switch lit les adresses IP.** Un switch classique ne regarde que les MAC. Il commute la trame vers la passerelle sans jamais savoir que le paquet va sur Internet. (Les switches L3 existent, mais ce sont précisément des switches qui embarquent un routeur.)
:::

:::erreur
**Désactiver STP « parce que ça ralentit le démarrage des ports ».** Le bon outil est PortFast sur les ports d'accès, jamais la désactivation de STP. Un réseau sans STP est une tempête de broadcast en attente de son câble.
:::

## Résumé

:::resume
- Le switch applique trois règles : **apprendre** (MAC source → port), **commuter** (destination connue), **diffuser** (inconnue ou broadcast).
- Full duplex = plus de collisions ; mais un switch = **un seul domaine de broadcast** — seuls routeurs et VLAN le découpent.
- Une boucle L2 sans STP = **tempête de broadcast** : les trames n'ont pas de TTL.
- **STP/RSTP** bloque les liens redondants ; **PortFast + BPDU Guard** protègent les ports d'accès contre les switches pirates.
- `show mac address-table` : ta commande de localisation d'équipements au quotidien.
:::

## Validation

Tu peux passer aux VLAN si tu sais : dérouler le cycle complet ARP + apprentissage sur un switch vide, remplir le tableau hub/switch/routeur des domaines de tête, et expliquer à ta responsable en trois phrases pourquoi BPDU Guard aurait évité l'incident du bâtiment 2.
