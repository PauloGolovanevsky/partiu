'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { setProfileSports, updateProfile, uploadMedia, type Profile, type Sport } from '@partiu/shared';
import { supabaseBrowser } from '@/lib/supabase';
import { Avatar, ErrorText } from '@/components/ui';

export function ProfileForm({ profile, email, sports, mySports }: { profile: Profile; email: string; sports: Sport[]; mySports: number[] }) {
  const router = useRouter();
  const sb = supabaseBrowser();
  const [name, setName] = useState(profile.full_name);
  const [city, setCity] = useState(profile.city ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [avatar, setAvatar] = useState(profile.avatar_url ?? '');
  const [selected, setSelected] = useState<number[]>(mySports);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);

  async function onAvatar(file?: File) {
    if (!file) return;
    try {
      setAvatar(await uploadMedia(sb, profile.id, file, file.type, 'avatars'));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setOk(false);
    try {
      await updateProfile(sb, profile.id, { full_name: name, city, bio, avatar_url: avatar });
      await setProfileSports(sb, profile.id, selected);
      setOk(true);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-6 flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <Avatar name={name} url={avatar} size={72} />
        <label className="field">
          <span>Foto</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onAvatar(e.target.files?.[0])} />
        </label>
      </div>
      <p className="text-sm text-meio-fio">{email}</p>
      <label className="field">
        <span>Nome</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label className="field">
        <span>Cidade</span>
        <input className="input" value={city} onChange={(e) => setCity(e.target.value)} />
      </label>
      <label className="field">
        <span>Sobre você</span>
        <textarea className="input" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} placeholder="Ex.: corro há 2 anos, treinando para a primeira meia." />
      </label>
      <fieldset>
        <legend className="mb-2 font-semibold">O que você pratica</legend>
        <div className="flex flex-wrap gap-2">
          {sports.map((s) => {
            const on = selected.includes(s.id);
            return (
              <button
                type="button"
                key={s.id}
                className="chip"
                aria-pressed={on}
                onClick={() => setSelected((arr) => (on ? arr.filter((x) => x !== s.id) : [...arr, s.id]))}
              >
                {s.emoji} {s.name}
              </button>
            );
          })}
        </div>
      </fieldset>
      <ErrorText>{error}</ErrorText>
      {ok && <p className="rounded-lg bg-quadra-claro px-3 py-2 font-medium text-quadra">Perfil salvo.</p>}
      <button className="btn btn-primary self-start" disabled={busy}>
        {busy ? 'Salvando…' : 'Salvar perfil'}
      </button>
    </form>
  );
}
