import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import apiClient from '../../api/client';
import type { ProfilEntrepriseMe } from '../../types';
import { PageLoader } from '../../components/ui/Spinner';
import toast from 'react-hot-toast';

export default function EntrepriseProfilPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['entreprise-me'],
    queryFn: () => apiClient.get<ProfilEntrepriseMe>('/entreprises/me').then((r) => r.data),
  });

  const { register, handleSubmit, reset } = useForm<Partial<ProfilEntrepriseMe>>();

  useEffect(() => { if (data) reset(data); }, [data, reset]);

  const mutation = useMutation({
    mutationFn: (values: Partial<ProfilEntrepriseMe>) =>
      apiClient.patch('/entreprises/me', values).then((r) => r.data),
    onSuccess: () => { toast.success('Profil mis à jour'); qc.invalidateQueries({ queryKey: ['entreprise-me'] }); },
    onError: () => toast.error('Erreur lors de la mise à jour'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Mon profil entreprise</h1>

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom de l'entreprise</label>
            <input {...register('nomEntreprise')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SIRET</label>
            <input {...register('siret')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="14 chiffres" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Secteur d'activité</label>
            <input {...register('secteur')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ville</label>
            <input {...register('ville')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
            <input {...register('telephone')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom du contact</label>
            <input {...register('nomContact')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Adresse de facturation</label>
            <textarea {...register('adresseFacturation')} rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" />
          </div>
        </div>

        <button type="submit" disabled={mutation.isPending}
          className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors">
          {mutation.isPending ? 'Enregistrement...' : 'Enregistrer'}
        </button>
      </form>
    </div>
  );
}
