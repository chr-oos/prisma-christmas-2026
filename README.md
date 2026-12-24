# PRISMA Christmas 2026 — Les trois vœux de Luma

**An interactive 3D Christmas experience inspired by Benin.**

[![PRISMA — Le sapin en spirale de Luma, entouré de trois coffrets aux couleurs du Bénin](prisma.jpg)](https://chr-oos.github.io/prisma-christmas-2026/)

**[Launch the experience · Découvrir PRISMA](https://chr-oos.github.io/prisma-christmas-2026/)**

Christmas Dev Challenge 2026 · Bénin · v1.0.1

## About the experience

PRISMA combines immersive 3D storytelling, creative coding and Beninese cultural references. Luma, a small fairy, brings an illuminated spiral-shaped Christmas tree to life and reveals three interactive gifts representing hope, light and love.

- Explore the scene in 3D, using rotation and zoom.
- Meet Luma and discover three symbolic gifts.
- Personalize and share a Christmas greeting.
- Experience French voice guidance and magical sound effects, with optional reduced motion.

## Technologies

| Area | Tools |
| --- | --- |
| Real-time 3D | Three.js, WebGL 2 |
| Visual effects | GLSL shaders |
| 3D modeling and animation | Blender |
| Web experience | HTML, CSS, JavaScript, Web Audio |
| Creative workflow | AI-assisted development and AI-generated French voice |
| Hosting | GitHub Pages |

## L’histoire

Luma dessine un sapin dans la nuit. À chaque tour, un ruban de métal sombre capte un peu plus de lumière. Quand l’étoile s’allume, la petite fée a encore trois surprises à offrir.

## À toi de jouer

1. Suis Luma pendant la formation du sapin. Si tu n’entends rien, touche la scène. **Renaissance** rejoue l’ouverture.
2. Fais glisser la vue pour tourner autour du sapin. Utilise la molette ou pince l’écran pour zoomer.
3. Clique sur Luma ou touche-la pour faire apparaître trois coffrets. Ouvre-les dans l’ordre de ton choix.
4. Choisis **Offrir la carte** pour écrire un mot et transmettre l’expérience.

Le vert, le jaune et le rouge reprennent les couleurs du drapeau béninois. Les trois coffrets renferment un baobab, une lanterne et un signe d’infini. Ils portent chacun un vœu, celui de l’espoir, de la lumière et de l’amour.

## Son et affichage

Le guide se présente à chaque ouverture du site et lors de Renaissance. « Passer » le masque pour l’expérience en cours. Pour le retrouver, ouvre **Réglages → Guide de Luma**. La voix et les effets des sorts se règlent séparément. La préférence de réduction des animations permet d’arriver directement devant le sapin formé.

## Lancer le projet

Ouvre `index.html` dans un navigateur compatible WebGL 2. La scène, les modèles et les sons sont intégrés au fichier. Aucune installation n’est nécessaire. En local, les cartes s’offrent sous forme de fichiers HTML. Sur le site, le message personnalisé figure dans le lien et reste lisible par toute personne qui le reçoit.

## Dans le dépôt

- `index.html` contient la version autonome.
- `prisma.jpg` illustre le projet et sert d’aperçu lors du partage.
- `src/` regroupe le code de la scène, le guide, le partage, les fichiers npm et le script de construction. Les ressources de création ne sont pas fournies séparément. Pour reconstruire la page avec ses propres ressources compatibles, consulter [les instructions techniques](src/README.md).

La scène utilise Three.js, WebGL 2, des shaders GLSL et Web Audio. Le travail de modélisation et d’animation a été réalisé avec Blender. La voix française de Luma est générée par IA. Le développement a bénéficié d’une assistance par IA.

[Crédits et ressources](CREDITS.md) · [Licence de Three.js](LICENSE-three.txt)
