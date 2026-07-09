---
id: net.fond.osi
title: Le modèle OSI
order: 1
xp: 60
estimatedMinutes: 35
summary: Comprendre les 7 couches du modèle OSI, l'encapsulation, et savoir situer n'importe quel protocole ou équipement.
skills:
  - id: net.osi
    weight: 1
prerequisites: []
---

## Introduction

Quand tu ouvres une page web, des dizaines de mécanismes se déclenchent en quelques millisecondes : ton navigateur formule une requête, elle est découpée, adressée, transformée en signaux électriques ou en ondes radio, puis reconstruite à l'identique à l'autre bout du monde. Comment raisonner sur un système aussi complexe sans devenir fou ?

La réponse des ingénieurs : **découper le problème en couches**. C'est exactement ce que fait le modèle OSI (*Open Systems Interconnection*), publié par l'ISO en 1984. Ce n'est pas un protocole, c'est une **grille de lecture** : chaque couche a une responsabilité précise et ne parle qu'à ses voisines immédiates.

Pourquoi c'est la toute première leçon de ton parcours ? Parce que le modèle OSI est **le langage commun de tous les professionnels du réseau**. Quand un collègue dit « c'est un problème de couche 2 », tout le monde sait qu'il faut regarder les switches et les adresses MAC, pas le serveur web. Tu vas utiliser cette grille tous les jours, pendant toute ta carrière.

:::objectifs
- Expliquer à quoi sert un modèle en couches et pourquoi il simplifie le diagnostic.
- Citer les 7 couches du modèle OSI dans l'ordre, avec le rôle de chacune.
- Situer les protocoles courants (HTTP, TCP, IP, Ethernet…) et les équipements (switch, routeur…) sur la bonne couche.
- Décrire l'encapsulation et la désencapsulation d'une donnée qui traverse le réseau.
- Utiliser le modèle comme méthode de dépannage (approche *bottom-up*).
:::

## Théorie

### Le principe : diviser pour régner

Un modèle en couches repose sur trois idées :

1. **Séparation des responsabilités** — chaque couche résout un problème précis (acheminer des bits, trouver une machine, fiabiliser un échange…) et ignore le reste.
2. **Interfaces stables** — une couche fournit des services à la couche du dessus et consomme ceux de la couche du dessous. Tant que l'interface est respectée, on peut remplacer une technologie sans toucher aux autres (passer du cuivre à la fibre ne change rien à HTTP).
3. **Communication d'égal à égal** — la couche 4 de ta machine « dialogue » logiquement avec la couche 4 du serveur, même si physiquement les données descendent toutes les couches d'un côté et les remontent de l'autre.

### Les 7 couches

| # | Couche | Rôle en une phrase | Unité de données (PDU) | Exemples |
|---|--------|--------------------|------------------------|----------|
| 7 | Application | Interface avec les applications de l'utilisateur | Donnée | HTTP, DNS, SMTP, SSH |
| 6 | Présentation | Format, encodage, chiffrement | Donnée | TLS, JPEG, UTF-8 |
| 5 | Session | Ouvrir, maintenir, fermer un dialogue | Donnée | NetBIOS, RPC |
| 4 | Transport | Livraison de bout en bout, fiabilité, ports | Segment (TCP) / Datagramme (UDP) | TCP, UDP |
| 3 | Réseau | Adressage logique et routage entre réseaux | Paquet | IP, ICMP, routeurs |
| 2 | Liaison de données | Livraison locale sur un même lien, adresses physiques | Trame | Ethernet, Wi-Fi, switches |
| 1 | Physique | Transmettre des bits sur un support | Bit | Câbles, fibre, ondes radio, hubs |

:::astuce
Moyen mnémotechnique du bas vers le haut : « **P**our **L**e **R**éseau, **T**out **S**e **P**asse **A**utomatiquement » — Physique, Liaison, Réseau, Transport, Session, Présentation, Application.
:::

```mermaid
flowchart TD
    A7["7 — Application : HTTP, DNS, SSH"] --> A6["6 — Présentation : TLS, encodage"]
    A6 --> A5["5 — Session : dialogue"]
    A5 --> A4["4 — Transport : TCP / UDP, ports"]
    A4 --> A3["3 — Réseau : IP, routage"]
    A3 --> A2["2 — Liaison : Ethernet, MAC, switch"]
    A2 --> A1["1 — Physique : bits, câbles, ondes"]
```

## Explication détaillée

### Couche 1 — Physique : transporter des bits

