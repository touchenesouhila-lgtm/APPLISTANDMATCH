import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { missionsApi, type CreateMissionDto } from '../../api/missions.api';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/Spinner';
import { formatStatutMission, statutMissionColor, formatDate } from '../../utils/formatters';
import toast from 'react-hot-toast';

export default function EntrepriseMissionsPage() {
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['mes-missions', page],
    queryFn: () => missionsApi.getMes(page),
  });

  const { register, handleSubmit, control, reset, formState: { isSubmitting } } = useForm<CreateMissionDto>({
    defaultValues: { postes: [{ intitule: '', ville: '', dateDebut: '', dateFin: '', nombrePersonnes: 1 }] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'postes' });

  const createMutation = useMutation({
    mutationFn: (dto: CreateMissionDto) => missionsApi.create(dto),
    onSuccess: () => {
      toast.success('Mission créée');
      qc.invalidateQueries({ queryKey: ['mes-missions'] });
      setShowForm(false);
      reset();
    },
    onError: () => toast.error('Erreur lors de la création'),
  });

  const publierMutation = useMutation({
    mutationFn: (id: string) => missionsApi.publier(id),
    onSuccess: () => { toast.success('Mission publiée'); qc.invalidateQueries({ queryKey: ['mes-missions'] }); },
    onError: (e: unknown) => {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Erreur');
    },
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes missions</h1>
          <p className="text-sm text-gray-500 mt-1">{data?.total ?? 0} mission(s)</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg transition-colors">
          {showForm ? 'Annuler' : '+ Nouvelle mission'}
        </button>
      </div>

      {/* Formulaire de création */}
      {showForm && (
        <form onSubmit={handleSubmit((d) => createMutation.mutate(d))}
          className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
          <h2 className="font-semibold text-gray-800">Nouvelle mission</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Titre</label>
              <input {...register('titre', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ville</label>
              <input {...register('ville', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Budget total (€)</label>
              <input {...register('budgetTotal', { valueAsNumber: true })} type="number" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date de début</label>
              <input {...register('dateDebut', { required: true })} type="date" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date de fin</label>
              <input {...register('dateFin', { required: true })} type="date" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea {...register('description')} rows={3} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
          </div>

          {/* Postes */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-gray-700">Postes</label>
              <button type="button" onClick={() => append({ intitule: '', ville: '', dateDebut: '', dateFin: '', nombrePersonnes: 1 })}
                className="text-xs text-primary-600 hover:text-primary-700 font-medium">+ Ajouter un poste</button>
            </div>
            <div className="space-y-3">
              {fields.map((field, i) => (
                <div key={field.id} className="border border-gray-200 rounded-lg p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-600">Poste {i + 1}</span>
                    {fields.length > 1 && (
                      <button type="button" onClick={() => remove(i)} className="text-xs text-red-500 hover:text-red-700">Supprimer</button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input {...register(`postes.${i}.intitule`, { required: true })} placeholder="Intitulé du poste" className="col-span-2 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
                    <input {...register(`postes.${i}.ville`, { required: true })} placeholder="Ville" className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
                    <input {...register(`postes.${i}.nombrePersonnes`, { valueAsNumber: true })} type="number" min={1} placeholder="Nombre de personnes" className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
                    <input {...register(`postes.${i}.dateDebut`, { required: true })} type="date" className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
                    <input {...register(`postes.${i}.dateFin`, { required: true })} type="date" className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
                    <input {...register(`postes.${i}.tarifJournalierMax`, { valueAsNumber: true })} type="number" placeholder="Tarif journalier max (€)" className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button type="submit" disabled={isSubmitting}
            className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors">
            {isSubmitting ? 'Création...' : 'Créer la mission'}
          </button>
        </form>
      )}

      {/* Liste des missions */}
      <div className="space-y-3">
        {data?.data.map((mission) => (
          <div key={mission.id} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <Link to={`/entreprise/missions/${mission.id}`}
                    className="font-semibold text-gray-900 hover:text-primary-600 transition-colors">
                    {mission.titre}
                  </Link>
                  <Badge className={statutMissionColor(mission.statut)}>{formatStatutMission(mission.statut)}</Badge>
                </div>
                <div className="flex flex-wrap gap-3 text-sm text-gray-500">
                  <span>📍 {mission.ville}</span>
                  <span>📅 {formatDate(mission.dateDebut)} → {formatDate(mission.dateFin)}</span>
                  <span>📦 {mission.postes?.length ?? 0} poste(s)</span>
                </div>
              </div>
              <div className="flex gap-2">
                {mission.statut === 'DRAFT' && (
                  <button onClick={() => publierMutation.mutate(mission.id)}
                    disabled={publierMutation.isPending}
                    className="px-3 py-1.5 bg-primary-600 hover:bg-primary-700 text-white text-xs font-medium rounded-lg disabled:opacity-60 transition-colors">
                    Publier
                  </button>
                )}
                <Link to={`/entreprise/missions/${mission.id}`}
                  className="px-3 py-1.5 border border-gray-300 text-gray-600 hover:bg-gray-50 text-xs font-medium rounded-lg transition-colors">
                  Voir détail
                </Link>
              </div>
            </div>
          </div>
        ))}
        {data?.data.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">📋</p>
            <p>Aucune mission — créez votre première mission !</p>
          </div>
        )}
      </div>

      {data && <Pagination page={page} totalPages={data.totalPages} onPageChange={setPage} />}
    </div>
  );
}
