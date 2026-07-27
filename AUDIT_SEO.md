# AUDIT SEO — climateriskcheck.com
**Date :** 2026-07-12 · **Mode :** LECTURE SEULE — aucun fichier de code modifié
**Commit audité :** `c1fb750` (main)

---

## 1. Systèmes de routes "lieu" existants

Il existe **4 routes de pages lieu** (+ routes utilitaires). Toutes sont SSR (`output: 'server'`, adapter Cloudflare).

| # | Route (fichier) | URL servie | Volume | Entité |
|---|---|---|---|---|
| 1 | `src/pages/risk/[state]/index.astro` | `/risk/{state}` | **51** | État |
| 2 | `src/pages/risk/[state]/[location].astro` | `/risk/{state}/{county}-county` | **3 226** | Comté |
| 3 | `src/pages/risk/[state]/[location].astro` | `/risk/{state}/{city}` | **28 107** | Ville |
| 4 | `src/pages/zip/[zipcode].astro` | `/zip/{zipcode}` | **33 782** | ZIP |
| | | | **65 166** | **Total** |

> ⚠️ **Point clé de routing :** les routes **2 et 3 sont le MÊME fichier** (`[location].astro`). La distinction se fait au runtime sur `locationRow.type`.

### Code de routing (extraits)

**`src/pages/risk/[state]/[location].astro:24-32`** — un seul catch-all pour comté ET ville :
```ts
const { state, location: locationSlug } = Astro.params;
const fullSlug = `${state}/${locationSlug}`;
const locationRow = await getLocationBySlug(fullSlug);   // SELECT * FROM locations WHERE full_slug = ?
if (!locationRow) return Astro.redirect('/404');
const summary = await getRiskSummary(locationRow.id);
if (!summary) return Astro.redirect('/404');

const isCounty = locationRow.type === 'county';   // ← discrimination ici
const isCity   = locationRow.type === 'city';
```

**`src/pages/zip/[zipcode].astro:20-24`** — route séparée, lookup par `zip_code` :
```ts
const { zipcode } = Astro.params;
const location = await getLocationByZip(zipcode!);  // WHERE zip_code = ? AND type = 'zip'
if (!location) return Astro.redirect('/404');
```

### Format des slugs en base (vérifié)
| Type | `full_slug` | URL finale |
|---|---|---|
| state | `alabama` | `/risk/alabama` |
| county | `alabama/autauga-county` | `/risk/alabama/autauga-county` |
| city | `alabama/abbeville` | `/risk/alabama/abbeville` |
| zip | `zip/00601` | `/zip/00601` |

✅ **Aucune collision de slug possible** : `full_slug` porte un `UNIQUE INDEX` en base — vérification croisée = **0 collision**. Les comtés sont suffixés `-county`, ce qui évite toute ambiguïté avec une ville homonyme.

---

## 2. 🔴 Duplication de contenu entre routes — CONFIRMÉE

### 2.a — Duplication MAJEURE : ville ↔ ZIP (1:1)

> **26 743 villes possèdent exactement 1 ZIP code.**

Pour ces villes, **deux URLs différentes décrivent le même lieu réel avec des scores FEMA strictement identiques** :

| URL A (ville) | URL B (ZIP) | Lieu |
|---|---|---|
| `/risk/pennsylvania/aaronsburg` | `/zip/16820` | Aaronsburg |
| `/risk/alabama/abbeville` | `/zip/36310` | Abbeville |
| `/risk/georgia/abbeville` | `/zip/31001` | Abbeville |
| `/risk/louisiana/abbeville` | `/zip/70510` | Abbeville |

**≈ 26 700 paires d'URLs quasi-dupliquées** — c'est de très loin le principal risque de duplication du site, et une cause probable du « Discovered – currently not indexed » massif.

