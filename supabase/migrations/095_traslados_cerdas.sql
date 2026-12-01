-- Traslados de cerdas entre naves (José, 23 nov 2026): cada nave tiene su etapa.
-- La cerda gestante pasa a parideras unos días antes del parto (los días los pone
-- el productor en Parámetros) y, al destetar, vuelve a gestación. Cada paso queda
-- aquí para ver la historia de la cerda. Su nave actual sigue en
-- reproductoras_cerdos.ubicacion_id.
CREATE TABLE IF NOT EXISTS public.traslados_cerdas (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  finca_id         uuid NOT NULL REFERENCES public.fincas(id) ON DELETE CASCADE,
  reproductora_id  uuid NOT NULL REFERENCES public.reproductoras_cerdos(id) ON DELETE CASCADE,
  desde_id         uuid REFERENCES public.instalaciones(id) ON DELETE SET NULL,
  hacia_id         uuid REFERENCES public.instalaciones(id) ON DELETE SET NULL,
  desde_puesto     integer,
  hacia_puesto     integer,
  fecha            date NOT NULL DEFAULT CURRENT_DATE,
  -- 'parto' (a parideras), 'destete' (vuelve a gestación) u 'otro'
  motivo           text NOT NULL DEFAULT 'otro' CHECK (motivo IN ('parto', 'destete', 'otro')),
  observaciones    text,
  registrado_por   uuid DEFAULT auth.uid(),
  created_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.traslados_cerdas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Miembros manejan los traslados de cerdas" ON public.traslados_cerdas;
CREATE POLICY "Miembros manejan los traslados de cerdas" ON public.traslados_cerdas
  FOR ALL TO authenticated USING (es_miembro_finca(finca_id)) WITH CHECK (es_miembro_finca(finca_id));
CREATE INDEX IF NOT EXISTS traslados_cerdas_finca_idx ON public.traslados_cerdas (finca_id);
CREATE INDEX IF NOT EXISTS traslados_cerdas_cerda_idx ON public.traslados_cerdas (reproductora_id, fecha);
