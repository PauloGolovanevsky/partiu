'use client';

import { useRouter } from 'next/navigation';
import { addSchedule, createGroup, setGroupWhatsapp, type Sport } from '@partiu/shared';
import { supabaseBrowser } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import { GroupForm } from '@/components/GroupForm';

export function CreateGroup({ sports }: { sports: Sport[] }) {
  const { user } = useAuth();
  const router = useRouter();
  return (
    <GroupForm
      sports={sports}
      withSchedules
      submitLabel="Publicar grupo"
      onSubmit={async ({ group, schedules, whatsapp }) => {
        if (!user) throw new Error('Entre na sua conta para criar um grupo.');
        const sb = supabaseBrowser();
        const created = await createGroup(sb, user.id, group);
        if (whatsapp.trim()) await setGroupWhatsapp(sb, created.id, whatsapp);
        for (const s of schedules) await addSchedule(sb, created.id, s);
        router.push(`/g/${created.slug}?novo=1`);
      }}
    />
  );
}
