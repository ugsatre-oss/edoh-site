# edoh-site — vitrine PWA ORACLE-90 (GitHub Pages)

Ce dépôt contient l'interface publique **ORACLE-90** prête pour GitHub Pages
(`https://edoh.tech` ou `https://ugsatre.github.io/edoh-site/`) :

- PWA installable : `manifest.webmanifest`, `sw.js`, page `offline.html`, icônes.
- Partage réseaux sociaux : boutons WhatsApp / Telegram / X / Facebook / LinkedIn /
  e-mail / Web Share et métadonnées Open Graph + Twitter Cards.
- `robots.txt`, `sitemap.xml`, `CNAME` (`edoh.tech`).

## Important — backend Python

GitHub Pages ne sert que des fichiers statiques. L'interface charge la coque, le
partage et le mode hors-ligne, mais les appels `/api/state`, `/api/chat`, `/api/rea`,
`/api/diagnostics` nécessitent le **serveur Python ORACLE-90** (agent complet :
5/90, échecs, maths, REA, voix, SQLite).

Pour un agent complet en ligne, déployer le dossier `oracle-90` (fourni séparément)
avec son `Dockerfile` / `render.yaml`, puis faire pointer `https://edoh.tech` vers
cet hébergement ou adapter l'interface pour appeler l'URL du backend.

## Structure

```text
index.html                 # interface (références relatives, fonctionne en sous-dossier)
static/app.js, style.css   # logique et styles (sans CDN ni police externe)
manifest.webmanifest, sw.js, offline.html, favicon.svg, icônes PNG, og-image.png
robots.txt, sitemap.xml, CNAME, .nojekyll
```

## Mise à jour des fichiers

Copier depuis `oracle-90/oracle/web/static/` :
`index.html` à la racine, `app.js` et `style.css` dans `static/`, le reste à la racine.
