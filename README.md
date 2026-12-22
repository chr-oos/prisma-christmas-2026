# PRISMA · Bénin, Noël 2026

Ouvrir index.html dans Chrome, Edge ou Firefox avec WebGL 2 activé. Tout est intégré au fichier, y compris le modèle. Aucun serveur ni accès réseau nécessaire. Pour publier sur un hébergement statique, déposer index.html à la racine. Ne pas exposer le fichier Blender de travail par inadvertance.

## Utilisation

L’ouverture dure environ six secondes. Si le système demande de réduire les animations, le sapin apparaît directement et la rotation automatique est coupée. Renaissance reste disponible.
Déplacer le pointeur pour éclairer, glisser pour tourner, pincer ou utiliser la molette pour zoomer. Sur écran tactile, le doigt pilote la lumière pendant la rotation. Double clic ou Réglages > Recentrer pour revenir au cadrage initial. La rotation reprend après quatre secondes de repos si activée. Le bouton ⛶ masque les commandes. Échap les rétablit. Le son est synthétisé localement et coupé au départ.

## Modification avec PyCharm

Ouvrir le dossier décompressé. Installer Node.js 22 ou 24. Dans le terminal du projet, exécuter npm ci puis node build.mjs. Relancer node build.mjs après chaque modification et actualiser index.html. La reconstruction utilise esbuild et Three.js. Le premier npm ci nécessite Internet.

- page.html contient les commandes et le style.
- app.js contient les shaders, la caméra, les particules et les interactions.
- sapin.glb provient de la collection 01 • Spirale. Pour le remplacer dans Blender, sélectionner uniquement le ruban, les deux fils et l’étoile, exporter en GLB avec les modificateurs appliqués et conserver le matériau Champagne sur les filets. Garder les dimensions et l’origine de la scène.
- index.html est le fichier généré. Toute modification directe sera écrasée.

Les reflets sont calculés par shader avec une copie miroir atténuée au sol. Les particules sont échantillonnées sur le maillage. Le rendu temps réel diffère de Cycles. Three.js est distribué sous licence MIT, voir LICENSE-three.txt.
