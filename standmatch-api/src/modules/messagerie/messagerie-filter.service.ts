// [STANDMATCH] Règle : Filtre anti-désintermédiation — appliqué AVANT tout enregistrement
// Raison : Protège le modèle économique — coordonnées directes = perte de commission

import { Injectable } from '@nestjs/common';

export interface FiltreResultat {
  contenuFiltre: string;
  estModifie: boolean;
}

@Injectable()
export class MessagerieFilterService {
  // [STANDMATCH] Règle : Texte de remplacement normalisé
  // Raison : Message clair pour l'utilisateur — pas de message cryptique
  private readonly PLACEHOLDER = '[Coordonnées masquées — échangez via la plateforme]';

  // Patterns détectés et masqués
  private readonly PATTERNS: RegExp[] = [
    // ── Téléphones français ─────────────────────────────────────
    // Format : 06 XX XX XX XX / 06-XX-XX-XX-XX / 06.XX.XX.XX.XX
    /0[1-9](?:[\s.\-]?\d{2}){4}/g,

    // Format international : +33 / 0033 + numéro
    /(?:\+33|0033)\s?[1-9](?:[\s.\-]?\d{2}){4}/g,

    // Téléphones internationaux généraux (ex: +44 7700 900000)
    /\+\d{1,3}[\s.\-]?\(?\d{1,4}\)?[\s.\-]?\d{1,9}[\s.\-]?\d{1,9}/g,

    // ── Adresses email ──────────────────────────────────────────
    /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g,

    // ── Applications de messagerie tierces ──────────────────────
    // WhatsApp (liens wa.me et whatsapp.com)
    /(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|whatsapp\.com)\/\S+/gi,

    // Telegram (t.me et telegram.me)
    /(?:https?:\/\/)?(?:t\.me|telegram\.me)\/\S+/gi,

    // Signal
    /(?:https?:\/\/)?signal\.me\/#?\S+/gi,

    // ── Réseaux sociaux professionnels ──────────────────────────
    // LinkedIn (profil direct)
    /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w\-]+\/?/gi,

    // ── Mention explicite de WhatsApp / Telegram / Signal ───────
    // Capture les mentions textuelles même sans lien
    /\bwhatsapp\s*:\s*[\+\d][\d\s.\-]{6,}/gi,
    /\btelegram\s*:\s*@?\w+/gi,
  ];

  /**
   * Applique tous les filtres anti-désintermédiation sur le contenu.
   * Retourne le contenu filtré et un flag indiquant si des modifications ont été faites.
   */
  filter(contenu: string): FiltreResultat {
    let contenuFiltre = contenu;

    for (const pattern of this.PATTERNS) {
      // Reset lastIndex pour les regex globales
      pattern.lastIndex = 0;
      contenuFiltre = contenuFiltre.replace(pattern, this.PLACEHOLDER);
    }

    return {
      contenuFiltre,
      estModifie: contenuFiltre !== contenu,
    };
  }

  /**
   * Vérifie si un contenu contient des coordonnées détectables.
   * Utile pour des alertes de modération sans modifier le contenu.
   */
  containsCoordonnees(contenu: string): boolean {
    return this.PATTERNS.some((pattern) => {
      pattern.lastIndex = 0;
      return pattern.test(contenu);
    });
  }
}
