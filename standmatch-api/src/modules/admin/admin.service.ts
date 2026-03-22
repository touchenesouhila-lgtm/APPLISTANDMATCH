// [STANDMATCH] Règle : Service admin — agrégation cross-modules via DataSource
// Raison : Le dashboard consolide des données de 5+ tables — DataSource évite l'import circulaire de services

import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  ResponseDashboardDto,
  DashboardMonteursDto,
  DashboardMissionsDto,
  DashboardFinancesDto,
} from './dto/response-dashboard.dto';
import { StatutMonteur, StatutMission, StatutFacture, StatutPaiement } from '../../common/enums';

// Alias pour les résultats de COUNT/SUM SQL
type CountRow = { count: string };
type SumRow = { sum: string | null };

@Injectable()
export class AdminService {
  constructor(private readonly dataSource: DataSource) {}

  // ─── Dashboard global ─────────────────────────────────────────

  // [STANDMATCH] Règle : Dashboard = agrégation en N requêtes parallèles
  // Raison : Aucune jointure nécessaire — chaque COUNT/SUM est indépendant → Promise.all()
  async getDashboard(): Promise<ResponseDashboardDto> {
    const [monteurs, missions, finances] = await Promise.all([
      this.getStatsMonteurs(),
      this.getStatsMissions(),
      this.getStatsFinances(),
    ]);

    return {
      monteurs,
      missions,
      finances,
      generatedAt: new Date(),
    };
  }

  // ─── Stats monteurs ───────────────────────────────────────────

  private async getStatsMonteurs(): Promise<DashboardMonteursDto> {
    const [
      rowsPending,
      rowsApprouves,
      rowsRejetes,
      rowsSuspendus,
      rowsCertifPending,
    ] = await Promise.all([
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM profils_monteurs WHERE statut = $1`,
        [StatutMonteur.PENDING],
      ),
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM profils_monteurs WHERE statut = $1`,
        [StatutMonteur.APPROVED],
      ),
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM profils_monteurs WHERE statut = $1`,
        [StatutMonteur.REJECTED],
      ),
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM profils_monteurs WHERE statut = $1`,
        [StatutMonteur.SUSPENDED],
      ),
      // [STANDMATCH] Règle : Certifications non vérifiées = file de travail admin prioritaire
      // Raison : Un monteur avec toutes ses certifications vérifiées est plus employable
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM certifications WHERE verified = false`,
      ),
    ]);

    return {
      pending: Number(rowsPending[0]?.count ?? 0),
      approuves: Number(rowsApprouves[0]?.count ?? 0),
      rejetes: Number(rowsRejetes[0]?.count ?? 0),
      suspendus: Number(rowsSuspendus[0]?.count ?? 0),
      certificationsPending: Number(rowsCertifPending[0]?.count ?? 0),
    };
  }

  // ─── Stats missions ───────────────────────────────────────────

  private async getStatsMissions(): Promise<DashboardMissionsDto> {
    // Un COUNT par statut — lisible et maintenable
    const statuts = [
      StatutMission.DRAFT,
      StatutMission.PUBLISHED,
      StatutMission.MATCHING,
      StatutMission.CONFIRMED,
      StatutMission.IN_PROGRESS,
      StatutMission.COMPLETED,
      StatutMission.CANCELLED,
      StatutMission.DISPUTED,
    ];

    const rows = await Promise.all(
      statuts.map((s) =>
        this.dataSource.query<CountRow[]>(
          `SELECT COUNT(*) as count FROM missions WHERE statut = $1`,
          [s],
        ),
      ),
    );

    const [draft, publiees, matching, confirmees, enCours, terminees, annulees, litiges] =
      rows.map((r) => Number(r[0]?.count ?? 0));

    return { draft, publiees, matching, confirmees, enCours, terminees, annulees, litiges };
  }

  // ─── Stats finances ───────────────────────────────────────────

  private async getStatsFinances(): Promise<DashboardFinancesDto> {
    const [
      rowsFactDraft,
      rowsFactEnvoyees,
      rowsFactPayees,
      rowsFactEnRetard,
      rowsSumEncaisse,
      rowsSumEnAttente,
      rowsPaiPending,
      rowsPaiPaid,
      rowsPaiFailed,
      rowsSumCommissions,
      rowsSumVerses,
    ] = await Promise.all([
      // Comptages factures
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM factures WHERE statut = $1`,
        [StatutFacture.DRAFT],
      ),
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM factures WHERE statut = $1`,
        [StatutFacture.SENT],
      ),
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM factures WHERE statut = $1`,
        [StatutFacture.PAID],
      ),
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM factures WHERE statut = $1`,
        [StatutFacture.OVERDUE],
      ),
      // [STANDMATCH] Règle : montantEncaissé = sum TTC factures PAID uniquement
      // Raison : Seul l'encaissé réel compte pour la trésorerie StandMatch
      this.dataSource.query<SumRow[]>(
        `SELECT SUM("montantTTC") as sum FROM factures WHERE statut = $1`,
        [StatutFacture.PAID],
      ),
      // Montant en attente = SENT + OVERDUE
      this.dataSource.query<SumRow[]>(
        `SELECT SUM("montantTTC") as sum FROM factures WHERE statut IN ($1, $2)`,
        [StatutFacture.SENT, StatutFacture.OVERDUE],
      ),
      // Comptages paiements monteurs
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM paiements WHERE statut = $1`,
        [StatutPaiement.PENDING],
      ),
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM paiements WHERE statut = $1`,
        [StatutPaiement.PAID],
      ),
      this.dataSource.query<CountRow[]>(
        `SELECT COUNT(*) as count FROM paiements WHERE statut = $1`,
        [StatutPaiement.FAILED],
      ),
      // [STANDMATCH] Règle : Commissions = sum commissions sur paiements PAID uniquement
      // Raison : Commission réellement conservée par StandMatch = paiements aboutis
      this.dataSource.query<SumRow[]>(
        `SELECT SUM(commission) as sum FROM paiements WHERE statut = $1`,
        [StatutPaiement.PAID],
      ),
      this.dataSource.query<SumRow[]>(
        `SELECT SUM("montantNet") as sum FROM paiements WHERE statut = $1`,
        [StatutPaiement.PAID],
      ),
    ]);

    return {
      facturesDraft: Number(rowsFactDraft[0]?.count ?? 0),
      facturesEnvoyees: Number(rowsFactEnvoyees[0]?.count ?? 0),
      facturesPayees: Number(rowsFactPayees[0]?.count ?? 0),
      facturesEnRetard: Number(rowsFactEnRetard[0]?.count ?? 0),
      montantEncaisseTotalTTC: parseFloat(
        parseFloat(rowsSumEncaisse[0]?.sum ?? '0').toFixed(2),
      ),
      montantEnAttenteEncaissementTTC: parseFloat(
        parseFloat(rowsSumEnAttente[0]?.sum ?? '0').toFixed(2),
      ),
      paiementsPending: Number(rowsPaiPending[0]?.count ?? 0),
      paiementsEffectues: Number(rowsPaiPaid[0]?.count ?? 0),
      paiementsEchoues: Number(rowsPaiFailed[0]?.count ?? 0),
      commissionsTotales: parseFloat(
        parseFloat(rowsSumCommissions[0]?.sum ?? '0').toFixed(2),
      ),
      montantVerseAuxMonteurs: parseFloat(
        parseFloat(rowsSumVerses[0]?.sum ?? '0').toFixed(2),
      ),
    };
  }
}
