import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { candidaturesApi } from '../../api/candidatures.api';
import { Badge } from '../../components/ui/Badge';
import { PageLoader } from '../../components/ui/Spinner';
import { formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';
import type { StatutCandidature } from '../../types';

const statutLabel: Record<StatutCandidature, string> = {
  PENDING: 'En attente',
  ACCEPTED: 'Acceptée',
  REJECTED: 'Refusée',
  WITHDRAWN: 'Retirée',
};

const statutColor: Record<StatutCandidature, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  ACCEPTED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
  WITHDRAWN: 'bg-gray-100 text-gray-500',
};

export default function MonteurCandidaturesPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['mes-candidatures'],
    queryFn: () => candidaturesApi.getMes(),
  });

  const retirerMutation = useMutation({
    mutationFn: (id: string) => candidaturesApi.retirer(id),
    onSuccess: () => {
      toast.success('Candidature retirée');
      qc.invalidateQueries({ queryKey: ['mes-candidatures'] });
    },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Erreur');
    },
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Mes candidatures</h1>
        <p className="text-sm text-gray-500 mt-1">{data?.total ?? 0} candidature(s)</p>
      </div>

      {(!data || data.data.length === 0) && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">📋</p>
          <p>Vous n'avez pas encore postulé à un poste</p>
        </div>
      )}

      <div className="space-y-4">
        {data?.data.map((candidature) => (
          <div key={candidature.id} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <h3 className="font-semibold text-gray-900">
                    {candidature.poste?.intitule ?? 'Poste'}
                  </h3>
                  <Badge className={statutColor[candidature.statut]}>
                    {statutLabel[candidature.statut]}
                  </Badge>
                </div>

                {candidature.poste?.mission && (
                  <div className="text-sm text-gray-500 space-y-0.5">
                    <p className="font-medium text-gray-700">{candidature.poste.mission.titre}</p>
                    <div className="flex flex-wrap gap-3">
                      <span>📍 {candidature.poste.ville || candidature.poste.mission.ville}</span>
                      <span>
                        📅 {formatDate(candidature.poste.mission.dateDebut)} →{' '}
                        {formatDate(candidature.poste.mission.dateFin)}
                      </span>
                      {candidature.poste.tarifJournalierMax && (
                        <span>💶 max {candidature.poste.tarifJournalierMax}€/j</span>
                      )}
                    </div>
                  </div>
                )}

                {candidature.messageCandidature && (
                  <p className="text-sm text-gray-600 mt-2 italic line-clamp-2">
                    "{candidature.messageCandidature}"
                  </p>
                )}

                <p className="text-xs text-gray-400 mt-2">
                  Postulé le {formatDate(candidature.createdAt ?? '')}
                </p>
              </div>

              {candidature.statut === 'PENDING' && (
                <button
                  onClick={() => retirerMutation.mutate(candidature.id)}
                  disabled={retirerMutation.isPending}
                  className="shrink-0 px-3 py-1.5 text-xs border border-gray-300 text-gray-600 rounded-lg hover:bg-gray-50 disabled:opacity-50 transition-colors"
                >
                  Retirer
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
