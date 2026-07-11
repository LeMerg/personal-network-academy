---
id: win.srv.ad
title: Active Directory — l'annuaire d'entreprise
order: 2
xp: 80
estimatedMinutes: 45
summary: Forêt, domaine, OU, contrôleurs de domaine, Kerberos et la dépendance vitale au DNS — le cœur de l'informatique d'entreprise.
skills:
  - id: win.ad
    weight: 1
  - id: net.dns
    weight: 0.25
prerequisites: [win.srv.fondations]
---

## Introduction

Imagine Delacroix Assurances sans annuaire : 200 employés, 200 postes, et sur **chaque** poste des comptes locaux à créer, des mots de passe à réinitialiser un par un, des accès à configurer machine par machine. Une embauche = une tournée des bureaux. Un départ = l'espoir de n'avoir rien oublié. Ingérable — et dangereux.

**Active Directory** (AD) résout tout cela avec une idée simple : **une seule base centrale** qui connaît tous les utilisateurs, toutes les machines, tous les groupes — et qui décide qui peut faire quoi. Tu t'authentifies une fois, l'annuaire te reconnaît partout. C'est le système nerveux de presque toutes les entreprises sous Windows, et la compétence la plus demandée de l'administration système. Et tu vas voir que sous le capot, AD repose massivement sur… ton vieil ami le DNS.

:::objectifs
- Expliquer ce qu'apporte un annuaire centralisé face aux comptes locaux.
- Décrire la structure logique : **forêt, domaine, unités d'organisation (OU)** — et ce qui les distingue.
- Expliquer le rôle du **contrôleur de domaine** et de la réplication multi-maîtres.
- Comprendre pourquoi **AD ne vit pas sans DNS** (enregistrements SRV).
- Utiliser les **groupes** correctement : types, portées, et la stratégie AGDLP.
:::

## Théorie

### La structure logique : forêt, domaine, OU

```mermaid
flowchart TD
    F["Forêt — la frontière de sécurité<br/>(ex. ad.delacroix.fr)"] --> D["Domaine — l'unité d'administration<br/>base de comptes + authentification"]
    D --> O1["OU Utilisateurs<br/>(rangement + cibles de GPO)"]
    D --> O2["OU Postes"]
    D --> O3["OU Serveurs"]
```

- Le **domaine** est l'unité de base : une base de comptes commune, une authentification commune, un nom DNS (ex. `ad.delacroix.fr`). C'est dans un domaine qu'on crée utilisateurs, machines et groupes.
- La **forêt** est l'ensemble d'un ou plusieurs domaines qui se font mutuellement confiance. C'est **la vraie frontière de sécurité** d'AD : le domaine n'est qu'une frontière *administrative*. Une PME = une forêt, un domaine — le cas que tu monteras au lab.
- Les **unités d'organisation (OU)** sont les dossiers internes du domaine : on y range les objets par service, par site, par type. Leur rôle dépasse le rangement : les OU sont **les cibles des GPO** (leçon suivante) et des délégations (« l'équipe support peut réinitialiser les mots de passe de cette OU »).

:::attention
Le nommage du domaine engage des années. La pratique moderne : un **sous-domaine d'un domaine public que l'entreprise possède** — `ad.delacroix.fr` si l'on possède `delacroix.fr`. Le vieux réflexe `.local`, longtemps enseigné, est aujourd'hui déconseillé (conflits mDNS, impossibilité d'obtenir des certificats publics).
:::

### Le contrôleur de domaine

Un **contrôleur de domaine** (DC) est un serveur Windows qui héberge une copie de la base d'annuaire (le fichier `NTDS.dit`) et rend les services d'authentification. Quand tu ouvres une session sur un poste du domaine, c'est un DC qui vérifie ton identité et te délivre tes droits.

Deux points capitaux :

- **Il en faut au moins deux.** La réplication d'AD est **multi-maîtres** : chaque DC détient une copie complète et inscriptible, et les modifications se répliquent entre eux. Deux DC = l'annuaire survit à la panne d'un serveur. Un seul DC en production = toute l'entreprise s'arrête avec lui.
- **Le DC est le serveur le plus sensible du SI.** Qui compromet un DC possède tous les comptes de l'entreprise. Sa protection physique, réseau (ton VLAN management !) et logicielle est prioritaire sur tout le reste.

### Kerberos : l'authentification par tickets

Dans un domaine, le protocole d'authentification s'appelle **Kerberos**. L'idée, sans plonger dans la cryptographie : à l'ouverture de session, le DC (qui joue le rôle de **KDC**, *Key Distribution Center*) te délivre un **ticket** principal, le **TGT** — obtenu en prouvant que tu connais ton mot de passe, sans que celui-ci ne circule jamais en clair. Ensuite, pour chaque service (un partage de fichiers, une imprimante), tu présentes ce TGT et reçois un **ticket de service** dédié.

Deux avantages majeurs : le mot de passe ne transite pas sur le réseau, et l'authentification unique (**SSO**) devient possible — une session, tous les accès.

:::info
Détail qui explique des pannes bien réelles : les tickets sont **horodatés**, et Kerberos tolère **5 minutes d'écart d'horloge** maximum. Une machine à l'heure fausse ne peut plus s'authentifier du tout. Souviens-toi du prérequis « heure juste » de la leçon précédente — le voilà justifié.
:::

## Explication détaillée

### AD ne vit pas sans DNS

Question d'entretien classique : « comment un poste trouve-t-il son contrôleur de domaine ? » Réponse : **par le DNS**. À l'installation du premier DC, AD publie dans la zone DNS des **enregistrements SRV** — des enregistrements de *service* qui annoncent « le service LDAP du domaine ad.delacroix.fr se trouve sur srv-dc01, port 389 ». Tu les verras dans la zone, sous des noms comme `_ldap._tcp.dc._msdcs.ad.delacroix.fr`.

Conséquences très concrètes, à graver :

- Les postes membres du domaine doivent pointer vers le **DNS interne** (le DC), **jamais** vers 8.8.8.8. Sans les SRV, ils ne trouvent aucun contrôleur : pas d'ouverture de session, pas d'application des GPO.
- Le DNS interne, lui, **transfère** vers un DNS public ce qu'il ne connaît pas (les noms d'Internet). C'est le *forwarder* de ton module DNS.
- « AD est en panne » est, dans l'immense majorité des cas, **un problème de DNS**. Ton arbre de décision du module diagnostic s'applique tel quel.

