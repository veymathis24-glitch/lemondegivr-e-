# Spécification de sécurité Firestore — LE MONDE GIVRÉ

## 1. Invariants de données
1. **Numérotation atomique sans doublons** : Une commande `/orders/{orderId}` ne peut être créée que dans la même transaction incrémentant `/counters/orders.lastOrderNumber` de exactement `+1` (`getAfter(...) == incoming().orderNumber`).
2. **Confidentialité des commandes** : Aucune lecture (`get` / `list`) des commandes clients n'est autorisée aux visiteurs non authentifiés. Seul un administrateur vérifié (`email_verified == true` et `email == 'veymathis24@yahoo.com'` ou présent dans `/admins/{uid}`) peut lister, consulter ou modifier les commandes.
3. **Statut initial imposé** : Toute commande créée par un client démarre impérativement avec `status == 'a_preparer'`.
4. **Horodatage serveur** : Tous les champs `createdAt` et `updatedAt` doivent valoir `request.time`.
5. **Contrôle strict des prix et de la carte** : Seul l'administrateur vérifié peut créer, modifier ou supprimer des boissons `/menuItems/{itemId}` et des paramètres `/settings/event`.
6. **Protection volumétrique** : Tous les identifiants suivent `^[a-zA-Z0-9_\-]+$` (<= 128 caractères), toutes les chaînes ont un `.size()` maximal et `items` est borné à `1..25` éléments.

## 2. Les 12 charges utiles hostiles ("Dirty Dozen")
1. **Usurpation de statut initial** : `create /orders/o1` avec `status: "servie"` -> REJETÉ.
2. **Doublon de numéro de commande** : `create /orders/o2` avec `orderNumber: 5` sans incrémenter `/counters/orders` -> REJETÉ par `getAfter()`.
3. **Saut de compteur** : `update /counters/orders` de `5` à `999` -> REJETÉ (`lastOrderNumber == existing().lastOrderNumber + 1`).
4. **Lecture non autorisée des commandes** : `list /orders` par un client non connecté -> REJETÉ.
5. **Champ fantôme (Shadow Field)** : `create /orders/o3` avec `isAdmin: true` -> REJETÉ par `keys().hasOnly(...)`.
6. **Email non vérifié (Spoofing)** : `update /orders/o1` avec `email: "veymathis24@yahoo.com"` et `email_verified: false` -> REJETÉ.
7. **Empoisonnement d'identifiant** : `create /orders/a...200chars` -> REJETÉ par `isValidId()`.
8. **Falsification de date** : `create /orders/o4` avec `createdAt` falsifié dans le passé -> REJETÉ (`== request.time`).
9. **Modification non autorisée de prix** : `update /menuItems/coca-cola` avec `priceCents: 1` par un visiteur -> REJETÉ (`isAdmin()`).
10. **Débordement de liste** : `create /orders/o5` avec 30 articles -> REJETÉ (`items.size() <= 25`).
11. **Modification de commande existante par un client** : `update /orders/o1` par un non-admin -> REJETÉ.
12. **Note géante (DoW)** : `create /orders/o6` avec `note` de 5000 caractères -> REJETÉ (`note.size() <= 240`).
