---
id: auto.sh.outils
title: Redirections, cron et scripts robustes
order: 3
xp: 70
estimatedMinutes: 40
summary: Rediriger les flux, planifier avec cron, journaliser proprement — et les réflexes qui transforment un script jetable en outil de production.
skills:
  - id: auto.bash
    weight: 0.75
  - id: linux.services
    weight: 0.25
prerequisites: [auto.sh.controle]
---

## Introduction

Tu sais écrire un script qui décide et répète. Deux choses le séparent encore d'un vrai outil de production : savoir **où vont ses résultats** (les redirections de flux) et le faire tourner **sans toi** (la planification par cron). Ajoute quelques réflexes de robustesse — journaliser, échouer proprement, ne pas se répéter — et ton script cesse d'être un brouillon jetable pour devenir un outil sur lequel l'infrastructure peut compter.

C'est la leçon qui fait la différence entre « ça marche sur ma machine » et « ça tourne chaque nuit depuis deux ans ». Le lab qui suit en est l'incarnation : ton serveur web Ubuntu va se sauvegarder tout seul, chaque nuit, en journalisant ce qu'il fait — sans que tu aies à y penser.

:::objectifs
- Rediriger les flux : **stdout, stderr**, `>`, `>>`, `2>`, `&>` et `/dev/null`.
- Capturer une sortie dans une variable avec la **substitution de commande** `$(...)`.
- Planifier avec **cron** : lire une ligne crontab, `crontab -e`.
- Journaliser un script proprement (horodatage, fichier de log).
- Reconnaître les réflexes d'un script robuste : contrôle d'entrées, codes de sortie, `set -e`.
:::

## Théorie

### Les trois flux et les redirections

Toute commande Linux manipule trois flux : l'entrée (**stdin**, 0), la sortie normale (**stdout**, 1) et les erreurs (**stderr**, 2). Séparer les deux sorties est fondamental — les résultats d'un côté, les problèmes de l'autre :

| Redirection | Effet |
|---|---|
| `commande > fichier` | stdout **écrase** le fichier |
| `commande >> fichier` | stdout **ajoute** à la fin (le mode des journaux) |
| `commande 2> erreurs.log` | stderr seul vers un fichier |
| `commande > out.log 2>&1` | stdout **et** stderr vers le même fichier |
| `commande &> tout.log` | raccourci du précédent (stdout + stderr) |
| `commande > /dev/null 2>&1` | tout jeter (« le trou noir ») |

`/dev/null` est le « tout est fichier » poussé à l'absurde : un fichier spécial qui avale et oublie tout ce qu'on lui envoie. On y jette ce qu'on ne veut pas voir (« silence, sauf en cas d'erreur »). Et `>>` (ajouter) versus `>` (écraser) est une distinction vitale : un journal s'écrit **toujours** avec `>>`, sous peine d'effacer l'historique à chaque exécution.

### La substitution de commande

Capturer la sortie d'une commande *dans* une variable — l'outil qui rend les scripts vivants :

```bash
date_du_jour=$(date +%Y-%m-%d)          # 2026-07-11
nb_fichiers=$(ls /var/www/html | wc -l)  # combien de fichiers
archive="sauvegarde-$date_du_jour.tar.gz"
echo "Création de $archive ($nb_fichiers fichiers)"
```

`$(commande)` s'exécute et est remplacé par son résultat. C'est ainsi qu'on nomme une archive avec la date du jour, qu'on compte pour vérifier, qu'on construit dynamiquement — le pendant Bash des propriétés d'objet de PowerShell, en plus artisanal mais universel. (Tu croiseras aussi la vieille syntaxe à backticks `` `commande` `` ; préfère `$(...)`, plus lisible et imbricable.)

### cron : exécuter sans toi

**cron** est le planificateur de tâches de Linux — le pendant du Planificateur Windows. On édite sa table avec `crontab -e`, et chaque ligne suit le format à **cinq champs de temps** :

```
┌───── minute (0-59)
│ ┌───── heure (0-23)
│ │ ┌───── jour du mois (1-31)
│ │ │ ┌───── mois (1-12)
│ │ │ │ ┌───── jour de la semaine (0-6, 0=dimanche)
│ │ │ │ │
0 2 * * *  /opt/scripts/sauvegarde.sh >> /var/log/sauvegarde.log 2>&1
```

Cette ligne dit : « à **2h00**, tous les jours (`* * *`), lance le script et **ajoute** toute sa sortie au journal ». Quelques motifs à connaître :

| Ligne | Signification |
|---|---|
| `0 2 * * *` | tous les jours à 2h00 |
| `*/15 * * * *` | toutes les 15 minutes |
| `0 3 * * 0` | tous les dimanches à 3h00 |
| `0 9 1 * *` | le 1er de chaque mois à 9h00 |

Deux réflexes de pro non négociables : **rediriger la sortie vers un journal** (`>> log 2>&1`) — sinon cron t'envoie des mails ou, pire, perd tout en silence ; et **utiliser des chemins absolus** dans les scripts cron — l'environnement de cron est minimal, il ne connaît ni ton dossier courant, ni tous tes alias.

## Explication détaillée

### Journaliser proprement

Un script qui tourne sans toi doit **raconter ce qu'il fait** — c'est sa seule voix quand quelque chose échoue à 2h du matin. Le motif standard :

```bash
#!/bin/bash
LOG="/var/log/sauvegarde.log"

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG"
}

log "Début de la sauvegarde"
# ... travail ...
log "Sauvegarde terminée avec succès"
```

