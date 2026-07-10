---
id: net.srv.dns
title: DNS — résoudre les noms
order: 2
xp: 70
estimatedMinutes: 40
summary: L'annuaire d'Internet — hiérarchie, résolution récursive, enregistrements (A, AAAA, CNAME, MX, PTR…), TTL et cache.
skills:
  - id: net.dns
    weight: 1
prerequisites: [net.srv.dhcp]
---

## Introduction

Personne ne tape `142.250.179.100` pour aller sur Google. On tape `google.com`, et quelque part, une traduction silencieuse a lieu. Ce traducteur, c'est le **DNS** (*Domain Name System*) : l'annuaire téléphonique d'Internet, qui convertit les noms lisibles par les humains en adresses IP lisibles par les machines.

Le DNS est invisible quand il marche, et catastrophique quand il tombe : « Internet est en panne » est, neuf fois sur dix, un problème de DNS. Tu l'as déjà croisé dans ta toute première leçon (le diagnostic « ping IP OK, ping nom KO »). Cette fois, tu ouvres le capot : hiérarchie mondiale, résolution pas à pas, et tous les types d'enregistrements que tu manipuleras en administration.

:::objectifs
- Décrire la hiérarchie du DNS (racine, TLD, domaines, zones).
- Dérouler une résolution **récursive** complète, du client à la réponse.
- Identifier les enregistrements clés : A, AAAA, CNAME, MX, NS, PTR, TXT.
- Expliquer le rôle du **TTL** et du cache à chaque niveau.
- Diagnostiquer une résolution avec `nslookup` / `dig`.
:::

## Théorie

### Une hiérarchie inversée

Le DNS est un arbre, lu **de droite à gauche**. Prends `www.delacroix.fr.` :

