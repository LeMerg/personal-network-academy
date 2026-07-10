---
id: sec.fw.parefeu
title: Le pare-feu — du stateless au stateful
order: 2
xp: 70
estimatedMinutes: 35
summary: Pourquoi les ACL ne suffisent pas — suivi de connexions, zones, DMZ et pare-feu nouvelle génération.
skills:
  - id: sec.firewall
    weight: 1
prerequisites: [sec.fw.acl]
---

## Introduction

Tu sais maintenant écrire des ACL. Pousse le raisonnement un cran plus loin : tu autorises les utilisateurs à sortir vers le web (`permit tcp … any eq 443`)… mais les **réponses** du serveur web, elles, arrivent en sens inverse, depuis le port 443 vers un port aléatoire de ton poste. Il faudrait donc aussi ouvrir le retour ? Et l'ouvrir pour tout le monde, tout le temps ?

C'est la limite fondamentale du filtrage **sans état** (*stateless*) : chaque paquet est jugé seul, sans mémoire. Le **pare-feu à états** (*stateful*) résout ce problème avec une idée simple et puissante : se souvenir des connexions. Cette leçon t'emmène des ACL vers les vrais pare-feu — l'équipement central de toute architecture de sécurité.

:::objectifs
- Expliquer la différence stateless / stateful et pourquoi elle change tout.
- Décrire l'architecture en zones : inside, outside, DMZ.
- Structurer une règle de pare-feu : source, destination, service, action, journalisation.
- Expliquer ce qu'apporte un pare-feu nouvelle génération (NGFW).
- Situer le NAT et démonter le mythe « NAT = sécurité ».
:::

## Théorie

### Stateless vs stateful : la mémoire des connexions

Un filtre **stateless** (nos ACL classiques) évalue chaque paquet isolément : il faut prévoir des règles pour l'aller **et** pour le retour, avec les incohérences que ça implique.

Un pare-feu **stateful** maintient une **table de connexions** : quand un poste interne ouvre une session TCP vers un serveur web (SYN sorti, autorisé par la politique), le pare-feu **enregistre** la connexion (IP source/destination, ports, état TCP). Les paquets de retour qui correspondent à une connexion connue passent **automatiquement** — aucune règle « retour » à écrire. Un paquet qui prétend être une réponse sans connexion associée ? Jeté.

| | Stateless (ACL) | Stateful (pare-feu) |
|---|---|---|
| Mémoire | Aucune — chaque paquet jugé seul | Table de connexions |
| Trafic retour | À autoriser explicitement | Automatique si la connexion existe |
| Résistance au spoofing de réponses | Faible | Forte |
| Usage type | Routeurs, filtrage d'appoint, cloud (NACL) | Frontière du réseau, cœur de la politique |

### L'architecture en zones

Un pare-feu ne raisonne pas interface par interface mais en **zones de confiance** :

- **Inside** : ton réseau interne — confiance élevée.
- **Outside** : Internet — confiance nulle.
- **DMZ** (*zone démilitarisée*) : les serveurs que le monde extérieur doit joindre (site web, messagerie, VPN). Exposés, donc **sacrifiables** : s'ils tombent, l'interne reste protégé.

```mermaid
flowchart LR
    O["Outside — Internet<br/>confiance nulle"] -->|"443 uniquement"| D["DMZ<br/>serveur web, VPN"]
    I["Inside — LAN<br/>utilisateurs, serveurs internes"] -->|"web, mail, DNS"| O
    I -->|"flux définis"| D
    D -.->|"rien, ou presque"| I
```

Les principes de circulation entre zones, à connaître par cœur :

1. **Inside → Outside** : autorisé selon la politique (web, mail…), avec suivi d'état.
2. **Outside → DMZ** : uniquement les services publiés, sur leurs ports exacts.
3. **Outside → Inside** : **jamais** en direct. Rien. C'est le principe fondateur.
4. **DMZ → Inside** : quasi rien — un serveur web compromis ne doit pas devenir une passerelle vers l'interne.

### La politique par défaut : tout est interdit

Un pare-feu digne de ce nom applique le **deny all par défaut** : on n'écrit que ce qu'on **autorise**, tout le reste est jeté (et journalisé). C'est le deny implicite des ACL, érigé en philosophie. L'inverse — tout ouvrir puis bloquer au cas par cas — s'appelle une passoire administrée.

## Explication détaillée

### L'anatomie d'une règle

Quel que soit le fabricant (Fortinet, Palo Alto, pfSense, Stormshield…), une règle de pare-feu dit toujours la même chose :

| Champ | Exemple | Question à laquelle il répond |
|---|---|---|
| Source | Zone LAN, 10.20.0.0/24 | Qui initie ? |
| Destination | Zone DMZ, srv-web | Vers qui ? |
| Service | TCP/443 (HTTPS) | Pour quoi faire ? |
| Action | Allow / Deny | Verdict ? |
| Log | Oui | Trace ? |

