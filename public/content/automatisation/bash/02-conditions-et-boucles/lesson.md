---
id: auto.sh.controle
title: Conditions et boucles
order: 2
xp: 80
estimatedMinutes: 40
summary: if, for, while, case — tes scripts commencent à décider et à répéter. Avec les pièges de syntaxe qui font la réputation de Bash.
skills:
  - id: auto.bash
    weight: 1
prerequisites: [auto.sh.bases]
---

## Introduction

Un script qui enchaîne des commandes est une recette. Un script qui **teste** (« le dossier existe-t-il ? »), **décide** (« sinon, arrête tout ») et **répète** (« pour chaque fichier… ») est un programme. C'est le saut de cette leçon — le même que tu as fait en PowerShell avec `if` et `foreach`, dans une syntaxe plus… pittoresque.

Car il faut le dire : la syntaxe des conditions Bash est truffée de pièges historiques célèbres — l'espace obligatoire dans `[ ]`, les opérateurs différents pour les nombres et les chaînes, le `fi` à l'envers. Bonne nouvelle : les pièges sont connus, finis en nombre, et cette leçon te les fait tous rencontrer une fois pour toutes. Après elle, tu liras et écriras 90 % des scripts que tu croiseras en production.

:::objectifs
- Écrire des conditions `if / elif / else` avec la commande de test `[ ]`.
- Choisir le bon opérateur : **nombres** (`-eq`, `-gt`…), **chaînes** (`=`, `-z`), **fichiers** (`-f`, `-d`).
- Répéter avec **`for`** (listes, fichiers, séquences) et **`while`** (tant que, lecture de fichier).
- Aiguiller avec **`case`** — le grand classique des scripts de service.
- Contrôler les arguments d'un script et refuser un usage incorrect.
:::

## Théorie

### Le if : la décision

```bash
if [ "$1" = "prod" ]; then
    echo "Déploiement en PRODUCTION — prudence"
elif [ "$1" = "test" ]; then
    echo "Déploiement en environnement de test"
else
    echo "Environnement inconnu : $1"
    exit 1
fi
```

L'anatomie, avec ses trois particularités à graver :

- **`[ ]` est une commande** (un alias de `test`), pas une simple ponctuation : d'où **les espaces obligatoires** après `[` et avant `]`. `[ "$1"="prod" ]` (collé) est *toujours vrai* — le piège le plus sournois de Bash.
- Le bloc se ferme par **`fi`** (« if » à l'envers — l'humour des années 70).
- **`exit 1`** termine le script avec un code d'échec : c'est ainsi qu'un script signale son erreur au monde (à un autre script, à cron, au `&&` de la leçon précédente).

### Les opérateurs de test : trois familles

C'est LE tableau à connaître — Bash utilise des opérateurs **différents** selon ce qu'on compare :

| Famille | Opérateurs | Exemple |
|---|---|---|
| **Nombres** | `-eq -ne -gt -lt -ge -le` | `[ "$age" -ge 18 ]` |
| **Chaînes** | `=` `!=` `-z` (vide) `-n` (non vide) | `[ "$env" = "prod" ]`, `[ -z "$1" ]` |
| **Fichiers** | `-f` (fichier existe) `-d` (dossier) `-e` (existe) `-x` (exécutable) | `[ -d "/var/www" ]` |

Note le clin d'œil : `-eq` compare des **nombres** en Bash… alors qu'en PowerShell `-eq` compare tout. Même famille d'opérateurs, répartition différente — c'est le genre de détail qui trahit un scripteur bilingue qui ne s'est pas relu.

Le contrôle d'arguments, désormais à ta portée — le début de presque tous les scripts sérieux :

```bash
if [ $# -lt 1 ]; then
    echo "Usage : $0 <nom-du-serveur>"
    exit 1
fi
```

### for : répéter sur une liste

```bash
# Sur une liste explicite
for env in dev test prod; do
    echo "Vérification de l'environnement $env"
done

# Sur des fichiers (le cas le plus fréquent)
for fichier in /var/log/*.log; do
    echo "$fichier : $(wc -l < "$fichier") lignes"
done

# Sur une séquence de nombres
for i in $(seq 1 5); do
    echo "Essai numéro $i"
done
```

Le `for` Bash itère sur des **mots** (une liste séparée par des espaces) — d'où, encore, l'importance des guillemets sur les variables. Le motif `for f in *.log` est d'une puissance quotidienne : traiter tous les fichiers d'un type en trois lignes.

## Explication détaillée

### while : tant que

```bash
# Tant qu'une condition est vraie
compteur=1
while [ "$compteur" -le 3 ]; do
    echo "Tentative $compteur"
    compteur=$((compteur + 1))    # arithmétique : $(( ... ))
done

# Lire un fichier ligne par ligne (motif d'or)
while read -r ligne; do
    echo "Traitement de : $ligne"
done < serveurs.txt
```

Deux nouveautés au passage : l'**arithmétique** s'écrit `$(( ... ))` (Bash ne calcule pas nativement ailleurs), et le motif `while read -r ligne; do ... done < fichier` est **le** moyen canonique de traiter un fichier ligne par ligne — ton équivalent du `foreach` sur un `Import-Csv`. Une liste de serveurs dans un fichier texte + cette boucle = une action exécutée sur tout un parc.