**Facteurs atténuants déjà en place** (commit `c1fb750`) : le narratif diffère (`kind='city'` vs `kind='zip'`), le `displayName` diffère, les blocs de liens diffèrent. Mais **les données sous-jacentes (18 scores FEMA, catégorie, top hazards) sont identiques** — Google peut légitimement les considérer comme dupliquées.

➡️ **Traitement prévu (Étape 2) : `rel=canonical`, PAS de suppression ni de redirection.** Les deux URLs continueront de répondre en 200.

### 2.b — Duplication de DONNÉES : villes/ZIP d'un même comté

Les données FEMA n'existent qu'au **niveau comté**. Toutes les villes et tous les ZIP d'un même comté héritent donc de **scores rigoureusement identiques**.

| Métrique | Valeur |
|---|---|
| Villes par comté (moyenne) | **8,8** |
| ZIP par comté (moyenne) | **10,5** |
| Pire cas — Los Angeles County (CA) | **129 villes aux scores identiques** |
| Suffolk County (NY) | 107 villes |
| Cook County (IL) | 95 villes |

Ce n'est **pas** une duplication d'URL (chaque ville est une entité distincte et légitime), mais une duplication de *données*. Elle est déjà partiellement traitée par le contenu narratif unique (`CityNarrative` + `LocalFactors`) livré au commit `c1fb750`.

---

## 3. État actuel des balises SEO par type de page

| Page | `<title>` | `<meta description>` | `<link canonical>` | JSON-LD |
|---|---|---|---|---|
| `/` (home) | ✅ | ✅ | ✅ auto | ❌ aucun |
| `/risk/{state}` | ✅ | ✅ | ✅ auto | ✅ `WebPage` + `AdministrativeArea` |
| `/risk/{state}/{county}-county` | ✅ | ✅ | ✅ auto | ✅ `WebPage` + `AdministrativeArea` |
| `/risk/{state}/{city}` | ✅ | ✅ | ✅ auto | ✅ `WebPage` + `AdministrativeArea` |
| `/zip/{zipcode}` | ✅ | ✅ | ✅ auto | ✅ `WebPage` + `Place` + `PostalAddress` |
| `/about`, `/privacy`, `/search` | ✅ | ✅ | ✅ auto | ❌ |

**Mécanique du canonical** — `src/layouts/BaseLayout.astro:13` :
```ts
const canonical = canonicalUrl ?? new URL(Astro.url.pathname, Astro.site).href;
```
✅ Le layout accepte **déjà** une prop `canonicalUrl` optionnelle → **l'Étape 2 pourra être implémentée sans modifier BaseLayout**, en passant simplement la prop depuis les pages concernées. Aucun risque structurel.

### Manques identifiés (à combler en ADDITIF — Étape 3)
- ❌ **`BreadcrumbList`** — le fil d'ariane est *affiché* (`Breadcrumb.astro`) mais **absent du JSON-LD**.
- ❌ **`FAQPage`** — aucun.
- ❌ **`Dataset`** — la source FEMA NRI n'est pas déclarée en données structurées.
- ⚠️ **`Place`** — présent sur `/zip` uniquement ; absent des pages ville/comté (alors que `latitude`/`longitude`/`population` existent en base).

### Titres/metas actuels (`src/lib/seo.ts`)
```
"Natural Disaster Risk in {name}, {state} | ClimateRiskCheck"
```
❌ Pas d'année, pas de score dans le title → ne matche pas les requêtes type *« {lieu} FEMA disaster risk 2026 »* (Étape 4).

---

## 4. Sitemaps

**Génération :** 5 routes API SSR dans `src/pages/` — `PAGE_SIZE = 5000` URLs/fichier.

| Fichier | URLs/fichier | Nb de fichiers | Total URLs |
|---|---|---|---|
| `sitemap-states.xml` | 51 | 1 | 51 |
| `sitemap-counties-{0..0}.xml` | 5 000 | 1 | 3 226 |
| `sitemap-cities-{0..5}.xml` | 5 000 | **6** | 28 107 |
| `sitemap-zips-{0..6}.xml` | 5 000 | **7** | 33 782 |
| | | **15 fichiers** | **65 166 URLs** |