C'est pourquoi le rôle DNS s'installe automatiquement avec AD DS : ils sont indissociables.

### Les groupes : types et portées

Un **groupe** rassemble des comptes pour leur donner des droits collectivement. Deux dimensions à croiser :

| Dimension | Valeurs | Usage |
|---|---|---|
| **Type** | Sécurité / Distribution | Sécurité = attribue des droits. Distribution = liste de diffusion mail uniquement. |
| **Portée** | Globale / Locale de domaine / Universelle | Globale = regroupe des comptes. Locale de domaine = donne accès à une ressource. Universelle = multi-domaines. |

### AGDLP : la stratégie qui structure tout

L'acronyme le plus rentable de l'administration Windows :

> **A**ccounts → **G**lobal group → **D**omain **L**ocal group → **P**ermissions

En français : les **comptes** entrent dans un groupe **global** métier (`GG_Comptabilite`) ; ce groupe global entre dans un groupe **local de domaine** dédié à une ressource et à un niveau d'accès (`DL_Partage_Compta_Modification`) ; et c'est à ce dernier qu'on attribue les **permissions** sur le dossier.

Pourquoi cette gymnastique apparente ? Parce qu'ensuite tout devient trivial : embaucher un comptable = l'ajouter à **un** groupe ; changer les droits du partage = modifier **un** groupe. Les permissions ne sont **jamais** attribuées à un utilisateur en direct.

:::attention
Une **OU n'est pas un groupe**. L'OU range les objets et cible les GPO ; le groupe donne des droits. On n'attribue jamais de permissions à une OU. Confondre les deux est l'erreur conceptuelle n°1 des débutants — et un piège de certification garanti.
:::

## Exemples réels

### Le départ du vendredi soir

Un employé quitte l'entreprise. Sans AD : faire le tour de chaque application, chaque poste, chaque partage — et oublier trois accès. Avec AD : on **désactive** le compte (on ne le supprime pas tout de suite, les données et les traces lui sont rattachées), on le sort de ses groupes, et tout se ferme d'un coup : session Windows, partages, messagerie, applications intégrées. Le contrôle des accès devient une action unique et tracée. C'est la valeur d'un annuaire, résumée en un geste.

### « AD est en panne » — non, c'est le DNS

Lundi matin, personne ne se connecte : « le domaine ne répond plus ». Vérification : le DC répond au ping, ses services tournent. En creusant : les postes ont reçu par DHCP un serveur DNS **public** au lieu du DNS interne — une étendue modifiée le vendredi. Sans DNS interne, pas d'enregistrements SRV, donc aucun poste ne *trouve* le contrôleur, alors qu'il est en pleine forme. Correction de l'option DNS dans l'étendue, `ipconfig /renew`, tout revient. Ton module DHCP/DNS vient de sauver la journée.

## Erreurs fréquentes

:::erreur
**Confondre OU et groupe.** L'OU sert à ranger et à cibler des GPO ; le groupe sert à donner des droits. Aucune permission ne s'attribue à une OU.
:::

:::erreur
**Donner des permissions directement à un utilisateur.** Ça fonctionne… jusqu'au premier mouvement de personnel. Applique **AGDLP** : compte → groupe global → groupe local de domaine → permissions. La rigueur ici t'épargne des années de dette technique.
:::

:::erreur
**Pointer les clients du domaine vers un DNS public.** Sans le DNS interne, les enregistrements SRV sont introuvables : plus de localisation du DC, plus d'authentification, plus de GPO. Les membres du domaine pointent vers le DNS interne, qui transfère vers l'extérieur ce qu'il ne connaît pas.
:::

:::erreur
**Se contenter d'un seul contrôleur de domaine.** Il tombe, l'entreprise s'arrête net. Deux DC minimum, et des sauvegardes **testées** — la restauration d'un AD s'apprend avant d'en avoir besoin, jamais pendant.
:::

## Résumé

:::resume
- **Domaine** = unité d'administration et d'authentification ; **forêt** = frontière de sécurité ; **OU** = rangement + cible des GPO et des délégations (≠ groupe).
- Le **contrôleur de domaine** héberge la base (NTDS.dit) et authentifie ; réplication **multi-maîtres**, **deux DC minimum**.
- **Kerberos** : le DC délivre un TGT, puis des tickets de service — le mot de passe ne circule jamais, et l'horloge doit être juste (**±5 min**).
- **AD dépend du DNS** : les clients trouvent leur DC via les enregistrements **SRV**. DNS interne obligatoire sur les membres du domaine.
- **AGDLP** : compte → groupe **G**lobal → groupe **D**omain **L**ocal → **P**ermissions. Jamais de droits en direct sur un utilisateur.
:::

## Validation

Tu es prêt pour les GPO si tu peux : distinguer OU et groupe sans hésiter, dérouler AGDLP sur un cas concret (« donner l'accès en modification au partage compta »), expliquer pourquoi un poste avec un DNS public ne rejoint pas le domaine, et raconter Kerberos en trois phrases. Ensuite : les stratégies de groupe, l'outil qui gouverne des milliers de postes depuis une console.
