---
id: net.srv.diagnostic
title: Diagnostiquer DHCP & DNS
order: 3
xp: 60
estimatedMinutes: 30
summary: Les commandes et la méthode pour isoler une panne d'adressage ou de résolution — ipconfig, nslookup, dig, et un arbre de décision.
skills:
  - id: net.dhcp
    weight: 0.5
  - id: net.dns
    weight: 0.5
prerequisites: [net.srv.dns]
---

## Introduction

« Ça marche pas. » Cette phrase, tu l'entendras des milliers de fois. Derrière elle se cache souvent DHCP (pas d'adresse) ou DNS (pas de résolution) — les deux services invisibles dont tout dépend. La différence entre un débutant et un pro, ce n'est pas de connaître ces services : c'est de savoir, en trois commandes, **où** exactement la chaîne se rompt.

Cette leçon est ta boîte à outils de diagnostic. Pas de nouvelle théorie : de la méthode, les bonnes commandes, et un arbre de décision que tu appliqueras jusqu'à ce qu'il devienne un réflexe.

:::objectifs
- Lire une configuration IP et repérer instantanément l'anomalie (`ipconfig`, `ip addr`).
- Interpréter une adresse APIPA, une passerelle absente, un mauvais DNS.
- Interroger le DNS avec `nslookup` et `dig`, et lire la réponse.
- Appliquer un arbre de décision « ça ne marche pas » de la couche 1 au DNS.
- Renouveler un bail, vider un cache DNS, changer de serveur de test.
:::

## Théorie

### La boîte à outils

| Objectif | Windows | Linux |
|---|---|---|
| Voir sa config IP | `ipconfig /all` | `ip addr` / `ip route` |
| Renouveler le bail DHCP | `ipconfig /release` puis `/renew` | `sudo dhclient -r` puis `dhclient` |
| Voir / vider le cache DNS | `ipconfig /displaydns` / `/flushdns` | `resolvectl statistics` / `flush-caches` |
| Résolution DNS | `nslookup nom [serveur]` | `dig nom @serveur` |
| Tester la connectivité | `ping`, `tracert` | `ping`, `traceroute`, `mtr` |
| Résolution inverse | `nslookup <IP>` | `dig -x <IP>` |

`ipconfig /all` est ton point de départ universel : il montre l'adresse, le masque, la passerelle, **les serveurs DNS**, le serveur DHCP qui a répondu et les dates du bail. Trois lignes qui racontent déjà l'histoire.

### Lire une config comme un radiologue

Ce que révèle `ipconfig /all`, et ce que ça signifie :

| Symptôme observé | Interprétation immédiate |
|---|---|
| Adresse en `169.254.x.x` | APIPA → aucune réponse DHCP (relais ? serveur ? étendue pleine ?) |
| Pas de passerelle par défaut | Restera confiné au réseau local — pas d'inter-VLAN, pas d'Internet |
| DNS = une IP publique inattendue | Mauvais serveur distribué (rogue DHCP ?) → résolution interne cassée |
| Adresse correcte mais dans le mauvais sous-réseau | Port dans le mauvais VLAN (le DHCP répond dans le VLAN du port) |
| Bail obtenu il y a 3 s, serveur DHCP = IP inconnue | Serveur DHCP pirate |

### L'anatomie d'un nslookup

```
> nslookup www.delacroix.fr
Serveur :   dns-interne.delacroix.local
Address:    10.20.2.30

Réponse ne faisant pas autorité :
Nom :    www.delacroix.fr
Address: 203.0.113.10
```

Deux blocs à distinguer absolument. Le **serveur** en haut, c'est **qui** tu interroges (le DNS que tu utilises) — s'il est faux, tout le reste est suspect. Le bloc du bas, c'est **la réponse**. « Ne faisant pas autorité » signifie simplement « ça vient du cache du résolveur », ce qui est normal. Une erreur `NXDOMAIN` = le nom n'existe pas ; un `timeout` = le serveur DNS lui-même est injoignable (deux causes très différentes).

Astuce puissante : `nslookup www.delacroix.fr 8.8.8.8` force la question vers un serveur précis. Si ça résout via 8.8.8.8 mais pas via ton DNS interne, tu viens d'incriminer ton DNS interne — pas le nom, pas Internet.

## Explication détaillée

### L'arbre de décision « ça ne marche pas »

La méthode par couches du module OSI, spécialisée pour les services. Tu remontes jusqu'à ce qu'un test échoue :

```mermaid
flowchart TD
    A["« Ça ne marche pas »"] --> B{"ipconfig : adresse valide ?"}
    B -->|"169.254 / aucune"| DHCP["Problème DHCP<br/>(relais, serveur, étendue, VLAN du port)"]
    B -->|"Adresse OK"| C{"ping passerelle ?"}
    C -->|"Échec"| L2["Problème local<br/>(VLAN, passerelle, câble)"]
    C -->|"OK"| D{"ping 8.8.8.8 ?"}
    D -->|"Échec"| L3["Problème routage / sortie<br/>(route, NAT, pare-feu)"]
    D -->|"OK"| E{"ping / nslookup un nom ?"}
    E -->|"Échec"| DNS["Problème DNS<br/>(serveur, enregistrement, cache)"]
    E -->|"OK"| APP["Réseau OK →<br/>chercher côté application"]
```

