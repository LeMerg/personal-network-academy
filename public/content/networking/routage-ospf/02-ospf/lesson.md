---
id: net.rt.ospf
title: OSPF — le routage dynamique
order: 2
xp: 80
estimatedMinutes: 45
summary: Comment les routeurs apprennent et réparent tout seuls — voisinage, LSA, algorithme SPF, coût, aires, et configuration.
skills:
  - id: net.routing
    weight: 1
prerequisites: [net.rt.statique]
---

## Introduction

Le routage statique t'a laissé face à un mur : 10 sites = des dizaines de routes à la main, et aucune réaction aux pannes. **OSPF** (*Open Shortest Path First*) abat ce mur. C'est un protocole de routage dynamique à **état de liens** : les routeurs se découvrent, s'échangent une carte complète du réseau, et calculent chacun le plus court chemin vers chaque destination. Un lien tombe ? En quelques secondes, tout le monde recalcule et le trafic se réachemine — sans qu'un humain touche à quoi que ce soit.

OSPF est ouvert (non propriétaire), standardisé, et présent dans la quasi-totalité des réseaux d'entreprise. C'est aussi une pièce maîtresse du CCNA. Cette leçon en démonte le fonctionnement, puis te donne la configuration — que tu appliqueras dans le lab pour relier enfin les deux bâtiments de Delacroix.

:::objectifs
- Expliquer le principe « état de liens » et le distinguer d'un protocole à vecteur de distance.
- Décrire les étapes : voisinage (Hello), échange de LSA, base de données, calcul SPF.
- Calculer un coût OSPF et comprendre la métrique.
- Situer le rôle des aires et de l'aire 0 (backbone).
- Configurer OSPF (processus, network + wildcard, vérifications) et lire ses tables.
:::

## Théorie

### État de liens : chacun a la carte complète

Deux grandes familles de protocoles dynamiques. Les **vecteurs de distance** (comme RIP) fonctionnent « par ouï-dire » : un routeur croit ses voisins sur parole (« ce réseau est à 3 sauts »), sans voir au-delà. Les **états de liens** comme OSPF font l'inverse : chaque routeur **annonce l'état de ses propres liens** à tout le monde, si bien que **tous** construisent la même carte complète du réseau — puis calculent leur propre plus court chemin dessus. Résultat : une convergence rapide et pas de boucles, au prix d'un peu plus de CPU et de mémoire.

### Les quatre temps d'OSPF

```mermaid
flowchart TD
    A["1 — Voisinage<br/>paquets Hello : « qui est là ? »"] --> B["2 — Échange des LSA<br/>chacun décrit ses liens"]
    B --> C["3 — Base de données d'états de liens<br/>identique sur tous les routeurs de l'aire"]
    C --> D["4 — Algorithme SPF (Dijkstra)<br/>calcule le plus court chemin vers chaque réseau"]
    D --> E["Meilleures routes installées<br/>dans la table de routage (code O)"]
```

1. **Voisinage** : les routeurs s'envoient des paquets **Hello** (toutes les 10 s par défaut) pour se découvrir et rester en contact. Une adjacence ne se forme que si des paramètres concordent (voir plus bas).
2. **Échange de LSA** : chacun émet des *Link-State Advertisements* décrivant ses liens et leur coût.
3. **Base de données (LSDB)** : en compilant tous les LSA, chaque routeur obtient une carte **identique** du réseau.
4. **Calcul SPF** : l'algorithme de **Dijkstra** calcule, depuis soi, l'arbre du plus court chemin vers chaque réseau. Les meilleures routes entrent dans la table (code `O`).

### Le coût : la métrique d'OSPF

OSPF ne compte pas les sauts, il additionne des **coûts**, inversement proportionnels à la bande passante : plus un lien est rapide, plus son coût est faible. Formule Cisco : **coût = bande passante de référence (100 Mbps) ÷ bande passante du lien**.

