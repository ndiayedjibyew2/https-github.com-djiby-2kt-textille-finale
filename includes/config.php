<?php
// =============================================
// CONFIGURATION PRINCIPALE - 2KT-TEXTILLE
// =============================================

define('DB_HOST', 'localhost');
define('DB_NAME', '2kt_textille');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_CHARSET', 'utf8mb4');

define('SITE_URL', 'http://localhost/2kt-textille');
define('SITE_NAME', '2KT-TEXTILLE');
define('WHATSAPP_NUMBER', '221784609242');
define('WAVE_NUMBER', '+221 78 460 92 42');
define('ORANGE_NUMBER', '+221 78 460 92 42');
define('DEVISE', 'FCFA');
define('FRAIS_LIVRAISON_DAKAR', 2000);
define('FRAIS_LIVRAISON_REGION', 5000);

// Connexion PDO
function getDB() {
    static $pdo = null;
    if ($pdo === null) {
        try {
            $dsn = "mysql:host=".DB_HOST.";dbname=".DB_NAME.";charset=".DB_CHARSET;
            $pdo = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
        } catch (PDOException $e) {
            die(json_encode(['error' => 'Connexion DB échouée: ' . $e->getMessage()]));
        }
    }
    return $pdo;
}

// Session
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Format prix
function formatPrix($prix) {
    return number_format($prix, 0, ',', ' ') . ' ' . DEVISE;
}

// Génération numéro commande
function genererNumeroCommande() {
    return '2KT-' . strtoupper(substr(md5(uniqid()), 0, 8)) . '-' . date('Y');
}

// Sanitize input
function sanitize($data) {
    return htmlspecialchars(strip_tags(trim($data)));
}

// Réponse JSON
function jsonResponse($data, $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

// Vérifier si admin connecté
function isAdminLoggedIn() {
    return isset($_SESSION['admin_id']);
}

// Vérifier si client connecté
function isClientLoggedIn() {
    return isset($_SESSION['client_id']);
}
