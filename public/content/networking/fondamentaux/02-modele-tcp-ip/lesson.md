---
id: net.fond.tcpip
title: Le modèle TCP/IP
order: 2
xp: 60
estimatedMinutes: 30
summary: Le modèle qui fait réellement tourner Internet — ses 4 couches, la correspondance avec OSI, TCP vs UDP et les ports.
skills:
  - id: net.tcpip
    weight: 1
  - id: net.osi
    weight: 0.25
prerequisites: [net.fond.osi]
---

## Introduction

Le modèle OSI est la grille de lecture théorique ; **TCP/IP est la réalité**. C'est la pile de protocoles née dans les années 1970 des travaux de la DARPA, celle qui fait fonctionner Internet et la quasi-totalité des réseaux d'entreprise aujourd'hui. Pendant qu'OSI était méticuleusement standardisé dans les comités, TCP/IP était déjà déployé, fonctionnel et gratuit — et le pragmatisme a gagné.

Comprendre TCP/IP, c'est comprendre comment ton trafic circule *vraiment* : pourquoi une visioconférence saccade mais ne se coupe pas, pourquoi un téléchargement arrive toujours intact, et ce que signifient ces fameux « ports » que les pare-feu passent leur temps à ouvrir et fermer.

:::objectifs
- Citer les 4 couches du modèle TCP/IP et les faire correspondre aux 7 couches OSI.
- Expliquer la différence fondamentale entre TCP et UDP et choisir le bon selon l'usage.
- Décrire le *three-way handshake* de TCP.
- Connaître les ports incontournables (80, 443, 53, 22, 25…).
:::

## Théorie

### Les 4 couches du modèle TCP/IP

| Couche TCP/IP | Équivalent OSI | Rôle | Protocoles clés |
|---|---|---|---|
| Application | 7, 6, 5 | Protocoles utilisés par les applications | HTTP(S), DNS, SMTP, SSH, FTP |
| Transport | 4 | Livraison de bout en bout, ports | TCP, UDP |
| Internet | 3 | Adressage logique et routage | IP, ICMP, ARP* |
| Accès réseau | 2, 1 | Livraison locale et transmission physique | Ethernet, Wi-Fi |

