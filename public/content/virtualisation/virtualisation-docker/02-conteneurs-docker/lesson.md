---
id: virt.f.docker
title: Les conteneurs et Docker
order: 2
xp: 80
estimatedMinutes: 45
summary: L'étape après la VM — conteneurs vs machines virtuelles, images, la commande docker run, et la révolution du « ça marche partout ».
skills:
  - id: virt.docker
    weight: 1
prerequisites: [virt.f.hyperviseurs]
---

## Introduction

Tu sais qu'une VM virtualise le **matériel** : chaque VM embarque un système d'exploitation complet, ce qui coûte plusieurs gigaoctets et des dizaines de secondes à démarrer. Pour faire tourner dix petites applications, dix systèmes complets, c'est lourd. Et si on partageait le système, pour ne virtualiser que **l'application** ?

C'est l'idée des **conteneurs**, et **Docker** l'a rendue accessible à tous en 2013, déclenchant l'une des plus grandes transformations de l'informatique récente. Un conteneur démarre en une fraction de seconde, pèse quelques mégaoctets, et — surtout — règle le cauchemar millénaire du développement : « ça marche sur ma machine ». Aujourd'hui, le cloud, les microservices, les pipelines de déploiement modernes tournent en conteneurs. C'est la compétence qui, en ce moment, fait le plus grimper un CV d'administrateur.

