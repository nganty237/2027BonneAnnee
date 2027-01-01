# Vœux 2027

Créateur statique de cartes de vœux photo. La photo, le rendu et l’export restent dans le navigateur ; aucun service d’upload ni aucune base de données ne sont nécessaires.

## Architecture

```text
index.html                     Entrée de la page
src/css/app.css                Charte, mise en page et responsive
src/js/app.js                  État et interactions de l’éditeur
src/js/card-renderer.js        Rendu des modèles sur Canvas
src/js/templates.js            Modèles et valeurs par défaut
src/js/photos.js               Chargement local des photos
src/js/share.js                Export PNG et partage système
assets/brand/                  Petite mascotte de l’en-tête et favicon
docs/BRIEF-PRODUIT.md          Analyse, parcours et direction créative
nginx/default.conf             Serveur statique et en-têtes HTTP
Dockerfile                     Image de production
compose.yaml                   Lancement local ou sur un serveur Docker
```

Le front-end n’a pas de dépendances npm ni d’étape de compilation. Chaque responsabilité de l’éditeur est dans un module JavaScript séparé.

## Lancer en local

Depuis la racine du projet :

```sh
python3 -m http.server 8080
```

Ouvre ensuite `http://localhost:8080`. Le partage natif du téléphone fonctionne sur `localhost` ou en HTTPS.

## Lancer avec Docker Compose

```sh
docker compose up --build -d
docker compose ps
```

Le site est servi sur `http://localhost:8080`. Le conteneur expose son contrôle de santé sur `/health`.

Pour changer le port local :

```sh
VOEUX_PORT=8081 docker compose up --build -d
```

Pour arrêter le site :

```sh
docker compose down
```

## Préparer une image pour un registre

```sh
docker build -t <registre>/<organisation>/voeux-2027:1.0.0 .
docker push <registre>/<organisation>/voeux-2027:1.0.0
```

L’image Nginx est versionnée, tourne sous un compte non root sur le port `8080` et retire toutes les capacités Linux du conteneur. Ajoute le domaine et le certificat HTTPS au reverse proxy ou à la plateforme de déploiement choisie ; aucun nom de domaine n’est encore associé au projet.

## Modèles et personnalisation

- Éclat : violet, feux d’artifice et détails dorés.
- Instants : tons chauds, photo souvenir et touches corail.
- Nouveau jour : bleu ciel, soleil doré et vœux lumineux.
- Lumière : rose doux, lumière dorée et photo encadrée.
- Sortie PNG en portrait 4:5 ou statut 9:16.
- Destinataire au choix (amour, famille, ami(e), collègue), prénom ou nom facultatif, cadre photo assorti et messages suggérés.
- Import local jusqu’à 20 Mo, clic sur l’aperçu pour ajouter ou remplacer la photo, cadrage ajustable.
- Message et signature modifiables.
- Décorations au choix : cœurs, étoiles ou confettis.
- Partage natif de l’image quand le navigateur l’accepte ; téléchargement et lien WhatsApp en secours.

La mascotte vient de ton kit VideoMotionDesign. Elle reste discrète dans l’en-tête ; l’interface garde une ambiance de Nouvel An lumineuse et festive.
