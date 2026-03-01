<?php
// =============================================
// API WHATSAPP - REDIRECTION COMMANDES
// 2KT-TEXTILLE
// =============================================

require_once '../includes/config.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit(0);

$action = $_GET['action'] ?? $_POST['action'] ?? '';

switch ($action) {

    // ---- CRÉER UNE COMMANDE + ENVOYER SUR WHATSAPP ----
    case 'passer_commande':
        $data = json_decode(file_get_contents('php://input'), true);
        if (!$data) $data = $_POST;

        // Validation
        $required = ['prenom','nom','telephone','adresse','ville','mode_paiement','panier'];
        foreach ($required as $field) {
            if (empty($data[$field])) {
                jsonResponse(['success' => false, 'message' => "Champ requis: $field"], 400);
            }
        }

        $db = getDB();
        $panier = $data['panier'];
        if (empty($panier)) jsonResponse(['success' => false, 'message' => 'Panier vide'], 400);

        // Calcul totaux
        $sous_total = 0;
        $lignesTexte = [];
        $lignesDB = [];

        foreach ($panier as $item) {
            $produit = $db->prepare("SELECT id, nom, prix, prix_promo, stock FROM produits WHERE id = ? AND active = 1");
            $produit->execute([$item['produit_id']]);
            $prod = $produit->fetch();
            if (!$prod) continue;

            $prix = $prod['prix_promo'] ?? $prod['prix'];
            $qty = (int)($item['quantite'] ?? 1);
            $st = $prix * $qty;
            $sous_total += $st;

            $couleur = $item['couleur'] ?? '';
            $taille = $item['taille'] ?? '';

            $lignesTexte[] = "▪ {$prod['nom']}" . 
                ($couleur ? " | Couleur: $couleur" : '') . 
                ($taille ? " | Taille: $taille" : '') . 
                " | Qté: $qty | " . number_format($st, 0, ',', ' ') . " FCFA";

            $lignesDB[] = [
                'produit_id' => $prod['id'],
                'nom_produit' => $prod['nom'],
                'couleur' => $couleur,
                'taille' => $taille,
                'quantite' => $qty,
                'prix_unitaire' => $prix,
                'sous_total' => $st
            ];
        }

        // Frais livraison
        $ville = sanitize($data['ville']);
        $frais = ($ville === 'Dakar') ? FRAIS_LIVRAISON_DAKAR : FRAIS_LIVRAISON_REGION;
        $total = $sous_total + $frais;
        $numero = genererNumeroCommande();
        $mode = sanitize($data['mode_paiement']);
        $prenom = sanitize($data['prenom']);
        $nom = sanitize($data['nom']);
        $tel = sanitize($data['telephone']);
        $adresse = sanitize($data['adresse']);
        $quartier = sanitize($data['quartier'] ?? '');
        $notes = sanitize($data['notes'] ?? '');
        $email = sanitize($data['email'] ?? '');

        // Insérer commande
        $stmt = $db->prepare("INSERT INTO commandes 
            (numero, client_id, prenom, nom, email, telephone, adresse, ville, quartier, notes,
             sous_total, frais_livraison, total, mode_paiement)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
        $stmt->execute([
            $numero,
            $_SESSION['client_id'] ?? null,
            $prenom, $nom, $email, $tel, $adresse, $ville, $quartier, $notes,
            $sous_total, $frais, $total, $mode
        ]);
        $commande_id = $db->lastInsertId();

        // Insérer lignes
        $stmtL = $db->prepare("INSERT INTO commande_lignes 
            (commande_id, produit_id, nom_produit, couleur, taille, quantite, prix_unitaire, sous_total)
            VALUES (?,?,?,?,?,?,?,?)");
        foreach ($lignesDB as $ligne) {
            $stmtL->execute([
                $commande_id, $ligne['produit_id'], $ligne['nom_produit'],
                $ligne['couleur'], $ligne['taille'], $ligne['quantite'],
                $ligne['prix_unitaire'], $ligne['sous_total']
            ]);
            // Décrémenter stock
            $db->prepare("UPDATE produits SET stock = stock - ? WHERE id = ?")->execute([$ligne['quantite'], $ligne['produit_id']]);
        }

        // Construire message WhatsApp
        $modeLabel = ($mode === 'wave') ? '💙 WAVE' : '🟠 ORANGE MONEY';
        $instrPaiement = ($mode === 'wave')
            ? "Envoyez " . number_format($total, 0, ',', ' ') . " FCFA sur Wave au *+221 78 460 92 42* avec la référence: *$numero*"
            : "Envoyez " . number_format($total, 0, ',', ' ') . " FCFA via Orange Money au *+221 78 460 92 42* avec la référence: *$numero*";

        $message = "🛍️ *NOUVELLE COMMANDE - 2KT-TEXTILLE*\n";
        $message .= "━━━━━━━━━━━━━━━━━━━━\n";
        $message .= "📦 *N° Commande:* $numero\n";
        $message .= "📅 *Date:* " . date('d/m/Y H:i') . "\n\n";
        $message .= "👤 *CLIENT*\n";
        $message .= "• Nom: $prenom $nom\n";
        $message .= "• Tél: $tel\n";
        if ($email) $message .= "• Email: $email\n";
        $message .= "\n📍 *LIVRAISON*\n";
        $message .= "• Adresse: $adresse\n";
        $message .= "• Ville: $ville\n";
        if ($quartier) $message .= "• Quartier: $quartier\n";
        if ($notes) $message .= "• Notes: $notes\n";
        $message .= "\n🧺 *ARTICLES COMMANDÉS*\n";
        foreach ($lignesTexte as $ligne) $message .= "$ligne\n";
        $message .= "\n💰 *RÉCAPITULATIF*\n";
        $message .= "• Sous-total: " . number_format($sous_total, 0, ',', ' ') . " FCFA\n";
        $message .= "• Livraison: " . number_format($frais, 0, ',', ' ') . " FCFA\n";
        $message .= "• *TOTAL: " . number_format($total, 0, ',', ' ') . " FCFA*\n\n";
        $message .= "💳 *PAIEMENT:* $modeLabel\n";
        $message .= "━━━━━━━━━━━━━━━━━━━━\n";
        $message .= "$instrPaiement\n";
        $message .= "━━━━━━━━━━━━━━━━━━━━\n";
        $message .= "_Merci pour votre confiance! 2KT-TEXTILLE_ 🇸🇳";

        // Encoder pour URL WhatsApp
        $msgEncoded = rawurlencode($message);
        $waUrl = "https://wa.me/" . WHATSAPP_NUMBER . "?text=" . $msgEncoded;

        // Marquer comme envoyé
        $db->prepare("UPDATE commandes SET whatsapp_envoye = 1 WHERE id = ?")->execute([$commande_id]);

        jsonResponse([
            'success' => true,
            'numero' => $numero,
            'total' => $total,
            'total_format' => number_format($total, 0, ',', ' ') . ' FCFA',
            'whatsapp_url' => $waUrl,
            'message' => 'Commande créée avec succès!'
        ]);
        break;

    // ---- LISTE PRODUITS ----
    case 'produits':
        $db = getDB();
        $categorie = (int)($_GET['categorie'] ?? 0);
        $search = sanitize($_GET['q'] ?? '');
        $sort = $_GET['sort'] ?? 'default';
        $vedette = $_GET['vedette'] ?? '';
        $nouveau = $_GET['nouveau'] ?? '';
        $limit = (int)($_GET['limit'] ?? 20);
        $offset = (int)($_GET['offset'] ?? 0);

        $where = ["p.active = 1"];
        $params = [];

        if ($categorie) { $where[] = "p.categorie_id = ?"; $params[] = $categorie; }
        if ($search) { $where[] = "(p.nom LIKE ? OR p.description LIKE ?)"; $params[] = "%$search%"; $params[] = "%$search%"; }
        if ($vedette === '1') { $where[] = "p.en_vedette = 1"; }
        if ($nouveau === '1') { $where[] = "p.nouveau = 1"; }

        $orderBy = match($sort) {
            'price-asc' => 'p.prix ASC',
            'price-desc' => 'p.prix DESC',
            'rating' => 'p.note_moyenne DESC',
            'name' => 'p.nom ASC',
            'newest' => 'p.created_at DESC',
            default => 'p.en_vedette DESC, p.created_at DESC'
        };

        $whereSQL = implode(' AND ', $where);
        $sql = "SELECT p.*, c.nom as categorie_nom, c.slug as categorie_slug
                FROM produits p 
                JOIN categories c ON c.id = p.categorie_id
                WHERE $whereSQL ORDER BY $orderBy LIMIT $limit OFFSET $offset";

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $produits = $stmt->fetchAll();

        // Compter total
        $countStmt = $db->prepare("SELECT COUNT(*) FROM produits p WHERE $whereSQL");
        $countStmt->execute($params);
        $total_count = $countStmt->fetchColumn();

        foreach ($produits as &$p) {
            $p['images'] = json_decode($p['images'] ?? '[]', true);
            $p['couleurs'] = json_decode($p['couleurs'] ?? '[]', true);
            $p['tailles'] = json_decode($p['tailles'] ?? '[]', true);
            $p['prix_format'] = formatPrix($p['prix']);
            $p['prix_promo_format'] = $p['prix_promo'] ? formatPrix($p['prix_promo']) : null;
            $p['reduction'] = $p['prix_promo'] ? round((1 - $p['prix_promo']/$p['prix'])*100) : 0;
        }

        jsonResponse(['success' => true, 'produits' => $produits, 'total' => $total_count]);
        break;

    // ---- UN PRODUIT ----
    case 'produit':
        $id = (int)($_GET['id'] ?? 0);
        $slug = sanitize($_GET['slug'] ?? '');
        $db = getDB();

        $cond = $id ? "p.id = $id" : "p.slug = '$slug'";
        $stmt = $db->query("SELECT p.*, c.nom as categorie_nom FROM produits p 
                            JOIN categories c ON c.id = p.categorie_id 
                            WHERE $cond AND p.active = 1");
        $prod = $stmt->fetch();
        if (!$prod) jsonResponse(['success' => false, 'message' => 'Produit introuvable'], 404);

        $prod['images'] = json_decode($prod['images'] ?? '[]', true);
        $prod['couleurs'] = json_decode($prod['couleurs'] ?? '[]', true);
        $prod['tailles'] = json_decode($prod['tailles'] ?? '[]', true);
        $prod['prix_format'] = formatPrix($prod['prix']);
        $prod['prix_promo_format'] = $prod['prix_promo'] ? formatPrix($prod['prix_promo']) : null;
        $prod['reduction'] = $prod['prix_promo'] ? round((1 - $prod['prix_promo']/$prod['prix'])*100) : 0;

        // Avis
        $avis = $db->prepare("SELECT * FROM avis WHERE produit_id = ? AND valide = 1 ORDER BY created_at DESC LIMIT 10");
        $avis->execute([$prod['id']]);
        $prod['avis'] = $avis->fetchAll();

        // Produits similaires
        $sim = $db->prepare("SELECT id,nom,slug,prix,prix_promo,images,note_moyenne FROM produits 
                             WHERE categorie_id = ? AND id != ? AND active = 1 LIMIT 4");
        $sim->execute([$prod['categorie_id'], $prod['id']]);
        $prod['similaires'] = $sim->fetchAll();

        jsonResponse(['success' => true, 'produit' => $prod]);
        break;

    // ---- CATEGORIES ----
    case 'categories':
        $db = getDB();
        $stmt = $db->query("SELECT c.*, COUNT(p.id) as nb_produits FROM categories c
                            LEFT JOIN produits p ON p.categorie_id = c.id AND p.active = 1
                            WHERE c.active = 1 GROUP BY c.id ORDER BY c.ordre ASC");
        jsonResponse(['success' => true, 'categories' => $stmt->fetchAll()]);
        break;

    // ---- INSCRIPTION CLIENT ----
    case 'inscription':
        $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
        $db = getDB();

        if (empty($data['email']) || empty($data['mot_de_passe'])) {
            jsonResponse(['success' => false, 'message' => 'Email et mot de passe requis'], 400);
        }

        $exist = $db->prepare("SELECT id FROM clients WHERE email = ?");
        $exist->execute([$data['email']]);
        if ($exist->fetch()) jsonResponse(['success' => false, 'message' => 'Email déjà utilisé'], 400);

        $hash = password_hash($data['mot_de_passe'], PASSWORD_DEFAULT);
        $stmt = $db->prepare("INSERT INTO clients (prenom,nom,email,telephone,mot_de_passe) VALUES (?,?,?,?,?)");
        $stmt->execute([
            sanitize($data['prenom'] ?? ''),
            sanitize($data['nom'] ?? ''),
            sanitize($data['email']),
            sanitize($data['telephone'] ?? ''),
            $hash
        ]);
        $_SESSION['client_id'] = $db->lastInsertId();
        $_SESSION['client_email'] = $data['email'];
        $_SESSION['client_nom'] = $data['prenom'] . ' ' . $data['nom'];
        jsonResponse(['success' => true, 'message' => 'Compte créé avec succès!']);
        break;

    // ---- CONNEXION CLIENT ----
    case 'connexion':
        $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
        $db = getDB();

        $stmt = $db->prepare("SELECT * FROM clients WHERE email = ? AND active = 1");
        $stmt->execute([sanitize($data['email'] ?? '')]);
        $client = $stmt->fetch();

        if (!$client || !password_verify($data['mot_de_passe'] ?? '', $client['mot_de_passe'])) {
            jsonResponse(['success' => false, 'message' => 'Email ou mot de passe incorrect'], 401);
        }

        $_SESSION['client_id'] = $client['id'];
        $_SESSION['client_email'] = $client['email'];
        $_SESSION['client_nom'] = $client['prenom'] . ' ' . $client['nom'];
        jsonResponse(['success' => true, 'client' => ['nom' => $_SESSION['client_nom'], 'email' => $client['email']]]);
        break;

    // ---- DÉCONNEXION ----
    case 'deconnexion':
        session_destroy();
        jsonResponse(['success' => true]);
        break;

    // ---- SESSION CLIENT ----
    case 'session':
        jsonResponse([
            'logged_in' => isClientLoggedIn(),
            'nom' => $_SESSION['client_nom'] ?? null,
            'email' => $_SESSION['client_email'] ?? null
        ]);
        break;

    // ---- AJOUTER AVIS ----
    case 'ajouter_avis':
        $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
        $db = getDB();
        $stmt = $db->prepare("INSERT INTO avis (produit_id,client_id,nom,note,commentaire) VALUES (?,?,?,?,?)");
        $stmt->execute([
            (int)$data['produit_id'],
            $_SESSION['client_id'] ?? null,
            sanitize($data['nom'] ?? 'Anonyme'),
            min(5, max(1, (int)$data['note'])),
            sanitize($data['commentaire'] ?? '')
        ]);
        jsonResponse(['success' => true, 'message' => 'Avis soumis, en attente de validation.']);
        break;

    // ---- NEWSLETTER ----
    case 'newsletter':
        $email = sanitize($_POST['email'] ?? '');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) jsonResponse(['success'=>false,'message'=>'Email invalide'],400);
        $db = getDB();
        try {
            $db->prepare("INSERT INTO newsletter (email) VALUES (?)")->execute([$email]);
            jsonResponse(['success' => true, 'message' => 'Inscription réussie!']);
        } catch (PDOException $e) {
            jsonResponse(['success' => false, 'message' => 'Email déjà inscrit.']);
        }
        break;

    // ---- MES COMMANDES ----
    case 'mes_commandes':
        if (!isClientLoggedIn()) jsonResponse(['success'=>false,'message'=>'Non connecté'],401);
        $db = getDB();
        $stmt = $db->prepare("SELECT c.*, 
            (SELECT GROUP_CONCAT(cl.nom_produit SEPARATOR ', ') FROM commande_lignes cl WHERE cl.commande_id = c.id) as articles
            FROM commandes c WHERE c.client_id = ? ORDER BY c.created_at DESC LIMIT 20");
        $stmt->execute([$_SESSION['client_id']]);
        jsonResponse(['success' => true, 'commandes' => $stmt->fetchAll()]);
        break;

    default:
        jsonResponse(['success' => false, 'message' => 'Action inconnue'], 404);
}
