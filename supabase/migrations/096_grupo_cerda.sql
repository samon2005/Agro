-- CB-02 (José, 1 dic 2026): el grupo sincronizado también queda en la cerda.
-- Se llena al registrarla o al servirla; la cerda queda en el grupo de su
-- último servicio. Cada servicio conserva el suyo (lo lee el filtro del Resumen).
alter table public.reproductoras_cerdos
  add column if not exists grupo_sincronizado text;

-- Las cerdas que ya tienen servicios quedan en el grupo del último que lo traiga
update public.reproductoras_cerdos r
set grupo_sincronizado = s.grupo_sincronizado
from (
  select distinct on (reproductora_id) reproductora_id, grupo_sincronizado
  from public.servicios_cerdos
  where grupo_sincronizado is not null and btrim(grupo_sincronizado) <> ''
  order by reproductora_id, fecha_servicio desc, created_at desc
) s
where s.reproductora_id = r.id and r.grupo_sincronizado is null;
