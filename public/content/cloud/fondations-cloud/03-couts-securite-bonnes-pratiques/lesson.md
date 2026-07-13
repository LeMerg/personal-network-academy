---
id: cloud.f.couts
title: Coûts, sécurité et bonnes pratiques
order: 3
xp: 70
estimatedMinutes: 40
summary: Le sujet qui sauve les débutants — free tier, alertes de budget, régions, et les réflexes de sécurité et de coût avant de déployer quoi que ce soit.
skills:
  - id: cloud.azure
    weight: 0.4
  - id: cloud.aws
    weight: 0.4
  - id: sec.hardening
    weight: 0.2
prerequisites: [cloud.f.briques]
---

## Introduction

Avant de déployer quoi que ce soit dans le cloud, il faut apprendre à ne pas se faire mal — et dans le cloud, on peut se faire mal de deux façons : **la facture** et **la sécurité**. Cette leçon est la plus pratique du module, et probablement celle qui te servira le plus tôt. Car le cloud a un piège que le matériel physique n'a pas : une ressource oubliée, une mauvaise case, et la facture grimpe **pendant que tu dors**.

Les forums sont pleins d'histoires de débutants qui ont laissé tourner une grosse VM tout un mois, ou dont la clé d'accès a fuité et servi à miner de la cryptomonnaie — avec des factures de centaines, parfois de milliers d'euros. Ces catastrophes sont **entièrement évitables** avec quelques réflexes. Tu vas les acquérir ici, avant le lab, pour déployer en toute sérénité.

:::objectifs
- Profiter du **free tier** (offre gratuite) sans mauvaise surprise.
- Mettre en place des **alertes de budget** et surveiller ses coûts.
- Comprendre l'impact des **régions** (latence, prix, souveraineté).
- Appliquer les réflexes de **sécurité cloud** : MFA, moindre privilège, clés.
- Adopter la discipline qui sauve : **éteindre et détruire** ce qu'on n'utilise pas.
:::

## Théorie

### Le free tier : apprendre gratuitement (avec vigilance)

Les grands fournisseurs offrent un **niveau gratuit** pour apprendre :

