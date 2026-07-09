---
id: net.adr.ipv4
title: L'adressage IPv4
order: 1
xp: 60
estimatedMinutes: 30
summary: Structure d'une adresse IP, masque, CIDR, adresses privées et publiques — les bases indispensables avant le subnetting.
skills:
  - id: net.ipv4
    weight: 1
prerequisites: [net.fond.tcpip]
---

## Introduction

Tu sais maintenant que la couche 3 achemine les paquets grâce aux adresses IP. Mais qu'est-ce qu'une adresse IP, *exactement* ? Pourquoi `192.168.1.10` et pas un simple numéro ? À quoi sert ce mystérieux « masque de sous-réseau » que Windows te demande depuis toujours ?

Cette leçon démonte la mécanique. C'est la fondation du subnetting (leçon suivante) — et le subnetting est LA compétence que tout recruteur réseau teste en entretien. Prends ton temps ici : chaque minute investie te fera gagner des heures ensuite.

:::objectifs
- Décrire la structure binaire d'une adresse IPv4 (32 bits, 4 octets).
- Expliquer le rôle du masque et la notation CIDR (/24, /16…).
- Distinguer partie réseau et partie hôte d'une adresse.
- Identifier les adresses particulières : réseau, broadcast, loopback, APIPA.
- Différencier adresses privées (RFC 1918) et publiques, et comprendre pourquoi le NAT existe.
:::

## Théorie

### Une adresse IPv4 = 32 bits

Une adresse IPv4 est un nombre de **32 bits**, découpé en **4 octets** (8 bits chacun) pour être lisible par les humains :

```
192      .  168      .  1        .  10
11000000 .  10101000 .  00000001 .  00001010
```

Chaque octet va donc de 0 à 255 (2⁸ = 256 valeurs). C'est pour ça que `192.168.1.300` n'existe pas.

:::astuce
Apprends par cœur les puissances de 2 : 128, 64, 32, 16, 8, 4, 2, 1. Un octet se lit en additionnant les bits actifs : `11000000` = 128 + 64 = 192. Tout le subnetting repose sur ce réflexe.
:::

### Le masque : la frontière réseau / hôte

Une adresse IP contient **deux informations collées** : l'identité du **réseau** (la « rue ») et l'identité de l'**hôte** dans ce réseau (le « numéro de maison »). Le **masque** indique où passe la frontière : les bits à 1 couvrent la partie réseau, les bits à 0 la partie hôte.

```
Adresse : 192.168.1.10   → 11000000.10101000.00000001.00001010
Masque  : 255.255.255.0  → 11111111.11111111.11111111.00000000
                            [   partie réseau (24 bits)   ][hôte]
Réseau  : 192.168.1.0    /  Hôte n° 10
```

La notation **CIDR** abrège le masque en comptant ses bits à 1 : `255.255.255.0` = **/24**. Les deux écritures sont équivalentes ; le CIDR est celle des professionnels.

| CIDR | Masque décimal | Bits d'hôte | Hôtes possibles |
|---|---|---|---|
| /8 | 255.0.0.0 | 24 | 16 777 214 |
| /16 | 255.255.0.0 | 16 | 65 534 |
| /24 | 255.255.255.0 | 8 | 254 |
| /30 | 255.255.255.252 | 2 | 2 |

Le nombre d'hôtes est toujours **2ⁿ − 2** (n = bits d'hôte) : deux adresses sont réservées dans chaque réseau, comme on va le voir.

### Les adresses qu'on ne peut pas donner à une machine

Dans chaque réseau, deux adresses sont réservées :

- **L'adresse de réseau** : tous les bits d'hôte à 0 (ex. `192.168.1.0/24`). Elle *désigne* le réseau lui-même — c'est elle qu'on trouve dans les tables de routage.
- **L'adresse de broadcast** : tous les bits d'hôte à 1 (ex. `192.168.1.255/24`). Un paquet envoyé à cette adresse est reçu par **toutes** les machines du réseau.

S'y ajoutent des plages spéciales à connaître :

| Plage | Rôle |
|---|---|
| `127.0.0.0/8` (surtout `127.0.0.1`) | **Loopback** — la machine elle-même. `ping 127.0.0.1` teste ta propre pile TCP/IP. |
| `169.254.0.0/16` | **APIPA** — auto-attribuée quand le client DHCP ne trouve pas de serveur. Une machine en 169.254.x.x = symptôme classique de panne DHCP. |
| `224.0.0.0/4` | Multicast (diffusion de groupe). |

## Explication détaillée

### Privé vs public : les deux mondes de l'IPv4

Il n'existe qu'environ 4,3 milliards d'adresses IPv4 — très insuffisant pour tous les équipements de la planète. La solution historique : la **RFC 1918** réserve trois plages d'adresses **privées**, utilisables librement par tout le monde à l'intérieur des réseaux locaux :

| Plage privée | CIDR | Taille |
|---|---|---|
| `10.0.0.0` → `10.255.255.255` | 10.0.0.0/8 | ~16,7 millions d'adresses |
| `172.16.0.0` → `172.31.255.255` | 172.16.0.0/12 | ~1 million |
| `192.168.0.0` → `192.168.255.255` | 192.168.0.0/16 | 65 536 |

