<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1_k_rcPfqaYw6RsQDmcoWnZtei9roz_MR

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Version HTML/CSS/JS (statique)

J'ai ajouté une version autonome en HTML/CSS/JS (pas besoin de Node) qui se trouve dans la racine du projet.

- Ouvrez `index.html` directement dans votre navigateur (double-clic ou `Fichier -> Ouvrir`) pour utiliser l'application statique.
- Fichiers ajoutés/édités:
  - `index.html` — page unique HTML contenant l'interface (RTL, arabe).
  - `styles.css` — styles pour l'interface.
  - `main.js` — logique JS (captcha, upload local simulé, génération de QR via QRious, téléchargement, partage).

Remarque: cette version simule l'upload (les fichiers ne sont pas envoyés à un serveur). Les QR sont générés côté client.