:::objectifs
- Expliquer ce qu'est un conteneur et en quoi il diffère d'une machine virtuelle.
- Comprendre la différence **image** (le modèle) vs **conteneur** (l'instance qui tourne).
- Utiliser les commandes de base : `docker run`, `ps`, `images`, `stop`, `logs`.
- Comprendre le rôle du **Docker Hub** et des registres d'images.
- Gérer la persistance (**volumes**) et l'exposition réseau (**ports**).
:::

## Théorie

### Conteneur vs machine virtuelle

La différence est architecturale, et c'est tout l'enjeu :

```mermaid
flowchart TD
    subgraph VM["Machines virtuelles"]
        HW1["Matériel"] --> HYP["Hyperviseur"]
        HYP --> G1["OS complet + app 1"]
        HYP --> G2["OS complet + app 2"]
        HYP --> G3["OS complet + app 3"]
    end
    subgraph CT["Conteneurs"]
        HW2["Matériel"] --> OS2["Un seul OS hôte"]
        OS2 --> ENG["Moteur Docker"]
        ENG --> C1["app 1"]
        ENG --> C2["app 2"]
        ENG --> C3["app 3"]
    end
```

- Une **VM** virtualise le matériel : chaque VM a son **propre système d'exploitation complet** (noyau compris). Isolation forte, mais lourd (Go de disque, démarrage en dizaines de secondes).
- Un **conteneur** partage le **noyau du système hôte** : il n'embarque que l'application et ses dépendances. Léger (Mo), démarrage **quasi instantané**, mais isolation un peu moins étanche qu'une VM.

L'analogie qui marche : une VM, c'est une **maison individuelle** (fondations, murs, tout en propre) ; un conteneur, c'est un **appartement** dans un immeuble (structure partagée, mais espace privé et isolé). On loge bien plus d'appartements que de maisons sur le même terrain.

:::attention
Conteneur et VM ne s'opposent pas : ils se **combinent**. En production, on fait très souvent tourner les conteneurs **dans** des VM — on cumule l'isolation forte de la VM et la légèreté des conteneurs. Tes conteneurs du lab tourneront d'ailleurs dans ta VM Ubuntu.
:::

### Image vs conteneur : le modèle et l'instance

La distinction fondatrice de Docker, à ne jamais confondre :

- Une **image** est un **modèle** en lecture seule : une application figée avec tout ce qu'il lui faut pour tourner (le code, les bibliothèques, la configuration). Immuable, partageable, versionnée.
- Un **conteneur** est une **instance en cours d'exécution** d'une image. On lance plusieurs conteneurs à partir de la même image, comme on instancie plusieurs objets d'une même classe.

L'analogie : l'image est le **plan de la maison** (ou le moule à gâteau), le conteneur est la **maison construite** (le gâteau). Une image → autant de conteneurs qu'on veut, tous identiques au départ.

### Le Docker Hub : le catalogue mondial

Le **Docker Hub** est un immense registre public d'images prêtes à l'emploi : `nginx`, `mysql`, `python`, `ubuntu`, `wordpress`… des dizaines de milliers d'applications officielles, téléchargeables en une commande. Besoin d'une base de données MySQL ? `docker run mysql` la télécharge et la lance — pas d'installation, pas de configuration système. C'est ce catalogue qui rend Docker si productif : on assemble des briques éprouvées au lieu de tout monter à la main.

:::attention
Le Docker Hub contient le meilleur et le pire. Privilégie les images **officielles** (badge « Docker Official Image ») ou vérifiées : une image inconnue peut contenir n'importe quoi, y compris un mineur de cryptomonnaie ou une porte dérobée. La rigueur sécurité de tes modules précédents s'applique aussi ici — on ne lance pas n'importe quelle image trouvée en ligne.
:::

## Explication détaillée

### Les commandes de base

```bash
docker run nginx                 # télécharge (si besoin) et lance nginx
docker run -d nginx              # -d = detached : en arrière-plan
docker run -d -p 8080:80 nginx   # expose le port 80 du conteneur sur le 8080 de l'hôte
docker ps                        # les conteneurs EN COURS d'exécution
docker ps -a                     # tous, y compris arrêtés
docker images                    # les images téléchargées localement
docker stop <id>                 # arrêter un conteneur
docker rm <id>                   # supprimer un conteneur
docker logs <id>                 # voir ce que le conteneur affiche (diagnostic !)
docker exec -it <id> bash        # ouvrir un shell DANS le conteneur
```

Deux réflexes fondateurs : **`docker logs`** est ton `journalctl` des conteneurs — la première commande quand un conteneur ne se comporte pas comme prévu. Et **`docker exec -it <id> bash`** t'ouvre un terminal à l'intérieur du conteneur, pour explorer comme sur une vraie machine — c'est là que tes compétences Linux resservent directement.

### Exposer un port : -p

Un conteneur est isolé : par défaut, personne ne le joint depuis l'extérieur. Le paramètre **`-p <hôte>:<conteneur>`** crée un pont. `docker run -d -p 8080:80 nginx` signifie « le port 80 du conteneur (où écoute nginx) est accessible sur le port 8080 de la machine hôte ». On ouvre alors `http://localhost:8080` dans le navigateur. C'est exactement la logique des redirections de ports que tu as croisée en réseau, appliquée aux conteneurs.

### La persistance : les volumes

Piège fondamental : un conteneur est **éphémère**. Quand on le supprime, **tout ce qu'il contenait disparaît** — c'est voulu (un conteneur doit être jetable et reconstructible), mais catastrophique pour une base de données. La solution : les **volumes**, qui stockent les données **hors** du conteneur, sur l'hôte.

```bash
docker run -d -v /data/mysql:/var/lib/mysql mysql
#              └ dossier hôte ┘ └ dossier dans le conteneur ┘
```

Le `-v <hôte>:<conteneur>` relie un dossier de l'hôte à un dossier du conteneur : les données vivent sur l'hôte et **survivent** à la suppression du conteneur. Règle d'or : **le conteneur est jetable, les données vont dans un volume.** Confondre les deux, c'est perdre sa base de données au premier `docker rm`.

## Exemples réels

### Le « ça marche sur ma machine » enfin résolu

Le drame éternel du développement : l'application tourne chez le développeur, plante sur le serveur — versions de bibliothèques différentes, configuration divergente, dépendance manquante. Avec Docker, le développeur livre une **image** qui contient l'application ET tout son environnement, figés ensemble. Cette image tourne à l'identique sur son portable, sur le serveur de test, en production, dans le cloud. « Ça marche sur ma machine » devient « ça marche, point » — parce qu'on livre la machine avec. C'est la raison n°1 de l'adoption massive de Docker.

### La base de données de test en dix secondes

Un développeur a besoin d'une base PostgreSQL pour tester. Avant : installer PostgreSQL, le configurer, créer un utilisateur, une base… une heure, et son système est encombré pour toujours. Avec Docker : `docker run -d -e POSTGRES_PASSWORD=test -p 5432:5432 postgres`, dix secondes, une base propre et isolée. Le test fini : `docker rm`, et il n'en reste **aucune trace** sur son système. Monter et jeter des environnements à volonté, sans polluer sa machine — c'est le quotidien que Docker a rendu possible.

## Erreurs fréquentes

:::erreur
**Confondre image et conteneur.** L'image est le modèle en lecture seule (le plan), le conteneur est l'instance qui tourne (la maison). Une image donne autant de conteneurs qu'on veut. `docker images` liste les modèles, `docker ps` les instances actives.
:::

:::erreur
**Stocker des données importantes dans un conteneur sans volume.** Le conteneur est éphémère : `docker rm` efface tout ce qu'il contient. Les données persistantes (bases, fichiers) vont dans un **volume** (`-v`), sur l'hôte. Sinon, perte totale à la première suppression.
:::

:::erreur
**Oublier -p et s'étonner que le service soit injoignable.** Un conteneur est isolé par défaut. Sans `-p <hôte>:<conteneur>`, aucun port n'est exposé et le navigateur ne trouve rien. Le service tourne pourtant très bien — il faut juste ouvrir le pont réseau.
:::

:::erreur
**Lancer n'importe quelle image du Docker Hub.** Une image inconnue peut contenir des malwares. Privilégie les images officielles ou vérifiées, et méfie-toi des images obscures — la rigueur sécurité s'applique aux conteneurs comme au reste.
:::

## Résumé

:::resume
- Un **conteneur** partage le **noyau de l'hôte** et n'embarque que l'application : léger (Mo), démarrage quasi instantané — là où une **VM** embarque un OS complet (Go, lent) mais isole plus fort. Ils se **combinent** (conteneurs dans des VM).
- **Image** = modèle immuable en lecture seule ; **conteneur** = instance en cours d'exécution. Une image → N conteneurs.
- Commandes : `docker run` (`-d` arrière-plan, `-p` ports, `-v` volumes), `docker ps`, `images`, `logs`, `exec -it <id> bash`.
- **Docker Hub** = catalogue mondial d'images prêtes (privilégier les officielles) ; `docker run nginx` télécharge et lance.
- Conteneur **éphémère** : les données persistantes vont dans un **volume** (`-v hôte:conteneur`) ; le conteneur est jetable, pas les données.
:::

## Validation

Tu es prêt pour le dernier chapitre si tu peux : expliquer conteneur vs VM avec l'analogie maison/appartement, distinguer image et conteneur, décrire ce que fait `-p 8080:80`, et dire pourquoi une base de données a besoin d'un volume. La leçon suivante te fait passer d'utilisateur à créateur : écrire ta propre image avec un Dockerfile, et orchestrer plusieurs conteneurs avec Compose.
