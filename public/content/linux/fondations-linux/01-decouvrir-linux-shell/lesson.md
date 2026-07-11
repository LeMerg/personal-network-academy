---
id: linux.f.shell
title: Découvrir Linux et le shell
order: 1
xp: 60
estimatedMinutes: 35
summary: Pourquoi Linux règne sur les serveurs, la philosophie « tout est fichier », et les commandes de survie pour naviguer, lire et chercher.
skills:
  - id: linux.cli
    weight: 1
prerequisites: []
---

## Introduction

Tu maîtrises Windows Server. Il est temps de découvrir celui qui fait tourner l'autre moitié du monde — et de loin la majorité de l'internet : **Linux**. Les serveurs web, les bases de données, les conteneurs Docker, le cloud, les équipements réseau, ton futur Raspberry Pi : partout, du Linux. Un administrateur qui ne connaît que Windows se ferme la moitié des portes du métier.

La grande différence culturelle t'attend dès la première minute : sur Linux, **le clavier prime sur la souris**. Pas par archaïsme, mais par efficacité — une commande se scripte, se répète, se documente, se transmet. Un serveur Linux n'a même souvent aucune interface graphique : juste un shell, une invite qui attend tes ordres. Cette leçon t'apprend à ne plus en avoir peur, et même à l'aimer.

:::objectifs
- Situer Linux : noyau, distributions, et sa domination sur les serveurs.
- Comprendre la philosophie fondatrice : **« tout est fichier »**.
- Naviguer dans l'arborescence : `pwd`, `ls`, `cd`, chemins absolus et relatifs.
- Lire et chercher : `cat`, `less`, `grep`, et les tubes (`|`) hérités de ta logique PowerShell.
- Se repérer et se dépanner seul : `man`, `--help`, complétion par Tab.
:::

## Théorie

### Noyau, distributions, familles

**Linux** désigne à l'origine un **noyau** (le cœur du système, créé par Linus Torvalds en 1991). Autour de lui, des organisations assemblent des **distributions** : le noyau + des outils + un gestionnaire de paquets + une politique de mises à jour. Les grandes familles à connaître :

| Famille | Distributions | Terrain de prédilection |
|---|---|---|
| **Debian** | Debian, **Ubuntu**, Linux Mint | Serveurs web, cloud, débutants (Ubuntu) |
| **Red Hat** | RHEL, **Rocky Linux**, Fedora, CentOS | Entreprises, environnements critiques |
| **Arch** | Arch, Manjaro | Passionnés, personnalisation extrême |

Pour apprendre — et pour ce module — **Ubuntu Server** est le choix idéal : gratuit, très documenté, immense communauté. Les commandes de base sont identiques partout ; seule la gestion des paquets diffère un peu entre familles (on y reviendra).

### « Tout est fichier »

C'est LA philosophie de Linux, et elle explique une bonne partie de sa cohérence : **presque tout se manipule comme un fichier**. Un document, bien sûr — mais aussi un disque dur (`/dev/sda`), un processus, une carte réseau, un flux de données, même le générateur de nombres aléatoires (`/dev/random`). Conséquence pratique : les mêmes outils (lire, écrire, rediriger) fonctionnent sur *tout*. Apprends à manipuler des fichiers, et tu sais manipuler le système entier.

### Le shell : ton interlocuteur

Le **shell** est le programme qui interprète tes commandes. Le plus répandu est **Bash** (*Bourne Again Shell*). L'invite type ressemble à :

```
mergim@srv-web:~$
  │       │      │ └ $ = utilisateur normal (# = root)
  │       │      └ ~ = répertoire courant (~ = dossier personnel)
  │       └ nom de la machine
  └ utilisateur connecté
```

Lire l'invite est déjà un réflexe de survie : le `$` te dit que tu es un utilisateur normal (prudence limitée), le `#` que tu es **root** (le super-administrateur, pouvoir total — donc danger total).

## Explication détaillée

### Naviguer : les quatre commandes de base

```bash
pwd                 # print working directory : où suis-je ?
ls                  # lister le contenu du dossier
ls -l               # format détaillé (droits, taille, date)
ls -la              # + fichiers cachés (ceux commençant par .)
cd /var/log         # se déplacer (chemin absolu, part de la racine /)
cd logs             # chemin relatif (à partir d'où je suis)
cd ..               # remonter d'un niveau
cd ~                # revenir à mon dossier personnel
cd -                # revenir au dossier précédent
```