- Le `.` final (souvent tu) est la **racine** — 13 groupes de serveurs racine dans le monde.
- `.fr` est le **TLD** (*Top-Level Domain*), géré par un registre (l'AFNIC pour le .fr).
- `delacroix.fr` est le **domaine**, délégué à l'entreprise.
- `www` est un **hôte** (ou sous-domaine) dans la zone delacroix.fr.

Chaque niveau ne connaît que le suivant : la racine ne sait pas où est `www.delacroix.fr`, mais elle sait qui gère `.fr`. C'est cette **délégation** qui rend le système mondial et pourtant décentralisé.

### La résolution récursive, pas à pas

Ton PC demande `www.delacroix.fr` à son **résolveur** (souvent le DNS fourni par DHCP). Si la réponse n'est pas déjà en cache, le résolveur mène l'enquête pour toi :

```mermaid
flowchart TD
    C["Client : www.delacroix.fr ?"] --> R["Résolveur DNS"]
    R --> Root["Serveur racine :<br/>« demande aux serveurs .fr »"]
    R --> TLD["Serveur .fr :<br/>« demande au DNS de delacroix.fr »"]
    R --> Auth["DNS de delacroix.fr :<br/>« www = 203.0.113.10 »"]
    R --> C2["Réponse au client :<br/>203.0.113.10 (mise en cache)"]
```

Le client pose **une** question et reçoit **une** réponse : c'est la partie *récursive*. Le résolveur, lui, enchaîne plusieurs requêtes *itératives* (racine → TLD → serveur faisant autorité). Deux rôles à ne pas confondre : le **résolveur** interroge pour toi ; le serveur **faisant autorité** détient la vérité d'une zone.

### Les enregistrements à connaître

Une zone DNS est un ensemble d'enregistrements. Les incontournables :

| Type | Rôle | Exemple |
|---|---|---|
| **A** | Nom → adresse IPv4 | `www → 203.0.113.10` |
| **AAAA** | Nom → adresse IPv6 | `www → 2001:db8::10` |
| **CNAME** | Alias vers un autre nom | `boutique → www.delacroix.fr` |
| **MX** | Serveur de messagerie du domaine | `delacroix.fr → mail.delacroix.fr (prio 10)` |
| **NS** | Serveurs faisant autorité pour la zone | `delacroix.fr → ns1.delacroix.fr` |
| **PTR** | Adresse → nom (résolution **inverse**) | `10.113.0.203.in-addr.arpa → www.delacroix.fr` |
| **TXT** | Texte libre (SPF, DKIM, vérifications) | `"v=spf1 include:…"` |

:::astuce
CNAME est un alias vers un **nom**, jamais vers une IP, et un CNAME ne peut pas coexister avec d'autres enregistrements sur le même nom (interdit à l'apex d'un domaine, `delacroix.fr` tout court). Pour la racine d'un domaine, on met un A/AAAA, pas un CNAME.
:::

## Explication détaillée

### Le TTL et le cache : la mémoire du DNS

Interroger la racine à chaque clic serait intenable. Chaque enregistrement porte donc un **TTL** (*Time To Live*) : la durée pendant laquelle il peut être **mis en cache**. Résolveurs, systèmes d'exploitation et navigateurs gardent les réponses jusqu'à expiration du TTL.

Conséquence pratique majeure : quand tu **changes** un enregistrement (migration de serveur, changement d'hébergeur), l'ancienne valeur survit dans les caches du monde entier jusqu'à la fin du TTL. La méthode de pro : **abaisser le TTL** (à 300 s par exemple) *quelques jours avant* la migration, faire le changement, vérifier, puis remonter le TTL. La propagation DNS n'est pas magique — c'est de l'expiration de cache.

### Résolution directe et inverse

- **Directe** (la courante) : nom → IP, via les enregistrements A/AAAA.
- **Inverse** : IP → nom, via les enregistrements PTR dans la zone spéciale `in-addr.arpa`. Indispensable pour la messagerie (un serveur mail sans PTR correct voit ses courriels rejetés comme spam), les journaux lisibles et le diagnostic.

### DNS interne vs public

- En entreprise, un **DNS interne** (souvent Windows Server, couplé à l'Active Directory) résout les noms des machines locales (`srv-fichiers.delacroix.local`) et **transfère** vers un DNS public les requêtes externes qu'il ne connaît pas (*forwarder*).
- Le **DNS public** (celui de ton FAI, ou 1.1.1.1, 8.8.8.8, 9.9.9.9) résout les noms d'Internet.
- Séparer les deux (*split DNS*) permet d'avoir des réponses différentes en interne et en externe pour un même nom — le `intranet.delacroix.fr` interne pointe vers l'IP privée, l'externe vers rien.

### Un mot sur la sécurité

Le DNS a été conçu sans authentification : une réponse peut être **falsifiée** (empoisonnement de cache, redirection vers un site pirate). Les réponses modernes : **DNSSEC** (signatures cryptographiques des réponses) et le DNS chiffré (**DoH/DoT**, sur HTTPS/TLS) qui protège la confidentialité des requêtes. Tu approfondiras au domaine sécurité ; retiens que « ça résout » ne veut pas dire « ça résout *juste* ».

## Exemples réels

### « Le site est down ! » (il ne l'est pas)

Un utilisateur ne joint plus l'intranet. Réflexe hérité de ta leçon OSI, version DNS : `ping 10.20.2.30` (l'IP du serveur) → répond. `ping intranet.delacroix.fr` → « hôte introuvable ». Le serveur va très bien : c'est la **résolution** qui échoue. `nslookup intranet.delacroix.fr` confirme, et pointe la cause — DNS interne injoignable, enregistrement supprimé, ou mauvais serveur DNS distribué par DHCP. Le service applicatif n'est jamais en cause ; on répare la traduction.

### La migration qui « ne se propage pas »

Changement d'hébergeur un vendredi : le nouvel enregistrement A est en place, mais la moitié des visiteurs voient encore l'ancien site pendant 24 h. Panique inutile : le TTL était à 86 400 s (24 h), les caches tiennent bon. Ce qu'il aurait fallu faire : abaisser le TTL à 300 s **la semaine précédente**. La leçon coûte une journée une fois — puis on n'oublie plus jamais d'anticiper le TTL.

## Erreurs fréquentes

:::erreur
**Confondre « le service est en panne » et « le DNS ne résout pas ».** Toujours tester en IP directe : si le ping par IP passe mais pas par nom, le problème est le DNS, pas le serveur. Ça change entièrement qui tu appelles et quoi tu répares.
:::

:::erreur
**Croire que la « propagation DNS » est un délai réseau.** Ce n'est pas de la propagation, c'est de l'expiration de cache : rien ne « voyage ». Baisse le TTL avant un changement, et la « propagation » devient quasi instantanée.
:::

:::erreur
**Mettre un CNAME à l'apex du domaine.** `delacroix.fr` (sans www) ne peut pas être un CNAME — c'est interdit par la norme et casse les MX/NS. À la racine, on utilise A/AAAA (ou les enregistrements ALIAS propriétaires de certains hébergeurs).
:::

:::erreur
**Oublier le PTR pour un serveur mail.** Un serveur qui envoie du courrier sans enregistrement PTR cohérent (résolution inverse) verra ses messages massivement classés en spam. La zone inverse n'est pas optionnelle pour la messagerie.
:::

## Résumé

:::resume
- Le DNS est une **hiérarchie** lue de droite à gauche : racine → TLD (.fr) → domaine → hôte, par **délégation**.
- Résolution **récursive** : le client pose une question au résolveur, qui enchaîne les requêtes itératives (racine → TLD → serveur faisant autorité) et met en cache.
- Enregistrements clés : **A/AAAA** (nom→IP), **CNAME** (alias), **MX** (mail), **NS** (autorité), **PTR** (inverse), **TXT** (SPF/DKIM).
- Le **TTL** gouverne le cache : baisser le TTL *avant* un changement, la « propagation » n'est que de l'expiration de cache.
- DNS interne (AD) + forwarder vers un DNS public ; sécurité via **DNSSEC** et DNS chiffré (**DoH/DoT**).
:::

## Validation

Tu maîtrises le DNS si tu peux : dérouler la résolution de `www.exemple.fr` de la racine au serveur faisant autorité, associer chaque type d'enregistrement à son usage, et expliquer pourquoi une migration se prépare en abaissant le TTL. La leçon suivante réunit DHCP et DNS dans une méthode de diagnostic — puis tu automatises tout dans le lab.