:::attention
Piège d'examen classique : `172.16.x.x` à `172.31.x.x` est privé, mais **`172.32.x.x` est public**. De même, `192.169.x.x` est public. Vérifie toujours les bornes exactes.
:::

Ces adresses privées ne sont **pas routées sur Internet** : aucun opérateur ne les accepte. Pour sortir, ta box ou ton pare-feu fait du **NAT** (*Network Address Translation*) : il remplace l'adresse privée source par son adresse **publique**, et tient une table pour renvoyer les réponses au bon poste. Des milliers de machines partagent ainsi une seule adresse publique.

### La passerelle par défaut

Quand ta machine veut joindre une IP, elle compare la destination à son propre réseau (grâce au masque) :

- **Même réseau** → livraison directe (trame vers la MAC du destinataire).
- **Réseau différent** → la trame part vers la **passerelle par défaut** (le routeur), qui se débrouille pour la suite.

C'est exactement ce que tu as observé dans le lab Wireshark : la MAC de destination était celle de la passerelle. Une passerelle mal configurée = « je vois mes collègues mais pas Internet » — symptôme à connaître par cœur.

### Lire une configuration comme un pro

```
Adresse IPv4 : 172.16.4.20
Masque       : 255.255.252.0   (/22)
Passerelle   : 172.16.4.1
```

Analyse réflexe : /22 → 10 bits d'hôte → 1022 hôtes possibles ; le réseau est `172.16.4.0/22` (on le calculera précisément dans la prochaine leçon) ; l'adresse est privée (RFC 1918) ; la passerelle est dans le même réseau — cohérent. Cette gymnastique de lecture doit devenir automatique.

## Schémas

```mermaid
flowchart TD
    A["Adresse IP : 192.168.1.10/24"] --> B["Partie réseau : 192.168.1<br/>(24 bits fixés par le masque)"]
    A --> C["Partie hôte : .10<br/>(8 bits restants)"]
    B --> D["Adresse de réseau : 192.168.1.0<br/>(bits d'hôte à 0)"]
    B --> E["Broadcast : 192.168.1.255<br/>(bits d'hôte à 1)"]
    C --> F["Hôtes utilisables : .1 à .254<br/>(2^8 − 2 = 254)"]
```

## Exemples réels

### Le diagnostic « 169.254 »

Un utilisateur n'a « plus Internet ». `ipconfig` affiche `169.254.117.43`. Diagnostic immédiat : la machine n'a pas obtenu d'adresse DHCP — elle s'est auto-attribuée une APIPA. Les causes probables, dans l'ordre : câble/Wi-Fi (couche 1), le serveur DHCP est en panne, le VLAN du port est faux. Tu viens d'économiser 30 minutes de tests au hasard.

### Le conflit d'adresses

Deux machines configurées à la main avec la même IP : les deux reçoivent des trames par intermittence, les connexions se coupent aléatoirement. Windows affiche parfois « conflit d'adresse IP détecté ». C'est l'argument n°1 pour DHCP partout, et des **réservations** DHCP (bail fixe lié à la MAC) pour les serveurs et imprimantes plutôt que des IP saisies à la main.

## Erreurs fréquentes

:::erreur
**Confondre adresse de réseau et adresse utilisable.** `192.168.1.0/24` n'est pas une machine : c'est le nom du réseau. Configurer un poste en `.0` (ou en `.255`, le broadcast) ne fonctionnera pas.
:::

:::erreur
**Croire que le masque « cache » quelque chose.** Le masque ne masque rien au sens sécurité : c'est un simple séparateur qui dit où finit le réseau et où commence l'hôte. Deux machines avec le même réseau mais des masques différents auront des comportements incohérents — le masque doit être identique sur tout le réseau.
:::

:::erreur
**Penser qu'une adresse privée est « introuvable » donc sécurisée.** Le NAT n'est pas un pare-feu. Il empêche les connexions entrantes non sollicitées par accident, pas par conception. La sécurité vient des règles de filtrage, pas de l'adressage.
:::

## Résumé

:::resume
- Une adresse IPv4 = **32 bits** = 4 octets de 0 à 255 ; le **masque** sépare partie réseau et partie hôte ; le **CIDR** (/24) compte les bits réseau.
- Hôtes utilisables dans un réseau = **2ⁿ − 2** (adresse de réseau + broadcast réservées).
- Plages privées RFC 1918 : **10/8**, **172.16/12** (16→31 !), **192.168/16** — non routées sur Internet, d'où le **NAT**.
- `127.0.0.1` = loopback ; `169.254.x.x` = APIPA = panne DHCP probable.
- Destination hors réseau → **passerelle par défaut** ; c'est le routeur de sortie.
:::

## Validation

Tu es prêt pour le subnetting si tu peux : convertir 192 en binaire de tête, dire combien d'hôtes tient un /26 (sans calculatrice : 2⁶−2 = 62), classer 5 adresses en privée/publique sans hésiter, et expliquer à un débutant pourquoi son poste en 169.254 n'a pas Internet. Le quiz t'attend.
