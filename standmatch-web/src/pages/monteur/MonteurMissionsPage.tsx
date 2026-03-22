import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { missionsApi } from '../../api/missions.api';
import { candidaturesApi } from '../../api/candidatures.api';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/Spinner';
import { formatDate, formatCertification } from '../../utils/formatters';
import toast from 'react-hot-toast';

export default function MonteurMissionsPage() {
  const [page, setPage] = useState(1);
  const [ville, setVille] = useState('');
  const [search, setSearch] = useState('');
  const [postulerPosteId, setPostulerPosteId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['missions-search', page, search],
    queryFn: () => missionsApi.search({ ville: search || undefined, page }),
  });

  const postulerMutation = useMutation({
    mutationFn: () => candidaturesApi.postuler(postulerPosteId!, message || undefined),
    onSuccess: () => {
      toast.success('Candidature envoyée !');
      setPostulerPosteId(null);
      setMessage('');
      qc.invalidateQueries({ queryKey: ['mes-candidatures'] });
    },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Erreur');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Missions disponibles</h1>
        <p className="text-sm text-gray-500 mt-1">{data?.total ?? 0} mission(s) publiée(s)</p>
      </div>

      {/* Filtres */}
      <div className="flex gap-3">
        <input
          value={ville}
          onChange={(e) => setVille(e.target.value)}
          placeholder="Filtrer par ville…"
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 flex-1 max-w-xs"
        />
        <button
          onClick={() => { setSearch(ville); setPage(1); }}
          className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          Rechercher
        </button>
        {search && (
          <button onClick={() => { setSearch(''); setVille(''); setPage(1); }}
            className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700">
            ✕ Effacer
          </button>
        )}
      </div>

      {isLoading && <PageLoader />}

      {/* Modal postuler */}
      {postulerPosteId && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md space-y-4">
            <h3 className="font-semibold text-gray-900">Postuler à ce poste</h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message de candidature (optionnel)</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                placeholder="Présentez-vous, vos disponibilités, votre motivation…"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div className="flex gap-3">
              <button onClick={() => postulerMutation.mutate()} disabled={postulerMutation.isPending}
                className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors">
                {postulerMutation.isPending ? 'Envoi...' : 'Envoyer ma candidature'}
              </button>
              <button onClick={() => { setPostulerPosteId(null); setMessage(''); }}
                className="px-4 py-2.5 border border-gray-300 text-gray-600 text-sm rounded-lg hover:bg-gray-50 transition-colors">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Liste */}
      <div className="space-y-4">
        {data?.data.map((mission) => (
          <div key={mission.id} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="mb-3">
              <h3 className="font-semibold text-gray-900 mb-1">{mission.titre}</h3>
              <div className="flex flex-wrap gap-3 text-sm text-gray-500">
                <span>📍 {mission.ville}</span>
                <span>📅 {formatDate(mission.dateDebut)} → {formatDate(mission.dateFin)}</span>
              </div>
              {mission.description && (
                <p className="text-sm text-gray-600 mt-2 line-clamp-2">{mission.description}</p>
              )}
            </div>

            {/* Postes */}
            <div className="space-y-2">
              {mission.postes?.filter((p) => p.statut === 'OPEN').map((poste) => (
                <div key={poste.id} className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
                  <div>
                    <span className="text-sm font-medium text-gray-800">{poste.intitule}</span>
                    <div className="flex flex-wrap gap-2 mt-1">
                      <span className="text-xs text-gray-500">📍 {poste.ville}</span>
                      <span className="text-xs text-gray-500">👥 {poste.nombrePersonnes} pers.</span>
                      {poste.tarifJournalierMax && (
                        <span className="text-xs text-gray-500">💶 max {poste.tarifJournalierMax}€/j</span>
                      )}
                      {poste.certificationRequise && (
                        <Badge className="bg-blue-100 text-blue-700 text-xs">
                          {formatCertification(poste.certificationRequise)}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => setPostulerPosteId(poste.id)}
                    className="ml-4 px-4 py-1.5 bg-primary-600 hover:bg-primary-700 text-white text-xs font-medium rounded-lg transition-colors shrink-0"
                  >
                    Postuler
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}

        {!isLoading && data?.data.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">🔍</p>
            <p>Aucune mission disponible pour ces critères</p>
          </div>
        )}
      </div>

      {data && <Pagination page={page} totalPages={data.totalPages} onPageChange={setPage} />}
    </div>
  );
}
