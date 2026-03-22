import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { missionsApi } from '../../api/missions.api';
import { candidaturesApi } from '../../api/candidatures.api';
import { Badge } from '../../components/ui/Badge';
import { PageLoader } from '../../components/ui/Spinner';
import { formatStatutMission, statutMissionColor, formatDate, formatCertification, formatStatutCandidature, statutCandidatureColor } from '../../utils/formatters';
import toast from 'react-hot-toast';
import type { PaginatedResult, Candidature } from '../../types';

export default function EntrepriseMissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();

  const { data: mission, isLoading } = useQuery({
    queryKey: ['mission', id],
    queryFn: () => missionsApi.getById(id!),
    enabled: !!id,
  });

  // Candidatures par poste — on charge pour chaque poste ouvert
  const candidaturesQueries = useQuery({
    queryKey: ['candidatures-poste', mission?.postes?.map((p) => p.id)],
    queryFn: async (): Promise<Record<string, PaginatedResult<Candidature>>> => {
      if (!mission?.postes?.length) return {};
      const results: Record<string, PaginatedResult<Candidature>> = {};
      for (const poste of mission.postes) {
        results[poste.id] = await candidaturesApi.getParPoste(poste.id);
      }
      return results;
    },
    enabled: !!mission?.postes?.length,
  });

  const accepterMutation = useMutation({
    mutationFn: (candidatureId: string) => candidaturesApi.accepter(candidatureId),
    onSuccess: () => { toast.success('Candidature acceptée'); qc.invalidateQueries({ queryKey: ['candidatures-poste'] }); },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Erreur');
    },
  });

  const rejeterMutation = useMutation({
    mutationFn: (candidatureId: string) => candidaturesApi.rejeter(candidatureId),
    onSuccess: () => { toast.success('Candidature rejetée'); qc.invalidateQueries({ queryKey: ['candidatures-poste'] }); },
    onError: () => toast.error('Erreur'),
  });

  if (isLoading) return <PageLoader />;
  if (!mission) return <div className="text-gray-500">Mission introuvable</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl font-bold text-gray-900">{mission.titre}</h1>
          <Badge className={statutMissionColor(mission.statut)}>{formatStatutMission(mission.statut)}</Badge>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-gray-500">
          <span>📍 {mission.ville}</span>
          <span>📅 {formatDate(mission.dateDebut)} → {formatDate(mission.dateFin)}</span>
          {mission.budgetTotal && <span>💶 Budget : {mission.budgetTotal.toLocaleString('fr-FR')} €</span>}
        </div>
        {mission.description && <p className="text-gray-600 text-sm mt-3">{mission.description}</p>}
      </div>

      {/* Postes + Candidatures */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-800">Postes & Candidatures</h2>
        {mission.postes?.map((poste) => {
          const candidatureData = candidaturesQueries.data?.[poste.id];
          return (
            <div key={poste.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Poste header */}
              <div className="px-5 py-4 border-b border-gray-100 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-gray-900">{poste.intitule}</span>
                      <Badge className={poste.statut === 'FILLED' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}>
                        {poste.statut === 'FILLED' ? 'Pourvu' : 'Ouvert'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                      <span>📍 {poste.ville}</span>
                      <span>📅 {formatDate(poste.dateDebut)} → {formatDate(poste.dateFin)}</span>
                      <span>👥 {poste.nombrePersonnes} personne(s)</span>
                      {poste.tarifJournalierMax && <span>💶 max {poste.tarifJournalierMax}€/j</span>}
                      {poste.certificationRequise && <span>🎫 {formatCertification(poste.certificationRequise)}</span>}
                    </div>
                  </div>
                  <span className="text-sm text-gray-500">{candidatureData?.total ?? 0} candidature(s)</span>
                </div>
              </div>

              {/* Candidatures */}
              {candidatureData?.data.length === 0 && (
                <p className="px-5 py-4 text-sm text-gray-400">Aucune candidature pour ce poste</p>
              )}
              <div className="divide-y divide-gray-100">
                {candidatureData?.data.map((c) => (
                  <div key={c.id} className="px-5 py-4 flex items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-sm font-medium text-gray-900">
                          {c.monteur?.prenom ?? 'Monteur'}
                        </span>
                        {(c.monteur?.noteMoyenne ?? 0) > 0 && (
                          <span className="text-xs text-yellow-600">⭐ {c.monteur?.noteMoyenne?.toFixed(1)}</span>
                        )}
                        <Badge className={statutCandidatureColor(c.statut)}>
                          {formatStatutCandidature(c.statut)}
                        </Badge>
                      </div>
                      {c.messageCandidature && (
                        <p className="text-xs text-gray-500 mt-1 line-clamp-1">{c.messageCandidature}</p>
                      )}
                    </div>
                    {c.statut === 'PENDING' && (
                      <div className="flex gap-2">
                        <button onClick={() => accepterMutation.mutate(c.id)}
                          disabled={accepterMutation.isPending}
                          className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-lg disabled:opacity-60 transition-colors">
                          Accepter
                        </button>
                        <button onClick={() => rejeterMutation.mutate(c.id)}
                          disabled={rejeterMutation.isPending}
                          className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-xs font-medium rounded-lg disabled:opacity-60 transition-colors">
                          Rejeter
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