- **Index :** `/sitemap-index.xml` — référence les 15 fichiers.
- **Alias :** `/sitemap.xml` → sert le même index en **HTTP 200** (ajouté au commit `c1fb750`).
- **`robots.txt`** (`public/robots.txt`) : ✅ correct, `Allow: /` + pointe vers `sitemap-index.xml`. **Aucune règle bloquante.**

### Constats
- ✅ 5 000 URLs/fichier → très en dessous de la limite de 50 000. Conforme.
- ❌ **`<lastmod>` absent de toutes les URLs** → Google n'a aucun signal de fraîcheur (Étape 6).
- ⚠️ `changefreq`/`priority` présents mais **ignorés par Google** depuis 2023 (inoffensifs).
- ⚠️ Chaque requête sitemap recharge **toute** la liste en mémoire avant de slicer (`getAllZipCodes()` → 33 782 lignes puis `.slice()`). Fonctionne, mais coûteux sur Workers.

---

## 5. Synthèse & décision requise avant l'Étape 1

| Constat | Gravité | Étape de traitement | Destructif ? |
|---|---|---|---|
| 26 743 paires ville↔ZIP dupliquées | 🔴 **Critique** | Étape 2 (canonical) | ❌ Non |
| Scores identiques intra-comté (jusqu'à 129 villes) | 🟠 Moyen | Déjà atténué (`c1fb750`) | ❌ Non |
| Pas de `BreadcrumbList` / `FAQPage` / `Dataset` | 🟠 Moyen | Étape 3 | ❌ Non (additif) |
| Titles sans score ni année | 🟠 Moyen | Étape 4 | ❌ Non (balises only) |
| `<lastmod>` absent | 🟡 Faible | Étape 6 | ❌ Non |
| Aucune page hub | 🟡 Faible | Étape 5 | ❌ Non (URLs neuves) |

✅ **Aucune URL existante n'a besoin d'être modifiée, renommée, redirigée ou supprimée.** Toutes les corrections planifiées sont additives ou limitées au contenu des balises `<head>`.

---

## ❓ DÉCISION QUI T'APPARTIENT (bloque l'Étape 2)

Pour les **26 743 paires ville↔ZIP**, quelle URL désigner comme **canonique** ?

- **Option A — la VILLE** (`/risk/{state}/{city}`) est canonique
  *Arguments :* volume de recherche « disaster risk in {ville} » >> « disaster risk {zip} » ; URL lisible ; s'intègre dans la hiérarchie state→county→city.
  *Effet :* les ~26,7k pages ZIP concernées pointeraient leur canonical vers la page ville.

- **Option B — le ZIP** (`/zip/{code}`) est canonique
  *Arguments :* pertinent si tes impressions GSC viennent majoritairement de requêtes ZIP (assurance, immobilier).

- **Option C — aucun canonical croisé** (statu quo, chaque page auto-canonique)
  *Arguments :* si les 25 800 pages déjà indexées sont un mix des deux, un canonical croisé ferait **désindexer** la version non-canonique.

> ⚠️ **Je recommande de vérifier d'abord dans Google Search Console** → *Performance → Pages* : filtre par `/zip/` vs `/risk/`, et regarde lequel génère le plus d'impressions/clics et lequel est majoritairement dans les 25 800 indexées.
> **Si les pages indexées sont surtout des `/risk/{state}/{city}` → Option A.** C'est le cas le plus probable, mais je ne veux pas le supposer à ta place : un mauvais canonical désindexerait des pages qui marchent aujourd'hui.

---

## 🛑 STOP — Audit terminé

Aucun fichier de code n'a été modifié. Seul `AUDIT_SEO.md` a été créé.

**J'attends ta réponse sur la question canonical (A / B / C) avant de démarrer l'Étape 1.**
