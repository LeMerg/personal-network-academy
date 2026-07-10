---
id: net.comm.trunk
title: Trunks 802.1Q et routage inter-VLAN
order: 3
xp: 70
estimatedMinutes: 40
summary: Transporter plusieurs VLAN sur un seul câble avec 802.1Q, puis les faire communiquer — router-on-a-stick et SVI.
skills:
  - id: net.vlan
    weight: 0.75
  - id: net.routing
    weight: 0.25
prerequisites: [net.comm.vlan]
---

## Introduction

Tes VLAN fonctionnent sur un switch. Mais le bâtiment 2 a un switch par étage : le VLAN 20 existe sur les deux, et un PC de l'étage 1 doit joindre un PC de l'étage 2 **dans le même VLAN**. Tirer un câble par VLAN entre les switches ? Cinq VLAN = cinq câbles = absurde.

Et il reste la question laissée ouverte : deux VLAN sont étanches par conception… mais la compta doit bien imprimer sur l'imprimante du VLAN utilisateurs, et tout le monde doit sortir sur Internet. Il faut donc **transporter** plusieurs VLAN sur un lien (le **trunk 802.1Q**) et **router** entre eux (le **routage inter-VLAN**). Cette leçon clôt le triptyque : après elle, tu sais construire un vrai réseau d'entreprise de bout en bout.

:::objectifs
- Expliquer le fonctionnement de l'étiquette 802.1Q et du VLAN natif.
- Configurer un trunk propre : VLAN autorisés, natif dédié, négociation désactivée.
- Comparer les trois méthodes de routage inter-VLAN et choisir la bonne.
- Configurer un router-on-a-stick et des SVI (syntaxe Cisco IOS).
- Diagnostiquer les pannes classiques : natif discordant, VLAN manquant sur le trunk, port dans le mauvais VLAN.
:::

## Théorie

### Le trunk et l'étiquette 802.1Q

Un port **access** transporte un seul VLAN, sans marquage. Un port **trunk** transporte plusieurs VLAN sur le même câble : pour que le switch d'en face sache à quel VLAN appartient chaque trame, le standard **802.1Q** insère une **étiquette de 4 octets** dans l'en-tête Ethernet (entre la MAC source et l'EtherType) :

```
Trame access :  [MAC dst][MAC src]        [Type][Données][FCS]
Trame trunk  :  [MAC dst][MAC src][802.1Q][Type][Données][FCS]
                                   └─ TPID 0x8100 + priorité + VLAN ID (12 bits)
```

Les 12 bits du VLAN ID expliquent la limite de 4094 VLAN. À l'arrivée, le switch lit l'étiquette, la retire, et livre la trame dans le bon VLAN. Les machines, elles, ne voient jamais d'étiquette : le marquage vit uniquement entre équipements réseau.

### Le VLAN natif : l'exception qui cause des pannes

Sur un trunk 802.1Q, **un** VLAN circule sans étiquette : le **VLAN natif** (VLAN 1 par défaut). Héritage historique, mais source de deux problèmes réels :

- **Discordance** : si un côté du trunk déclare natif = 1 et l'autre natif = 99, les trames non étiquetées changent de VLAN en traversant le lien — fuite de trafic entre VLAN, pannes incompréhensibles.
- **Sécurité** : des attaques de *VLAN hopping* exploitent le natif pour injecter du trafic dans un autre VLAN.

Bonne pratique professionnelle : un VLAN natif **dédié et inutilisé** (ex. 998), identique aux deux bouts, et aucune machine dedans.

### Les trois méthodes de routage inter-VLAN

| Méthode | Principe | Verdict |
|---|---|---|
| Un routeur, une interface physique par VLAN | Un câble par VLAN vers le routeur | Obsolète : ne passe pas à l'échelle |
| **Router-on-a-stick** | Un seul câble en trunk vers le routeur, une **sous-interface** par VLAN | Parfait pour les petits sites et les labs |
| **Switch L3 / SVI** | Le switch route lui-même via des interfaces virtuelles (`interface vlan 20`) | Le standard en entreprise : routage à la vitesse du matériel |

Dans tous les cas, le principe est identique : chaque VLAN a **sa passerelle** (la fameuse adresse en .1 de ton plan), portée par l'équipement de couche 3.

## Explication détaillée

### Configurer un trunk propre

Entre les deux switches du bâtiment 2 :

```
Switch(config)# interface gi0/1
Switch(config-if)# switchport mode trunk
Switch(config-if)# switchport trunk native vlan 998
Switch(config-if)# switchport trunk allowed vlan 20,21,22,23,99
Switch(config-if)# switchport nonegotiate
```

Trois réflexes de pro dans ces cinq lignes :

- `mode trunk` **explicite** + `nonegotiate` : on n'attend pas que DTP (le protocole de négociation automatique Cisco) devine — la négociation automatique est aussi un vecteur d'attaque.
- `native vlan 998` : natif dédié, identique des deux côtés.
- `allowed vlan` : **liste blanche**. Un trunk qui transporte « tout » par défaut trimballe aussi les VLAN qui n'ont rien à faire là.

Vérification : `show interfaces trunk` — mode, natif, VLAN autorisés, tout y est.

### Router-on-a-stick : la passerelle en tranches

Un routeur, un seul lien physique en trunk, et une **sous-interface** logique par VLAN, chacune portant la passerelle de son sous-réseau :

```
Router(config)# interface gi0/0
Router(config-if)# no shutdown
Router(config)# interface gi0/0.20
Router(config-subif)# encapsulation dot1Q 20
Router(config-subif)# ip address 10.20.0.1 255.255.255.0
Router(config)# interface gi0/0.22
Router(config-subif)# encapsulation dot1Q 22
Router(config-subif)# ip address 10.20.1.129 255.255.255.192
```

`encapsulation dot1Q 20` signifie : « les trames étiquetées VLAN 20 appartiennent à cette sous-interface ». Le paquet du VLAN 20 vers le VLAN 22 monte au routeur par la branche .20, est routé, et redescend étiqueté 22 — sur le même câble physique.

### SVI : quand le switch devient routeur

Sur un switch de niveau 3, plus besoin de routeur externe : on active le routage et on crée une **interface virtuelle par VLAN** :

```
Switch(config)# ip routing
Switch(config)# interface vlan 20
Switch(config-if)# ip address 10.20.0.1 255.255.255.0
Switch(config-if)# no shutdown
Switch(config)# interface vlan 22
Switch(config-if)# ip address 10.20.1.129 255.255.255.192
Switch(config-if)# no shutdown
```

Ces **SVI** (*Switched Virtual Interfaces*) routent à la vitesse du matériel — c'est l'architecture de la quasi-totalité des réseaux d'entreprise : SVI sur le switch cœur, trunks vers les switches d'accès.

:::attention
Une SVI ne monte que si le VLAN existe et qu'au moins un port actif y appartient — et sans `ip routing`, le switch L3 ne route rien du tout. Ce sont les deux oublis classiques du débutant (et des questions d'entretien).
:::

