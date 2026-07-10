---
id: sec.fw.acl
title: Les ACL — filtrer le trafic
order: 1
xp: 70
estimatedMinutes: 40
summary: Listes de contrôle d'accès Cisco — wildcards, ordre des règles, deny implicite, placement. Ta première arme de filtrage.
skills:
  - id: sec.firewall
    weight: 1
  - id: net.subnetting
    weight: 0.25
prerequisites: [net.comm.trunk]
---

## Introduction

À la fin du lab VLAN, ton test 4 laissait un goût amer : le portable du **visiteur** pinguait tranquillement les **caméras de sécurité**. La segmentation était parfaite… et parfaitement inutile dès que le routeur reliait les VLAN, car un routeur route — c'est son travail — sans se demander s'il *devrait*.

L'**ACL** (*Access Control List*) est l'outil qui lui apprend à se poser la question. C'est une liste ordonnée de règles « permit / deny » que le routeur évalue pour chaque paquet. Les ACL sont partout : sur les routeurs, au cœur des pare-feu, dans les security groups du cloud. Maîtrise-les ici, et tu les reconnaîtras partout ailleurs pendant toute ta carrière.

:::objectifs
- Expliquer comment une ACL évalue un paquet : premier match gagnant, deny implicite final.
- Convertir n'importe quel masque en **wildcard** (et comprendre pourquoi c'est l'inverse).
- Distinguer ACL standard et étendue, et savoir où placer chacune.
- Écrire et appliquer une ACL nommée sur une interface, dans le bon sens (in/out).
- Vérifier et diagnostiquer avec `show access-lists` et ses compteurs.
:::

## Théorie

### Le mécanisme : une liste, un ordre, un couperet

Une ACL est une **liste ordonnée** de règles. Pour chaque paquet, le routeur lit les règles **de haut en bas** et applique la **première** qui correspond — les suivantes ne sont même pas regardées. Et si aucune règle ne correspond ? Un **deny implicite** invisible termine chaque ACL : le paquet est jeté.

```mermaid
flowchart TD
    P["Paquet à évaluer"] --> R1{"Règle 1<br/>correspond ?"}
    R1 -->|"Oui"| A1["Appliquer permit / deny<br/>— évaluation terminée"]
    R1 -->|"Non"| R2{"Règle 2<br/>correspond ?"}
    R2 -->|"Oui"| A2["Appliquer permit / deny"]
    R2 -->|"Non"| R3{"…dernière règle ?"}
    R3 -->|"Aucune ne correspond"| D["Deny implicite :<br/>paquet jeté"]
```

Deux conséquences immédiates, sources de 90 % des erreurs :

- **L'ordre est critique** : un `permit ip any any` placé en premier rend toutes les règles suivantes mortes.
- **Une ACL qui ne contient que des deny bloque tout** : le deny implicite mange le reste. Il faut toujours finir par ce qu'on autorise.

### Le wildcard : le masque à l'envers

Les ACL Cisco n'utilisent pas le masque de sous-réseau mais son **inverse**, le *wildcard mask* : les bits à **0** doivent correspondre exactement, les bits à **1** sont libres. Calcul rapide : `255.255.255.255 − masque`.

| Cible | Masque | Wildcard |
|---|---|---|
| Réseau /24 | 255.255.255.0 | 0.0.0.255 |
| Réseau /26 | 255.255.255.192 | 0.0.0.63 |
| Réseau /27 | 255.255.255.224 | 0.0.0.31 |
| Réseau /22 | 255.255.252.0 | 0.0.3.255 |
| Une machine précise | 255.255.255.255 | 0.0.0.0 (ou mot-clé `host`) |
| Tout le monde | — | 255.255.255.255 (ou mot-clé `any`) |

Ton entraînement de subnetting paie ici : le wildcard d'un /26 (0.0.0.63) c'est « l'incrément − 1 ». Repère-le : 64 adresses → wildcard 63.

### Standard ou étendue ?

| | ACL standard | ACL étendue |
|---|---|---|
| Filtre sur | Adresse **source** uniquement | Source, destination, protocole, **ports** |
| Numéros | 1-99 | 100-199 |
| Placement | Près de la **destination** | Près de la **source** |
| Usage réel | Rare (cas simples, VTY) | La norme |

La logique du placement : une ACL standard ne voit que la source — placée trop tôt, elle bloquerait ce trafic vers *toutes* les destinations. Une étendue sait exactement quoi bloquer : autant le faire au plus tôt, pour ne pas transporter des paquets condamnés à travers le réseau.

## Explication détaillée

### Écrire une ACL étendue nommée

Les ACL **nommées** sont la forme moderne : lisibles, éditables ligne à ligne grâce aux numéros de séquence. Interdisons aux invités (10.20.1.192/26) l'accès au réseau interne (10.20.0.0/22), tout en leur laissant Internet :

```
R-BAT2(config)# ip access-list extended ACL-INVITES-IN
R-BAT2(config-ext-nacl)# remark === Invités : Internet uniquement ===
R-BAT2(config-ext-nacl)# deny   ip 10.20.1.192 0.0.0.63 10.20.0.0 0.0.3.255
R-BAT2(config-ext-nacl)# permit ip any any
```

