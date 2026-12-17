import { SessionPayload } from './session';

export interface Actor {
  id: string;
  nama: string;
  role: SessionPayload['role'];
  no_whatsapp: string;
}

export function actorFromSession(session: SessionPayload): Actor {
  return {
    id: session.uid,
    nama: session.nama,
    role: session.role,
    no_whatsapp: session.no_whatsapp,
  };
}