*ARP est un cas limite : il fait le pont entre IP et Ethernet (certains le classent en couche 2, d'autres entre 2 et 3).

```mermaid
flowchart LR
    subgraph OSI["Modèle OSI"]
        O7["7 Application"] --- O6["6 Présentation"] --- O5["5 Session"] --- O4["4 Transport"] --- O3["3 Réseau"] --- O2["2 Liaison"] --- O1["1 Physique"]
    end
    subgraph TCPIP["Modèle TCP/IP"]
        T4["Application"] --- T3["Transport"] --- T2["Internet"] --- T1["Accès réseau"]
    end
    O7 -.-> T4
    O4 -.-> T3
    O3 -.-> T2
    O1 -.-> T1
```

En pratique professionnelle, on **pense en TCP/IP** mais on **parle en OSI** : on dit « problème de couche 2 » même dans un monde TCP/IP, parce que la numérotation OSI est le vocabulaire commun.

## Explication détaillée

### TCP : la fiabilité avant tout

TCP (*Transmission Control Protocol*) garantit que les données arrivent **complètes, dans l'ordre, sans doublon**. Pour cela, il paie un coût : établir une connexion avant d'échanger quoi que ce soit.

Le **three-way handshake** :

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Serveur
    C->>S: SYN (je veux ouvrir une connexion, mon numéro de départ est X)
    S->>C: SYN-ACK (d'accord, mon numéro est Y, j'ai bien reçu X)
    C->>S: ACK (bien reçu Y — la connexion est ouverte)
```

Ensuite, chaque octet envoyé est **numéroté** et **acquitté**. Si un accusé de réception n'arrive pas à temps, TCP retransmet. Il adapte aussi son débit à la capacité du récepteur (contrôle de flux) et du réseau (contrôle de congestion). C'est pour cela qu'un téléchargement ralentit mais n'est jamais corrompu.

**Usages typiques** : web (HTTP/HTTPS), mail (SMTP, IMAP), transfert de fichiers, SSH — partout où chaque octet compte.

### UDP : la vitesse avant tout

UDP (*User Datagram Protocol*) fait le strict minimum : un port source, un port destination, une longueur, une somme de contrôle. Pas de connexion, pas d'accusé de réception, pas de retransmission, pas d'ordre garanti.

Pourquoi vouloir « moins bien » ? Parce que dans certains usages, **une donnée en retard ne vaut plus rien**. En visioconférence, retransmettre une image d'il y a deux secondes est inutile — mieux vaut la sauter. UDP offre une latence minimale et laisse l'application gérer (ou ignorer) les pertes.

**Usages typiques** : streaming, VoIP, visioconférence, jeux en ligne, DNS (requêtes courtes), DHCP.

:::astuce
Question réflexe pour choisir : « si un morceau se perd, faut-il le renvoyer ? » Oui → TCP. Non, on préfère continuer → UDP.
:::

### Les ports à connaître par cœur

| Port | Protocole | Service |
|---|---|---|
| 20/21 | TCP | FTP (transfert de fichiers) |
| 22 | TCP | SSH (administration à distance) |
| 25 | TCP | SMTP (envoi de mail) |
| 53 | UDP/TCP | DNS (résolution de noms) |
| 67/68 | UDP | DHCP (attribution d'adresses) |
| 80 | TCP | HTTP (web) |
| 443 | TCP | HTTPS (web chiffré) |
| 3389 | TCP | RDP (bureau à distance Windows) |

Ces numéros reviennent partout : règles de pare-feu, scans de ports, configuration de services. Les connaître te fait gagner un temps considérable au quotidien — et ils tombent à tous les entretiens d'embauche.

## Exemples réels

### Une simple page web = trois protocoles en action

Quand tu ouvres `https://exemple.fr`, il se passe en réalité trois échanges successifs :

1. **DNS (UDP port 53)** : « quelle est l'adresse IP de exemple.fr ? » → réponse en quelques millisecondes, un aller-retour suffit — UDP est parfait.
2. **TCP handshake (port 443)** : ouverture de la connexion fiable vers le serveur.
3. **TLS puis HTTP** : chiffrement de la session, puis requête et réponse web sur la connexion TCP établie.

En dépannage, cette décomposition te dit exactement quoi tester : la résolution DNS d'abord (`nslookup exemple.fr`), la connectivité TCP ensuite (`Test-NetConnection exemple.fr -Port 443` sous PowerShell), l'application en dernier.

### Le pare-feu d'entreprise

« Le nouveau logiciel ne marche pas depuis le siège. » Réflexe TCP/IP : quel protocole, quel port ? La documentation du logiciel indique « TCP 8443 sortant ». Un test de connectivité montre que le port est bloqué par le pare-feu → demande d'ouverture de flux, problème résolu. Sans le réflexe « ports », ce ticket peut errer des jours entre les équipes.

## Erreurs fréquentes

:::erreur
**Dire « UDP n'est pas fiable donc c'est mauvais ».** UDP n'est pas un TCP raté : c'est un choix délibéré. La visioconférence mondiale tourne sur UDP. La bonne question est « quel service a besoin de quelles garanties ? »
:::

:::erreur
**Confondre le modèle et les protocoles.** TCP/IP désigne à la fois un modèle en couches et une famille de protocoles. On peut très bien faire du TCP/IP sans TCP (une requête DNS sur UDP reste du TCP/IP).
:::

:::erreur
**Croire que DNS utilise toujours UDP.** Les requêtes classiques passent en UDP, mais les transferts de zone et les réponses volumineuses utilisent TCP. Une règle de pare-feu « DNS = UDP 53 uniquement » finira par casser quelque chose.
:::

## Résumé

:::resume
- TCP/IP est le modèle **réellement implémenté** : 4 couches — Accès réseau, Internet, Transport, Application.
- **TCP** : connecté, fiable, ordonné, avec retransmission — web, mail, fichiers.
- **UDP** : sans connexion, minimal, rapide — streaming, VoIP, DNS, jeux.
- Le *three-way handshake* (SYN, SYN-ACK, ACK) ouvre toute connexion TCP.
- Les **ports** identifient les applications : 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS… à connaître par cœur.
:::

## Validation

Tu maîtrises cette leçon si tu peux dessiner la correspondance OSI ↔ TCP/IP de tête, dérouler le handshake TCP, justifier TCP ou UDP pour cinq usages différents, et citer huit ports standards. Le quiz t'attend pour le vérifier.
