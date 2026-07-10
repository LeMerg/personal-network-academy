---
id: sec.fw.politique
title: Concevoir une politique de filtrage
order: 3
xp: 60
estimatedMinutes: 30
summary: La méthode — matrice de flux, moindre privilège, ordre des règles, journalisation. Des règles sans méthode, c'est une passoire organisée.
skills:
  - id: sec.firewall
    weight: 0.75
  - id: sec.hardening
    weight: 0.25
prerequisites: [sec.fw.parefeu]
---

## Introduction

Tu sais écrire une ACL et tu comprends un pare-feu stateful. Il reste le plus dur — et le plus précieux : savoir **quoi** écrire. Dans la vraie vie, les pare-feu ne meurent pas d'un manque de fonctionnalités : ils meurent de 400 règles accumulées en dix ans, sans justification, sans ordre, que plus personne n'ose toucher.

Cette leçon est une leçon de **méthode**. Elle tient en une phrase : *on n'écrit pas des règles, on implémente une politique*. La politique se conçoit sur le papier — la matrice de flux — puis se traduit en règles. C'est exactement ce que tu feras dans le lab final, sur ta propre maquette du bâtiment 2.

:::objectifs
- Appliquer le principe du **moindre privilège** au filtrage réseau.
- Construire une **matrice de flux** : qui parle à qui, sur quel service, et pourquoi.
- Ordonner les règles correctement : du spécifique au général, deny final journalisé.
- Éviter la pourriture des politiques : justification, revue périodique, gestion des changements.
:::

## Théorie

### Le moindre privilège

Le principe fondateur de toute la sécurité : chaque acteur n'obtient que les accès **strictement nécessaires** à sa fonction — rien de plus. Appliqué au réseau : les invités n'ont besoin que d'Internet → ils n'ont *que* Internet. Les caméras n'ont besoin que d'envoyer leur flux au serveur d'enregistrement → c'est leur *seul* flux autorisé. Toute autorisation au-delà du besoin est une surface d'attaque offerte gratuitement.

Le test à appliquer à chaque règle : « quel besoin métier justifie ce flux ? ». Pas de réponse = pas de règle.

### La matrice de flux : la politique avant les règles

Avant de toucher au moindre équipement, on remplit un tableau. Voici celle du bâtiment 2 — remarque qu'elle se lit comme un cahier des charges :

| # | Source | Destination | Service | Action | Justification |
|---|---|---|---|---|---|
| 1 | Utilisateurs (VLAN 20) | Internet | HTTPS, HTTP, DNS | Allow | Navigation métier |
| 2 | Utilisateurs | Caméras (VLAN 22) | — | **Deny + log** | Aucun besoin |
| 3 | Invités (VLAN 23) | Internet | HTTPS, HTTP, DNS | Allow | Wi-Fi visiteurs |
| 4 | Invités | Tout l'interne (10.20.0.0/22) | — | **Deny + log** | Isolation totale |
| 5 | Caméras | Serveur NVR (management) | Flux vidéo | Allow | Enregistrement |
| 6 | Caméras | Tout le reste (Internet inclus) | — | **Deny + log** | Une caméra n'a rien à dire à Internet |
| 7 | Management (admins) | Tout l'interne | Admin (SSH, HTTPS…) | Allow | Exploitation |
| 8 | Tout | Management | — | **Deny + log** | Personne ne touche à l'infra |

Trois observations de pro : chaque ligne a une **justification** (colonne non négociable) ; les populations « objets » (caméras) sont traitées comme suspectes par défaut — une caméra compromise qui sort vers Internet, c'est un botnet ; et le management est en forteresse : tout y est refusé sauf les admins.

### L'ordre des règles : du spécifique au général

Premier match gagnant, toujours. La politique s'ordonne donc :

1. **Exceptions et blocages ciblés** d'abord (le poste isolé d'urgence, le flux particulier).
2. **Autorisations métier** ensuite, du plus précis au plus large.
3. **Deny final explicite + journalisation** : le deny implicite existe, mais un `deny ip any any log` écrit noir sur blanc transforme la fin de liste en système d'alarme — chaque paquet jeté laisse une trace exploitable.

## Explication détaillée

### De la matrice aux règles

Chaque ligne de la matrice devient une ou plusieurs règles concrètes. La ligne 4 (invités isolés) en version ACL Cisco, telle que tu l'écriras dans le lab :

```
ip access-list extended ACL-INVITES-IN
 remark Ligne 3-4 de la matrice : invites = Internet uniquement
 deny   ip 10.20.1.192 0.0.0.63 10.20.0.0 0.0.3.255 log
 permit ip any any
```

