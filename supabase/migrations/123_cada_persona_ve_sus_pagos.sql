create policy "Cada persona ve sus propios pagos" on public.pagos_nomina for select to authenticated using (perfil_id = auth.uid());