Chaque embranchement est un test binaire qui **élimine** la moitié des causes. C'est ce qui transforme « ça marche pas » (angoissant) en « le ping vers 8.8.8.8 passe mais pas la résolution » (un diagnostic).

### Les gestes qui réparent (ou confirment)

- **`ipconfig /release` + `/renew`** : force un nouveau DORA. Si la machine récupère une bonne adresse, le DHCP fonctionne — le problème était transitoire ou côté client. Si elle retombe en 169.254, le problème est en amont (relais/serveur/étendue).
- **`ipconfig /flushdns`** : vide le cache DNS local. Indispensable après un changement d'enregistrement, ou quand une machine « garde » une vieille IP alors que les autres ont la nouvelle.
- **Changer de serveur DNS de test** (`nslookup nom 1.1.1.1`) : isole « mon DNS » de « le nom ».
- **`tracert nom`** : montre où le chemin s'arrête — utile quand le ping échoue et qu'on ne sait pas à quel saut.

### Le piège du cache à tous les étages

Une résolution peut être servie par : le cache du navigateur, le cache DNS du système, le cache du résolveur, puis les serveurs faisant autorité. Un changement d'enregistrement peut donc « marcher » sur une machine et « pas marcher » sur une autre, selon l'état de chaque cache. Le réflexe : `flushdns` côté client, et vérifier avec `nslookup` (qui court-circuite le cache du navigateur) plutôt qu'avec le navigateur lui-même.

## Exemples réels

### Le split-brain du DNS

« Le site marche depuis chez moi mais pas au bureau. » Test au bureau : `nslookup intranet.delacroix.fr` → répond une IP publique qui ne fonctionne pas ; `nslookup intranet.delacroix.fr 10.20.2.30` (le DNS interne) → répond l'IP privée correcte. Diagnostic : les postes reçoivent par DHCP un DNS **public** au lieu du DNS interne — split DNS cassé. Correction dans l'étendue DHCP (option 6, serveurs DNS), et tout rentre dans l'ordre. Sans la commande `nslookup <nom> <serveur>`, ce diagnostic est presque impossible.

### Le poste qui garde l'ancienne adresse

Après une migration, un seul poste continue de joindre l'ancien serveur. Les autres non. `ipconfig /displaydns` révèle une entrée en cache avec un long TTL restant. `ipconfig /flushdns`, et le poste se réaligne. Le DNS n'était pas en cause — le cache local, si. Savoir regarder *le bon étage* du cache, c'est gagner une heure.

## Erreurs fréquentes

:::erreur
**Tester la résolution dans le navigateur.** Le navigateur a son propre cache et ajoute du bruit (proxy, HSTS, service workers). Pour diagnostiquer le DNS, utilise `nslookup`/`dig` : tu interroges directement le serveur, sans intermédiaire.
:::

:::erreur
**Ne pas regarder QUEL serveur DNS répond.** La première ligne de `nslookup` (le serveur interrogé) est aussi importante que la réponse. Un bon nom résolu par le mauvais serveur, ou un timeout du serveur lui-même, sont des pannes totalement différentes.
:::

:::erreur
**Sauter les étapes de l'arbre.** « C'est sûrement le DNS » sans avoir vérifié l'adresse et la passerelle fait perdre du temps : une machine en 169.254 n'a même pas de quoi joindre un DNS. On remonte les couches dans l'ordre, toujours.
:::

## Résumé

:::resume
- `ipconfig /all` (ou `ip addr`) d'abord : adresse, masque, passerelle, **DNS**, serveur DHCP et bail — l'histoire en trois lignes.
- **169.254** = pas de DHCP ; pas de passerelle = confiné en local ; mauvais DNS = résolution interne cassée.
- `nslookup nom [serveur]` : distinguer **qui** répond (1ʳᵉ ligne) de **la réponse** ; forcer un serveur (`nom 8.8.8.8`) isole « mon DNS » de « le nom ».
- Arbre de décision : adresse → passerelle → 8.8.8.8 → résolution d'un nom → application. Chaque test binaire élimine la moitié des causes.
- Gestes : `/release`+`/renew` (DHCP), `/flushdns` (cache), changer de DNS de test, `tracert` — et méfiance des caches à tous les étages.
:::

## Validation

Tu es prêt pour le lab si tu peux : dérouler l'arbre de décision de mémoire, expliquer la différence entre les deux blocs d'un `nslookup`, et dire quelle commande prouve que le problème vient de « ton DNS » et pas « du nom ». Place à la pratique : tu vas rendre le bâtiment 2 totalement autonome.
