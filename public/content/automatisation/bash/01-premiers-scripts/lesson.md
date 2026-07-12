---
id: auto.sh.bases
title: Premiers scripts Bash
order: 1
xp: 70
estimatedMinutes: 35
summary: Du fichier texte au programme — shebang, variables, guillemets, arguments et codes de retour. Les fondations de tout script Linux.
skills:
  - id: auto.bash
    weight: 1
  - id: linux.cli
    weight: 0.25
prerequisites: [linux.f.admin]
---

## Introduction

Tu tapes des commandes Linux une par une. Un **script Bash**, c'est ces mêmes commandes rangées dans un fichier, exécutées d'un trait — avec des variables, des décisions et des boucles en plus. Rien de nouveau conceptuellement : tu as déjà vécu exactement ce passage avec PowerShell. Même promesse (écrire une fois, exécuter cent fois), même bénéfice (zéro erreur de fatigue), autre grammaire.

Et cette grammaire compte : Bash est **partout**. Scripts de démarrage, tâches planifiées, déploiements, conteneurs Docker, pipelines CI/CD — le monde Linux entier est cimenté au Bash. C'est aussi un langage plein de pièges de syntaxe célèbres (l'espace autour du `=`, les guillemets…) : cette leçon te les fait rencontrer en terrain contrôlé, une bonne fois pour toutes.

:::objectifs
- Créer un script exécutable : **shebang**, `chmod +x`, `./script.sh`.
- Déclarer et utiliser des **variables** — et éviter LE piège de l'espace autour du `=`.
- Maîtriser les **guillemets** : simples (littéral) vs doubles (expansion).
- Recevoir des **arguments** (`$1`, `$#`, `$@`) et lire une saisie (`read`).
- Exploiter les **codes de retour** (`$?`) — le langage de la réussite et de l'échec.
:::

## Théorie

### L'anatomie d'un script

```bash
#!/bin/bash
# sauvegarde.sh — mon premier script
echo "Bonjour depuis mon script !"
```

Trois éléments fondateurs :

- **Le shebang** `#!/bin/bash`, obligatoirement en **première ligne** : il dit au système quel interpréteur exécute le fichier. Sans lui, le script peut être lancé par le mauvais shell et se comporter bizarrement.
- **Les commentaires** (`#`) : tout script sérieux commence par dire ce qu'il fait — souviens-toi de la leçon PowerShell, la règle est universelle.
- **L'exécution** : un fichier texte ne s'exécute pas tout seul. Il faut le bit `x` (leçon permissions !) puis l'appeler par son chemin :

```bash
chmod +x sauvegarde.sh
./sauvegarde.sh
```

Le `./` est obligatoire pour un script du dossier courant : contrairement à Windows, Linux ne cherche **pas** les exécutables dans le dossier courant (sécurité) — il ne cherche que dans le `PATH`.

### Les variables — et LE piège

```bash
serveur="srv-web01"
dossier_source="/var/www/html"
echo "Sauvegarde de $dossier_source sur $serveur"
```

Règles non négociables :

- **Aucun espace autour du `=`.** `serveur = "srv-web01"` est une **erreur** : Bash croit que tu lances une commande nommée `serveur`. C'est LE piège n°1 du débutant, à l'opposé exact de la tolérance de PowerShell.
- On **assigne** sans `$` (`serveur=...`), on **utilise** avec `$` (`$serveur`).
- Réflexe de pro : **toujours entourer les variables de guillemets doubles** à l'usage — `"$dossier_source"`. Si la valeur contient un espace, la variable non protégée explose en plusieurs mots et ton script part en vrille.

### Guillemets simples ou doubles ?

La distinction qui pilote tout Bash :

| Écriture | Résultat | Usage |
|---|---|---|
| `"Bonjour $USER"` | `Bonjour mergim` — les variables **s'expansent** | Le cas général |
| `'Bonjour $USER'` | `Bonjour $USER` — tout est **littéral** | Quand tu veux le texte brut |

Doubles = Bash remplace les `$variables` dedans ; simples = rien n'est interprété. En cas de doute : doubles. Les simples servent quand le `$` doit rester un `$` (motifs `awk`, expressions régulières…).

## Explication détaillée

### Les arguments : paramétrer sans modifier

Un script utile se paramètre à l'appel, comme les cmdlets ont des paramètres :

```bash
#!/bin/bash
# usage : ./salut.sh Mergim Lyon
echo "Script lancé : $0"      # $0 = le nom du script
echo "Bonjour $1 de $2 !"     # $1, $2 = 1er et 2e argument
echo "Nombre d'arguments : $#"
echo "Tous les arguments : $@"
```

