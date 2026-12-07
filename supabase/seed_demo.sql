-- Grupos FICTÍCIOS de demonstração (is_demo = true). Remover antes do lançamento:
--   delete from public.groups where is_demo;
with g as (
  insert into public.groups (name, description, sport_id, level, city, state, neighborhood, meeting_point, lat, lng, beginner_friendly, women_only, is_free, pace_info, is_demo)
  select v.name, v.descr, s.id, v.lvl::public.skill_level, 'São Paulo', 'SP', v.bairro, v.ponto, v.lat, v.lng, v.beg, v.wom, v.free, v.pace, true
  from (values
    ('Corre Ibirapuera (demo)','Treinos abertos de corrida em volta do parque. Grupos por pace, do 7:30 ao 5:00. Todo mundo é bem-vindo.','corrida','todos','Ibirapuera','Portão 3 do Parque Ibirapuera',-23.5874,-46.6576,true,false,true,'Pace 5:00 a 7:30/km'),
    ('Pedal Noturno Centro (demo)','Pedal urbano de 25 km pelas ciclovias do centro. Luz dianteira e traseira obrigatórias.','ciclismo','iniciante','República','Praça Roosevelt',-23.5489,-46.6450,true,false,true,'Média 18 km/h'),
    ('Elas Correm Pinheiros (demo)','Grupo de corrida só para mulheres, foco em constância e segurança.','corrida','iniciante','Pinheiros','Largo da Batata',-23.5671,-46.6930,true,true,true,'Pace 6:30 a 8:00/km'),
    ('MTB Cantareira (demo)','Trilhas de mountain bike na Serra da Cantareira aos domingos. Nível intermediário.','mountain-bike','intermediario','Tremembé','Entrada do Núcleo Pedra Grande',-23.4520,-46.6360,false,false,true,null),
    ('Beach Tennis Vila Olímpia (demo)','Partidas rotativas em quadra de areia, divisão por nível. Rateio da quadra.','beach-tennis','todos','Vila Olímpia','Arena Vila Olímpia',-23.5955,-46.6860,true,false,false,null)
  ) as v(name, descr, sport, lvl, bairro, ponto, lat, lng, beg, wom, free, pace)
  join public.sports s on s.slug = v.sport
  returning id, name
)
insert into public.group_schedules (group_id, weekday, start_time, duration_min, title)
select g.id, x.wd, x.t::time, x.dur, x.title from g
join (values
  ('Corre Ibirapuera (demo)',2,'19:30',60,'Treino de terça'),
  ('Corre Ibirapuera (demo)',4,'19:30',60,'Treino de quinta'),
  ('Corre Ibirapuera (demo)',6,'07:00',90,'Longão de sábado'),
  ('Pedal Noturno Centro (demo)',3,'20:00',120,'Pedal de quarta'),
  ('Elas Correm Pinheiros (demo)',1,'06:30',60,'Treino de segunda'),
  ('Elas Correm Pinheiros (demo)',4,'06:30',60,'Treino de quinta'),
  ('MTB Cantareira (demo)',0,'07:30',180,'Trilha de domingo'),
  ('Beach Tennis Vila Olímpia (demo)',5,'19:00',120,'Rotativo de sexta')
) as x(name, wd, t, dur, title) on x.name = g.name;