## Schémas

```mermaid
flowchart TD
    R["Routeur — gi0/0 (trunk)<br/>.20 → 10.20.0.1 | .22 → 10.20.1.129 | .23 → 10.20.1.193"]
    S1["Switch étage 1"]
    S2["Switch étage 2"]
    R ---|"trunk 802.1Q"| S1
    S1 ---|"trunk 802.1Q<br/>natif 998, VLAN 20-23,99"| S2
    S1 --- A["PC VLAN 20"]
    S1 --- C["Caméra VLAN 22"]
    S2 --- B["PC VLAN 20"]
    S2 --- E["Invité VLAN 23"]
```

Les deux PC du VLAN 20 se parlent directement à travers le trunk (couche 2, étiquette 20). Le PC qui joint la caméra passe par le routeur (couche 3), même si les deux sont sur le même switch.

## Exemples réels

### « Je n'ai plus de réseau depuis le déménagement de bureau »

Le poste a changé de prise : la nouvelle prise est brassée sur un port resté dans le VLAN 23 (invités). Le PC obtient une adresse DHCP… du sous-réseau invités, et ne voit plus aucune ressource interne. Diagnostic type : `show mac address-table | include <MAC du poste>` → port trouvé → `show interface fa0/17 switchport` → « Access Mode VLAN: 23 ». Une ligne de correction, ticket clos. La moitié des tickets « plus de réseau » d'une entreprise segmentée sont des histoires de VLAN de port.

### Le trunk qui « oublie » un VLAN

Après création du VLAN 25 sur les deux switches, les machines du 25 de l'étage 2 ne joignent ni leur passerelle ni leurs collègues de l'étage 1. Réflexe : `show interfaces trunk` → le VLAN 25 n'est pas dans la liste `allowed`. La liste blanche des trunks est une excellente pratique… à condition de penser à la mettre à jour. C'est le prix (modeste) de la rigueur.

## Erreurs fréquentes

:::erreur
**Un VLAN natif différent aux deux bouts du trunk.** Les trames non étiquetées changent silencieusement de VLAN en traversant le lien. Symptômes erratiques, et message `%CDP-4-NATIVE_VLAN_MISMATCH` dans les logs — apprends à le reconnaître, il te fera gagner des heures.
:::

:::erreur
**Oublier `no shutdown` ou `ip routing`.** La sous-interface hérite de l'état de l'interface physique (gi0/0 éteinte = toutes les .X mortes), et un switch L3 sans `ip routing` se comporte comme un simple switch L2. Toujours vérifier avec `show ip interface brief`.
:::

:::erreur
**Configurer la passerelle des machines sur une adresse qui n'existe nulle part.** La passerelle du VLAN 22 doit être l'adresse de la sous-interface (ou SVI) du VLAN 22 — pas celle d'un autre VLAN, pas une adresse « logique » choisie au hasard. Plan d'adressage, plan VLAN et configuration doivent raconter exactement la même histoire.
:::

## Résumé

:::resume
- Le **trunk 802.1Q** transporte plusieurs VLAN sur un lien en insérant une étiquette de 4 octets (VLAN ID sur 12 bits) ; les ports access ne voient jamais d'étiquette.
- Le **VLAN natif** circule non étiqueté : natif dédié et identique aux deux bouts, sinon fuites et pannes erratiques.
- Trunk propre = mode explicite + `nonegotiate` + liste blanche `allowed vlan` + natif dédié.
- Routage inter-VLAN : **router-on-a-stick** (sous-interfaces `encapsulation dot1Q`) pour les petits sites, **SVI sur switch L3** (`ip routing` + `interface vlan X`) en entreprise.
- Chaque VLAN a sa passerelle (le .1 de son sous-réseau) portée par l'équipement L3 — ton plan d'adressage devient enfin un réseau qui fonctionne.
:::

## Validation

Dernier contrôle avant le lab : écris de tête la config d'un trunk propre entre deux switches, puis celle d'un router-on-a-stick pour les VLAN 20 et 22 du bâtiment 2. Si les adresses te viennent sans regarder le plan (10.20.0.1/24, 10.20.1.129/26), tu es prêt. Direction Packet Tracer — cette fois, tu construis tout.
