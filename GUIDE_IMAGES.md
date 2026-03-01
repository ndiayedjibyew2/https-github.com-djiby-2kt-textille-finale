# Guide d'insertion des images produits

## 📁 Structure des dossiers

Les images des produits doivent être placées dans le dossier :
```
images/products/
```

## 📸 Comment ajouter des images

### Méthode 1 : Via la base de données

Dans votre base de données, le champ `images` de la table `produits` stocke les images au format JSON.

**Exemple :**
```json
["nom-image.jpg", "nom-image-2.jpg"]
```

ou pour une seule image :
```json
["nom-image.jpg"]
```

### Méthode 2 : Noms de fichiers

1. Placez vos images dans le dossier `images/products/`
2. Nommez vos fichiers (ex: `tissu-wax-rouge.jpg`, `boubou-bleu.png`)
3. Dans la base de données, ajoutez le nom du fichier dans le champ `images` :

```sql
UPDATE produits 
SET images = '["tissu-wax-rouge.jpg"]' 
WHERE id = 1;
```

## 🎨 Formats d'images supportés

- **Formats recommandés :** JPG, PNG, WebP
- **Taille recommandée :** 800x800px minimum (carré)
- **Poids maximum :** 500KB par image (pour de meilleures performances)

## 💡 Conseils

1. **Nommage :** Utilisez des noms descriptifs et sans espaces (ex: `tissu-wax-rouge.jpg`)
2. **Qualité :** Optimisez vos images avant de les uploader pour réduire le temps de chargement
3. **Multiple images :** Vous pouvez ajouter plusieurs images par produit :
   ```json
   ["image-principale.jpg", "image-detail.jpg", "image-arriere.jpg"]
   ```
4. **Chemins absolus :** Si vous utilisez des URLs complètes (http://...), elles seront utilisées telles quelles

## 🔄 Fallback automatique

Si une image ne peut pas être chargée, le système affichera automatiquement :
- L'emoji de la catégorie du produit
- Ou l'emoji 🧵 par défaut

## 📝 Exemple complet

```sql
-- Ajouter une image à un produit
UPDATE produits 
SET images = '["mon-produit.jpg"]' 
WHERE id = 123;

-- Ajouter plusieurs images
UPDATE produits 
SET images = '["produit-1.jpg", "produit-2.jpg", "produit-3.jpg"]' 
WHERE id = 123;
```

## 🚀 Test rapide

1. Placez une image test dans `images/products/test.jpg`
2. Mettez à jour un produit avec `images = '["test.jpg"]'`
3. Rechargez la page - l'image devrait apparaître !
