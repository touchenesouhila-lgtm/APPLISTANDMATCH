import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { facturesApi } from '../../api/factures.api';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { PageLoader } from '../../components/ui/Spinner';
import { formatCurrency, formatDate, formatStatutFacture, statutFactureColor } from '../../utils/formatters';
import toast from 'react-hot-toast';

export default function AdminFacturesPage() {
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<'factures' | 'paiements'>('factures');
  const qc = useQueryClient();

  const { data: factures, isLoading: loadingF } = useQuery({
    queryKey: ['admin-factures', page],
    queryFn: () => facturesApi.getAll(page),
    enabled: tab === 'factures',
  });

  const { data: paiements, isLoading: loadingP } = useQuery({
    queryKey: ['admin-paiements', page],
    queryFn: () => facturesApi.getPaiements(page),
    enabled: tab === 'paiements',
  });

  const envoyerMutation = useMutation({
    mutationFn: (id: string) => facturesApi.envoyer(id),
    onSuccess: () => { toast.success('Facture envoyée'); qc.invalidateQueries({ queryKey: ['admin-factures'] }); },
    onError: () => toast.error('Erreur'),
  });

  const declencherMutation = useMutation({
    mutationFn: (id: string) => facturesApi.declencherVersement(id),
    onSuccess: () => { toast.success('Versement déclenché'); qc.invalidateQueries({ queryKey: ['admin-paiements'] }); },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Erreur');
    },
  });

  const isLoading = tab === 'factures' ? loadingF : loadingP;
  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Factures & Paiements</h1>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit">
        {(['factures', 'paiements'] as const).map((t) => (
          <button
            key={t}
            onClick={() => { setTab(t); setPage(1); }}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              tab === t ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t === 'factures' ? '🧾 Factures' : '💸 Versements monteurs'}
          </button>
        ))}
      </div>

      {/* Factures */}
      {tab === 'factures' && (
        <div className="space-y-3">
          {factures?.data.map((f) => (
            <div key={f.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-semibold text-gray-900">{f.numeroFacture}</span>
                    <Badge className={statutFactureColor(f.statut)}>{formatStatutFacture(f.statut)}</Badge>
                  </div>
                  <div className="flex gap-4 text-sm text-gray-500">
                    <span>HT : {formatCurrency(f.montantHT)}</span>
                    <span>TTC : {formatCurrency(f.montantTTC)}</span>
                    <span>Émise le {formatDate(f.dateEmission)}</span>
                    <span>Échéance {formatDate(f.dateEcheance)}</span>
                  </div>
                </div>
                {f.statut === 'DRAFT' && (
                  <button
                    onClick={() => envoyerMutation.mutate(f.id)}
                    disabled={envoyerMutation.isPending}
                    className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
                  >
                    Envoyer au client
                  </button>
                )}
              </div>
            </div>
          ))}
          {factures?.data.length === 0 && (
            <div className="text-center py-16 text-gray-400">Aucune facture</div>
          )}
          {factures && <Pagination page={page} totalPages={factures.totalPages} onPageChange={setPage} />}
        </div>
      )}

      {/* Paiements */}
      {tab === 'paiements' && (
        <div className="space-y-3">
          {paiements?.data.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-medium text-gray-900">Versement monteur</span>
                    <Badge className={
                      p.statut === 'PAID' ? 'bg-green-100 text-green-700' :
                      p.statut === 'FAILED' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }>{p.statut}</Badge>
                  </div>
                  <div className="flex gap-4 text-sm text-gray-500">
                    <span>Brut : {formatCurrency(p.montantBrut)}</span>
                    <span>Commission : {formatCurrency(p.commission)}</span>
                    <span className="font-medium text-gray-700">Net : {formatCurrency(p.montantNet)}</span>
                    {p.datePaiement && <span>Versé le {formatDate(p.datePaiement)}</span>}
                  </div>
                </div>
                {p.statut === 'PENDING' && (
                  <button
                    onClick={() => declencherMutation.mutate(p.id)}
                    disabled={declencherMutation.isPending}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
                  >
                    Déclencher le versement
                  </button>
                )}
              </div>
            </div>
          ))}
          {paiements?.data.length === 0 && (
            <div className="text-center py-16 text-gray-400">Aucun versement</div>
          )}
          {paiements && <Pagination page={page} totalPages={paiements.totalPages} onPageChange={setPage} />}
        </div>
      )}
    </div>
  );
}
