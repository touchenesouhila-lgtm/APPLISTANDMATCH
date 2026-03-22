import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { monteursApi } from '../../api/monteurs.api';
import { Badge } from '../../components/ui/Badge';
import { PageLoader } from '../../components/ui/Spinner';
import { formatStatutMonteur, formatCertification, formatDate } from '../../utils/formatters';
import type { ProfilMonteurMe } from '../../types';
import toast from 'react-hot-toast';

export default function MonteurProfilPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['monteur-me'],
    queryFn: monteursApi.getMe,
  });

  const { register, handleSubmit, reset } = useForm<Partial<ProfilMonteurMe>>();
  useEffect(() => { if (data) reset(data); }, [data, reset]);

  const updateMutation = useMutation({
    mutationFn: (values: Partial<ProfilMonteurMe>) => monteursApi.updateMe(values),
    onSuccess: () => { toast.success('Profil mis à jour'); qc.invalidateQueries({ queryKey: ['monteur-me'] }); },
    onError: () => toast.error('Erreur lors de la mise à jour'),
  });

  const { data: certifications, isLoading: loadingCertifs } = useQuery({
    queryKey: ['mes-certifications'],
    queryFn: monteursApi.getCertifications,
  });

  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) => monteursApi.uploadCertification(formData),
    onSuccess: () => { toast.success('Certification soumise — en attente de vérification'); qc.invalidateQueries({ queryKey: ['mes-certifications'] }); },
    onError: () => toast.error('Erreur lors du téléversement'),
  });

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('document', file);
    fd.append('type', 'AUTRE');
    uploadMutation.mutate(fd);
  };

  if (isLoading) return <PageLoader />;

  const statut = data?.statut;
  const statutColor = statut === 'APPROVED' ? 'bg-green-100 text-green-700' : statut === 'PENDING' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700';

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Mon profil</h1>
        {statut && <Badge className={statutColor}>{formatStatutMonteur(statut)}</Badge>}
      </div>

      {statut === 'PENDING' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-sm text-yellow-800">
          ⏳ Votre profil est en cours de validation par l'équipe StandMatch. Vous serez notifié par email.
        </div>
      )}

      {/* Formulaire profil */}
      <form onSubmit={handleSubmit((v) => updateMutation.mutate(v))}
        className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        <h2 className="font-semibold text-gray-800">Informations personnelles</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Prénom</label>
            <input {...register('prenom')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
            <input {...register('nom')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ville</label>
            <input {...register('ville')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Code postal</label>
            <input {...register('codePostal')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
            <input {...register('telephone')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tarif journalier (€)</label>
            <input {...register('tarifJournalier', { valueAsNumber: true })} type="number" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Années d'expérience</label>
            <input {...register('anneesExperience', { valueAsNumber: true })} type="number" min={0} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Biographie</label>
            <textarea {...register('bio')} rows={4} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="Décrivez votre expérience, vos spécialités…" />
          </div>
        </div>
        <button type="submit" disabled={updateMutation.isPending}
          className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors">
          {updateMutation.isPending ? 'Enregistrement...' : 'Enregistrer'}
        </button>
      </form>

      {/* Certifications */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Certifications</h2>
          <label className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg cursor-pointer transition-colors">
            + Ajouter
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={handleUpload} className="hidden" />
          </label>
        </div>

        {loadingCertifs && <p className="text-sm text-gray-400">Chargement…</p>}
        {certifications?.length === 0 && (
          <p className="text-sm text-gray-400">Aucune certification soumise</p>
        )}
        <div className="space-y-2">
          {certifications?.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
              <div>
                <span className="text-sm font-medium text-gray-900">{formatCertification(c.type)}</span>
                {c.sousType && <span className="text-xs text-gray-500 ml-1">({c.sousType})</span>}
                {c.dateExpiration && <span className="text-xs text-gray-500 ml-2">Exp. {formatDate(c.dateExpiration)}</span>}
              </div>
              <Badge className={c.verified ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}>
                {c.verified ? '✓ Vérifié' : '⏳ En attente'}
              </Badge>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
