---
id: linux.f.droits
title: Système de fichiers et permissions
order: 2
xp: 80
estimatedMinutes: 45
summary: L'arborescence unique (FHS), le modèle de permissions rwx propriétaire/groupe/autres, chmod, chown, et la puissance de sudo.
skills:
  - id: linux.fs
    weight: 1
  - id: linux.users
    weight: 0.5
prerequisites: [linux.f.shell]
---

## Introduction

Sur Windows, tu avais des lecteurs (C:, D:) et le modèle de permissions NTFS — riche, mais complexe. Linux prend le parti inverse : **une seule arborescence** partant de la racine `/`, et un modèle de permissions d'une **simplicité géniale** qui tient en neuf caractères. Après la finesse (parfois labyrinthique) de NTFS, tu vas apprécier la clarté du modèle Unix.

Ces permissions sont le cœur de la sécurité Linux, et le sujet qui tombe à tous les entretiens comme à tous les incidents (« permission denied » est le message que tu liras le plus souvent). Comprendre `rwx` et `chmod`, c'est comprendre pourquoi un script refuse de s'exécuter, pourquoi un serveur web ne peut pas lire ses fichiers, ou pourquoi un utilisateur ne peut pas écrire dans son dossier. Indispensable, et heureusement limpide une fois le déclic passé.

:::objectifs
- Se repérer dans l'arborescence standard (FHS) : `/etc`, `/var`, `/home`, `/tmp`…
- Lire les permissions dans `ls -l` : le triplet **propriétaire / groupe / autres**, et **r w x**.
- Modifier les droits avec **`chmod`** (notation symbolique et octale).
- Changer propriétaire et groupe avec **`chown`**.
- Comprendre **root**, **`sudo`**, et pourquoi on ne travaille jamais en root au quotidien.
:::

## Théorie

### L'arborescence standard (FHS)

Tout part de `/` (la racine). Les dossiers ont des rôles normalisés (*Filesystem Hierarchy Standard*) — les connaître te fait gagner un temps fou :

| Dossier | Contenu |
|---|---|
| `/etc` | **La configuration** de tout le système (fichiers texte) |
| `/var` | Données variables : **`/var/log`** (journaux), bases, files d'attente |
| `/home` | Les dossiers personnels des utilisateurs (`/home/mergim`) |
| `/root` | Le dossier personnel de **root** (à part) |
| `/usr` | Programmes et bibliothèques installés |
| `/tmp` | Fichiers temporaires (vidé au redémarrage) |
| `/dev` | Les périphériques (« tout est fichier » : `/dev/sda`…) |
| `/bin`, `/sbin` | Commandes essentielles |

Réflexe à ancrer : un problème de **configuration** → `/etc` ; un problème à diagnostiquer → **`/var/log`**. Ces deux dossiers concentrent 80 % du travail d'administration.

### Lire les permissions

`ls -l` affiche, pour chaque fichier, une ligne dont le début est la clé de tout :

```
-rwxr-xr--  1  mergim  devs  2048  12 juil.  script.sh
│└┬┘└┬┘└┬┘     └──┬─┘  └┬─┘
│ │  │  │         │     └ groupe propriétaire
│ │  │  │         └ utilisateur propriétaire
│ │  │  └ autres    : r-- (lecture seule)
│ │  └ groupe       : r-x (lecture + exécution)
│ └ propriétaire    : rwx (lecture + écriture + exécution)
└ type : - fichier, d dossier, l lien
```

Les neuf caractères après le type se lisent en **trois triplets** : ce que peut faire le **propriétaire**, puis le **groupe**, puis **les autres** (tout le reste du monde). Chaque triplet combine trois permissions :

- **r** (read) : lire le fichier / lister le dossier
- **w** (write) : modifier le fichier / créer-supprimer dans le dossier
- **x** (execute) : exécuter le fichier / **entrer** dans le dossier

:::attention
Sur un **dossier**, `x` ne signifie pas « exécuter » mais **« traverser »** : sans `x` sur un dossier, tu ne peux pas y entrer (`cd`) ni accéder à ce qu'il contient, même avec `r`. C'est une subtilité qui déroute — et une cause fréquente de « permission denied » mystérieux.
:::

### La notation octale

Chaque permission a une valeur : **r=4, w=2, x=1**. On additionne par triplet, ce qui donne un chiffre de 0 à 7 :

| Droits | Calcul | Octal |
|---|---|---|
| `rwx` | 4+2+1 | **7** |
| `rw-` | 4+2 | **6** |
| `r-x` | 4+1 | **5** |
| `r--` | 4 | **4** |
| `---` | 0 | **0** |

Ainsi `-rwxr-xr--` = **754**. Trois combinaisons reviennent partout, à mémoriser :

- **755** (`rwxr-xr-x`) : le propriétaire fait tout, les autres lisent/exécutent — **programmes, scripts, dossiers publics**.
- **644** (`rw-r--r--`) : le propriétaire lit/écrit, les autres lisent — **fichiers de données classiques**.
- **600** (`rw-------`) : le propriétaire seul, personne d'autre — **fichiers sensibles** (clés SSH, secrets).

## Explication détaillée

### chmod : changer les droits

```bash
chmod 755 script.sh              # notation octale (précise, absolue)
chmod +x script.sh               # symbolique : ajouter l'exécution à tous
chmod u+x script.sh              # ajouter x au propriétaire (u=user) seulement
chmod g-w fichier                # retirer l'écriture au groupe (g=group)
chmod o-r secret.txt             # retirer la lecture aux autres (o=others)
chmod -R 755 /var/www            # -R = récursif, tout un dossier
```