Une petite **fonction** `log()` qui horodate chaque message et l'ajoute au fichier : chaque exécution laisse une trace datée. Le jour où la sauvegarde échoue, le journal dit *quand* et *à quelle étape* — tu diagnostiques en trente secondes au lieu de deviner. (Les fonctions Bash se déclarent `nom() { ... }` et se rappellent par leur nom — tu viens d'en écrire une.)

### Les réflexes d'un script robuste

Ce qui distingue un script de production :

- **Contrôle des entrées** (leçon précédente) : vérifier `$#`, l'existence des chemins, refuser l'usage incorrect avec `exit 1`.
- **`set -euo pipefail`** en tête : `-e` stoppe le script à la première commande qui échoue (plus de « continuer sur du vide »), `-u` refuse les variables non définies (attrape les fautes de frappe), `pipefail` fait échouer un tube si une de ses étapes échoue. Trois options qui transforment un script laxiste en script rigoureux.
- **Des codes de sortie explicites** : `exit 0` en cas de succès, `exit 1` (ou plus) en cas d'échec — pour que cron, un autre script ou un système de supervision sachent si ça s'est bien passé.
- **Des variables en tête** pour les chemins et réglages : on modifie un paramètre à un seul endroit, jamais éparpillé dans le code.

### tar : l'outil de sauvegarde

La sauvegarde de fichiers sous Linux passe presque toujours par **tar** (assemble des fichiers en une archive) souvent combiné à la compression gzip :

```bash
tar -czf sauvegarde.tar.gz /var/www/html    # créer (c), compresser (z), fichier (f)
tar -tzf sauvegarde.tar.gz                    # lister le contenu (t) — vérifier
tar -xzf sauvegarde.tar.gz                    # extraire (x)
```

Retiens le trio **c**reate / e**x**tract / lis**t**e, et le `z` pour la compression gzip. Une sauvegarde qu'on ne sait pas *lister* et *restaurer* n'est pas une sauvegarde — c'est un espoir. Le lab te fera vérifier ton archive, pas seulement la créer.

## Exemples réels

### La sauvegarde qui écrasait ses propres archives

Un script de sauvegarde nommait son archive `sauvegarde.tar.gz` — sans date. Chaque nuit, la nouvelle **écrasait** la précédente. Le jour d'un incident, la seule archive disponible datait de la veille… et contenait déjà les fichiers corrompus. La correction tient dans une substitution de commande : `sauvegarde-$(date +%Y-%m-%d).tar.gz`. Une archive datée par jour, plus un nettoyage des archives de plus de 30 jours (`find /backups -mtime +30 -delete`), et la sauvegarde devient une vraie protection. La leçon : une sauvegarde se **pense** autant qu'elle se code.

### Le script cron muet

« La sauvegarde ne se fait plus depuis trois semaines » — découvert le jour d'un crash. Le script cron n'avait **aucune redirection de log** : quand un changement de chemin l'a cassé, cron a tenté d'envoyer un mail (jamais lu) et l'échec est passé totalement inaperçu. Avec `>> /var/log/sauvegarde.log 2>&1` et une fonction `log()`, l'échec aurait été visible dès la première nuit. Un script qui tourne sans toi doit crier quand il tombe — sinon son silence ressemble exactement à son succès.

## Erreurs fréquentes

:::erreur
**Confondre `>` et `>>`.** `>` écrase, `>>` ajoute. Un journal ou une accumulation s'écrit avec `>>` — sinon chaque exécution efface l'historique de la précédente. L'erreur qui vide silencieusement les logs.
:::

:::erreur
**Oublier de rediriger la sortie d'un script cron.** Sans `>> log 2>&1`, la sortie part dans un mail système jamais lu, et les erreurs deviennent invisibles. Un cron sans journal est un cron dont tu ignores s'il fonctionne. Redirige toujours.
:::

:::erreur
**Utiliser des chemins relatifs dans un script cron.** cron s'exécute avec un environnement minimal et un dossier courant imprévisible. `./script.sh` ou `mon-fichier.txt` échouent ; `/opt/scripts/script.sh` et chemins absolus partout fonctionnent.
:::

:::erreur
**Croire qu'une sauvegarde créée est une sauvegarde valide.** Une archive jamais listée ni restaurée peut être vide, corrompue, ou incomplète. Toute procédure de sauvegarde inclut un test de restauration — l'archive qu'on n'a jamais rouverte est une fausse sécurité.
:::

## Résumé

:::resume
- Flux : **stdout (1)** et **stderr (2)** ; `>` écrase, **`>>` ajoute** (journaux), `2>&1` fusionne, `&>` raccourci, `/dev/null` jette tout.
- **Substitution `$(commande)`** : capturer une sortie dans une variable (dater une archive, compter, construire dynamiquement).
- **cron** planifie : 5 champs `min heure jour mois jour-semaine`, `crontab -e` ; toujours **rediriger vers un log** et **chemins absolus**.
- Script robuste : contrôle d'entrées, **`set -euo pipefail`**, codes de sortie explicites, variables de config en tête, fonction **`log()`** horodatée.
- Sauvegarde : **`tar -czf`** (créer), `-tzf` (lister), `-xzf` (extraire) ; une sauvegarde se **teste**, dater les archives, purger les anciennes.
:::

## Validation

Tu es prêt pour le lab si tu peux : expliquer la différence entre `>` et `>>`, écrire une ligne cron « tous les jours à 2h avec journalisation », capturer la date dans une variable pour nommer une archive, et citer deux réflexes d'un script robuste. Place à la pratique : ton serveur Ubuntu va se sauvegarder tout seul, chaque nuit — l'aboutissement de tout ce que tu as appris en Bash.
