---
id: net.adr.subnetting
title: Le subnetting pas à pas
order: 2
xp: 80
estimatedMinutes: 45
summary: Découper un réseau en sous-réseaux, calculer réseau/broadcast/plage de n'importe quelle adresse — la méthode de l'incrément, sans calculatrice.
skills:
  - id: net.subnetting
    weight: 1
  - id: net.ipv4
    weight: 0.25
prerequisites: [net.adr.ipv4]
---

## Introduction

Le subnetting — découper un grand réseau en plusieurs petits — est la compétence signature de l'administrateur réseau. C'est elle qu'on teste en entretien, elle qu'exigent le CCNA et tous les examens sérieux, elle dont tu te sers pour concevoir le moindre réseau d'entreprise.

Bonne nouvelle : malgré sa réputation, le subnetting se réduit à **une seule méthode mécanique** qu'on va répéter jusqu'à l'automatisme. Pas de par cœur au-delà des puissances de 2, pas de calculatrice. À la fin de cette leçon, tu répondras en moins de 30 secondes à « quel est le réseau de 10.130.50.60/20 ? ».

:::objectifs
- Expliquer pourquoi on découpe les réseaux (sécurité, broadcast, organisation).
- Calculer le nombre de sous-réseaux et d'hôtes pour n'importe quel masque.
- Trouver l'**incrément** d'un masque et lister les sous-réseaux qu'il génère.
- Déterminer réseau, broadcast et plage utilisable de n'importe quelle adresse en CIDR.
- Choisir le bon masque pour un besoin donné (« il me faut 500 hôtes »).
:::

## Théorie

### Pourquoi découper ?

Un réseau plat de 1000 machines, c'est : un seul domaine de broadcast (chaque annonce ARP dérange tout le monde), aucune séparation entre services (la compta voit les caméras), et un dépannage impossible. On découpe pour **limiter les broadcasts**, **cloisonner par fonction** (sécurité), et **structurer** l'adressage (un site = une plage, lisible dans les tables de routage).

### Le principe : emprunter des bits d'hôte

Pour découper, on **déplace la frontière réseau/hôte vers la droite** : on emprunte des bits à la partie hôte pour créer des identifiants de sous-réseau.

```
Réseau de départ : 192.168.1.0/24  (8 bits d'hôte)

On emprunte 2 bits → /26 :
  2² = 4 sous-réseaux
  6 bits d'hôte restants → 2⁶ − 2 = 62 hôtes chacun
```

Les deux formules à graver :