Tout en bas, il n'y a que des **bits** : des 0 et des 1 à transmettre d'un point A à un point B. La couche physique définit *comment* : tension électrique sur un câble cuivre, impulsion lumineuse dans une fibre, modulation d'une onde radio en Wi-Fi. Elle spécifie aussi les connecteurs (RJ45), les débits, les distances maximales.

**Équipements typiques** : câbles, cartes réseau (partie émission), répéteurs, hubs.
**Problèmes typiques** : câble débranché ou pincé, connecteur mal serti, interférences, port désactivé. C'est la couche qu'on vérifie **en premier** en dépannage — et c'est statistiquement la cause la plus fréquente.

### Couche 2 — Liaison de données : livrer sur le réseau local

Les bits bruts ne suffisent pas : il faut savoir **où commence et où finit un message**, **qui l'envoie** et **à qui il est destiné** sur le lien local. La couche 2 organise les bits en **trames** et identifie les machines par leur **adresse MAC** (48 bits, gravée dans la carte réseau, ex. `A4:5E:60:B2:1F:03`).

Le **switch** est l'équipement roi de la couche 2 : il apprend quelles adresses MAC se trouvent derrière chacun de ses ports et ne transmet chaque trame qu'au bon port. La couche 2 gère aussi la détection d'erreurs (CRC en fin de trame).

**Problèmes typiques** : boucle de commutation (tempête de broadcast), table MAC saturée, trames corrompues, VLAN mal affecté.

### Couche 3 — Réseau : traverser plusieurs réseaux

L'adresse MAC ne fonctionne que **localement** : elle ne dit rien sur *où* se trouve la machine dans le monde. Pour relier des réseaux entre eux, il faut un adressage **logique et hiérarchique** : c'est le rôle d'**IP**. Une adresse IP (ex. `192.168.10.24`) contient une partie « réseau » et une partie « hôte » — comme une adresse postale contient une ville puis une rue.

Le **routeur** travaille en couche 3 : il examine l'adresse IP de destination de chaque **paquet** et choisit la meilleure sortie grâce à sa table de routage. C'est aussi la couche d'ICMP, le protocole utilisé par `ping` et `traceroute`.

**Problèmes typiques** : mauvaise passerelle par défaut, route manquante, conflit d'adresses IP, TTL épuisé.

### Couche 4 — Transport : livrer à la bonne application, correctement

Une machine exécute des dizaines d'applications en même temps. La couche 4 introduit les **ports** (HTTP → 80, HTTPS → 443, DNS → 53…) pour livrer les données au bon programme. Elle offre deux services très différents :

- **TCP** : fiable. Connexion établie (le fameux *three-way handshake*), segments numérotés, accusés de réception, retransmission en cas de perte, contrôle de flux. Utilisé quand chaque octet compte : web, mail, transfert de fichiers.
- **UDP** : léger. Pas de connexion, pas de garantie, presque aucun en-tête. Utilisé quand la vitesse prime sur la perfection : streaming, visioconférence, DNS, jeux en ligne.

**Problèmes typiques** : port bloqué par un pare-feu, service qui n'écoute pas, épuisement de ports.

### Couches 5, 6, 7 — Session, Présentation, Application

En pratique moderne, ces trois couches sont souvent regroupées (le modèle TCP/IP n'en fait qu'une). Retiens leurs rôles théoriques :

- **Session (5)** : ouvrir, synchroniser et fermer proprement un dialogue entre deux applications.
- **Présentation (6)** : s'assurer que les deux parties se comprennent — encodage des caractères, compression, **chiffrement** (TLS est classiquement rangé ici).
- **Application (7)** : les protocoles que les applications utilisent directement — HTTP pour le web, SMTP/IMAP pour le mail, DNS pour la résolution de noms, SSH pour l'administration à distance.

:::attention
La couche 7 « Application » ne désigne pas le logiciel lui-même (Chrome, Outlook…) mais les **protocoles** que ces logiciels emploient pour communiquer.
:::

## Schémas

L'**encapsulation** est le mécanisme central : en descendant les couches, chaque niveau ajoute son propre en-tête devant les données reçues du niveau supérieur — comme des poupées russes. À la réception, chaque couche retire « son » en-tête et remonte le reste : c'est la **désencapsulation**.

```mermaid
flowchart TD
    D["Donnée applicative (requête HTTP)"] --> S["Segment TCP : ports src/dst + donnée"]
    S --> P["Paquet IP : IP src/dst + segment"]
    P --> T["Trame Ethernet : MAC src/dst + paquet + CRC"]
    T --> B["Bits sur le support physique : 010110…"]
```