Les deux notations coexistent : l'**octale** (755) pose un état complet d'un coup — idéale et sans ambiguïté ; la **symbolique** (`+x`, `g-w`) ajuste une permission précise sans toucher au reste. Le cas ultra-classique : `chmod +x mon-script.sh` pour rendre un script exécutable (sinon « permission denied » au lancement).

### chown : changer le propriétaire

```bash
chown mergim fichier             # nouveau propriétaire
chown mergim:devs fichier        # propriétaire ET groupe
chown -R www-data:www-data /var/www  # récursif — cas typique serveur web
```

Le dernier exemple est un incontournable : un serveur web tourne sous l'utilisateur `www-data`, qui doit **posséder** (ou pouvoir lire) les fichiers du site. Un `chown` oublié = le fameux « 403 Forbidden » que tu diagnostiqueras un jour.

### root, sudo, et la règle d'or

**root** (UID 0) est le super-utilisateur : il ignore *toutes* les permissions, peut tout lire, tout modifier, tout détruire — y compris le système lui-même. D'où la règle absolue de Linux : **on ne travaille jamais en root au quotidien.**

À la place, on utilise **`sudo`** (*substitute user do*) : exécuter **une seule commande** avec les privilèges root, ponctuellement.

```bash
apt update                       # « permission denied » : action système
sudo apt update                  # avec sudo : autorisé (demande ton mot de passe)
sudo systemctl restart nginx     # redémarrer un service
```

Pourquoi cette discipline ? Parce qu'une faute de frappe en root est irréversible (le tristement célèbre `rm -rf /` efface tout sans confirmation), parce qu'un logiciel malveillant lancé en root a tous les pouvoirs, et parce que `sudo` **journalise** chaque usage (traçabilité). `sudo` te fait *demander* le pouvoir pour une action précise, au lieu de le détenir en permanence — exactement l'esprit du moindre privilège vu en sécurité.

:::attention
**`sudo rm -rf` est l'arme la plus dangereuse du système.** `rm` supprime sans corbeille ni confirmation ; `-rf` force et descend récursivement ; en root, rien ne t'arrête. Relis toujours deux fois une commande `rm` avant Entrée — surtout avec des chemins absolus ou des jokers `*`.
:::

## Exemples réels

### Le script qui refuse de démarrer

Tu écris `deploiement.sh`, tu tapes `./deploiement.sh` → « permission denied ». Le fichier existe, ton code est bon — mais il n'a pas le bit `x`. `ls -l` le confirme : `-rw-r--r--`. Solution : `chmod +x deploiement.sh`, et il démarre. C'est LE premier « permission denied » de tout apprenti Linux, et sa résolution est un réflexe qui s'installe pour la vie.

### Le 403 du serveur web

Un site nouvellement déployé renvoie « 403 Forbidden ». Les fichiers sont là, nginx tourne. `ls -l /var/www/monsite` révèle que les fichiers appartiennent à `mergim`, pas à `www-data`, et que les autres n'ont pas le droit de lecture. Double correction : `sudo chown -R www-data:www-data /var/www/monsite` et `sudo chmod -R 755 /var/www/monsite`. Le site s'affiche. Propriété + permissions : les deux faces d'un même diagnostic, que tu rejoueras dans le lab.

## Erreurs fréquentes

:::erreur
**Oublier le bit `x` sur un script.** Un script sans permission d'exécution donne « permission denied » même s'il est parfait. `chmod +x script.sh` — le réflexe fondateur.
:::

:::erreur
**Confondre `x` sur fichier et sur dossier.** Sur un fichier, `x` = exécuter. Sur un dossier, `x` = **traverser** (entrer). Un dossier en `rw-` sans `x` est inaccessible malgré le `r`. Source de « permission denied » très déroutants.
:::

:::erreur
**Travailler en root « pour éviter les permission denied ».** C'est jouer avec le feu : une erreur devient une catastrophe, et tout logiciel hérite du pouvoir total. `sudo` commande par commande, jamais une session root permanente.
:::

:::erreur
**Lancer `chmod -R 777` pour « régler » un problème de droits.** 777 donne tous les droits à tout le monde : ce n'est pas une correction, c'est un trou de sécurité béant. Diagnostique la vraie cause (propriété avec `chown`, droit précis avec `chmod`) au lieu d'ouvrir en grand.
:::

## Résumé

:::resume
- Arborescence **unique** depuis `/` (FHS) : **`/etc`** (config), **`/var/log`** (journaux), `/home`, `/tmp`, `/dev` — les deux premiers concentrent l'administration.
- Permissions en 3 triplets **propriétaire / groupe / autres**, chacun avec **r(4) w(2) x(1)** ; sur un dossier, `x` = **traverser**.
- Octal usuel : **755** (programmes/dossiers), **644** (données), **600** (fichiers sensibles).
- **`chmod`** (octal absolu ou symbolique `+x`, `g-w`), **`chown user:groupe`** (`-R` pour récursif) ; `chown www-data` pour le web.
- **root** ignore tout ; on ne travaille jamais en root : **`sudo`** commande par commande (traçable, moindre privilège). `rm -rf` = danger absolu.
:::

## Validation

Tu es prêt pour l'administration si tu peux : traduire `rwxr-xr--` en octal (754) et l'inverse, expliquer pourquoi un dossier sans `x` est inaccessible, et corriger un « permission denied » de script en une commande. La dernière leçon te donne les gestes du quotidien : installer des logiciels, gérer les services, lire les journaux — avant de monter ton propre serveur au lab.