- **Nombre de sous-réseaux** = 2^(bits empruntés)
- **Hôtes par sous-réseau** = 2^(bits d'hôte restants) − 2

### L'incrément : la clé de tous les calculs

L'**incrément** (ou « magic number ») est le pas entre deux sous-réseaux consécutifs. Il se calcule dans l'octet où s'arrête le masque :

**Incrément = 256 − valeur du masque dans l'octet concerné**

| CIDR | Masque | Octet concerné | Incrément |
|---|---|---|---|
| /26 | 255.255.255.**192** | 4ᵉ | 256 − 192 = **64** |
| /27 | 255.255.255.**224** | 4ᵉ | 256 − 224 = **32** |
| /28 | 255.255.255.**240** | 4ᵉ | 256 − 240 = **16** |
| /20 | 255.255.**240**.0 | 3ᵉ | 256 − 240 = **16** (dans le 3ᵉ octet) |
| /22 | 255.255.**252**.0 | 3ᵉ | 256 − 252 = **4** (dans le 3ᵉ octet) |

Les sous-réseaux démarrent à 0 et avancent par pas d'incrément : un /26 sur 192.168.1.0 donne `.0`, `.64`, `.128`, `.192`.

:::astuce
Pour retrouver un masque de tête : chaque bit emprunté ajoute sa valeur en partant de 128. /25 → 128 ; /26 → 128+64 = 192 ; /27 → +32 = 224 ; /28 → +16 = 240 ; /29 → +8 = 248 ; /30 → +4 = 252.
:::

## Explication détaillée

### La méthode universelle en 4 étapes

Pour toute question du type « donne le réseau, le broadcast et la plage de `A.B.C.D/n` » :

1. **Localise l'octet intéressant** : celui où le masque n'est ni 255 ni 0.
2. **Calcule l'incrément** : 256 − masque dans cet octet.
3. **Trouve le sous-réseau** : le plus grand multiple de l'incrément ≤ à la valeur de l'adresse dans cet octet.
4. **Déduis le broadcast** : début du sous-réseau suivant − 1. La plage utilisable est tout ce qu'il y a entre les deux.

### Exemple guidé 1 — dans le 4ᵉ octet

**Question : réseau et broadcast de `192.168.1.100/26` ?**

1. /26 → masque 255.255.255.192 → octet intéressant : le 4ᵉ.
2. Incrément = 256 − 192 = 64 → sous-réseaux : 0, 64, 128, 192.
3. 100 est entre 64 et 128 → réseau = **192.168.1.64**.
4. Broadcast = 128 − 1 → **192.168.1.127**. Plage utilisable : **.65 à .126** (62 hôtes).

### Exemple guidé 2 — dans le 3ᵉ octet (le cas qui piège)

**Question : réseau et broadcast de `10.130.50.60/20` ?**

1. /20 → masque 255.255.240.0 → octet intéressant : le **3ᵉ**.
2. Incrément = 256 − 240 = 16 → sous-réseaux dans le 3ᵉ octet : 0, 16, 32, **48**, 64…
3. Le 3ᵉ octet de l'adresse vaut 50, entre 48 et 64 → réseau = **10.130.48.0**.
4. Sous-réseau suivant : 10.130.64.0 → broadcast = **10.130.63.255**. Plage : 10.130.48.1 à 10.130.63.254 (2¹² − 2 = 4094 hôtes).

Quand l'octet intéressant n'est pas le dernier, tout ce qui est à sa droite va de 0 (réseau) à 255 (broadcast). C'est le point où 90 % des débutants se trompent — refais ce calcul jusqu'à ce qu'il soit évident.

### Choisir un masque pour un besoin

Question inverse, tout aussi fréquente : « il me faut N hôtes, quel masque ? » → trouve la plus petite puissance de 2 telle que 2ⁿ − 2 ≥ N.

| Besoin | Bits d'hôte nécessaires | Masque | Capacité |
|---|---|---|---|
| 2 (lien routeur-routeur) | 2 | /30 | 2 |
| 20 hôtes | 5 (30 ≥ 20) | /27 | 30 |
| 60 hôtes | 6 (62 ≥ 60) | /26 | 62 |
| 120 hôtes | 7 (126 ≥ 120) | /25 | 126 |
| 250 hôtes | 8 (254 ≥ 250) | /24 | 254 |
| 500 hôtes | 9 (510 ≥ 500) | /23 | 510 |

:::attention
254 hôtes ne suffisent PAS pour 500 machines : /24 est le réflexe paresseux, pas la réponse. Vérifie toujours avec 2ⁿ − 2 ≥ besoin, et pense à la croissance : un réseau prévu « juste » est un réseau à re-découper dans deux ans.
:::

## Schémas

```mermaid
flowchart TD
    A["192.168.1.0/24 — 254 hôtes"] --> B["192.168.1.0/26<br/>.0 → .63"]
    A --> C["192.168.1.64/26<br/>.64 → .127"]
    A --> D["192.168.1.128/26<br/>.128 → .191"]
    A --> E["192.168.1.192/26<br/>.192 → .255"]
```

Un /24 découpé en 4 sous-réseaux /26 : chaque bloc contient 64 adresses dont 62 utilisables. Remarque la régularité : les frontières sont toujours des multiples de l'incrément.

## Exemples réels

### L'entretien d'embauche

« Vous avez le réseau 172.16.0.0/16. Le service RH a besoin d'un sous-réseau de 100 postes. Proposez. » Réponse posée : 100 hôtes → 7 bits d'hôte (126 ≥ 100) → /25. Par exemple `172.16.10.0/25`, plage .1 à .126, broadcast .127, passerelle .1 par convention. Celui qui déroule ça calmement au tableau a déjà fait la moitié de l'entretien.

### Le pare-feu qui « bloque au hasard »

Une règle de pare-feu autorise `192.168.20.0/22` mais l'administrateur croyait autoriser seulement `192.168.20.0/24`. Résultat : /22 couvre 192.168.**20.0 → 23.255**, donc les réseaux 21, 22 et 23 passent aussi — dont le Wi-Fi invités. Une erreur d'un chiffre dans un masque = un trou de sécurité silencieux. Savoir lire un CIDR, c'est aussi de la sécurité.

## Erreurs fréquentes

:::erreur
**Oublier le − 2.** 2ⁿ donne les *adresses* du sous-réseau ; les *hôtes* sont 2ⁿ − 2 (réseau + broadcast réservés). Sur un /30 de lien routeur, 4 adresses mais 2 utilisables.
:::

:::erreur
**Calculer l'incrément dans le mauvais octet.** L'incrément s'applique dans l'octet où le masque n'est ni 255 ni 0. Pour /20, c'est le 3ᵉ octet — pas le 4ᵉ. Écris le masque en entier (255.255.240.0) tant que le réflexe n'est pas acquis.
:::

:::erreur
**Croire que le sous-réseau d'une adresse se lit « à l'œil ».** 10.130.50.60/20 n'est PAS dans le réseau 10.130.50.0 : il est dans 10.130.48.0/20. Seul le calcul de l'incrément donne la bonne réponse.
:::

## Résumé

:::resume
- Subnetting = **emprunter des bits d'hôte** pour créer des sous-réseaux : 2^(bits empruntés) sous-réseaux de 2^(bits restants) − 2 hôtes.
- **Incrément = 256 − masque dans l'octet intéressant** ; les sous-réseaux sont les multiples de l'incrément.
- Méthode : octet intéressant → incrément → multiple inférieur = **réseau** → suivant − 1 = **broadcast**.
- Si l'octet intéressant n'est pas le dernier : tout ce qui est à droite va de 0 à 255.
- Besoin de N hôtes → plus petit n tel que 2ⁿ − 2 ≥ N ; garde de la marge pour la croissance.
:::

## Validation

Chronomètre-toi : réseau + broadcast de 172.19.200.77/21 en moins d'une minute (réponse : 172.19.200.0 / 172.19.207.255 — incrément 8 dans le 3ᵉ octet). Si c'est fluide, enchaîne sur le quiz puis sur la leçon VLSM, où tu vas concevoir un vrai plan d'adressage.