Lecture du schéma : ce que la couche N considère comme « sa donnée » contient en réalité tous les en-têtes des couches supérieures. Une trame Ethernet transporte un paquet IP, qui transporte un segment TCP, qui transporte la requête HTTP.

## Exemples réels

### Exemple 1 — Charger une page web

Tu tapes `intranet.entreprise.fr` dans ton navigateur :

1. **Couche 7** : le navigateur formule une requête HTTP `GET /` (après une résolution DNS, elle-même en couche 7).
2. **Couches 6/5** : la session TLS chiffre la requête (HTTPS).
3. **Couche 4** : TCP découpe en segments, ajoute les ports (source aléatoire → destination 443), établit la connexion par le *handshake*.
4. **Couche 3** : IP ajoute les adresses source et destination ; chaque routeur sur le chemin lit cette adresse pour faire suivre le paquet.
5. **Couche 2** : la carte réseau fabrique une trame Ethernet à destination de l'adresse MAC… **de la passerelle** (pas du serveur ! Le serveur est hors du réseau local).
6. **Couche 1** : la trame part en signaux électriques dans le câble.

Côté serveur, tout remonte dans l'ordre inverse.

### Exemple 2 — Le réflexe du technicien : diagnostiquer de bas en haut

Un utilisateur appelle : « Internet ne marche pas ». Le professionnel ne teste pas au hasard, il remonte les couches :

- **L1** : le câble est-il branché ? La LED du port est-elle allumée ? Le Wi-Fi est-il associé ?
- **L2** : la machine voit-elle le réseau local ? A-t-elle une entrée ARP pour la passerelle ?
- **L3** : `ping 192.168.1.1` (passerelle) ? `ping 8.8.8.8` (Internet en IP) ?
- **L7 (DNS)** : `ping google.fr` ? Si l'IP répond mais pas le nom → problème DNS, pas un problème « réseau ».

Cette méthode transforme un problème flou en une série de tests binaires. C'est l'usage le plus concret du modèle OSI.

## Erreurs fréquentes

:::erreur
**Croire que le modèle OSI décrit la réalité d'Internet.** Internet fonctionne avec la pile TCP/IP, pas avec une implémentation stricte des 7 couches. OSI est une grille d'analyse et un vocabulaire — pas le plan exact des protocoles réels.
:::

:::erreur
**Confondre adresse MAC et adresse IP.** La MAC (couche 2) identifie une carte réseau sur le **lien local** et ne quitte jamais ce lien : elle change à chaque saut de routeur. L'IP (couche 3) identifie la machine **de bout en bout** et reste stable pendant tout le trajet.
:::

:::erreur
**Placer le switch en couche 3 ou le routeur en couche 2.** Le switch commute des trames avec les adresses MAC → couche 2. Le routeur route des paquets avec les adresses IP → couche 3. (Les « switches L3 » existent, mais ce sont précisément des équipements qui font les deux.)
:::

:::erreur
**Réciter les couches sans savoir les utiliser.** L'examen classique demande la liste des couches ; le métier demande de savoir dire « ce symptôme est probablement un problème de couche N ». Entraîne-toi à classer chaque incident que tu rencontres.
:::

## Résumé

:::resume
- Le modèle OSI découpe la communication réseau en **7 couches**, chacune avec une responsabilité unique.
- De bas en haut : **Physique** (bits), **Liaison** (trames, MAC, switch), **Réseau** (paquets, IP, routeur), **Transport** (segments, TCP/UDP, ports), **Session**, **Présentation**, **Application** (HTTP, DNS…).
- L'**encapsulation** : chaque couche ajoute son en-tête en descendant ; la désencapsulation retire chaque en-tête en remontant.
- MAC = identité **locale** (couche 2), IP = identité **de bout en bout** (couche 3), port = identité de **l'application** (couche 4).
- En dépannage, on teste **de bas en haut** : câble → lien local → IP → DNS → application.
:::

## Validation

Tu es prêt pour la suite si tu peux, sans regarder la leçon : réciter les 7 couches avec leur PDU, expliquer l'encapsulation à un débutant, et dire sur quelle couche opèrent un hub, un switch, un routeur et un pare-feu applicatif.

Passe maintenant au **quiz** pour vérifier, puis au **laboratoire Wireshark** pour voir l'encapsulation de tes propres yeux — c'est là que tout devient concret.