Lis-la comme le routeur : « du trafic des invités vers n'importe quelle adresse du bloc interne 10.20.0.0/22 → jeté ; tout le reste (donc Internet) → autorisé ». L'ordre deny-puis-permit est ici essentiel : inversé, le permit engloutirait tout.

Pour filtrer plus finement, l'étendue descend jusqu'au protocole et au port :

```
permit tcp 10.20.0.0 0.0.0.255 host 203.0.113.10 eq 443
permit udp 10.20.0.0 0.0.0.255 host 10.20.2.5 eq 53
deny   icmp any 10.20.1.128 0.0.0.63 echo
```

### Appliquer — rien ne se passe avant ça

Une ACL écrite mais non appliquée ne filtre **rien**. On l'attache à une interface, dans un sens :

```
R-BAT2(config)# interface gi0/0.23
R-BAT2(config-subif)# ip access-group ACL-INVITES-IN in
```

Le sens se lit **du point de vue du routeur** : `in` = le trafic qui **entre** dans le routeur par cette interface (donc ce qu'émettent les invités), `out` = ce qui **sort** par elle (ce qui est livré aux invités). Règle d'or de débutant : traite le trafic d'une population sur *sa* sous-interface, en `in` — tu filtres à l'entrée du routeur, au plus près de la source.

### Vérifier et diagnostiquer

```
R-BAT2# show access-lists
Extended IP access list ACL-INVITES-IN
    10 deny ip 10.20.1.192 0.0.0.63 10.20.0.0 0.0.3.255 (47 matches)
    20 permit ip any any (312 matches)
```

Les **compteurs de matches** sont tes meilleurs témoins : une règle à 0 match qui devrait travailler = mauvaise adresse, mauvais wildcard ou mauvaise position. `show ip interface gi0/0.23` confirme quelle ACL est appliquée et dans quel sens. Et pour modifier proprement une ACL nommée : `ip access-list extended NOM` puis insérer avec un numéro de séquence (`15 permit …` se glisse entre 10 et 20).

## Exemples réels

### L'isolement d'urgence

Alerte antivirus : le poste 10.20.0.37 se comporte comme un ransomware. Le temps que l'équipe sécurité arrive, tu coupes l'hémorragie en 30 secondes depuis le routeur : `ip access-list extended ACL-UTILISATEURS-IN`, puis `5 deny ip host 10.20.0.37 any` — insérée en tête par son numéro de séquence, sans toucher au reste. Le poste est réseau-mort, les preuves sont intactes, et tu retires la ligne une fois la machine nettoyée.

### La règle fantôme

« J'ai ajouté le deny mais ça passe quand même ! » Diagnostic en deux commandes : `show access-lists` montre le deny… en séquence 30, *après* un `permit ip any any` en séquence 20. Premier match gagnant : le permit avale tout, le deny n'est jamais lu — et ses 0 matches le prouvent. Réordonner, et tout rentre dans l'ordre. Les compteurs ne mentent jamais ; les intuitions, souvent.

## Erreurs fréquentes

:::erreur
**Oublier le deny implicite.** Une ACL `deny` seule bloque *tout le trafic* de l'interface, pas seulement la cible. Chaque ACL doit se terminer par l'autorisation explicite de ce qui doit passer — même si c'est `permit ip any any`.
:::

:::erreur
**Confondre wildcard et masque.** `deny ip 10.20.1.192 255.255.255.192 …` ne fait pas ce que tu crois : les bits sont inversés. Wildcard = 255.255.255.255 − masque. En cas de doute, le mot-clé `host` évite l'erreur pour une machine unique.
:::

:::erreur
**Se tromper de sens.** Une ACL `out` sur la sous-interface des invités filtre ce qui leur est **livré**, pas ce qu'ils émettent. Relis toujours du point de vue du routeur : in = entre dans le routeur, out = en sort. Un filtre parfait dans le mauvais sens ne filtre rien.
:::

:::erreur
**Modifier une ACL numérotée « à l'ancienne ».** Sur une ACL numérotée, chaque nouvelle ligne s'ajoute *à la fin* — souvent après le permit final, donc morte. Utilise les ACL nommées et leurs numéros de séquence, conçues pour l'édition.
:::

## Résumé

:::resume
- Une ACL = liste **ordonnée** : premier match gagnant, **deny implicite** à la fin — toujours finir par ce qu'on autorise.
- **Wildcard = masque inversé** (255.255.255.255 − masque) : /24 → 0.0.0.255, /26 → 0.0.0.63, machine → `host`, tout → `any`.
- Standard (source seule, près de la destination) vs **étendue** (source/dest/protocole/port, près de la source) — l'étendue nommée est la norme.
- Appliquer avec `ip access-group NOM in|out` — sens lu **du point de vue du routeur** ; sans application, l'ACL ne fait rien.
- `show access-lists` et ses **compteurs de matches** : le premier réflexe de diagnostic.
:::

## Validation

Tu es prêt pour la suite si tu peux, de tête : donner le wildcard d'un /27 et d'un /22, écrire l'ACL « invités → Internet seulement » sans regarder, et expliquer pourquoi un `permit ip any any` en première ligne est une ACL décorative. Le quiz t'attend — les wildcards y sont impitoyables.
