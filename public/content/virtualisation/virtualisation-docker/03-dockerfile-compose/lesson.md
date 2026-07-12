---
id: virt.f.dockerfile
title: Créer ses images — Dockerfile et Compose
order: 3
xp: 70
estimatedMinutes: 45
summary: Passer d'utilisateur à créateur — écrire un Dockerfile, construire une image, et orchestrer plusieurs conteneurs avec docker compose.
skills:
  - id: virt.docker
    weight: 1
prerequisites: [virt.f.docker]
---

## Introduction

Jusqu'ici, tu as **utilisé** des images toutes faites. Maintenant tu deviens **créateur** : empaqueter ta propre application dans une image, avec un fichier de recette appelé **Dockerfile**. C'est le geste qui transforme un développeur ou un admin en « celui qui livre des conteneurs » — la compétence la plus concrète et la plus demandée de tout le domaine.

Puis on montera d'un cran : une vraie application, c'est rarement un seul conteneur. Un site web moderne = un conteneur pour le serveur web, un autre pour la base de données, peut-être un troisième pour le cache. Les lancer et les relier à la main devient vite pénible. **Docker Compose** décrit toute cette pile dans un seul fichier et la démarre d'une commande. C'est l'aboutissement du module — et de ton lab, où le site de Delacroix deviendra une image que tu construis toi-même.

:::objectifs
- Écrire un **Dockerfile** : `FROM`, `COPY`, `RUN`, `EXPOSE`, `CMD`.
- Construire une image avec `docker build` et la lancer.
- Comprendre le principe des **couches** (layers) et l'intérêt du cache.
- Orchestrer plusieurs services avec **docker compose** et un fichier `compose.yaml`.
- Situer Docker Compose face à **Kubernetes** (l'orchestration à grande échelle).
:::

## Théorie

### Le Dockerfile : la recette de ton image

Un **Dockerfile** est un fichier texte qui décrit, étape par étape, comment construire une image. Exemple pour empaqueter un site web statique dans nginx :

```dockerfile
# Partir d'une image de base existante
FROM nginx:alpine

# Copier mes fichiers dans le conteneur
COPY ./site /usr/share/nginx/html

# Documenter le port utilisé
EXPOSE 80

# nginx démarre automatiquement (déjà défini dans l'image de base)
```

Les instructions essentielles :

| Instruction | Rôle |
|---|---|
| **`FROM`** | L'image de base dont on part (obligatoire, toujours en premier) |
| **`COPY`** | Copier des fichiers de l'hôte vers l'image |
| **`RUN`** | Exécuter une commande pendant la construction (installer un paquet…) |
| **`WORKDIR`** | Définir le dossier de travail dans l'image |
| **`EXPOSE`** | Documenter le port sur lequel l'app écoute |
| **`CMD`** | La commande lancée au démarrage du conteneur |

Le génie du `FROM` : on ne part jamais de rien. On s'appuie sur une image existante (nginx, python, node…) et on ajoute juste sa touche. Écrire une image, c'est surtout **partir d'une bonne base et la personnaliser**.

### Construire et lancer

```bash
docker build -t delacroix-site .    # construit l'image, nommée « delacroix-site »
#                            └ le « . » = le contexte (dossier courant, avec le Dockerfile)
docker run -d -p 8080:80 delacroix-site   # lance un conteneur de ton image
```

`docker build -t <nom> .` lit le Dockerfile du dossier courant et produit une image nommée. Ensuite, cette image se lance comme n'importe quelle autre — sauf qu'elle est **la tienne**, reproductible à l'identique partout.

### Les couches et le cache

Chaque instruction du Dockerfile crée une **couche** (layer), empilée sur la précédente. Docker met ces couches **en cache** : si tu reconstruis sans avoir modifié une étape, il réutilise la couche existante au lieu de la refaire. C'est ce qui rend les reconstructions quasi instantanées.

Conséquence pratique sur l'ordre des instructions : place ce qui **change rarement** en haut (installation des dépendances) et ce qui **change souvent** en bas (ton code). Ainsi, modifier ton code ne force à reconstruire que les dernières couches, pas tout. C'est une optimisation que tout scripteur Docker finit par intégrer.

## Explication détaillée

### Docker Compose : orchestrer la pile

Une application réelle a plusieurs services. Les lancer un par un avec de longues commandes `docker run`, en gérant les liens réseau à la main, est fastidieux et non reproductible. **Docker Compose** décrit toute la pile dans un fichier `compose.yaml` :

```yaml
services:
  web:
    image: nginx:alpine
    ports:
      - "8080:80"
    volumes:
      - ./site:/usr/share/nginx/html
    depends_on:
      - db
  db:
    image: mysql:8
    environment:
      MYSQL_ROOT_PASSWORD: motdepasse
    volumes:
      - db-data:/var/lib/mysql

volumes:
  db-data:
```

Ce fichier décrit deux services (`web` et `db`), leurs ports, leurs volumes, et leur dépendance. Puis :

```bash
docker compose up -d      # démarre toute la pile en arrière-plan
docker compose ps         # l'état des services
docker compose logs       # les journaux de tous les services
docker compose down       # arrête et supprime toute la pile
```

Une commande, et toute l'infrastructure démarre — reliée, configurée, reproductible. Le fichier `compose.yaml` **est** la documentation vivante de l'application : quiconque le lit sait exactement ce qui tourne. Tu retrouves l'esprit « infrastructure décrite dans un fichier » qui traverse tout ton parcours (la matrice de flux, le plan d'adressage, le script de sauvegarde).