Sur un pare-feu graphique (pfSense, FortiGate…), la même ligne devient une règle nommée avec les mêmes cinq champs. **L'outil change, la matrice reste** : c'est elle, le document de référence — l'équipement n'en est que la traduction.

### La journalisation : filtrer, c'est aussi voir

Un deny silencieux protège ; un deny **journalisé** protège *et* renseigne. Les logs de filtrage révèlent : les scans (un poste qui frappe à 50 portes), les infections (des sorties vers des ports exotiques), les erreurs de configuration (une application légitime bloquée — les matches du deny te le disent avant même le ticket de l'utilisateur). Règle simple : **tous les deny inter-zones se journalisent**. Le volume se gère ; l'aveuglement, non.

### Lutter contre la pourriture des règles

Une politique de filtrage vieillit mal toute seule. Les trois hygiènes qui la maintiennent en vie :

- **Justification obligatoire** : chaque règle porte sa raison d'être (commentaire, ticket, propriétaire). Une règle qu'on ne sait pas justifier est une règle qu'on peut supprimer.
- **Revue périodique** : une à deux fois par an, relire la politique règle par règle. Les compteurs de matches aident : une règle allow à 0 match depuis un an mérite un interrogatoire.
- **Le « temporaire » a une date de fin** : toute ouverture exceptionnelle (test, prestataire, migration) est créée **avec sa date d'expiration**. Les règles temporaires éternelles sont l'archéologie de tous les pare-feu mal tenus.

## Exemples réels

### L'audit qui pique

Audit de sécurité dans une PME : 340 règles sur le pare-feu, dont 60 sans aucune justification, 12 `any-any-allow` « temporaires » datant de migrations passées, et une règle ouvrant le RDP du serveur de paie… à l'ancienne adresse d'un prestataire, réattribuée depuis à un inconnu sur Internet. Aucune de ces règles n'était malveillante à sa création — elles étaient juste devenues orphelines. La matrice de flux et la revue annuelle existent précisément pour que ce scénario soit impossible.

### La caméra bavarde

Post-incident réel devenu classique : des caméras IP low-cost qui « téléphonent » vers des serveurs à l'étranger — comportement d'usine, pas une attaque. Dans un réseau appliquant la ligne 6 de ta matrice (caméras → deny tout sauf NVR, journalisé), ce trafic est bloqué **et visible** dès le premier jour dans les logs. Dans un réseau « segmenté mais pas filtré »… il sort tranquillement, avec les images. Le moindre privilège appliqué aux objets connectés n'est pas de la théorie.

## Erreurs fréquentes

:::erreur
**Écrire les règles directement dans l'équipement, sans matrice.** On obtient une accumulation, pas une politique : personne ne sait plus ce qui est voulu, donc personne n'ose nettoyer. La matrice d'abord, la config ensuite — et la matrice reste le document maître.
:::

:::erreur
**Le `any any allow` « en attendant de voir »** placé en fin (ou pire, en début) de politique pour éviter les tickets. Il annule tout ce qui précède ou tout ce qui suit. Si une application casse, la bonne réponse est d'identifier son flux et de l'autoriser précisément — pas d'ouvrir l'autoroute.
:::

:::erreur
**Ne pas journaliser les deny.** Un pare-feu muet est un pare-feu qui protège sans prévenir : tu rates les scans, les infections, et tu diagnostiques à l'aveugle les applications bloquées. Les logs de deny sont la moitié de la valeur du filtrage.
:::

:::erreur
**Oublier que les objets (caméras, imprimantes, IoT) sont des sources.** On filtre volontiers *vers* eux, rarement *depuis* eux. Or ce sont les équipements les moins durcis du réseau : leur politique de sortie doit être la plus stricte de toutes.
:::

## Résumé

:::resume
- **Moindre privilège** : chaque flux autorisé répond à un besoin métier justifiable — sinon, deny.
- La **matrice de flux** (source, destination, service, action, justification) se conçoit avant toute configuration et reste le document de référence.
- Ordre : exceptions ciblées → autorisations du spécifique au général → **deny final journalisé**.
- **Journaliser les deny** inter-zones : le filtrage est aussi un système de détection.
- Hygiène anti-pourriture : justification obligatoire, revue périodique (compteurs à l'appui), et le temporaire expire.
:::

## Validation

Dernier contrôle avant le lab final : reconstruis de mémoire la matrice de flux du bâtiment 2 (8 lignes), puis traduis la ligne des invités en ACL sans regarder la leçon. Si les wildcards sortent tout seuls, tu es prêt à verrouiller ta maquette — et à faire échouer, enfin, ce ping invité → caméra.
