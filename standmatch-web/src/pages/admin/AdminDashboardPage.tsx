import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api/admin.api';
import { StatCard } from '../../components/ui/StatCard';
import { PageLoader } from '../../components/ui/Spinner';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: adminApi.getDashboard,
    refetchInterval: 60_000, // Actualisation toutes les minutes
  });

  if (isLoading) return <PageLoader />;
  if (!data) return null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
        <p className="text-sm text-gray-500 mt-1">
          Données au {formatDate(data.generatedAt)} — actualisé toutes les minutes
        </p>
      </div>

      {/* Monteurs */}
      <section>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Monteurs</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="En attente de validation" value={data.monteurs.pending} color="yellow" />
          <StatCard label="Profils approuvés" value={data.monteurs.approuves} color="green" />
          <StatCard label="Certifications à vérifier" value={data.monteurs.certificationsPending} color="purple" />
          <StatCard label="Suspendus / Rejetés" value={data.monteurs.suspendus + data.monteurs.rejetes} color="red" />
        </div>
      </section>

      {/* Missions */}
      <section>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Missions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Publiées" value={data.missions.publiees} color="blue" />
          <StatCard label="En cours" value={data.missions.enCours} color="yellow" />
          <StatCard label="Terminées" value={data.missions.terminees} color="green" />
          <StatCard label="Litiges" value={data.missions.litiges} color="red" />
        </div>
      </section>

      {/* Finances */}
      <section>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Finances</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <StatCard
            label="CA encaissé (TTC)"
            value={formatCurrency(data.finances.montantEncaisseTotalTTC)}
            color="green"
          />
          <StatCard
            label="Commissions StandMatch"
            value={formatCurrency(data.finances.commissionsTotales)}
            color="purple"
          />
          <StatCard
            label="Versé aux monteurs"
            value={formatCurrency(data.finances.montantVerseAuxMonteurs)}
            color="blue"
          />
          <StatCard
            label="En attente d'encaissement"
            value={formatCurrency(data.finances.montantEnAttenteEncaissementTTC)}
            color="yellow"
            sub={`${data.finances.facturesEnvoyees} factures envoyées`}
          />
          <StatCard
            label="Factures en retard"
            value={data.finances.facturesEnRetard}
            color="red"
          />
          <StatCard
            label="Versements en attente"
            value={data.finances.paiementsPending}
            color="yellow"
            sub="Monteurs à payer"
          />
        </div>
      </section>
    </div>
  );
}