| Type de lien | Coût par défaut |
|---|---|
| Ethernet 10 Mbps | 10 |
| Fast Ethernet 100 Mbps | 1 |
| Gigabit et au-delà | 1 (référence à ajuster !) |

Le coût total d'un chemin = somme des coûts des liens **sortants** traversés. Entre deux chemins, OSPF choisit la somme la plus faible — pas forcément le moins de sauts.

:::attention
La référence de 100 Mbps date d'une autre époque : au-delà de 100 Mbps, tous les liens ont un coût de 1, et OSPF ne distingue plus une liaison 1 Gbps d'une 10 Gbps. En production, on ajuste : `auto-cost reference-bandwidth 10000` (pour du 10 Gbps). Un grand classique de l'optimisation OSPF.
:::

### Les aires : diviser pour converger

Dans un grand réseau, faire recalculer tout le monde à chaque changement coûte cher. OSPF découpe donc en **aires** : des zones qui limitent la portée des recalculs. L'**aire 0** (*backbone*) est obligatoire et centrale — toutes les autres aires s'y raccordent. Un changement dans l'aire 2 ne force pas l'aire 3 à tout recalculer : seul un résumé circule via l'aire 0. Pour un site unique comme Delacroix, **une seule aire 0 suffit** — mais connaître le principe explique pourquoi on te parlera toujours d'« aire 0 » en premier.

## Explication détaillée

### Configurer OSPF

La configuration de base tient en trois idées : lancer un processus, dire quels réseaux participent, et dans quelle aire :

```
R-BAT2(config)# router ospf 1
R-BAT2(config-router)# router-id 2.2.2.2
R-BAT2(config-router)# network 10.20.2.32 0.0.0.3 area 0
R-BAT2(config-router)# network 10.20.0.0 0.0.3.255 area 0
```

Trois points de vigilance qui font échouer les débutants :

