import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { missionsApi } from '../../api/missions.api';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/Spinner';
import { formatStatutMission, statutMissionColor, formatDate } from '../../utils/formatters';
import type { StatutMission } from '../../types';
import toast from 'react-hot-toast';

const STATUTS: StatutMission[] = ['DRAFT', 'PUBLISHED', 'MATCHING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'DISPUTED'];

export default function AdminMissionsPage() {
  const [page, setPage] = useState(1);
  const [filtreStatut, setFiltreStatut] = useState<StatutMission | ''>('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-missions', page, filtreStatut],
    queryFn: () => missionsApi.getAll({ statut: filtreStatut || undefined, page }),
  });

  const changerStatutMutation = useMutation({
    mutationFn: ({ id, statut }: { id: string; statut: StatutMission }) =>
      missionsApi.changerStatut(id, statut),
    onSuccess: () => { toast.success('Statut mis à jour'); qc.invalidateQueries({ queryKey: ['admin-missions'] }); },
    onError: () => toast.error('Erreur'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestion des missions</h1>
          <p className="text-sm text-gray-500 mt-1">{data?.total ?? 0} mission(s)</p>
        </div>

        <select
          value={filtreStatut}
          onChange={(e) => { setFiltreStatut(e.target.value as StatutMission | ''); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="">Tous les statuts</option>
          {STATUTS.map((s) => <option key={s} value={s}>{formatStatutMission(s)}</option>)}
        </select>
      </div>

      <div className="space-y-3">
        {data?.data.map((mission) => (
          <div key={mission.id} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-semibold text-gray-900">{mission.titre}</h3>
                  <Badge className={statutMissionColor(mission.statut)}>
                    {formatStatutMission(mission.statut)}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-3 text-sm text-gray-500">
                  <span>📍 {mission.ville}</span>
                  <span>📅 {formatDate(mission.dateDebut)} → {formatDate(mission.dateFin)}</span>
                  <span>📦 {mission.postes?.length ?? 0} poste(s)</span>
                </div>
              </div>

              <select
                value={mission.statut}
                onChange={(e) => changerStatutMutation.mutate({ id: mission.id, statut: e.target.value as StatutMission })}
                className="text-sm border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {STATUTS.map((s) => <option key={s} value={s}>{formatStatutMission(s)}</option>)}
              </select>
            </div>
          </div>
        ))}
      </div>

      {data?.data.length === 0 && (
        <div className="text-center py-16 text-gray-400">Aucune mission pour ce filtre</div>
      )}

      {data && <Pagination page={page} totalPages={data.totalPages} onPageChange={setPage} />}
    </div>
  );
}
