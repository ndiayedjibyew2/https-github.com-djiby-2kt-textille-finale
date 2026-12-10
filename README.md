<h1 align="center">🧵 2KT Textile</h1>

<p align="center"><em>Boutique en ligne de tissus et de mode africaine : catalogue, panier et commande par WhatsApp</em></p>

<p align="center">
  <img src="https://img.shields.io/badge/statut-prototype%20fonctionnel-2F7BFF?style=for-the-badge" alt="Statut : prototype fonctionnel">
  <img src="https://img.shields.io/badge/PHP-PDO-1E2A4A?style=for-the-badge&logo=php&logoColor=FFFFFF" alt="PHP">
  <img src="https://img.shields.io/badge/MySQL-1E2A4A?style=for-the-badge&logo=mysql&logoColor=FFFFFF" alt="MySQL">
  <img src="https://img.shields.io/badge/Bootstrap-5-1E2A4A?style=for-the-badge&logo=bootstrap&logoColor=FFFFFF" alt="Bootstrap 5">
  <img src="https://img.shields.io/badge/licence-MIT-1E2A4A?style=for-the-badge" alt="Licence MIT">
</p>

## 📸 Aperçu

<p align="center"><img src="docs/captures/accueil.png" alt="Page d'accueil de la boutique 2KT Textile" width="100%"></p>

## 📖 Présentation

Site e-commerce pour un vendeur de tissus (wax, bazin) et de vêtements africains à Dakar. Le client parcourt le catalogue, remplit son panier, puis la commande est transmise par **WhatsApp** avec le détail des articles. Le paiement se fait par **Wave** ou **Orange Money**, avec des instructions affichées sur le site.

## 🎯 Objectifs du projet

- Donner une vitrine en ligne à un commerce de tissus
- Utiliser **WhatsApp**, le canal de vente le plus courant au Sénégal, comme tunnel de commande
- Mettre en pratique une **API PHP** reliée à une base **MySQL**

## ✨ Fonctionnalités principales

- Catalogue avec filtres (catégorie, prix, note) et fiche produit (couleurs, tailles, avis)
- Panier en temps réel et formulaire de commande
- Message WhatsApp de commande généré automatiquement
- Liste de favoris, inscription et connexion client, historique des commandes
- Interface responsive (mobile, tablette, ordinateur)
- API REST en PHP (`php/api.php`) avec PDO et mots de passe hachés

## 🛠️ Technologies

HTML5 · CSS3 · Bootstrap 5 · JavaScript · PHP (PDO) · MySQL

## 🗂️ Structure

```
├── index.html          page principale
├── css/style.css       styles
├── js/app.js           logique du site (catalogue, panier, commande)
├── php/api.php         API (produits, commandes, authentification)
├── includes/config.php connexion à la base et fonctions communes
├── database.sql        création des tables et données d'exemple
└── images/             images des produits
```

## ⚙️ Installation (XAMPP)

```bash
git clone https://github.com/ndiayedjibyew2/2kt-textile-ecommerce.git
```

1. Copiez le dossier dans `C:\xampp\htdocs\2kt-textile`.
2. Démarrez **Apache** et **MySQL** dans XAMPP.
3. Dans phpMyAdmin, importez `database.sql`.
4. Si besoin, adaptez les identifiants de la base dans `includes/config.php`. En local, XAMPP utilise `root` sans mot de passe.
5. Ouvrez http://localhost/2kt-textile/.

## 🧭 Utilisation

1. Parcourez la boutique et filtrez par catégorie.
2. Ajoutez des articles au panier, puis cliquez sur **Commander**.
3. Le site ouvre WhatsApp avec le récapitulatif de la commande, prêt à être envoyé.

## 🔐 Compte administrateur

Le script SQL ne crée **aucun** administrateur par défaut, pour des raisons de sécurité. Pour en créer un en local :

```php
<?php echo password_hash('VotreMotDePasseSolide', PASSWORD_DEFAULT);
```

Exécutez ce code PHP une fois, puis insérez le hachage obtenu dans la table `admins` depuis phpMyAdmin.

## 🗺️ Améliorations prévues

- [ ] Espace administrateur (produits, commandes, stock)
- [ ] Paiement mobile confirmé automatiquement
- [ ] Mise en ligne

## 📄 Licence

Projet sous licence [MIT](LICENSE).

## 👤 Auteur

**Djiby Ndiaye**, étudiant en Licence 3 IAGE (Informatique Appliquée à la Gestion des Entreprises), ISI Keur Massar, Dakar

[LinkedIn](https://www.linkedin.com/in/djiby-ndiaye-6b829a224/) · [GitHub](https://github.com/ndiayedjibyew2)
