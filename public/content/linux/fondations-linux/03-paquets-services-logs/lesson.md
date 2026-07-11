---
id: linux.f.admin
title: Paquets, services et journaux
order: 3
xp: 70
estimatedMinutes: 40
summary: Les gestes du quotidien — installer avec apt, piloter les services avec systemctl, lire les journaux avec journalctl, et se connecter en SSH.
skills:
  - id: linux.services
    weight: 1
  - id: linux.cli
    weight: 0.25
prerequisites: [linux.f.droits]
---

## Introduction

Tu sais naviguer et gérer les droits. Il te manque les trois gestes qui remplissent la journée d'un administrateur Linux : **installer** des logiciels, **piloter** les services qui tournent, et **lire** les journaux quand quelque chose ne va pas. Ajoute la connexion **SSH** — la porte d'entrée de tout serveur — et tu as la trousse à outils complète pour administrer une machine réelle.

Ces gestes ont un équivalent direct dans le monde Windows que tu connais : `apt` est le cousin des rôles et fonctionnalités, `systemctl` est le `services.msc` de Linux, `journalctl` est son observateur d'événements, et SSH est le RDP de l'administration à distance — en mieux, car conçu pour le clavier et le script. Tu vas retrouver des réflexes familiers dans une grammaire nouvelle.

:::objectifs
- Installer, mettre à jour et supprimer des logiciels avec **`apt`** (famille Debian/Ubuntu).
- Piloter les services avec **`systemctl`** : status, start, stop, enable.
- Lire les journaux avec **`journalctl`** et dans `/var/log`.
- Se connecter à distance en **SSH** et comprendre l'authentification par clé.
- Surveiller la machine : `top`, `df`, `free`, `ps`.
:::

## Théorie

### Installer des logiciels : apt

Fini le « télécharger un .exe sur un site ». Sous Linux, les logiciels viennent de **dépôts** — des catalogues officiels signés et vérifiés — via un **gestionnaire de paquets**. Sur Ubuntu/Debian, c'est **`apt`** :

```bash
sudo apt update                  # rafraîchir la liste des paquets disponibles
sudo apt upgrade                 # mettre à jour tout ce qui est installé
sudo apt install nginx           # installer un paquet (et ses dépendances)
sudo apt remove nginx            # désinstaller
apt search web server            # chercher un paquet
```

Le réflexe à ancrer : **toujours `apt update` avant `apt install`** (sinon tu installes depuis une liste périmée). `apt` gère automatiquement les **dépendances** — installer nginx tire tout ce dont il a besoin. C'est plus sûr et plus simple que Windows : les logiciels sont vérifiés, centralisés, et se mettent à jour tous ensemble d'une commande.

:::info
Les familles Red Hat (Rocky, RHEL, Fedora) utilisent **`dnf`** (ou `yum`) au lieu d'`apt` : `sudo dnf install nginx`. La logique est identique, seule la commande change. Savoir qu'il existe deux grandes familles t'évite d'être perdu sur une distribution inconnue.
:::

### Piloter les services : systemctl

Un **service** (ou *daemon*) est un programme qui tourne en arrière-plan : serveur web, base de données, SSH… Le chef d'orchestre s'appelle **systemd**, et on le pilote avec **`systemctl`** :

```bash
sudo systemctl status nginx      # état : actif ? depuis quand ? dernières lignes de log
sudo systemctl start nginx       # démarrer maintenant
sudo systemctl stop nginx        # arrêter
sudo systemctl restart nginx     # redémarrer (après un changement de config)
sudo systemctl enable nginx      # démarrage AUTOMATIQUE au boot
sudo systemctl disable nginx     # ne plus démarrer au boot
```

La distinction **start vs enable** est capitale et piège tout le monde : `start` démarre le service **maintenant** (mais il ne reviendra pas après un redémarrage) ; `enable` le programme pour **démarrer au boot** (mais ne le lance pas tout de suite). Pour un service en production, on veut **les deux** : `enable --now` fait d'ailleurs les deux d'un coup. Le classique du débutant : installer un service, oublier `enable`, et le voir disparaître au premier redémarrage.

### Lire les journaux : journalctl et /var/log

Quand un service dysfonctionne, la réponse est dans les journaux. Deux sources :

```bash
sudo journalctl -u nginx         # les logs du service nginx (systemd)
sudo journalctl -u nginx -f      # ...en temps réel (comme tail -f)
sudo journalctl -xe              # les erreurs récentes du système, détaillées
tail -f /var/log/syslog          # le journal système général
cat /var/log/nginx/error.log     # les logs applicatifs propres à nginx
```

`journalctl -u <service>` est ton premier réflexe de diagnostic : il te montre exactement ce que le service a raconté, y compris pourquoi il a refusé de démarrer. Et `status` (vu plus haut) affiche déjà les dernières lignes — souvent, la cause d'une panne y est écrite noir sur blanc.

## Explication détaillée

### SSH : la porte d'entrée

**SSH** (*Secure Shell*) est le protocole qui te permet de piloter un serveur à distance, en toute sécurité (chiffré), depuis ton poste. C'est ainsi que 99 % des serveurs Linux du monde sont administrés — ils n'ont souvent aucun écran.