- **AWS Free Tier** : 12 mois avec certaines ressources gratuites (une petite VM t2.micro/t3.micro pendant un certain nombre d'heures par mois, du stockage limité…) + des services « toujours gratuits » dans des limites.
- **Azure** : un crédit offert au départ (montant et durée variables) + des services gratuits limités.
- **Google Cloud** : un crédit de démarrage + un niveau « always free ».

Le free tier permet de faire tout le lab de ce module **sans payer** — à condition de rester dans les limites (la bonne **taille** de VM, dans la bonne région) et de **détruire** les ressources après usage. Attention : « free tier » ne veut pas dire « impossible de payer » — dépasser les quotas, choisir une VM plus grosse, ou oublier une ressource déclenche la facturation. La gratuité est **conditionnelle**, jamais automatique.

:::attention
Créer un compte cloud demande une **carte bancaire**, même pour le free tier (pour la vérification d'identité et la facturation en cas de dépassement). C'est normal. Mais cela signifie qu'une erreur SE FACTURE réellement : d'où l'importance absolue des alertes de budget ci-dessous, à configurer AVANT de créer la moindre ressource.
:::

### Les alertes de budget : ton filet de sécurité

Le tout premier réflexe, avant même de déployer : **configurer une alerte de budget**. Chaque fournisseur propose de définir un seuil (par exemple 5 €) et de recevoir un e-mail dès qu'on l'approche ou le dépasse.

- AWS : *Billing → Budgets* (et *Cost Explorer* pour visualiser).
- Azure : *Cost Management → Budgets*.

Une alerte à quelques euros transforme une catastrophe silencieuse en simple notification : tu reçois un mail « tu as dépensé 3 € », tu vas voir ce qui tourne, tu éteins. Sans alerte, tu découvres la facture à la fin du mois — trop tard. **On ne déploie jamais dans le cloud sans budget configuré.** C'est la ceinture de sécurité : on l'attache avant de démarrer.

### Les régions : où vivent tes données

Le cloud est mondial, réparti en **régions** (zones géographiques : Europe de l'Ouest, US East, etc.), elles-mêmes divisées en **zones de disponibilité** (des datacenters distincts, pour la résilience — l'esprit de la redondance OSPF). Le choix de région n'est pas neutre :

- **Latence** : plus la région est proche de tes utilisateurs, plus c'est rapide. Un serveur en Europe pour des utilisateurs européens.
- **Prix** : les tarifs varient d'une région à l'autre (parfois notablement).
- **Souveraineté / conformité** : où sont stockées les données a des implications légales (le RGPD en Europe impose souvent des données dans l'UE). Une donnée personnelle de client français a de bonnes raisons de rester en région européenne.

Réflexe : choisir une région **proche** (pour la latence et la conformité) et **cohérente** (garder ses ressources liées dans la même région — sinon on paie le trafic entre régions et on ajoute de la latence).

## Explication détaillée

### Les réflexes de sécurité cloud

Le modèle de responsabilité partagée (leçon 1) dit que la sécurité « dans » le cloud est à toi. Les réflexes fondamentaux, qui prolongent tout ce que tu as appris :

- **MFA sur le compte principal** (root/administrateur) : l'authentification multifacteur est non négociable sur le compte tout-puissant. C'est la première chose à activer après la création du compte.
- **Ne pas travailler en root** : on crée des utilisateurs/rôles à privilèges limités pour le quotidien — ton « jamais de root permanent » de Linux et ton AGDLP, au cloud.
- **Moindre privilège** dans IAM : chaque rôle n'obtient que ce dont il a besoin. Un rôle « lecture des sauvegardes » ne peut pas supprimer de VM.
- **Protéger les clés d'accès** : les clés d'API (qui permettent de piloter le cloud par script) sont des secrets absolus. Une clé publiée par erreur sur GitHub est trouvée et exploitée en **minutes** (des robots scannent en permanence) — souvent pour miner de la crypto à tes frais. Les clés ne vivent jamais dans le code (ton réflexe PowerShell/Bash), et on les révoque au moindre doute.
- **Chiffrement et sauvegardes** : activer le chiffrement (souvent par défaut) et ne pas oublier que, même dans le cloud, une sauvegarde reste ta responsabilité.

### La discipline anti-facture : éteindre et détruire

La règle d'or du débutant cloud, celle qui évite 100 % des factures surprises : **on ne laisse jamais tourner ce qu'on n'utilise pas.**

- **Éteindre** une VM arrête la facturation du calcul (mais pas toujours celle du disque attaché, qui continue) — pour une pause.
- **Détruire** (supprimer) les ressources d'un lab ou d'un test une fois terminé : VM, disques, IP publiques réservées, tout. Le nettoyage complet est le seul moyen de garantir zéro facture.
- Attention aux **coûts cachés** : une IP publique réservée mais non utilisée se facture, un disque orphelin (dont la VM a été supprimée) continue de coûter, du trafic sortant important s'additionne. Après un lab, on vérifie qu'il ne reste **rien**.

C'est exactement la discipline de ton `docker rm` (le conteneur jetable) et de ton lab de sauvegarde (purger les vieilles archives) : dans le cloud, ce qui traîne coûte de l'argent. Le réflexe « je crée, j'utilise, je détruis » est le socle d'une pratique cloud saine — et il est au cœur de la validation du lab.

## Exemples réels

### La VM oubliée d'un week-end

Un étudiant crée une VM cloud un vendredi pour tester, choisit une taille confortable « pour que ça aille vite », et oublie de l'éteindre en partant. Lundi, la VM a tourné 72 heures non-stop. Sans alerte de budget, il ne l'apprend qu'à la facture. Avec une alerte à 5 €, il aurait reçu un mail dès le samedi matin. Deux réflexes — taille minimale (free tier) + alerte de budget — auraient rendu l'incident impossible. C'est précisément pour éviter cette histoire que cette leçon précède le lab.

### La clé d'accès sur GitHub

Un développeur pousse par mégarde son code sur un dépôt GitHub public… avec ses clés d'accès AWS dedans. En moins d'une heure, des robots les détectent et lancent des dizaines de grosses VM pour miner de la cryptomonnaie. Facture : plusieurs milliers d'euros en une nuit. La leçon est double : les clés ne vont **jamais** dans le code (ton réflexe des modules d'automatisation), et l'alerte de budget aurait au moins sonné l'alarme immédiatement. La sécurité et le coût, dans le cloud, sont les deux faces d'une même vigilance.

## Erreurs fréquentes

:::erreur
**Déployer sans alerte de budget.** C'est la ceinture de sécurité du cloud : on la configure AVANT de créer la moindre ressource. Sans elle, une facture surprise se découvre trop tard. Un seuil à quelques euros suffit à transformer une catastrophe en notification.
:::

:::erreur
**Laisser traîner les ressources après un lab.** Une VM éteinte peut encore facturer son disque ; une IP réservée non utilisée coûte ; un disque orphelin continue de tourner. Après un test : on DÉTRUIT tout et on vérifie qu'il ne reste rien. « Je crée, j'utilise, je détruis. »
:::

:::erreur
**Choisir une VM plus grosse « pour la performance » en apprentissage.** Le free tier ne couvre que les petites tailles. Une instance plus grande sort de la gratuité et facture immédiatement. Pour apprendre, la plus petite VM suffit amplement — la performance n'est pas l'objectif d'un lab.
:::

:::erreur
**Négliger le MFA et la protection des clés.** Le compte root sans MFA et les clés d'accès baladeuses sont les deux portes d'entrée des catastrophes cloud (détournement de compte, minage de crypto). MFA dès la création, clés hors du code, révocation au moindre doute.
:::

## Résumé

:::resume
- Le **free tier** permet d'apprendre gratuitement, mais la gratuité est **conditionnelle** : bonne taille, bonne région, et destruction après usage. Une carte bancaire est requise à l'inscription.
- **Alerte de budget AVANT tout** : un seuil à quelques euros = un mail au lieu d'une facture surprise. La ceinture de sécurité du cloud.
- **Régions** : choisir proche (latence, RGPD/souveraineté) et cohérent (éviter le trafic inter-régions) ; zones de disponibilité = résilience.
- Sécurité : **MFA** sur le compte principal, pas de travail en root, **moindre privilège** (IAM), **clés jamais dans le code** (détournées en minutes si exposées).
- Discipline anti-facture : **éteindre et détruire** ce qu'on n'utilise pas ; attention aux coûts cachés (disques orphelins, IP réservées). « Je crée, j'utilise, je détruis. »
:::

## Validation

Tu es prêt pour le lab si tu peux : expliquer pourquoi on configure une alerte de budget avant tout, citer trois réflexes de sécurité cloud, dire ce qui peut continuer à facturer après avoir « éteint » une VM, et justifier le choix d'une région européenne pour des données personnelles. Place à la pratique — et cette fois, tu déploies pour de vrai, en free tier, avec la discipline qui protège ta facture.
