import { createContext, useContext, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import type { NotificationPayload } from '../types';

interface NotificationsContextValue {
  socket: Socket | null;
}

const NotificationsContext = createContext<NotificationsContextValue>({ socket: null });

const notificationMessages: Record<string, string> = {
  MONTEUR_SOUMIS: '🔔 Nouveau profil monteur soumis',
  LITIGE_OUVERT: '⚠️ Nouveau litige ouvert',
  FACTURE_EN_RETARD: '🔴 Facture en retard',
  PROFIL_APPROUVE: '✅ Votre profil a été approuvé !',
  PROFIL_REJETE: '❌ Votre profil a été refusé',
  MISSION_PROPOSEE: '🎯 Nouvelle proposition de mission',
  CANDIDATURE_ACCEPTEE: '🎉 Votre candidature a été acceptée !',
  CANDIDATURE_REJETEE: '❌ Votre candidature a été refusée',
  PAIEMENT_RECU: '💰 Paiement reçu',
  CANDIDATURE_RECUE: '📨 Nouvelle candidature reçue',
  MISSION_CONFIRMEE: '✅ Mission confirmée',
  FACTURE_EMISE: '📄 Nouvelle facture émise',
  NOUVEAU_MESSAGE: '💬 Nouveau message',
};

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuth();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!user || !token) {
      // Déconnecter si pas d'utilisateur connecté
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Connexion au namespace WebSocket /notifications avec le token JWT
    const socket = io('/notifications', {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      console.log('[StandMatch] WebSocket connecté — notifications activées');
    });

    socket.on('notification', (payload: NotificationPayload) => {
      const message =
        notificationMessages[payload.type] ??
        `Notification : ${payload.type}`;

      // Affichage du toast selon le type
      if (
        payload.type === 'PROFIL_REJETE' ||
        payload.type === 'CANDIDATURE_REJETEE' ||
        payload.type === 'FACTURE_EN_RETARD' ||
        payload.type === 'LITIGE_OUVERT'
      ) {
        toast.error(message, { duration: 5000 });
      } else if (
        payload.type === 'PROFIL_APPROUVE' ||
        payload.type === 'CANDIDATURE_ACCEPTEE' ||
        payload.type === 'PAIEMENT_RECU' ||
        payload.type === 'MISSION_CONFIRMEE'
      ) {
        toast.success(message, { duration: 5000 });
      } else {
        toast(message, { duration: 4000 });
      }
    });

    socket.on('disconnect', () => {
      console.log('[StandMatch] WebSocket déconnecté');
    });

    socket.on('connect_error', (err) => {
      console.warn('[StandMatch] WebSocket erreur de connexion :', err.message);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, token]);

  return (
    <NotificationsContext.Provider value={{ socket: socketRef.current }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationsContext);
}
