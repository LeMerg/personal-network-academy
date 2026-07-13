---
id: cloud.f.concepts
title: Comprendre le cloud
order: 1
xp: 60
estimatedMinutes: 35
summary: Démystifier le cloud — IaaS/PaaS/SaaS, public/privé/hybride, le modèle de responsabilité partagée, et pourquoi on loue au lieu d'acheter.
skills:
  - id: cloud.azure
    weight: 0.5
  - id: cloud.aws
    weight: 0.5
prerequisites: []
---

## Introduction

« Le cloud », c'est le mot le plus galvaudé de l'informatique — et l'un des plus simples une fois démystifié. Retiens d'abord la vérité qui désamorce toute la magie : **le cloud, c'est l'ordinateur de quelqu'un d'autre.** Plus précisément, ce sont d'immenses datacenters (ceux de Microsoft, Amazon, Google…) remplis des serveurs, du stockage et du réseau que tu connais déjà — que tu **loues à la demande** au lieu de les acheter et de les héberger toi-même.

Tout ce que tu as appris depuis le début — machines virtuelles, sous-réseaux, pare-feu, identités, conteneurs — existe dans le cloud, sous d'autres noms et facturé à l'heure. Tu n'arrives donc pas en terrain inconnu : tu arrives avec une longueur d'avance. Cette leçon pose le vocabulaire (les fameux IaaS/PaaS/SaaS), les modèles de déploiement, et la notion la plus importante pour ta sécurité future : qui est responsable de quoi.

:::objectifs
- Définir le cloud et ses cinq caractéristiques (à la demande, élastique, mesuré…).
- Distinguer les trois modèles de service : **IaaS, PaaS, SaaS**.
- Distinguer cloud **public, privé, hybride** et multicloud.
- Comprendre le **modèle de responsabilité partagée** — clé de la sécurité cloud.
- Situer les trois grands fournisseurs : **AWS, Azure, Google Cloud**.
:::

## Théorie

### Ce qui définit le cloud

Le cloud n'est pas juste « des serveurs distants ». Cinq caractéristiques le définissent :

- **À la demande** (*self-service*) : tu crées un serveur en quelques clics, sans commander de matériel ni attendre.
- **Élastique** : tu ajoutes ou retires des ressources en minutes, selon le besoin — impensable avec du matériel physique.
- **Mesuré** (*pay-as-you-go*) : tu paies à l'usage (à l'heure, au Go, à la requête). On arrête, on ne paie plus.
- **Mutualisé** : le fournisseur partage son immense parc entre des millions de clients (grâce à la virtualisation — ton module précédent !).
- **Accessible par le réseau** : tout se pilote à distance, par une console web ou en ligne de commande.

