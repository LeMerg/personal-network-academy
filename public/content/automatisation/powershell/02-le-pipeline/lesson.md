---
id: auto.ps.pipeline
title: Le pipeline — assembler les objets
order: 2
xp: 80
estimatedMinutes: 40
summary: Filtrer, trier, sélectionner, exporter — la chaîne de traitement qui transforme une question en une ligne de commande.
skills:
  - id: auto.powershell
    weight: 1
prerequisites: [auto.ps.bases]
---

## Introduction

Tu sais qu'une cmdlet renvoie des objets. La vraie puissance arrive maintenant : le **pipeline** (`|`) fait couler ces objets d'une commande vers la suivante, chacune ajoutant son traitement. Filtrer, trier, sélectionner, compter, exporter — chaque question d'administration devient une chaîne lisible, de gauche à droite, comme une phrase.

« Quels sont les 5 processus qui mangent le plus de mémoire ? », « exporte-moi tous les services arrêtés en CSV », « combien de fichiers de plus de 100 Mo dans les partages ? » — après cette leçon, chacune de ces questions est **une ligne**. C'est le cœur du métier PowerShell : 80 % de ton usage quotidien tient dans les cinq cmdlets de cette leçon.

:::objectifs
- Comprendre ce qui circule dans le pipeline : des **objets**, de cmdlet en cmdlet.
- Maîtriser le quintette : **Where-Object, Sort-Object, Select-Object, ForEach-Object, Measure-Object**.
- Utiliser les opérateurs de comparaison (`-eq`, `-gt`, `-like`, `-match`).
- Exporter proprement : **Export-Csv**, Out-File — et pourquoi **Format-*** vient toujours en dernier.
- Composer des one-liners qui répondent à de vraies questions d'administration.
:::

## Théorie

### Le principe : une chaîne d'objets

```powershell
Get-Process | Where-Object { $_.WorkingSet -gt 100MB } | Sort-Object WorkingSet -Descending | Select-Object -First 5
```

Lecture de gauche à droite : *prends les processus → garde ceux qui dépassent 100 Mo → trie par mémoire décroissante → donne les 5 premiers*. Chaque `|` transmet la **collection d'objets** à l'étape suivante. Aucun texte n'est découpé : à chaque étape, les objets gardent toutes leurs propriétés.

Deux notations à connaître :

- **`$_`** désigne « l'objet en cours » dans le pipeline (chaque objet passe un à un dans le filtre).
- PowerShell accepte les unités **KB, MB, GB** nativement : `100MB` vaut 104 857 600 — fini les calculs d'octets.

### Le quintette du quotidien

| Cmdlet | Rôle | Exemple |
|---|---|---|
| `Where-Object` | **Filtrer** (garde ce qui correspond) | `Where-Object { $_.Status -eq 'Stopped' }` |
| `Sort-Object` | **Trier** par propriété | `Sort-Object Length -Descending` |
| `Select-Object` | **Sélectionner** des propriétés ou N éléments | `Select-Object Name, Status` / `-First 5` |
| `ForEach-Object` | **Agir** sur chaque objet | `ForEach-Object { $_.Name.ToUpper() }` |
| `Measure-Object` | **Compter**, sommer, moyenner | `Measure-Object Length -Sum` |

