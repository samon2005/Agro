-- CB-135: la guía de respaldo de Lohmann se quita; lo que la usaba pasa a la guía actual
update lotes_aves set referencia_id = 'b8952345-aedc-4c00-8eae-d13bafec4c42' where referencia_id = '394fe169-e8e9-458f-af08-09f0d721f40d';
update plantillas_lote_aves set referencia_id = 'b8952345-aedc-4c00-8eae-d13bafec4c42' where referencia_id = '394fe169-e8e9-458f-af08-09f0d721f40d';
update lineas_referencia set basada_en = 'b8952345-aedc-4c00-8eae-d13bafec4c42' where basada_en = '394fe169-e8e9-458f-af08-09f0d721f40d';
delete from lineas_referencia where id = '394fe169-e8e9-458f-af08-09f0d721f40d';