Deux réflexes professionnels : nommer chaque règle avec sa **justification** (« Utilisateurs → intranet HTTPS — ticket #1234 »), et **journaliser les deny** — c'est dans ces logs qu'on voit les scans, les malwares qui tentent de sortir, et les erreurs de configuration.

### Le pare-feu nouvelle génération (NGFW)

Le stateful classique raisonne en adresses et en ports. Problème moderne : *tout* passe sur le port 443. Autoriser « TCP/443 », c'est autoriser à la fois l'intranet, YouTube, et le tunnel d'exfiltration d'un malware. Le **NGFW** monte donc en couche :

- **Inspection applicative** : reconnaître l'application dans le flux (Teams ≠ BitTorrent, même port).
- **Filtrage d'URL et catégories** : autoriser le web, bloquer les catégories dangereuses.
- **IPS intégré** : détecter et bloquer les signatures d'attaques dans le trafic autorisé.
- **Inspection TLS** : déchiffrer (avec les précautions légales qui s'imposent) pour inspecter le contenu.
- **Identité** : des règles par utilisateur/groupe (« le groupe RH peut… »), plus seulement par adresse IP.

Tu retrouveras ces briques au module IDS/IPS — retiens pour l'instant l'idée : **le port ne dit plus ce que fait le trafic ; le NGFW va vérifier.**

### Le NAT et le mythe de la sécurité

Le NAT (vu au module IPv4) empêche *accidentellement* les connexions entrantes : une adresse privée n'est pas joignable depuis Internet sans traduction. Beaucoup en concluent « le NAT me protège ». C'est un effet de bord, pas une protection : le NAT n'inspecte rien, ne journalise rien, n'empêche aucune connexion **sortante** (celles qu'initient les malwares), et tombe dès qu'une redirection de port existe. La sécurité vient de la **politique de filtrage** ; le NAT ne fait que traduire des adresses. Les deux vivent d'ailleurs sur le même équipement, ce qui entretient la confusion.

## Exemples réels

### Publier un site web sans s'exposer

La direction veut un site vitrine hébergé en interne. L'architecture correcte : le serveur en **DMZ**, une règle Outside → DMZ limitée à TCP/443 vers cette seule machine, aucun flux DMZ → Inside (sauf, par exemple, la sauvegarde initiée *depuis* l'interne). Si le site se fait compromettre — ça arrive —, l'attaquant est enfermé dans la DMZ : il ne voit ni l'AD, ni les partages, ni les postes. Comparaison avec l'architecture naïve (serveur dans le LAN + redirection de port) : la même compromission donnerait un pied *à l'intérieur*.

### Le malware trahi par les logs de deny

Un lundi matin, les logs du pare-feu montrent un poste qui tente 4 000 connexions sortantes vers le port 445 d'adresses Internet aléatoires — toutes bloquées par la politique (SMB sortant : deny). Le poste était infecté par un ver qui cherchait à se propager. Sans **journalisation des deny**, personne n'aurait rien vu : c'est la règle qui bloque *et* qui prévient. Le filtrage sortant n'est pas une paranoïa, c'est un système d'alarme.

## Erreurs fréquentes

:::erreur
**Croire que le NAT protège.** Le NAT traduit, il ne filtre pas. Il n'arrête aucune connexion sortante (celles des malwares), n'inspecte rien et ne journalise rien. La protection vient de la politique de filtrage stateful — qui tourne, elle, sur le pare-feu.
:::

:::erreur
**Ne filtrer que le trafic entrant.** Le trafic **sortant** est celui des malwares qui téléphonent maison, des données qui s'exfiltrent, des utilisateurs qui contournent. Une politique sérieuse définit aussi ce qui a le droit de sortir — et journalise le reste.
:::

:::erreur
**Placer un serveur exposé dans le LAN « pour simplifier ».** Une redirection de port vers une machine du réseau interne transforme chaque vulnérabilité de ce serveur en porte d'entrée directe. Les services exposés vivent en DMZ, zone conçue pour être compromise sans conséquence sur l'interne.
:::

:::erreur
**Confondre pare-feu et ACL de routeur.** L'ACL est un outil (stateless, unitaire) ; le pare-feu est une architecture : états, zones, journalisation, politique par défaut. Les ACL complètent le pare-feu (filtrage au plus près des VLAN), elles ne le remplacent pas.
:::

## Résumé

:::resume
- **Stateful** = table de connexions : le retour d'une connexion autorisée passe automatiquement, le reste est jeté — la grande limite du stateless est levée.
- Architecture en **zones** : inside (confiance), outside (zéro confiance), **DMZ** pour les services exposés ; Outside → Inside en direct : jamais.
- **Deny all par défaut** : on n'écrit que ce qu'on autorise ; on **journalise les deny**.
- Une règle = source, destination, service, action, log — nommée et justifiée.
- **NGFW** : applicatif, URL, IPS, identité — parce que le port 443 ne dit plus rien. Et le **NAT n'est pas une mesure de sécurité**.
:::

## Validation

Tu tiens cette leçon si tu peux : expliquer la table de connexions à un débutant en 30 secondes, dessiner les 4 flux inter-zones et leurs verdicts de tête, et démonter poliment un « on est protégés, on a du NAT » en trois arguments. Ensuite, direction la méthode : comment écrire une politique complète sans rien oublier.