Point crucial pour un habitué de Windows : le séparateur est le **slash `/`** (pas l'antislash `\`), et Linux est **sensible à la casse** — `Fichier.txt` et `fichier.txt` sont deux fichiers différents. La racine unique est `/` (il n'y a pas de « C: », « D: » : les disques se *montent* dans l'arborescence — leçon suivante).

**Chemin absolu vs relatif** : un chemin qui commence par `/` part de la racine (`/var/log/syslog`) — non ambigu, valable partout. Un chemin sans `/` initial part de ta position actuelle (`logs/syslog`) — pratique, mais dépend d'où tu es.

### Lire et chercher

```bash
cat fichier.txt         # affiche tout le fichier d'un coup (pour les courts)
less fichier.txt        # affiche page par page (flèches, q pour quitter) — pour les longs
head -n 20 fichier      # les 20 premières lignes
tail -n 20 fichier      # les 20 dernières
tail -f /var/log/syslog # SUIT le fichier en temps réel (Ctrl+C pour arrêter)
grep "erreur" fichier   # affiche les lignes contenant « erreur »
grep -i "erreur" fichier -r . # -i insensible à la casse, -r récursif dans un dossier
```

`tail -f` est un réflexe d'or : regarder un journal défiler *en direct* pendant qu'on reproduit un problème. Et `grep` est l'outil de recherche universel — tu le combineras sans cesse avec les tubes.

### Les tubes : la logique du pipeline, en texte

Tu connais déjà l'idée grâce à PowerShell : le tube `|` envoie la sortie d'une commande vers l'entrée de la suivante. La différence — fondamentale — c'est que sous Linux, **ce sont des lignes de texte** qui circulent, pas des objets.

```bash
ls -l /etc | grep ".conf"          # les fichiers .conf de /etc
cat /var/log/syslog | grep "error" | wc -l   # compter les lignes d'erreur
history | grep "ssh"               # retrouver mes commandes ssh passées
```

Cette différence texte/objet est le grand contraste avec PowerShell : ici, on découpe et on filtre du texte avec `grep`, `cut`, `awk`, `sort`, `uniq`. C'est plus rustique, mais universel et d'une souplesse redoutable — c'est la culture Unix, vieille de cinquante ans et toujours vivante.

### Se dépanner seul

```bash
man ls              # le manuel complet d'une commande (q pour quitter)
ls --help           # l'aide rapide (résumé des options)
```

Comme le trio de découverte de PowerShell, `man` et `--help` te rendent autonome : aucune commande Linux ne s'apprend par cœur, elle se consulte. Et la touche **Tab** complète commandes, fichiers et chemins — indispensable, elle t'évite les fautes de frappe et t'apprend ce qui existe.

## Exemples réels

### Le premier diagnostic sur un serveur inconnu

On te donne l'accès SSH à un serveur qui « rame ». Aucune interface, juste l'invite. Tes premiers réflexes, en texte pur :

```bash
pwd ; ls -la              # où suis-je, qu'y a-t-il
tail -f /var/log/syslog   # que raconte le système en direct
grep -i "error" /var/log/syslog | tail -20  # les 20 dernières erreurs
```

En trois commandes, tu as un point de départ — sans jamais lever la main du clavier. C'est ce que fait un administrateur Linux cent fois par jour, et ce qui semble hostile au début devient vite plus rapide que n'importe quelle interface graphique.

### La casse qui pique

Un débutant venu de Windows crée un script `Backup.sh`, puis tape `bash backup.sh` — « fichier introuvable ». Panique. La cause : Linux distingue majuscules et minuscules. `Backup.sh` ≠ `backup.sh`. Une fois le réflexe acquis (et la complétion par Tab adoptée, qui respecte la casse automatiquement), l'erreur disparaît. C'est le premier mur culturel de tout windowsien — et il tombe en une leçon.

## Erreurs fréquentes

:::erreur
**Utiliser l'antislash `\` comme séparateur.** Sous Linux, c'est le slash `/`. L'antislash sert à « échapper » des caractères. Chemins : `/var/log/syslog`, jamais `\var\log`.
:::

:::erreur
**Ignorer la sensibilité à la casse.** `Fichier`, `fichier` et `FICHIER` sont trois noms différents. C'est la source n°1 des « ça marche pas » d'un débutant venu de Windows. Réflexe : la touche Tab, qui complète avec la casse exacte.
:::

:::erreur
**Faire `cat` sur un énorme fichier.** `cat` déverse tout d'un coup et noie ton terminal (voire le fait ramer). Pour un gros fichier : `less` (navigation page par page) ou `tail`/`head` (les extrémités). `cat` est pour les fichiers courts.
:::

:::erreur
**Croire qu'il faut tout mémoriser.** Personne ne connaît toutes les options par cœur. `man`, `--help` et Tab sont tes outils permanents. Savoir *chercher* vaut mieux que savoir *réciter* — exactement comme en PowerShell.
:::

## Résumé

:::resume
- **Linux** = un noyau + des **distributions** (familles Debian/Ubuntu, Red Hat/Rocky, Arch) ; pour apprendre : **Ubuntu Server**.
- Philosophie **« tout est fichier »** : les mêmes outils manipulent documents, disques, processus, réseau.
- Le **shell** (Bash) interprète tes commandes ; l'invite indique l'utilisateur, la machine, le dossier, et `$` (normal) vs `#` (**root**).
- Naviguer : `pwd`, `ls -la`, `cd` (chemins **absolus** `/…` ou relatifs) ; séparateur **`/`**, **sensible à la casse**.
- Lire/chercher : `cat`/`less`/`head`/`tail -f`, `grep`, et les **tubes `|`** qui font circuler du **texte** (contraste avec les objets PowerShell).
- Autonomie : `man`, `--help`, **Tab**.
:::

## Validation

Tu es prêt pour la suite si tu peux : expliquer « tout est fichier » avec un exemple, décrire un chemin absolu vs relatif, et composer une chaîne qui compte les lignes d'erreur d'un journal (`grep` + `wc -l` reliés par un tube). La leçon suivante entre dans le cœur du système : l'arborescence et le modèle de permissions — là où Linux devient rigoureux.