L'**ordre a du sens** : filtre d'abord (moins d'objets à traiter), trie ensuite, sélectionne à la fin. Un `Select-Object -First 5` placé *avant* le tri te donne cinq objets quelconques, pas le top 5 — piège classique.

### Les opérateurs de comparaison

PowerShell n'utilise pas `==` mais des opérateurs à tiret :

| Opérateur | Sens | Exemple |
|---|---|---|
| `-eq` / `-ne` | égal / différent | `$_.Status -eq 'Running'` |
| `-gt` / `-lt` / `-ge` / `-le` | comparaisons numériques | `$_.Length -gt 100MB` |
| `-like` | motif avec jokers `*` | `$_.Name -like "SQL*"` |
| `-match` | expression régulière | `$_.Name -match "^srv-\d+"` |
| `-and` / `-or` / `-not` | logique | combiner des conditions |

Par défaut, les comparaisons de texte sont **insensibles à la casse** (`"DNS" -eq "dns"` → vrai) — un confort au quotidien, à connaître pour les rares cas où la casse compte (`-ceq` existe).

## Explication détaillée

### Exporter : donner les résultats aux autres

Une analyse ne vaut que si elle se partage. Les sorties standard :

```powershell
Get-Service | Where-Object Status -eq 'Stopped' |
  Select-Object Name, DisplayName, StartType |
  Export-Csv C:\Rapports\services-arretes.csv -NoTypeInformation -Encoding UTF8
```

- **`Export-Csv`** : le format universel — s'ouvre dans Excel, se réimporte dans PowerShell. Ajoute `-NoTypeInformation` (supprime une ligne technique en tête) et `-Encoding UTF8` (les accents français).
- **`Out-File`** : du texte brut, pour les journaux.
- **`ConvertTo-Json`** : pour parler aux API et outils modernes.

Remarque la syntaxe simplifiée `Where-Object Status -eq 'Stopped'` : pour une condition simple sur une propriété, les accolades et `$_` sont optionnels. Les deux formes sont correctes ; la version accolades s'impose dès qu'il y a deux conditions.

### Format-Table : toujours en DERNIER

`Format-Table` et `Format-List` mettent en forme pour l'œil humain. Mais attention, piège majeur : ils **détruisent les objets** — leur sortie n'est plus des services ou des processus, mais des « objets de formatage » inutilisables pour la suite.

```powershell
# BON : le formatage clôt la chaîne
Get-Service | Where-Object Status -eq 'Stopped' | Format-Table Name, StartType

# CASSÉ : plus rien d'exploitable après un Format-*
Get-Service | Format-Table | Where-Object Status -eq 'Stopped'   # ← ne filtre plus rien
```

Règle absolue : **`Format-*` et `Export-*` sont des fins de chaîne.** Tout le travail (filtre, tri, sélection) se fait avant.

### Composer : la méthode

Face à une question, décompose-la en étapes du quintette :

> « Les 10 plus gros fichiers des partages, avec leur taille en Mo, exportés pour la direction »

1. Source : `Get-ChildItem D:\Partages -Recurse -File`
2. Trier : `Sort-Object Length -Descending`
3. Limiter : `Select-Object -First 10`
4. Mettre en forme les données : `Select-Object Name, @{n='TailleMo';e={[math]::Round($_.Length/1MB,1)}}, FullName`
5. Exporter : `Export-Csv rapport.csv -NoTypeInformation -Encoding UTF8`

L'étape 4 introduit la **propriété calculée** (`@{n=...;e={...}}`) : créer une colonne qui n'existait pas. Syntaxe cryptique au premier regard, indispensable dès qu'on produit des rapports — apprivoise-la au lab.

## Exemples réels

### L'audit disque du vendredi

« Le disque du serveur de fichiers est presque plein, trouve ce qui prend la place. » À la souris : clic droit → Propriétés sur cinquante dossiers, vingt minutes. En pipeline :

```powershell
Get-ChildItem D:\Partages -Recurse -File |
  Sort-Object Length -Descending |
  Select-Object -First 20 FullName, @{n='Mo';e={[math]::Round($_.Length/1MB)}}
```

Vingt secondes, et le coupable apparaît (souvent un dossier de vidéos de formation oublié). La même chaîne, avec `Measure-Object Length -Sum` par dossier, produit le rapport complet pour le ticket.

### Le contrôle avant redémarrage

Avant de redémarrer un serveur, un admin prudent vérifie ce qui tourne d'inhabituel :

```powershell
Get-Service | Where-Object { $_.Status -eq 'Running' -and $_.StartType -eq 'Manual' }
```

Les services *manuels* mais *démarrés* sont ceux qu'un redémarrage ne relancera pas — la liste exacte de ce qu'il faudra redémarrer à la main ou investiguer. Ce petit réflexe pipeline évite les « l'application ne marche plus depuis le redémarrage » du lundi.

## Erreurs fréquentes

:::erreur
**Placer `Format-Table` au milieu de la chaîne.** Les Format-* détruisent les objets : plus de filtre, plus d'export possibles ensuite. Formatage et export sont des fins de chaîne, toujours.
:::

:::erreur
**Sélectionner avant de trier.** `Select-Object -First 5` avant le `Sort-Object` renvoie 5 objets dans l'ordre d'arrivée, pas le top 5. L'ordre de la chaîne EST la logique : filtre → tri → sélection.
:::

:::erreur
**Écrire `==` ou `>` au lieu de `-eq` et `-gt`.** Les opérateurs C-style ne filtrent pas en PowerShell (et `>` redirige vers un fichier — dégât collatéral garanti). Les opérateurs à tiret sont non négociables.
:::

:::erreur
**Oublier `-NoTypeInformation` et l'encodage dans Export-Csv.** Résultat : une ligne parasite en tête du CSV et des accents cassés dans Excel. `-NoTypeInformation -Encoding UTF8` : le duo réflexe (PowerShell 7 les gère mieux par défaut).
:::

## Résumé

:::resume
- Le pipeline `|` fait circuler des **objets** de cmdlet en cmdlet ; `$_` est l'objet courant ; les unités `MB/GB` sont natives.
- Le quintette : **Where** (filtrer) → **Sort** (trier) → **Select** (choisir) → **ForEach** (agir) → **Measure** (compter). L'ordre a du sens : filtre d'abord, sélectionne en dernier.
- Opérateurs à tiret : `-eq`, `-gt`, `-like` (jokers), `-match` (regex), `-and`/`-or` — insensibles à la casse par défaut.
- **`Format-*` et `Export-*` terminent la chaîne** — jamais au milieu. `Export-Csv -NoTypeInformation -Encoding UTF8` pour Excel.
- Méthode de composition : décomposer la question en étapes du quintette, puis assembler ; propriétés calculées `@{n=;e={}}` pour les rapports.
:::

## Validation

Tu es prêt pour les scripts si tu peux : écrire de tête le top 5 des processus par mémoire, expliquer pourquoi Format-Table au milieu casse tout, et composer l'export CSV des services arrêtés en démarrage automatique. La dernière leçon transforme ces one-liners en scripts — et les branche sur Active Directory.
