# Code de PRISMA · v1.0.0

La page prête à ouvrir est `../index.html`. La lecture du code ne nécessite aucune dépendance. Cette copie publique ne distribue pas de fichiers de création 3D ou audio séparés.

## Organisation

- `app.js` initialise la scène, la caméra, les matériaux et les particules.
- `stage.js` et `spiral.js` définissent le cadre et le trajet de Luma.
- `luma.js` et `magic.js` pilotent le vol, les gestes et les sorts.
- `gifts.js`, `symbols.js` et `wishes.js` animent les coffrets et la réunion des trois vœux.
- `guide.js`, `sound.js` et `card.js` gèrent le guide, le son et la carte personnalisée.
- `page.html` contient la structure et les styles.

## Construction avec des ressources compatibles

Dans ce dossier, placer les fichiers suivants avec les autorisations nécessaires. Les noms d’objets et d’os attendus sont indiqués dans les modules. Les repères audio se trouvent dans `sound.js`.

- `sapin.glb`, `Luma-V2.glb`, `coffret.glb`
- `papier.jpg`, `finitions.jpg`
- `luma-fr.mp3`, `magie.mp3`, `spirale.mp3`

Avec Node.js 22 ou 24 et npm, exécuter les commandes suivantes depuis ce dossier.

```sh
npm ci
npm run build
```

Le script produit `src/index.html`. Après vérification, copier ce fichier à la racine du site. L’adresse de l’image de partage est définie dans `page.html`.
