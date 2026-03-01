# 2KT-TEXTILLE - Guide d'Installation

## Structure du Projet
```
2kt-textille/
├── index.html          ← Page principale (frontend)
├── database.sql        ← Base de données MySQL
├── css/
│   └── style.css       ← Styles (Bootstrap + personnalisé)
├── js/
│   └── app.js          ← Logique JavaScript complète
├── php/
│   └── api.php         ← API PHP (commandes, produits, auth)
├── includes/
│   └── config.php      ← Configuration DB & fonctions
└── images/             ← Dossier pour images produits
```

## Installation

### 1. Prérequis
- PHP 7.4+ ou 8.x
- MySQL 5.7+ ou MariaDB
- Serveur web: Apache (XAMPP/WAMP) ou Nginx

### 2. Base de données
```sql
-- Dans phpMyAdmin ou MySQL CLI:
SOURCE database.sql;
```

### 3. Configuration
Éditer `includes/config.php`:
```php
define('DB_HOST', 'localhost');
define('DB_NAME', '2kt_textille');
define('DB_USER', 'votre_user');
define('DB_PASS', 'votre_mot_de_passe');
define('SITE_URL', 'http://votre-domaine.com');
```

### 4. Déployer
Copier tout le dossier dans:
- XAMPP: `C:/xampp/htdocs/2kt-textille/`
- Ubuntu/VPS: `/var/www/html/2kt-textille/`

### 5. Accéder au site
- Frontend: `http://localhost/2kt-textille/`
- Admin BD: `http://localhost/phpmyadmin`

## Fonctionnalités Incluses

### Frontend (HTML/CSS/Bootstrap/JS)
- ✅ Page d'accueil avec Hero animé
- ✅ Catalogue produits avec filtres (catégorie, prix, note)
- ✅ Page détail produit avec couleurs, tailles, avis
- ✅ Panier en temps réel (offcanvas Bootstrap)
- ✅ Checkout complet avec formulaire
- ✅ Redirection commande sur WhatsApp +221784609242
- ✅ Paiement Wave & Orange Money (instructions)
- ✅ Liste de favoris (wishlist)
- ✅ Inscription / Connexion client
- ✅ Historique commandes
- ✅ Page À propos, Contact
- ✅ Newsletter
- ✅ Bouton WhatsApp flottant
- ✅ 100% Responsive (Mobile, Tablette, Desktop)

### Backend (PHP)
- ✅ API REST complète (php/api.php)
- ✅ Authentification sécurisée (PDO + password_hash)
- ✅ Génération message WhatsApp automatique
- ✅ Gestion stock automatique
- ✅ Historique commandes en DB

### Base de Données (MySQL)
- ✅ Tables: categories, produits, clients, commandes, lignes_commande
- ✅ Tables: avis, wishlist, panier, admins, promotions, newsletter
- ✅ Données d'exemple incluses (8 produits, 6 catégories)

## Paiements
- **Wave**: Instructions step-by-step + numéro +221784609242
- **Orange Money**: Instructions (#144#) + numéro +221784609242
- **WhatsApp**: Redirection automatique avec détails commande

## Personnalisation
- Changer le logo: Modifier `brand-icon` dans index.html
- Modifier les couleurs: Variables CSS dans `css/style.css` (:root)
- Ajouter produits: Via phpMyAdmin ou créer panel admin
- Modifier WhatsApp: Changer `WA_NUMBER` dans js/app.js

## Admin (à créer)
Accès DB par défaut:
- Email: admin@2kt-textille.sn
- Mot de passe: admin2kt2025

## Support
WhatsApp: +221 78 460 92 42