```bash
ssh mergim@192.168.1.50          # se connecter (demande le mot de passe)
ssh mergim@srv-web.delacroix.fr  # par nom si le DNS résout
```

Depuis **Windows**, SSH est intégré : ouvre PowerShell ou le Terminal et tape la même commande `ssh mergim@…`. Plus besoin de PuTTY. Le pont entre tes deux mondes est direct.

**L'authentification par clé** — la bonne pratique qui remplace le mot de passe :

- Tu génères une **paire de clés** (`ssh-keygen`) : une **privée** (qui ne quitte jamais ton poste, à protéger comme un secret) et une **publique** (que tu déposes sur les serveurs).
- Le serveur reconnaît ta clé publique et te laisse entrer sans mot de passe — plus pratique *et* plus sûr (une clé ne se devine pas, ne se tape pas, ne se rejoue pas).
- En production, on **désactive carrément l'authentification par mot de passe** : seules les clés sont acceptées, ce qui élimine les attaques par force brute. Le lien avec ton module durcissement est direct.

### Surveiller la machine

Les commandes de « prise de pouls » d'un serveur :

```bash
top          # processus en temps réel (CPU, mémoire) — q pour quitter (htop, plus lisible, s'installe)
df -h        # espace disque par partition (-h = lisible : Go, Mo)
free -h      # mémoire vive utilisée / disponible
ps aux       # liste complète des processus (souvent avec | grep)
uptime       # depuis quand la machine tourne, et sa charge
```

`df -h` répond à « le disque est-il plein ? » (cause n°1 de pannes bizarres), `top`/`free` à « qu'est-ce qui consomme ? ». Ce sont les premières commandes qu'on lance sur un serveur qui se plaint.

## Exemples réels

### Le déploiement d'un serveur web en cinq commandes

Monter un serveur web fonctionnel sur un Ubuntu neuf :

```bash
sudo apt update
sudo apt install nginx -y
sudo systemctl enable --now nginx    # démarrer ET activer au boot
sudo systemctl status nginx          # vérifier : « active (running) »
```

Quatre commandes, et un serveur web tourne, survivra aux redémarrages, et se relancera seul. La même opération sur Windows demanderait un assistant graphique et plusieurs redémarrages. La densité de l'administration Linux est là — et c'est exactement ce que tu feras au lab.

### Le service qui « ne démarre pas »

`sudo systemctl start monapp` → l'invite rend la main, mais `status` affiche « failed ». Réflexe immédiat : `sudo journalctl -u monapp -xe`. Le journal révèle « Permission denied: /var/www/data ». Ce n'est pas systemd le coupable, c'est une permission (leçon précédente !) : `chown` sur le dossier, `restart`, et le service démarre. Les journaux ne mentent jamais — c'est toujours la première chose à lire, jamais la dernière.

## Erreurs fréquentes

:::erreur
**Oublier `apt update` avant d'installer.** Sans lui, `apt` travaille sur une liste de paquets périmée : installation d'une vieille version, ou « paquet introuvable » alors qu'il existe. `sudo apt update` d'abord, toujours.
:::

:::erreur
**Confondre `start` et `enable`.** `start` = maintenant (mais pas après reboot) ; `enable` = au démarrage (mais pas maintenant). Un service de production a besoin des deux : `systemctl enable --now`. Oublier `enable`, c'est le service qui disparaît au premier redémarrage.
:::

:::erreur
**Redémarrer un service sans lire ses logs après un échec.** `status` et `journalctl -u <service>` disent *pourquoi* ça a échoué, souvent en toutes lettres. Diagnostiquer, c'est lire le journal — pas redémarrer en boucle en espérant.
:::

:::erreur
**Se connecter en SSH par mot de passe en production.** Les serveurs exposés subissent des milliers de tentatives par jour. L'authentification par clé (et la désactivation du mot de passe) élimine la force brute. La commodité rejoint ici la sécurité.
:::

## Résumé

:::resume
- **`apt`** (Debian/Ubuntu) installe depuis des dépôts signés, dépendances comprises : `sudo apt update` **puis** `install`. (Famille Red Hat : `dnf`.)
- **`systemctl`** pilote les services : `status`, `start`, `stop`, `restart`, et **`enable`** (démarrage au boot). Production = `enable --now` (les deux).
- Diagnostic : **`journalctl -u <service>`** (et `-f` en direct), `systemctl status`, et `/var/log`. Toujours lire le journal en premier.
- **SSH** administre à distance (intégré à Windows) ; l'**authentification par clé** (privée/publique) remplace le mot de passe — plus sûr, et à imposer en production.
- Prise de pouls : **`df -h`** (disque), **`top`/`free -h`** (CPU/mémoire), `ps aux`, `uptime`.
:::

## Validation

Tu es prêt pour le lab si tu peux : dérouler l'installation + activation d'un service en trois commandes, expliquer la différence start/enable, et dire quelle commande consulter en premier quand un service refuse de démarrer. Place à la pratique : tu montes un vrai serveur Ubuntu et tu le pilotes en SSH depuis ton Windows.
