-- CB-104: editar un turno. Si el turno ya venía corriendo, el cambio vale desde
-- hoy: el turno viejo se cierra ayer (hasta) y se crea uno nuevo desde hoy. Así
-- la Nómina de los días pasados no cambia. hasta vacío = sin fin.
ALTER TABLE turnos_operarios ADD COLUMN IF NOT EXISTS hasta date;
ALTER TABLE turnos_operarios DROP CONSTRAINT IF EXISTS turnos_hasta_valido;
ALTER TABLE turnos_operarios ADD CONSTRAINT turnos_hasta_valido CHECK (hasta IS NULL OR hasta >= fecha);