Le changement économique est profond : on passe du **CapEx** (dépense d'investissement — acheter des serveurs qui se déprécient) à l'**OpEx** (dépense de fonctionnement — louer ce qu'on consomme). Plus de gros achat initial, plus de salle serveurs à climatiser — mais une facture mensuelle qu'il faut savoir maîtriser (on y reviendra, c'est vital).

### IaaS, PaaS, SaaS : les trois étages

La distinction fondamentale du cloud — **qui gère quoi** :

```mermaid
flowchart TD
    subgraph SAAS["SaaS — tout géré (ex. Gmail, Microsoft 365)"]
        S1["Tu utilises l'application, point"]
    end
    subgraph PAAS["PaaS — plateforme gérée (ex. App Service, bases managées)"]
        P1["Tu déposes ton code, le fournisseur gère le reste"]
    end
    subgraph IAAS["IaaS — infrastructure louée (ex. VM, réseau, disques)"]
        I1["Tu gères l'OS et l'app, le fournisseur gère le matériel"]
    end
```

- **IaaS** (*Infrastructure as a Service*) : on te loue des briques d'infrastructure — VM, disques, réseau. **Tu** installes et gères le système d'exploitation, les applications, les mises à jour. C'est le plus proche de ce que tu fais déjà (tes VM VirtualBox, mais chez Amazon). Exemples : AWS EC2, Azure Virtual Machines.
- **PaaS** (*Platform as a Service*) : le fournisseur gère l'infrastructure ET le système ; **tu** ne t'occupes que de ton application. Tu déposes ton code, ça tourne. Exemples : Azure App Service, AWS Elastic Beanstalk, bases de données managées.
- **SaaS** (*Software as a Service*) : une application complète, prête à l'emploi, que tu utilises sans rien gérer. Exemples : Gmail, Microsoft 365, Salesforce — et, au fond, ton application Network Academy si elle était hébergée en ligne.

La règle mentale : **plus tu montes (IaaS → PaaS → SaaS), moins tu gères, mais moins tu contrôles.** L'administrateur système vit surtout en IaaS et PaaS.

### Public, privé, hybride

- **Cloud public** : chez un fournisseur mutualisé (AWS, Azure, Google), partagé avec le monde entier. Le cas général.
- **Cloud privé** : une infrastructure cloud dédiée à une seule organisation (souvent son propre datacenter virtualisé, façon Proxmox/VMware). Contrôle et confidentialité maximaux, coût et gestion à sa charge.
- **Cloud hybride** : un mélange des deux, reliés — on garde le sensible en privé, on déborde vers le public pour la souplesse. C'est la réalité de la plupart des grandes entreprises.
- **Multicloud** : utiliser plusieurs fournisseurs publics à la fois (pour ne pas dépendre d'un seul, ou pour prendre le meilleur de chacun).

## Explication détaillée

### Le modèle de responsabilité partagée

C'est LE concept de sécurité du cloud, et une source d'incidents majeurs quand il est mal compris. Dans le cloud, la sécurité est **partagée** entre le fournisseur et toi — et la ligne de partage **dépend du modèle de service** :

- Le fournisseur est **toujours** responsable de la sécurité **du** cloud : les datacenters physiques, le matériel, le réseau de base, l'hyperviseur.
- Toi, tu es responsable de la sécurité **dans** le cloud : tes données, tes accès, la configuration de tes ressources — et, en IaaS, le système d'exploitation et ses mises à jour.

Formule à retenir : **le fournisseur sécurise le cloud, le client sécurise ce qu'il met dans le cloud.** Plus tu vas vers le SaaS, plus le fournisseur en prend à sa charge ; en IaaS, l'essentiel reste sur tes épaules (patcher ta VM, configurer ton pare-feu, gérer tes accès).

:::attention
La quasi-totalité des « fuites de données cloud » médiatisées ne sont **pas** des piratages du fournisseur : ce sont des clients qui ont mal configuré leur part — un stockage laissé public, un accès trop permissif, une VM non patchée. Le fournisseur avait fait son travail ; le client avait négligé le sien. Comprendre la ligne de partage, c'est éviter de faire partie de ces statistiques.
:::

### Les trois grands fournisseurs

| Fournisseur | Force | À connaître |
|---|---|---|
| **AWS** (Amazon) | Le pionnier, le plus grand, le plus de services | EC2 (VM), S3 (stockage), VPC (réseau), IAM (identités) |
| **Azure** (Microsoft) | Roi de l'entreprise, intégration Windows/AD | Virtual Machines, Blob Storage, VNet, Entra ID (ex-Azure AD) |
| **Google Cloud** (GCP) | Data, IA, Kubernetes | Compute Engine, Cloud Storage, GKE |

Pour un profil sysadmin venant du monde Windows/AD comme le tien, **Azure** est souvent la porte d'entrée la plus naturelle (Entra ID prolonge directement ton Active Directory). **AWS** reste le leader du marché et la référence pour la plupart des offres d'emploi. La bonne nouvelle : les **concepts** sont identiques d'un fournisseur à l'autre — une VM est une VM, un réseau virtuel est un réseau virtuel. Apprends les concepts une fois, tu les transposes partout.

## Exemples réels

### La start-up qui n'a jamais acheté un serveur

Une jeune entreprise lance son service en ligne. Modèle traditionnel : acheter des serveurs (des milliers d'euros), les héberger, les administrer — avant même d'avoir un client. Modèle cloud : elle démarre sur une petite VM à quelques euros par mois, et quand le succès arrive, elle passe à dix serveurs en quelques minutes, puis redescend si le trafic baisse. Elle n'a jamais immobilisé un centime dans du matériel. C'est cette **élasticité sans investissement** qui a permis l'explosion des services numériques modernes — impensable à l'ère du tout-physique.

### Le seau S3 grand ouvert

Scénario devenu tristement classique : une entreprise stocke des données clients dans un « bucket » S3 (le stockage d'AWS)… laissé en accès **public** par erreur de configuration. Des millions d'enregistrements exposés, découverts par un chercheur en sécurité. AWS n'a rien à se reprocher : le stockage était privé par défaut, c'est le client qui l'a ouvert. C'est le modèle de responsabilité partagée qui se venge : la sécurité « dans » le cloud était la responsabilité du client. Une case décochée, une fuite majeure.

## Erreurs fréquentes

:::erreur
**Croire que « le cloud est automatiquement sécurisé ».** Le fournisseur sécurise SON infrastructure ; toi, tu dois sécuriser TA configuration, tes accès et tes données. La majorité des fuites cloud viennent d'erreurs du client, pas du fournisseur. La responsabilité est partagée, jamais déléguée en totalité.
:::

:::erreur
**Confondre les modèles de service.** IaaS (tu gères l'OS et l'app), PaaS (tu gères juste l'app), SaaS (tu utilises, point). Choisir le mauvais niveau, c'est soit se noyer dans une gestion inutile, soit perdre le contrôle dont on a besoin.
:::

:::erreur
**Penser que le cloud est toujours moins cher.** Le pay-as-you-go est économique pour un usage variable ou débutant, mais une charge lourde et constante peut coûter plus cher qu'un serveur acheté. Le cloud vend surtout de la souplesse et de la rapidité, pas systématiquement le prix le plus bas. Et une ressource oubliée facture 24h/24.
:::

## Résumé

:::resume
- Le cloud = de l'infrastructure (VM, stockage, réseau) **louée à la demande** dans les datacenters d'un fournisseur ; **OpEx** (louer) au lieu de **CapEx** (acheter).
- Trois modèles : **IaaS** (tu gères OS + app), **PaaS** (tu gères l'app), **SaaS** (tu utilises) — plus tu montes, moins tu gères, moins tu contrôles.
- Déploiement : **public** (mutualisé), **privé** (dédié), **hybride** (les deux reliés), multicloud.
- **Responsabilité partagée** : le fournisseur sécurise le cloud, **le client sécurise ce qu'il met dedans** — la plupart des fuites sont des erreurs client.
- Trois grands : **AWS** (leader), **Azure** (entreprise/Windows), **GCP** (data/IA) — concepts identiques, transposables.
:::

## Validation

Tu es prêt pour les briques concrètes si tu peux : donner un exemple de IaaS, PaaS et SaaS, expliquer le modèle de responsabilité partagée avec l'exemple du bucket ouvert, et distinguer cloud public, privé et hybride. La leçon suivante fait le pont avec tout ton parcours : chaque brique d'infra que tu connais a son équivalent cloud.
