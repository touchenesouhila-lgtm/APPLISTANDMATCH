import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { monteursApi } from '../../api/monteurs.api';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/Spinner';
import { formatStatutMonteur, formatCertification, formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

export default function AdminMonteursPage() {
  const [page, setPage] = useState(1);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-monteurs-pending', page],
    queryFn: () => monteursApi.getPending(page),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => monteursApi.approuver(id),
    onSuccess: () => { toast.success('Profil approuvé'); qc.invalidateQueries({ queryKey: ['admin-monteurs-pending'] }); },
    onError: () => toast.error('Erreur'),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => monteursApi.rejeter(id),
    onSuccess: () => { toast.success('Profil rejeté'); qc.invalidateQueries({ queryKey: ['admin-monteurs-pending'] }); },
    onError: () => toast.error('Erreur'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Validation des monteurs</h1>
        <p className="text-sm text-gray-500 mt-1">
          {data?.total ?? 0} profil(s) en attente de validation
        </p>
      </div>

      {data?.data.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">✅</p>
          <p>Aucun profil en attente — tout est à jour !</p>
        </div>
      )}

      <div className="space-y-4">
        {data?.data.map((monteur) => (
          <div key={monteur.id} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-semibold text-gray-900">{monteur.prenom}</h3>
                  <Badge className="bg-yellow-100 text-yellow-700">
                    {formatStatutMonteur(monteur.statut)}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-3 text-sm text-gray-600">
                  {monteur.ville && <span>📍 {monteur.ville}</span>}
                  {monteur.tarifJournalier && <span>💶 {monteur.tarifJournalier}€/j</span>}
                  <span>⏱ {monteur.anneesExperience} ans d'expérience</span>
                  <span>📅 Inscrit le {formatDate(monteur.createdAt)}</span>
                </div>

                {monteur.bio && (
                  <p className="text-sm text-gray-600 mt-2 line-clamp-2">{monteur.bio}</p>
                )}

                {monteur.certifications?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {monteur.certifications.map((c) => (
                      <Badge key={c.id} className={c.verified ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}>
                        {formatCertification(c.type)}
                        {c.sousType && ` ${c.sousType}`}
                        {!c.verified && ' ⏳'}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => approveMutation.mutate(monteur.id)}
                  disabled={approveMutation.isPending}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
                >
                  ✓ Approuver
                </button>
                <button
                  onClick={() => rejectMutation.mutate(monteur.id)}
                  disabled={rejectMutation.isPending}
                  className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
                >
                  ✗ Rejeter
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {data && <Pagination page={page} totalPages={data.totalPages} onPageChange={setPage} />}
    </div>
  );
}
