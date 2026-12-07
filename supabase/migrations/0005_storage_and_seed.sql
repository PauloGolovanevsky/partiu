insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "upload na própria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "atualiza própria mídia" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "apaga própria mídia" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text);

insert into public.sports (slug, name, emoji, featured, sort_order) values
 ('corrida','Corrida','🏃',true,1),
 ('ciclismo','Ciclismo / Pedal','🚴',true,2),
 ('mountain-bike','Mountain Bike','🚵',true,3),
 ('trilha','Trilha / Caminhada','🥾',false,10),
 ('natacao','Natação','🏊',false,11),
 ('aguas-abertas','Águas abertas','🌊',false,12),
 ('triathlon','Triathlon','🏅',false,13),
 ('futebol','Futebol','⚽',false,20),
 ('futevolei','Futevôlei','🏐',false,21),
 ('volei','Vôlei / Vôlei de praia','🏐',false,22),
 ('beach-tennis','Beach Tennis','🎾',false,23),
 ('tenis','Tênis','🎾',false,24),
 ('padel','Padel','🎾',false,25),
 ('basquete','Basquete','🏀',false,26),
 ('handebol','Handebol','🤾',false,27),
 ('skate','Skate','🛹',false,30),
 ('patins','Patins','⛸️',false,31),
 ('surf','Surf','🏄',false,32),
 ('sup','Stand Up Paddle','🏄',false,33),
 ('canoa','Canoa / Remo','🛶',false,34),
 ('escalada','Escalada','🧗',false,35),
 ('yoga','Yoga','🧘',false,40),
 ('funcional','Treino funcional','💪',false,41),
 ('calistenia','Calistenia','🤸',false,42),
 ('artes-marciais','Artes marciais','🥋',false,43),
 ('ultimate','Ultimate Frisbee','🥏',false,50),
 ('badminton','Badminton','🏸',false,51),
 ('tenis-de-mesa','Tênis de mesa','🏓',false,52),
 ('slackline','Slackline','🤹',false,53),
 ('outros','Outros','🏅',false,99);