`$1` à `$9` : les arguments positionnels ; `$#` : leur nombre (parfait pour vérifier l'usage) ; `$@` : tous à la fois (pour les transmettre à une autre commande). Un script qui exige un argument commence presque toujours par un contrôle sur `$#` — tu l'écriras dès la prochaine leçon, quand tu auras le `if`.

Pour une saisie interactive :

```bash
read -p "Nom du serveur à sauvegarder : " serveur
echo "OK, je sauvegarde $serveur"
```

### Le code de retour : le langage de la réussite

Chaque commande Linux se termine par un **code de retour** : **0 = succès**, tout autre nombre = échec. La variable spéciale `$?` contient celui de la dernière commande :

```bash
ping -c 1 srv-web01 > /dev/null
echo $?     # 0 si le serveur répond, autre chose sinon
```

C'est la colonne vertébrale de l'automatisation : les scripts, les conditions (`if`), les chaînages (`&&`, `||`) et même cron raisonnent en codes de retour. Deux chaînages à connaître dès maintenant :

```bash
apt update && apt upgrade      # la 2e commande NE s'exécute QUE si la 1re réussit
systemctl start nginx || echo "Échec du démarrage !"   # la 2e QUE si la 1re échoue
```

`&&` = « et si ça marche », `||` = « ou sinon ». Deux opérateurs, et déjà de la logique de script en une ligne.

## Exemples réels

### Le script d'accueil du nouveau serveur

Chaque nouveau serveur Linux de l'équipe reçoit le même rituel : mise à jour, installation des outils de base, création du dossier de travail. Trois commandes répétées à la main sur chaque machine… jusqu'au jour où quelqu'un les met dans `prepare-serveur.sh` :

```bash
#!/bin/bash
# prepare-serveur.sh — préparation standard d'un serveur Delacroix
apt update && apt upgrade -y
apt install -y htop curl git
mkdir -p /opt/delacroix/scripts
echo "Serveur préparé le $(date)"
```

Désormais : `sudo ./prepare-serveur.sh`, dix secondes, identique partout. Le premier script d'une équipe est presque toujours celui-là — la checklist d'installation devenue exécutable.

### L'espace qui a coûté une heure

Un débutant écrit `sauvegarde_dir = "/backups"` et lance son script : `sauvegarde_dir : commande introuvable`. Il cherche une faute dans ses chemins, ses droits, réinstalle même tar… L'erreur : **les espaces autour du `=`**. Bash a interprété `sauvegarde_dir` comme une commande à exécuter avec deux arguments. Une heure perdue pour deux espaces — et plus jamais ensuite, car ce message d'erreur (`commande introuvable` sur un nom de variable) se reconnaît à vie.

## Erreurs fréquentes

:::erreur
**Des espaces autour du `=`.** `var = "valeur"` fait chercher une commande nommée `var`. L'assignation Bash s'écrit collée : `var="valeur"`. Le message « commande introuvable » sur un nom de variable = ce piège, à tous les coups.
:::

:::erreur
**Des variables sans guillemets.** `rm $dossier/old` avec `dossier="mes documents"` supprime `mes` puis `documents/old`… Toujours `"$dossier"` — les guillemets doubles protègent des espaces et des valeurs vides. Réflexe absolu dans un script.
:::

:::erreur
**Oublier le shebang ou le `./`.** Sans `#!/bin/bash`, le script peut tourner sous un autre shell (comportements différents). Sans `./`, « commande introuvable » : Linux ne cherche pas dans le dossier courant. Et sans `chmod +x`, « permission denied » — tu connais la chanson.
:::

:::erreur
**Ignorer les codes de retour.** Un script qui enchaîne des commandes sans vérifier `$?` (ou sans `&&`) continue aveuglément après un échec — et sauvegarde du vide, ou configure à moitié. La réussite se vérifie, elle ne se suppose pas.
:::

## Résumé

:::resume
- Un script = **shebang** `#!/bin/bash` en 1re ligne + commandes + commentaires ; exécution : `chmod +x` puis `./script.sh`.
- Variables : **assignation sans espaces** (`var="valeur"`), usage avec `$` et **toujours entre guillemets doubles** (`"$var"`).
- Guillemets **doubles** = les `$variables` s'expansent ; **simples** = tout littéral. En cas de doute : doubles.
- Arguments : `$1`…`$9`, `$#` (nombre), `$@` (tous), `$0` (nom du script) ; saisie : `read -p`.
- **Code de retour** : 0 = succès, `$?` le contient ; `&&` (si succès) et `||` (si échec) chaînent avec logique.
:::

## Validation

Tu es prêt pour les structures de contrôle si tu peux : écrire de tête un script de trois lignes avec shebang et variable, expliquer pourquoi `var = 1` échoue, prédire la sortie de `'$USER'` vs `"$USER"`, et chaîner deux commandes avec `&&`. La suite : le `if` et les boucles — là où tes scripts commencent à décider.
