# edoh-site — vitrine PWA ORACLE-90 (GitHub Pages)

Interface publique **ORACLE-90** en ligne sur GitHub Pages :

**<https://ugsatre-oss.github.io/edoh-site/>** (dépôt `ugsatre-oss/edoh-site`, branche `main`).

- PWA installable : `manifest.webmanifest`, `sw.js`, page `offline.html`, icônes.
- Partage réseaux sociaux : boutons WhatsApp / Telegram / X / Facebook / LinkedIn /
  e-mail / Web Share et métadonnées Open Graph + Twitter Cards.
- `robots.txt`, `sitemap.xml`, `.nojekyll`.

## Domaine `edoh.tech`

Le domaine `edoh.tech` **n'est pas enregistré** à ce jour (vérifié WHOIS/RDAP :
« Domain edoh.tech is available for registration »). Le fichier `CNAME` a donc été
retiré pour que GitHub Pages serve la vitrine sur l'URL `github.io` ci-dessus.

Quand le domaine est acheté :

1. Créer un fichier `CNAME` à la racine contenant `edoh.tech`.
2. Chez le registrar / DNS, créer :
   - `A @ 185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `CNAME www -> ugsatre-oss.github.io`
3. Remplacer `https://ugsatre-oss.github.io/edoh-site/` par `https://edoh.tech/` dans
   `index.html` (`canonical`, `og:url`, `og:image`, `twitter:image`), `sitemap.xml`,
   `robots.txt` et `static/app.js` (`PUBLIC_SHARE_URL`).
4. Dans GitHub → `Settings` → `Pages`, saisir `edoh.tech` puis activer
   **Enforce HTTPS** après vérification DNS.

## Important — backend Python

GitHub Pages ne sert que des fichiers statiques. L'interface charge la coque, le
partage et le mode hors-ligne, mais les appels `/api/state`, `/api/chat`, `/api/rea`,
`/api/diagnostics` nécessitent le **serveur Python ORACLE-90** (agent complet :
5/90, échecs, maths, REA, voix, SQLite).

Pour un agent complet en ligne, déployer le dossier `oracle-90` (fourni séparément)
avec son `Dockerfile` / `render.yaml` sur un hébergeur Python (Render, Docker, VPS…),
puis pointer le domaine vers cet hébergement (ou adapter l'interface pour appeler
l'URL du backend).

## Structure

```text
index.html                 # interface (références relatives, fonctionne en sous-dossier)
static/app.js, style.css   # logique et styles (sans CDN ni police externe)
manifest.webmanifest, sw.js, offline.html, favicon.svg, icônes PNG, og-image.png
robots.txt, sitemap.xml, .nojekyll
```

## Mise à jour des fichiers

Copier depuis `oracle-90/oracle/web/static/` :
`index.html` à la racine, `app.js` et `style.css` dans `static/`, le reste à la racine.