:::astuce
Le format `compose.yaml` utilise l'**indentation YAML** (des espaces, jamais de tabulations) pour la structure — comme le frontmatter de ces leçons. Une erreur d'indentation est la faute n°1 des débutants : deux espaces cohérents partout, et tout se passe bien.
:::

### Compose vs Kubernetes

Un mot pour situer, car tu croiseras le terme partout :

- **Docker Compose** orchestre plusieurs conteneurs **sur une seule machine** — parfait pour le développement, les tests, les petites applications, un serveur unique.
- **Kubernetes** (« k8s ») orchestre des conteneurs **sur des dizaines ou des centaines de machines** : répartition de charge, redémarrage automatique, montée en charge, mises à jour sans coupure. C'est l'artillerie lourde des grandes infrastructures cloud.

La progression naturelle : on apprend Compose (accessible, immédiatement utile), puis Kubernetes quand l'échelle l'exige. Retiens la hiérarchie — `docker run` (un conteneur) → Compose (une pile sur une machine) → Kubernetes (une flotte sur un cluster) — sans te presser vers k8s : Compose couvre déjà l'immense majorité des besoins réels.

## Exemples réels

### Le site de démo livré en un fichier

Une agence doit présenter un prototype à un client. Au lieu d'un document « installez ceci, configurez cela », elle livre un dossier avec le code et un `compose.yaml`. Le client tape `docker compose up`, et l'application complète (site + base + données de démo) tourne sur son poste en trente secondes, identique à l'original. Aucune installation, aucune divergence de version. Le `compose.yaml` a remplacé trois pages de procédure d'installation — et il ne peut pas « se tromper ».

### La reconstruction accélérée par le cache

Une équipe reconstruit son image applicative vingt fois par jour. Au début, chaque build réinstalle toutes les dépendances : trois minutes à chaque fois. En réorganisant le Dockerfile — dépendances (stables) en haut, code (changeant) en bas — les dépendances passent en cache, et seule la dernière couche (le code) se reconstruit : **dix secondes**. Multiplié par vingt builds et toute l'équipe, c'est des heures récupérées chaque semaine. L'ordre des instructions n'est pas un détail : c'est de la performance.

## Erreurs fréquentes

:::erreur
**Oublier `FROM` ou le mettre ailleurs qu'en premier.** Tout Dockerfile commence par `FROM` : on part toujours d'une image de base. Sans elle, Docker ne sait pas sur quoi construire.
:::

:::erreur
**Mettre le code qui change souvent en haut du Dockerfile.** Chaque couche invalide le cache des suivantes : si ton code est copié avant l'installation des dépendances, tu réinstalles tout à chaque modification. Stable en haut, changeant en bas.
:::

:::erreur
**Mélanger espaces et tabulations dans compose.yaml.** YAML est strict sur l'indentation : uniquement des espaces, cohérents partout. Une tabulation ou un décalage, et Compose refuse de démarrer avec une erreur parfois obscure. C'est la faute n°1 des débutants Compose.
:::

:::erreur
**Vouloir Kubernetes trop tôt.** Pour un serveur unique ou une petite application, Kubernetes est une complexité écrasante et inutile. Docker Compose couvre l'immense majorité des besoins. On passe à k8s quand l'échelle (nombreuses machines, forte charge) l'impose vraiment — pas avant.
:::

## Résumé

:::resume
- Un **Dockerfile** décrit la construction d'une image : **`FROM`** (base, toujours en 1er), `COPY`, `RUN`, `WORKDIR`, `EXPOSE`, **`CMD`** (commande de démarrage).
- `docker build -t <nom> .` construit l'image ; on la lance ensuite comme n'importe quelle image — mais elle est reproductible partout.
- Les **couches** sont mises en cache : placer le stable (dépendances) en haut, le changeant (code) en bas accélère énormément les reconstructions.
- **Docker Compose** (`compose.yaml`) décrit et orchestre **plusieurs services** sur une machine : `docker compose up -d` / `down`. Indentation YAML stricte (espaces).
- Hiérarchie de l'orchestration : `docker run` → **Compose** (une machine) → **Kubernetes** (un cluster). Compose suffit à la plupart des besoins.
:::

## Validation

Tu maîtrises le module si tu peux : écrire un Dockerfile minimal qui empaquette un site dans nginx, expliquer pourquoi l'ordre des instructions influe sur le cache, décrire ce que fait `docker compose up`, et situer Compose face à Kubernetes. Place au lab : tu conteneurises le site de Delacroix — de l'image construite à la pile orchestrée.