### case : l'aiguillage

Quand un `if/elif/elif...` s'allonge, `case` est plus lisible — et c'est la structure historique des scripts de service :

```bash
case "$1" in
    start)
        echo "Démarrage du service..."
        ;;
    stop)
        echo "Arrêt du service..."
        ;;
    status)
        systemctl status monapp
        ;;
    *)
        echo "Usage : $0 {start|stop|status}"
        exit 1
        ;;
esac
```

Chaque branche se ferme par `;;`, le `*` final attrape tout le reste (l'équivalent du `else`), et le bloc se ferme par `esac` (« case » à l'envers — toujours le même humour). Tu reconnaîtras cette structure dans d'innombrables scripts existants : savoir la lire est aussi utile que savoir l'écrire.

### Combiner conditions

```bash
if [ -f "$config" ] && [ -r "$config" ]; then
    echo "Config présente et lisible"
fi

if [ "$env" = "prod" ] || [ "$env" = "preprod" ]; then
    echo "Environnement sensible — sauvegarde d'abord"
fi
```

Les `&&` / `||` de la leçon précédente combinent aussi les tests. (Tu croiseras aussi la forme moderne `[[ ... ]]`, plus tolérante et puissante — sache qu'elle existe ; `[ ]` reste la forme universelle qui marche partout.)

## Exemples réels

### Le script qui refuse de mal faire

Un script de nettoyage supprime les archives d'un dossier passé en argument. Version naïve : `rm -rf "$1"/*` — et le jour où quelqu'un le lance sans argument, `$1` est vide et la commande devient `rm -rf /*`… la catastrophe absolue. Version professionnelle :

```bash
if [ -z "$1" ] || [ ! -d "$1" ]; then
    echo "Usage : $0 <dossier-existant>" ; exit 1
fi
```

Quatre lignes de contrôle qui transforment une bombe en outil sûr. **Tout script destructeur commence par vérifier ses entrées** — c'est la version Bash du `-WhatIf` d'esprit.

### La tournée des serveurs

L'équipe doit vérifier l'espace disque de douze serveurs Linux. À la main : douze connexions SSH. En script :

```bash
while read -r srv; do
    echo "=== $srv ==="
    ssh "$srv" df -h / | tail -1
done < serveurs.txt
```

Un fichier texte listant les serveurs, une boucle `while read`, et SSH exécute la commande à distance sur chacun. C'est le motif `Invoke-Command` de PowerShell, version Unix — et le premier pas vers Ansible, que tu croiseras plus tard dans ce domaine.

## Erreurs fréquentes

:::erreur
**Oublier les espaces dans `[ ]`.** `[ "$a"="b" ]` (collé) ne compare rien : c'est une chaîne non vide, donc toujours vrai. `[ "$a" = "b" ]` — espaces autour du `=` ET contre les crochets. Le piège le plus sournois de Bash, car il ne produit aucune erreur.
:::

:::erreur
**Mélanger opérateurs de nombres et de chaînes.** `[ "$age" = 18 ]` compare du texte (« 018 » ≠ « 18 »), `[ "$env" -eq "prod" ]` plante. Nombres → `-eq -gt` ; chaînes → `=` `!=`. L'inverse exact du réflexe PowerShell — vigilance de bilingue.
:::

:::erreur
**Tester une variable sans guillemets.** Si `$1` est vide, `[ $1 = "prod" ]` devient `[ = "prod" ]` → erreur de syntaxe à l'exécution. `[ "$1" = "prod" ]` reste valide même vide. Les guillemets, encore et toujours.
:::

:::erreur
**Ne pas contrôler les arguments d'un script destructeur.** Un `rm`, un `chown -R`, un déploiement : tout script à conséquences vérifie `$#`, l'existence des chemins (`-d`, `-f`) et refuse de continuer sinon (`exit 1`). Quatre lignes qui évitent les légendes tragiques.
:::

## Résumé

:::resume
- **`if [ condition ]; then … elif … else … fi`** — les **espaces dans `[ ]` sont obligatoires** (c'est une commande), et `exit 1` signale l'échec.
- Trois familles d'opérateurs : **nombres** (`-eq -gt -lt`), **chaînes** (`=` `!=` `-z`), **fichiers** (`-f -d -e -x`) — ne pas les mélanger.
- **`for x in liste/motif`** itère sur des mots ou des fichiers (`*.log`) ; arithmétique en `$(( ))`.
- **`while read -r ligne; do … done < fichier`** : le motif canonique de traitement ligne par ligne (ta liste de serveurs).
- **`case "$1" in start) … ;; esac`** : l'aiguillage lisible, omniprésent dans les scripts de service.
- Tout script sérieux **contrôle ses entrées** (`$#`, `-z`, `-d`) avant d'agir — surtout s'il détruit.
:::

## Validation

Tu es prêt pour la boîte à outils si tu peux : écrire un contrôle d'arguments de tête, corriger `[ $a=$b ]` en expliquant les deux fautes, choisir entre `-eq` et `=` sans hésiter, et dérouler la boucle `while read` sur un fichier de serveurs. La dernière leçon assemble tout : redirections, cron, et les motifs du script d'administration complet.