- **Le `network` prend un wildcard**, pas un masque (retour du réflexe ACL !). `10.20.2.32 0.0.0.3` = le lien /30 vers le bâtiment 1.
- **`network` ne « publie » pas un réseau, il active OSPF sur les interfaces** dont l'adresse tombe dans la plage — et annonce ces réseaux aux voisins. Deux effets en une commande.
- **Le `router-id`** identifie le routeur dans OSPF (un « nom » sous forme d'IP). Fixe-le explicitement : sinon OSPF en choisit un automatiquement, qui peut changer au redémarrage et semer la confusion.

Pour annoncer la route par défaut (vers Internet) à tout le domaine OSPF :

```
R-BAT2(config-router)# default-information originate
```

### Pourquoi deux voisins refusent de s'adjacer

Le piège de diagnostic n°1 en OSPF. Deux routeurs directement connectés qui ne deviennent pas voisins : la cause est presque toujours une **discordance** de paramètres dans les paquets Hello. Les suspects, dans l'ordre :

- **Sous-réseau différent** sur le lien (masques incohérents).
- **Timers Hello/Dead** différents.
- **Area ID** différent de part et d'autre.
- **Authentification** mal configurée d'un côté.
- Une **ACL** qui bloque OSPF (protocole IP 89) — clin d'œil au module sécurité.

La commande `show ip ospf neighbor` est ton juge de paix : un voisin en état **FULL** = adjacence complète ; bloqué en `INIT`, `EXSTART` ou `2-WAY` = enquête sur la liste ci-dessus.

### Lire les tables OSPF

```
R-BAT2# show ip ospf neighbor       → les voisins et leur état (viser FULL)
R-BAT2# show ip route ospf          → les routes apprises (code O [110/coût])
R-BAT2# show ip ospf database       → la LSDB, la carte complète du réseau
R-BAT2# show ip protocols           → résumé de la config OSPF active
```

Dans `show ip route`, `O 10.10.0.0/24 [110/2] via 10.20.2.34` se lit : réseau appris par OSPF, AD 110, **coût total 2**, prochain saut 10.20.2.34. Tu retrouves l'AD 110 de la leçon précédente — c'est ce qui fait qu'une statique (AD 1) l'emporterait, à surveiller.

## Exemples réels

### La bascule invisible

Delacroix relie ses deux bâtiments par **deux fibres** (chemin principal + secours). Avec OSPF, les deux routeurs connaissent les deux chemins ; le principal, moins coûteux, porte le trafic. Un lundi, une pelleteuse sectionne la fibre principale. Les paquets Hello cessent, l'état de lien change, SPF recalcule : en **quelques secondes**, tout bascule sur la fibre de secours — aucun ticket, aucune intervention, la plupart des utilisateurs ne remarquent rien. La fibre réparée, OSPF re-préfère le chemin principal automatiquement. C'est *exactement* ce que le statique ne savait pas faire — et ce que tu prouveras dans le lab.

### Le lien Gigabit ignoré

Un réseau migre un lien clé de 100 Mbps vers 1 Gbps… et OSPF continue d'envoyer le trafic par l'ancien chemin. Cause : la référence de coût à 100 Mbps écrase tout à 1 au-delà de 100 Mbps — OSPF ne « voit » pas le gain. Correction : `auto-cost reference-bandwidth 10000` sur **tous** les routeurs (elle doit être cohérente partout), et le Gigabit reprend sa juste place. L'optimisation OSPF commence souvent par cette ligne.

## Erreurs fréquentes

:::erreur
**Mettre un masque au lieu d'un wildcard dans `network`.** `network 10.20.0.0 255.255.252.0 area 0` est faux : OSPF attend un wildcard (`0.0.3.255`). Même inversion que les ACL — le réflexe se travaille.
:::

:::erreur
**Oublier que `network` active OSPF sur l'interface.** Si une interface n'est couverte par aucune commande `network`, elle ne forme pas de voisinage et son réseau n'est pas annoncé — le lien reste « invisible » pour OSPF. Vérifie avec `show ip ospf interface brief`.
:::

:::erreur
**Laisser une statique traîner « au cas où ».** Statique AD 1 < OSPF AD 110 : la statique gagne toujours et peut détourner silencieusement le trafic loin du chemin OSPF optimal. Une statique et un protocole dynamique vers le même réseau = source de confusion garantie.
:::

:::erreur
**Diagnostiquer les routes avant les voisins.** Pas d'adjacence FULL = pas d'échange de LSA = pas de routes. Toujours vérifier `show ip ospf neighbor` en **premier** : la moitié des « OSPF ne marche pas » sont des voisins qui ne se forment pas (Hello/timers/area/ACL).
:::

## Résumé

:::resume
- OSPF est un protocole **à état de liens** : chaque routeur annonce ses liens, tous obtiennent la **même carte** (LSDB) et calculent leur plus court chemin par **Dijkstra (SPF)**.
- Quatre temps : Hello (voisinage) → échange de LSA → LSDB identique → calcul SPF → routes (code `O`).
- **Coût = 100 Mbps ÷ bande passante** (à ajuster au-delà de 100 Mbps via `auto-cost reference-bandwidth`) ; OSPF choisit la somme de coûts la plus faible.
- Config : `router ospf 1`, `router-id`, `network <ip> <wildcard> area 0` (wildcard, pas masque !) ; `default-information originate` pour propager la route par défaut.
- Diagnostic : **voisins d'abord** (`show ip ospf neighbor`, viser FULL) ; adjacence qui échoue = Hello/timers/area/ACL. AD OSPF = 110.
:::

## Validation

Dernier palier avant le lab : explique la différence état de liens / vecteur de distance en une phrase, calcule le coût d'un chemin à trois liens, écris une config OSPF minimale avec le bon wildcard, et cite trois causes d'une adjacence qui ne se forme pas. Ensuite, tu relies les deux bâtiments — et tu débranches une fibre pour voir OSPF réparer tout seul.
