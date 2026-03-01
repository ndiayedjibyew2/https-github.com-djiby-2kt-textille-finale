-- =============================================
-- BASE DE DONNÉES 2KT-TEXTILLE
-- =============================================

CREATE DATABASE IF NOT EXISTS `2kt_textille` CHARACTER SET utf8mb4 COLLATE utf8mb4_ gen_ci;
USE `2kt_textille`;

-- TABLE CATEGORIES
CREATE TABLE `categories` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(100) NOT NULL UNIQUE,
  `description` TEXT,
  `image` VARCHAR(255),
  `ordre` INT DEFAULT 0,
  `active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- TABLE PRODUITS
CREATE TABLE `produits` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `categorie_id` INT NOT NULL,
  `nom` VARCHAR(200) NOT NULL,
  `slug` VARCHAR(200) NOT NULL UNIQUE,
  `description` TEXT,
  `description_courte` VARCHAR(500),
  `prix` DECIMAL(10,2) NOT NULL,
  `prix_promo` DECIMAL(10,2) DEFAULT NULL,
  `stock` INT DEFAULT 0,
  `sku` VARCHAR(100),
  `images` JSON,
  `couleurs` JSON,
  `tailles` JSON,
  `poids` DECIMAL(8,2),
  `note_moyenne` DECIMAL(3,2) DEFAULT 0,
  `nb_avis` INT DEFAULT 0,
  `vendu` INT DEFAULT 0,
  `en_vedette` TINYINT(1) DEFAULT 0,
  `nouveau` TINYINT(1) DEFAULT 1,
  `active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`categorie_id`) REFERENCES `categories`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- TABLE CLIENTS
CREATE TABLE `clients` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `prenom` VARCHAR(100) NOT NULL,
  `nom` VARCHAR(100) NOT NULL,
  `email` VARCHAR(200) NOT NULL UNIQUE,
  `telephone` VARCHAR(20),
  `mot_de_passe` VARCHAR(255) NOT NULL,
  `adresse` TEXT,
  `ville` VARCHAR(100),
  `quartier` VARCHAR(100),
  `avatar` VARCHAR(255),
  `token_reset` VARCHAR(255),
  `token_expires` DATETIME,
  `active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- TABLE COMMANDES
CREATE TABLE `commandes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `numero` VARCHAR(50) NOT NULL UNIQUE,
  `client_id` INT,
  `prenom` VARCHAR(100) NOT NULL,
  `nom` VARCHAR(100) NOT NULL,
  `email` VARCHAR(200),
  `telephone` VARCHAR(20) NOT NULL,
  `adresse` TEXT NOT NULL,
  `ville` VARCHAR(100) NOT NULL,
  `quartier` VARCHAR(100),
  `notes` TEXT,
  `sous_total` DECIMAL(10,2) NOT NULL,
  `frais_livraison` DECIMAL(10,2) DEFAULT 2000,
  `total` DECIMAL(10,2) NOT NULL,
  `mode_paiement` ENUM('wave','orange_money') NOT NULL,
  `statut_paiement` ENUM('en_attente','confirme','echoue') DEFAULT 'en_attente',
  `statut_commande` ENUM('nouvelle','confirmee','en_preparation','expediee','livree','annulee') DEFAULT 'nouvelle',
  `whatsapp_envoye` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- TABLE LIGNES COMMANDE
CREATE TABLE `commande_lignes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `commande_id` INT NOT NULL,
  `produit_id` INT NOT NULL,
  `nom_produit` VARCHAR(200) NOT NULL,
  `couleur` VARCHAR(50),
  `taille` VARCHAR(20),
  `quantite` INT NOT NULL,
  `prix_unitaire` DECIMAL(10,2) NOT NULL,
  `sous_total` DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (`commande_id`) REFERENCES `commandes`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`produit_id`) REFERENCES `produits`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- TABLE AVIS
CREATE TABLE `avis` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `produit_id` INT NOT NULL,
  `client_id` INT,
  `nom` VARCHAR(200) NOT NULL,
  `note` TINYINT(1) NOT NULL CHECK (`note` BETWEEN 1 AND 5),
  `commentaire` TEXT,
  `valide` TINYINT(1) DEFAULT 0,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`produit_id`) REFERENCES `produits`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- TABLE WISHLIST
CREATE TABLE `wishlist` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `client_id` INT NOT NULL,
  `produit_id` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `unique_wishlist` (`client_id`,`produit_id`),
  FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`produit_id`) REFERENCES `produits`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- TABLE PANIER (sessions)
CREATE TABLE `panier` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `session_id` VARCHAR(255) NOT NULL,
  `client_id` INT,
  `produit_id` INT NOT NULL,
  `couleur` VARCHAR(50),
  `taille` VARCHAR(20),
  `quantite` INT NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`produit_id`) REFERENCES `produits`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- TABLE ADMINS
CREATE TABLE `admins` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nom` VARCHAR(200) NOT NULL,
  `email` VARCHAR(200) NOT NULL UNIQUE,
  `mot_de_passe` VARCHAR(255) NOT NULL,
  `role` ENUM('super_admin','admin') DEFAULT 'admin',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- TABLE PROMOTIONS
CREATE TABLE `promotions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `code` VARCHAR(50) NOT NULL UNIQUE,
  `type` ENUM('pourcentage','montant_fixe') NOT NULL,
  `valeur` DECIMAL(10,2) NOT NULL,
  `usage_max` INT DEFAULT NULL,
  `usage_count` INT DEFAULT 0,
  `date_debut` DATETIME,
  `date_fin` DATETIME,
  `active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- TABLE NEWSLETTER
CREATE TABLE `newsletter` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `email` VARCHAR(200) NOT NULL UNIQUE,
  `active` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- TABLE PARAMETRES
