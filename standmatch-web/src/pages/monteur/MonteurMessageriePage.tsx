import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { messagerieApi } from '../../api/messagerie.api';
import { useAuth } from '../../context/AuthContext';
import { PageLoader } from '../../components/ui/Spinner';
import { formatDate } from '../../utils/formatters';

export default function MonteurMessageriePage() {
  const { user } = useAuth();
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();

  const { data: conversations, isLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: messagerieApi.getConversations,
    refetchInterval: 10_000,
  });

  const { data: messages } = useQuery({
    queryKey: ['messages', selectedPartnerId],
    queryFn: () => messagerieApi.getConversation(selectedPartnerId!),
    enabled: !!selectedPartnerId,
    refetchInterval: 5_000,
  });

  const sendMutation = useMutation({
    mutationFn: () => messagerieApi.sendMessage(selectedPartnerId!, newMessage),
    onSuccess: () => {
      setNewMessage('');
      qc.invalidateQueries({ queryKey: ['messages', selectedPartnerId] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (isLoading) return <PageLoader />;

  return (
    <div className="h-[calc(100vh-4rem)] flex gap-0">
      {/* Liste des conversations */}
      <div className="w-72 border-r border-gray-200 bg-white flex flex-col">
        <div className="px-4 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations?.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-8">Aucune conversation</p>
          )}
          {conversations?.map((conv) => (
            <button
              key={conv.partnerId}
              onClick={() => setSelectedPartnerId(conv.partnerId)}
              className={`w-full text-left px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors ${
                selectedPartnerId === conv.partnerId
                  ? 'bg-primary-50 border-l-2 border-l-primary-600'
                  : ''
              }`}
            >
              <div className="flex items-center justify-between mb-0.5">
                <span className="text-sm font-medium text-gray-900 truncate">
                  {conv.partnerEmail}
                </span>
                {conv.nonLus > 0 && (
                  <span className="ml-2 bg-primary-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center shrink-0">
                    {conv.nonLus}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 truncate">{conv.lastMessage?.contenu}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Zone de chat */}
      <div className="flex-1 flex flex-col bg-gray-50">
        {!selectedPartnerId ? (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <p className="text-4xl mb-3">💬</p>
              <p>Sélectionnez une conversation</p>
            </div>
          </div>
        ) : (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages?.map((msg) => {
                const isMe = msg.expediteurId === user?.id;
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-2xl text-sm ${
                        isMe
                          ? 'bg-primary-600 text-white rounded-br-sm'
                          : 'bg-white text-gray-900 border border-gray-200 rounded-bl-sm'
                      }`}
                    >
                      <p>{msg.contenu}</p>
                      <p className={`text-xs mt-1 ${isMe ? 'text-primary-200' : 'text-gray-400'}`}>
                        {formatDate(msg.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Zone de saisie */}
            <div className="p-4 bg-white border-t border-gray-200">
              <div className="flex gap-3">
                <input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && newMessage.trim()) {
                      e.preventDefault();
                      sendMutation.mutate();
                    }
                  }}
                  placeholder="Votre message… (Entrée pour envoyer)"
                  className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <button
                  onClick={() => {
                    if (newMessage.trim()) sendMutation.mutate();
                  }}
                  disabled={!newMessage.trim() || sendMutation.isPending}
                  className="px-4 py-2.5 bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  Envoyer
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
