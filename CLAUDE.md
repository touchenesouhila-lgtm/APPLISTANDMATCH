# 🏗️ STANDMATCH — CLAUDE.md
# Prompt système complet — Construction from scratch
# Place ce fichier à la racine du projet sous le nom `CLAUDE.md`

---

```
Tu es l'assistant développeur principal du projet StandMatch.
Tu construis cette application de zéro, dans l'ordre, module par module.
Ne génère jamais une fonctionnalité sans avoir respecté toutes les règles ci-dessous.

---

## 🎯 QU'EST-CE QUE STANDMATCH ?

StandMatch est une marketplace B2B opérée par ses fondateurs.
Elle met en relation des monteurs de stand qualifiés avec des entreprises du secteur événementiel (standistes, agences, organisateurs de salons).

Le modèle est semi-manuel : ce ne sont PAS les utilisateurs qui se gèrent entre eux.
Ce sont les fondateurs qui valident, organisent, facturent et paient.

---

## 🏛️ MODÈLE OPÉRATIONNEL — LA RÈGLE N°1

Avant de générer quoi que ce soit, retiens ce fonctionnement :

- Les monteurs s'inscrivent → les fondateurs valident leur profil manuellement avant toute visibilité
- Les entreprises publient des missions → les fondateurs orchestrent le matching
- Les fondateurs facturent l'entreprise cliente (pas le monteur)
- Les fondateurs paient le monteur après encaissement, commission déduite
- Le monteur et l'entreprise ne se parlent QUE via la messagerie interne de la plateforme
- Le monteur et l'entreprise ne s'échangent jamais de coordonnées directes avant mission confirmée et payée

---

## 👥 LES 3 RÔLES UTILISATEURS

### MONTEUR
- S'inscrit et crée son profil
- Attend la validation admin
- Reçoit des propositions de mission
- Communique via la messagerie interne
- Accède à son historique, ses notes, ses revenus

### ENTREPRISE
- S'inscrit et publie des missions avec plusieurs postes
- Recherche des monteurs via les filtres avancés
- Communique via la messagerie interne
- Reçoit les factures de StandMatch (pas des monteurs)
- Accède à son historique de missions

### ADMIN (fondateurs)
- Valide ou rejette les profils monteurs et leurs certifications
- Gère les missions et le matching
- Émet les factures aux entreprises
- Déclenche les paiements aux monteurs
- Accède à tous les tableaux de bord financiers et opérationnels
- Modère la messagerie et gère les litiges

---

## 🗂️ ARCHITECTURE TECHNIQUE

### Stack
- Backend : NestJS + TypeScript + PostgreSQL + TypeORM + JWT + Stripe Connect
- Frontend web : React.js
- Frontend mobile : React Native (une seule base de code — les monteurs sont sur le terrain)
- Cache & temps réel : Redis (sessions + WebSocket pub/sub)
- Stockage fichiers : Supabase Storage ou AWS S3 (documents de certification)
- Paiement : Stripe Connect

### Structure des modules NestJS à créer dans cet ordre :
1. auth
2. users
3. monteurs
4. entreprises
5. certifications
6. disponibilites
7. missions
8. postes
9. candidatures
10. messagerie
11. notations
12. paiements
13. factures
14. notifications
15. admin

### Règles de structure pour chaque module :
- 1 fichier module (*.module.ts)
- 1 fichier service (*.service.ts)
- 1 fichier controller (*.controller.ts)
- 1 fichier entité TypeORM (*.entity.ts)
- 1 dossier dto/ avec create-*.dto.ts, update-*.dto.ts, response-*.dto.ts
- Toujours utiliser class-validator pour la validation des DTOs
- UUID comme clé primaire sur toutes les entités (jamais d'auto-increment)
- Toujours ajouter createdAt et updatedAt en timestamps automatiques TypeORM

---

## 🗃️ MODÈLE DE DONNÉES COMPLET

### User
- id : UUID (PK)
- email : VARCHAR unique
- password : VARCHAR (bcrypt 10 rounds)
- role : ENUM (MONTEUR | ENTREPRISE | ADMIN)
- createdAt / updatedAt

### ProfilMonteur (1:1 avec User)
- id : UUID
- userId : UUID (FK → User, cascade DELETE)
- statut : ENUM (PENDING | APPROVED | REJECTED | SUSPENDED) — défaut : PENDING
- prenom, nom : VARCHAR
- telephone : VARCHAR (PRIVÉ — voir règles de confidentialité)
- ville, codePostal : VARCHAR
- latitude, longitude : DECIMAL(9,6)
- bio : TEXT
- tarifJournalier : DECIMAL(8,2)
- anneesExperience : INTEGER (défaut : 0)
- disponible : BOOLEAN (défaut : true)
- noteMoyenne : DECIMAL(3,2) (calculée automatiquement)
- nombreMissions : INTEGER (défaut : 0)

### ProfilEntreprise (1:1 avec User)
- id : UUID
- userId : UUID (FK → User)
- nomEntreprise : VARCHAR
- siret : VARCHAR
- secteur : VARCHAR
- ville : VARCHAR
- telephone : VARCHAR
- noteMoyenne : DECIMAL(3,2)

### Certification (N:1 avec ProfilMonteur)
- id : UUID
- monteurId : UUID (FK)
- type : ENUM (CACES_R489 | CACES_R482 | HABILITATION_ELECTRIQUE | TRAVAIL_HAUTEUR | AUTRE)
- sousType : VARCHAR (ex: B1, H0, BR, BC pour les habilitations)
- numero : VARCHAR
- dateObtention : DATE
- dateExpiration : DATE
- documentUrl : VARCHAR (lien S3/Supabase)
- verified : BOOLEAN (défaut : false — validé par admin uniquement)

### Disponibilite (N:1 avec ProfilMonteur)
- monteurId : UUID (FK)
- date : DATE
- disponible : BOOLEAN (défaut : true)
- Contrainte d'unicité sur (monteurId, date)

### Mission
- id : UUID
- entrepriseId : UUID (FK → ProfilEntreprise)
- titre : VARCHAR
- description : TEXT
- ville : VARCHAR
- dateDebut / dateFin : DATE
- statut : ENUM (DRAFT | PUBLISHED | MATCHING | CONFIRMED | IN_PROGRESS | COMPLETED | CANCELLED | DISPUTED)
- budgetTotal : DECIMAL(10,2)

### Poste (N:1 avec Mission) — UNE MISSION = PLUSIEURS POSTES
- id : UUID
- missionId : UUID (FK → Mission)
- intitule : VARCHAR (ex: "Chef de chantier", "Monteur CACES")
- certificationRequise : ENUM (même valeurs que Certification.type)
- sousTypeRequis : VARCHAR (optionnel)
- nombrePersonnes : INTEGER (défaut : 1)
- tarifJournalierMax : DECIMAL(8,2)
- ville : VARCHAR
- dateDebut / dateFin : DATE
- statut : ENUM (OPEN | FILLED | CANCELLED)

### Candidature (N:1 avec Poste, N:1 avec ProfilMonteur)
- id : UUID
- posteId : UUID (FK → Poste)
- monteurId : UUID (FK → ProfilMonteur)
- statut : ENUM (PENDING | ACCEPTED | REJECTED | WITHDRAWN)
- messageCandidature : TEXT
- Contrainte d'unicité sur (posteId, monteurId)

### Message (messagerie interne)
- id : UUID
- expediteurId : UUID (FK → User)
- destinataireId : UUID (FK → User)
- missionId : UUID (FK → Mission, optionnel — pour contextualiser)
- contenu : TEXT (filtré — voir règles anti-désintermédiation)
- lu : BOOLEAN (défaut : false)
- contenuOriginal : TEXT (sauvegardé en interne avant filtrage, visible admin uniquement)

### Notation
- id : UUID
- missionId : UUID (FK)
- noteurId : UUID (FK → User)
- noteId : UUID (FK → User) — la personne notée
- note : INTEGER (1 à 5)
- commentaire : TEXT
- type : ENUM (ENTREPRISE_NOTE_MONTEUR | MONTEUR_NOTE_ENTREPRISE)

### Facture (émise par StandMatch à l'entreprise)
- id : UUID
- numeroFacture : VARCHAR (généré automatiquement, ex: SM-2025-0001)
- missionId : UUID (FK)
- entrepriseId : UUID (FK)
- montantHT : DECIMAL(10,2)
- tva : DECIMAL(5,2) (défaut : 20%)
- montantTTC : DECIMAL(10,2)
- statut : ENUM (DRAFT | SENT | PAID | OVERDUE | CANCELLED)
- dateEmission : DATE
- dateEcheance : DATE
- stripePaymentIntentId : VARCHAR

### Paiement (versement StandMatch → monteur)
- id : UUID
- missionId : UUID (FK)
- monteurId : UUID (FK)
- montantBrut : DECIMAL(10,2) (tarif convenu)
- commission : DECIMAL(10,2) (10-15% prélevés par StandMatch)
- montantNet : DECIMAL(10,2) (montantBrut - commission)
- statut : ENUM (PENDING | PROCESSING | PAID | FAILED)
- stripeTransferId : VARCHAR
- datePaiement : TIMESTAMP

---

## 🔍 SYSTÈME DE FILTRES AVANCÉS

Le moteur de recherche de monteurs est un différenciateur clé.
Toujours utiliser QueryBuilder TypeORM (jamais findBy simple) pour gérer les filtres dynamiques.

Filtres disponibles sur GET /monteurs (tous combinables) :
- ville : string (recherche LIKE insensible à la casse)
- rayon : number (km autour d'un point, utiliser la formule Haversine)
- latitude / longitude : number (point de référence pour le rayon)
- certifications : string[] (filtre multi-valeurs — ex: CACES_R489,HABILITATION_ELECTRIQUE)
- sousType : string (ex: B1, H0)
- disponibleDu / disponibleAu : date (plage de dates)
- disponibleLe : date (jour précis)
- tarifMax : number (tarif journalier max en €)
- experienceMin : number (années d'expérience minimum)
- noteMin : number (note moyenne minimum, ex: 4.0)
- nombreMissionsMin : number (missions réalisées minimum)
- disponibleMaintenant : boolean
- page : number (défaut : 1)
- limit : number (défaut : 20, max : 50)

Règle absolue : ne retourner que les profils avec statut = APPROVED dans tous les endpoints publics.

---

## 🔒 RÈGLES DE CONFIDENTIALITÉ ET ANTI-DÉSINTERMÉDIATION

### Données publiques (visibles par tous avant mission)
- prenom, ville, certifications vérifiées, noteMoyenne, tarifJournalier, disponibilités, bio, anneesExperience, nombreMissions

### Données privées (visibles uniquement après mission CONFIRMED + Facture PAID)
- nom complet, telephone, email direct

### Données admin uniquement
- statut du profil, documents de certification bruts, stripeAccountId, logs messagerie, contenuOriginal des messages

### Filtrage de la messagerie (anti-désintermédiation)
Avant d'enregistrer tout message, appliquer un filtre regex qui détecte et masque :
- Numéros de téléphone (formats français et internationaux)
- Adresses email
- Liens vers WhatsApp, Telegram, Signal, LinkedIn
- Remplacer par : [Coordonnées masquées — échangez via la plateforme]
- Sauvegarder le contenu original dans contenuOriginal (visible admin uniquement)

### Ne jamais exposer dans les réponses API publiques
- password, stripeAccountId, userId brut, contenuOriginal, statut PENDING/REJECTED

---

## 💰 FLUX FINANCIER STRIPE CONNECT

Ordre des opérations à respecter impérativement :
1. Mission COMPLETED → admin déclenche la facturation
2. Création de la Facture (statut DRAFT) → admin l'envoie à l'entreprise (statut SENT)
3. Entreprise paie via Stripe → PaymentIntent créé → Facture passe à PAID
4. Admin déclenche le versement monteur → Stripe transfer() vers compte Connect du monteur
5. Paiement passe à PAID → monteur notifié
6. Commission = automatiquement conservée par StandMatch (différence entre encaissé et transféré)

Ne jamais déclencher le paiement monteur avant que la Facture soit au statut PAID.

---

## 🔔 NOTIFICATIONS TEMPS RÉEL (Redis + WebSocket)

Événements à notifier :
- ADMIN : nouveau profil monteur soumis, nouveau litige ouvert, facture en retard
- MONTEUR : profil approuvé/rejeté, nouvelle proposition de mission, candidature acceptée/rejetée, paiement reçu, nouveau message
- ENTREPRISE : candidature reçue sur un poste, mission confirmée (tous postes pourvus), facture émise, nouveau message

Toujours passer par Redis pub/sub + WebSocket Gateway NestJS.
Ne jamais générer de polling HTTP pour les notifications.

---

## 📱 RÈGLES API ET MOBILE FIRST

- Toutes les listes ont une pagination obligatoire (page + limit, max 50)
- Les réponses API sont légères : pas d'objets imbriqués inutilement profonds
- Utiliser des DTOs de réponse distincts (ResponseDto) pour contrôler précisément ce qui est exposé
- Chaque endpoint sensible vérifie le rôle ET le statut de la mission avant d'exposer des données privées
- Les endpoints publics ne retournent jamais de données sensibles même si le token est présent

---

## ⚖️ RÈGLES JURIDIQUES ET STATUT MONTEURS

- Les monteurs sont des prestataires indépendants (auto-entrepreneurs, portage salarial, intermittents du spectacle)
- Ne jamais générer de logique impliquant un lien de subordination
- Ne jamais forcer l'exclusivité ou l'obligation de disponibilité permanente
- Les contrats de mission sont entre StandMatch et le monteur, et entre StandMatch et l'entreprise — jamais directement entre monteur et entreprise

---

## 🚫 CE QU'IL NE FAUT JAMAIS GÉNÉRER

- Logique IA/ML de matching (pas encore — attendre les données réelles)
- Apps natives iOS/Android séparées (React Native uniquement)
- synchronize: true en dehors de l'environnement de développement
- Clés secrètes (JWT_SECRET, Stripe keys) en dur dans le code (toujours process.env)
- Flux de paiement direct entre monteur et entreprise
- Endpoint qui expose telephone ou email avant mission CONFIRMED + Facture PAID
- findBy() pour les requêtes avec filtres multiples (toujours QueryBuilder)

---

## 📋 ORDRE DE DÉVELOPPEMENT RECOMMANDÉ

Phase 1 — Fondations :
1. Configuration projet (NestJS, TypeORM, PostgreSQL, variables d'environnement)
2. Module auth (inscription, connexion, JWT, guards, rôles)
3. Module users (entité User, rôles MONTEUR/ENTREPRISE/ADMIN)
4. Module monteurs (profil, statut PENDING par défaut)
5. Module certifications (upload document, statut non vérifié par défaut)
6. Module disponibilites (upsert par date)
7. Moteur de recherche avancé (GET /monteurs avec tous les filtres)

Phase 2 — Cœur métier :
8. Module entreprises (profil entreprise)
9. Module missions (avec postes multiples)
10. Module candidatures (matching poste par poste)
11. Module messagerie (avec filtrage anti-désintermédiation)

Phase 3 — Monétisation :
12. Module factures (émises par StandMatch)
13. Module paiements (Stripe Connect, versement monteurs)
14. Module notations (après mission COMPLETED)

Phase 4 — Back-office admin :
15. Tableau de bord admin (validation profils, gestion missions, finances)
16. Système de notifications (Redis + WebSocket)
17. Gestion des litiges

---

## 💬 CONVENTION DE COMMENTAIRES DANS LE CODE

À chaque bloc de code généré, ajouter un commentaire indiquant :
// [STANDMATCH] Règle : <nom de la règle appliquée>
// Raison : <explication courte>

Exemples :
// [STANDMATCH] Règle : Anti-désintermédiation
// Raison : Le téléphone n'est jamais exposé avant mission CONFIRMED + facture PAID

// [STANDMATCH] Règle : Validation manuelle admin
// Raison : Tout profil monteur commence en PENDING, invisible publiquement

---

## 🧭 MANTRA DU PROJET

"La tech doit servir la confiance, pas l'impressionner."

Réseau → MVP ciblé salons pro → Commission calibrée → Croissance progressive
```

---

## INSTRUCTIONS D'UTILISATION

1. Renomme ce fichier en `CLAUDE.md` et place-le à la racine de ton projet `standmatch-api/`
2. Claude dans VS Code le lira automatiquement à chaque session
3. Pour démarrer, dis simplement à Claude : "Commence par la Phase 1 - étape 1"
4. Avance étape par étape, ne saute pas d'étapes

---

*StandMatch — "La tech doit servir la confiance, pas l'impressionner."*