CREATE TABLE `parametres` (
  `cle` VARCHAR(100) PRIMARY KEY,
  `valeur` TEXT NOT NULL,
  `description` VARCHAR(255)
) ENGINE=InnoDB;

-- =============================================
-- DONNÉES INITIALES
-- =============================================

-- Admin par défaut (mot de passe: admin2kt2025)
INSERT INTO `admins` (`nom`, `email`, `mot_de_passe`, `role`) VALUES
('Admin 2KT', 'admin@2kt-textille.sn', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'super_admin');

-- Catégories
INSERT INTO `categories` (`nom`, `slug`, `description`, `ordre`) VALUES
('Tissus Wax', 'tissus-wax', 'Tissus wax africains authentiques, colorés et variés', 1),
('Boubous', 'boubous', 'Boubous traditionnels pour hommes et femmes', 2),
('Robes & Tenues', 'robes-tenues', 'Robes et tenues modernes en tissu africain', 3),
('Chemises Batik', 'chemises-batik', 'Chemises batik pour hommes', 4),
('Accessoires', 'accessoires', 'Sacs, foulards et accessoires en tissu', 5),
('Bazin', 'bazin', 'Tissus bazin riche de qualité supérieure', 6);

-- Produits
INSERT INTO `produits` (`categorie_id`, `nom`, `slug`, `description`, `description_courte`, `prix`, `prix_promo`, `stock`, `sku`, `couleurs`, `tailles`, `en_vedette`, `nouveau`) VALUES
(1, 'Tissu Wax Premium Ankara', 'tissu-wax-ankara', 'Tissu wax ankara de haute qualité, motifs traditionnels africains. 6 yards. Parfait pour confection de vêtements élégants.', 'Tissu wax ankara 6 yards, motifs africains authentiques', 15000, 12000, 50, 'WAX-ANK-001', '["Rouge","Bleu","Vert","Jaune","Orange"]', '["6 yards","12 yards"]', 1, 1),
(1, 'Wax Hollandais Original', 'wax-hollandais', 'Wax hollandais authentique, la référence en matière de tissu africain. Couleurs vives et durables.', 'Wax hollandais authentique 6 yards', 25000, NULL, 30, 'WAX-HOL-001', '["Bleu royal","Rouge bordeaux","Vert émeraude","Noir"]', '["6 yards","12 yards"]', 1, 0),
(2, 'Grand Boubou Bazin Homme', 'boubou-bazin-homme', 'Grand boubou bazin riche pour homme, brodé main. Idéal pour les cérémonies et occasions spéciales.', 'Grand boubou bazin brodé main pour homme', 45000, 40000, 20, 'BOU-BAZ-H-001', '["Blanc","Bleu ciel","Beige","Gris"]', '["S","M","L","XL","XXL"]', 1, 1),
(2, 'Boubou Femme Wax Élégant', 'boubou-femme-wax', 'Boubou femme en wax premium, coupe moderne et élégante. Parfait pour les fêtes et cérémonies.', 'Boubou femme wax élégant, coupe moderne', 35000, NULL, 25, 'BOU-WAX-F-001', '["Multicolore","Bleu","Rouge","Vert"]', '["S","M","L","XL"]', 1, 0),
(3, 'Robe Africaine Moderne', 'robe-africaine-moderne', 'Robe africaine moderne en tissu wax, design contemporain alliant tradition et modernité.', 'Robe africaine moderne en wax', 28000, 24000, 15, 'ROB-AFR-001', '["Bleu/Jaune","Rouge/Noir","Vert/Orange"]', '["XS","S","M","L","XL"]', 0, 1),
(4, 'Chemise Batik Homme', 'chemise-batik-homme', 'Chemise batik pour homme, tissu 100% coton, technique batik artisanale. Style décontracté chic.', 'Chemise batik homme 100% coton artisanal', 18000, NULL, 40, 'CHE-BAT-001', '["Bleu indigo","Marron","Beige","Noir"]', '["S","M","L","XL","XXL"]', 0, 1),
(5, 'Sac à Main Wax', 'sac-main-wax', 'Sac à main artisanal en tissu wax, confection locale. Solide et élégant pour toutes occasions.', 'Sac à main artisanal en tissu wax', 12000, 10000, 60, 'SAC-WAX-001', '["Multicolore","Bleu","Rouge"]', '["Taille unique"]', 0, 1),
(6, 'Bazin Riche 10 yards', 'bazin-riche-10yards', 'Bazin riche de qualité supérieure, 10 yards. Tissu brillant et luxueux pour grandes occasions.', 'Bazin riche qualité supérieure, 10 yards', 55000, 50000, 20, 'BAZ-RIC-001', '["Blanc","Or","Argent","Bleu royal","Bordeaux"]', '["10 yards","20 yards"]', 1, 0);

-- Paramètres boutique
INSERT INTO `parametres` VALUES
('boutique_nom', '2KT-TEXTILLE', 'Nom de la boutique'),
('boutique_slogan', 'L\'Élégance Africaine à Votre Portée', 'Slogan'),
('whatsapp', '+221784609242', 'Numéro WhatsApp'),
('email_contact', 'contact@2kt-textille.sn', 'Email de contact'),
('adresse', 'Dakar, Sénégal', 'Adresse'),
('frais_livraison_dakar', '2000', 'Frais livraison Dakar (FCFA)'),
('frais_livraison_region', '5000', 'Frais livraison régions (FCFA)'),
('wave_numero', '+221784609242', 'Numéro Wave'),
('orange_money_numero', '+221784609242', 'Numéro Orange Money'),
('devise', 'FCFA', 'Devise'),
('facebook', 'https://facebook.com/2kt-textille', 'Page Facebook'),
('instagram', 'https://instagram.com/2kt-textille', 'Instagram');
