// Regenerar con: npx supabase gen types typescript --project-id lzchcenzufnfwrxrfrsc > src/types/database.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; full_name: string | null; rol: string; telefono: string | null; cargo: string | null; activo: boolean; pago_monto: number | null; pago_periodo: string | null; tipo_contrato: string | null; fecha_inicio_contrato: string | null; fecha_fin_contrato: string | null; created_at: string }
        Insert: { id: string; full_name?: string | null; rol?: string; telefono?: string | null; cargo?: string | null; activo?: boolean; pago_monto?: number | null; pago_periodo?: string | null; tipo_contrato?: string | null; fecha_inicio_contrato?: string | null; fecha_fin_contrato?: string | null; created_at?: string }
        Update: { id?: string; full_name?: string | null; rol?: string; telefono?: string | null; cargo?: string | null; activo?: boolean; pago_monto?: number | null; pago_periodo?: string | null; tipo_contrato?: string | null; fecha_inicio_contrato?: string | null; fecha_fin_contrato?: string | null; created_at?: string }
        Relationships: []
      }
      fincas: {
        Row: { id: string; nombre: string; municipio: string | null; departamento: string | null; hectareas: number | null; area_valor: number | null; area_unidad: string | null; tipo_produccion: string[] | null; tallas_destete: { nombre: string; desde: number }[] | null; dias_vacio_sanitario: number; etapas_cerdos: string[] | null; config_cerdos: Json | null; config_aves: Json | null; propietario_id: string | null; altitud_msnm: number | null; velocidad_viento_kmh: number | null; clima_predominante: string | null; temperatura_promedio_ext: number | null; latitud: number | null; longitud: number | null; precio_huevo_c: number | null; precio_huevo_b: number | null; precio_huevo_a: number | null; precio_huevo_aa: number | null; precio_huevo_aaa: number | null; precio_huevo_jumbo: number | null; registro_completo_en: string | null; sin_registro_ventas: boolean; lineas_geneticas: string[] | null; guias_activas: string[]; created_at: string }
        Insert: { id?: string; nombre: string; municipio?: string | null; departamento?: string | null; hectareas?: number | null; area_valor?: number | null; area_unidad?: string | null; tipo_produccion?: string[] | null; tallas_destete?: { nombre: string; desde: number }[] | null; dias_vacio_sanitario?: number; etapas_cerdos?: string[] | null; config_cerdos?: Json | null; config_aves?: Json | null; propietario_id?: string | null; altitud_msnm?: number | null; velocidad_viento_kmh?: number | null; clima_predominante?: string | null; temperatura_promedio_ext?: number | null; latitud?: number | null; longitud?: number | null; precio_huevo_c?: number | null; precio_huevo_b?: number | null; precio_huevo_a?: number | null; precio_huevo_aa?: number | null; precio_huevo_aaa?: number | null; precio_huevo_jumbo?: number | null; registro_completo_en?: string | null; sin_registro_ventas?: boolean; lineas_geneticas?: string[] | null; guias_activas?: string[]; created_at?: string }
        Update: { id?: string; nombre?: string; municipio?: string | null; departamento?: string | null; hectareas?: number | null; area_valor?: number | null; area_unidad?: string | null; tipo_produccion?: string[] | null; tallas_destete?: { nombre: string; desde: number }[] | null; dias_vacio_sanitario?: number; etapas_cerdos?: string[] | null; config_cerdos?: Json | null; config_aves?: Json | null; propietario_id?: string | null; altitud_msnm?: number | null; velocidad_viento_kmh?: number | null; clima_predominante?: string | null; temperatura_promedio_ext?: number | null; latitud?: number | null; longitud?: number | null; precio_huevo_c?: number | null; precio_huevo_b?: number | null; precio_huevo_a?: number | null; precio_huevo_aa?: number | null; precio_huevo_aaa?: number | null; precio_huevo_jumbo?: number | null; registro_completo_en?: string | null; sin_registro_ventas?: boolean; lineas_geneticas?: string[] | null; guias_activas?: string[]; created_at?: string }
        Relationships: []
      }
      unidades_area_personalizadas: {
        Row: { id: string; propietario_id: string; nombre: string; created_at: string }
        Insert: { id?: string; propietario_id: string; nombre: string; created_at?: string }
        Update: { id?: string; propietario_id?: string; nombre?: string; created_at?: string }
        Relationships: []
      }
      contrasenas_temporales: {
        Row: { finca_id: string; perfil_id: string; contrasena: string; creada_en: string }
        Insert: { finca_id: string; perfil_id: string; contrasena: string; creada_en?: string }
        Update: { finca_id?: string; perfil_id?: string; contrasena?: string; creada_en?: string }
        Relationships: []
      }
      finca_miembros: {
        Row: { finca_id: string; perfil_id: string; rol: string; categoria_id: string | null; secciones: string[] | null; entro_en: string | null }
        Insert: { finca_id: string; perfil_id: string; rol?: string; categoria_id?: string | null }
        Update: { finca_id?: string; perfil_id?: string; rol?: string; categoria_id?: string | null }
        Relationships: []
      }
      especies: {
        Row: { id: string; nombre: string }
        Insert: { id?: string; nombre: string }
        Update: { id?: string; nombre?: string }
        Relationships: []
      }
      razas: {
        Row: { id: string; nombre: string; especie_id: string }
        Insert: { id?: string; nombre: string; especie_id: string }
        Update: { id?: string; nombre?: string; especie_id?: string }
        Relationships: []
      }
      animales: {
        Row: { id: string; finca_id: string; especie_id: string | null; raza_id: string | null; numero_arete: string | null; nombre: string | null; sexo: string | null; fecha_nacimiento: string | null; peso_actual: number | null; estado: string; madre_id: string | null; padre_id: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; especie_id?: string | null; raza_id?: string | null; numero_arete?: string | null; nombre?: string | null; sexo?: string | null; fecha_nacimiento?: string | null; peso_actual?: number | null; estado?: string; madre_id?: string | null; padre_id?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; especie_id?: string | null; raza_id?: string | null; numero_arete?: string | null; nombre?: string | null; sexo?: string | null; fecha_nacimiento?: string | null; peso_actual?: number | null; estado?: string; madre_id?: string | null; padre_id?: string | null; created_at?: string }
        Relationships: []
      }
      pesos_animales: {
        Row: { id: string; animal_id: string; peso: number; fecha: string; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; animal_id: string; peso: number; fecha?: string; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; animal_id?: string; peso?: number; fecha?: string; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      registros_sanitarios: {
        Row: { id: string; animal_id: string; tipo: string; producto: string | null; dosis: string | null; via_administracion: string | null; fecha_aplicacion: string; fecha_proxima: string | null; veterinario: string | null; costo: number | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; animal_id: string; tipo: string; producto?: string | null; dosis?: string | null; via_administracion?: string | null; fecha_aplicacion?: string; fecha_proxima?: string | null; veterinario?: string | null; costo?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; animal_id?: string; tipo?: string; producto?: string | null; dosis?: string | null; via_administracion?: string | null; fecha_aplicacion?: string; fecha_proxima?: string | null; veterinario?: string | null; costo?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      registros_produccion: {
        Row: { id: string; finca_id: string; animal_id: string | null; tipo: string; cantidad: number; unidad: string; fecha: string; calidad: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; animal_id?: string | null; tipo: string; cantidad: number; unidad: string; fecha?: string; calidad?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; animal_id?: string | null; tipo?: string; cantidad?: number; unidad?: string; fecha?: string; calidad?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      inventario_categorias: {
        Row: { id: string; finca_id: string; nombre: string; color: string | null; campos: string[] | null }
        Insert: { id?: string; finca_id: string; nombre: string; color?: string | null; campos?: string[] | null }
        Update: { id?: string; finca_id?: string; nombre?: string; color?: string | null; campos?: string[] | null }
        Relationships: []
      }
      inventario: {
        Row: { id: string; finca_id: string; categoria_id: string | null; tipo_alimento_aves_id: string | null; instalacion_id: string | null; tipo_alimento_cerdos_id: string | null; tipo_alimento_pollo_id: string | null; nombre: string; descripcion: string | null; unidad_medida: string | null; cantidad_actual: number; cantidad_minima: number; precio_unitario: number | null; proveedor: string | null; fecha_vencimiento: string | null; fecha_compra: string | null; created_at: string; es_vacuna: boolean; dosis_por_unidad: number | null; presentacion: string | null; tipo_farmaco: string | null; mecanismo: string | null; contenido_envase: number | null; contenido_unidad: string | null }
        Insert: { id?: string; finca_id: string; categoria_id?: string | null; tipo_alimento_aves_id?: string | null; instalacion_id?: string | null; tipo_alimento_cerdos_id?: string | null; tipo_alimento_pollo_id?: string | null; nombre: string; descripcion?: string | null; unidad_medida?: string | null; cantidad_actual?: number; cantidad_minima?: number; precio_unitario?: number | null; proveedor?: string | null; fecha_vencimiento?: string | null; fecha_compra?: string | null; created_at?: string; es_vacuna?: boolean; dosis_por_unidad?: number | null; presentacion?: string | null; tipo_farmaco?: string | null; mecanismo?: string | null; contenido_envase?: number | null; contenido_unidad?: string | null }
        Update: { id?: string; finca_id?: string; categoria_id?: string | null; tipo_alimento_aves_id?: string | null; instalacion_id?: string | null; tipo_alimento_cerdos_id?: string | null; tipo_alimento_pollo_id?: string | null; nombre?: string; descripcion?: string | null; unidad_medida?: string | null; cantidad_actual?: number; cantidad_minima?: number; precio_unitario?: number | null; proveedor?: string | null; fecha_vencimiento?: string | null; fecha_compra?: string | null; created_at?: string; es_vacuna?: boolean; dosis_por_unidad?: number | null; presentacion?: string | null; tipo_farmaco?: string | null; mecanismo?: string | null; contenido_envase?: number | null; contenido_unidad?: string | null }
        Relationships: []
      }
      movimientos_inventario: {
        Row: { id: string; inventario_id: string; tipo: string; cantidad: number; motivo: string | null; fecha: string; usuario_id: string | null; created_at: string; precio_unitario: number | null; costo_total: number | null; proveedor: string | null; vacunacion_id: string | null }
        Insert: { id?: string; inventario_id: string; tipo: string; cantidad: number; motivo?: string | null; fecha?: string; usuario_id?: string | null; created_at?: string; precio_unitario?: number | null; costo_total?: number | null; proveedor?: string | null; vacunacion_id?: string | null }
        Update: { id?: string; inventario_id?: string; tipo?: string; cantidad?: number; motivo?: string | null; fecha?: string; usuario_id?: string | null; created_at?: string; precio_unitario?: number | null; costo_total?: number | null; proveedor?: string | null; vacunacion_id?: string | null }
        Relationships: []
      }
      gastos: {
        Row: { id: string; finca_id: string; categoria: string | null; descripcion: string; monto: number; fecha: string; comprobante_url: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; categoria?: string | null; descripcion: string; monto: number; fecha?: string; comprobante_url?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; categoria?: string | null; descripcion?: string; monto?: number; fecha?: string; comprobante_url?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      turnos_operarios: {
        Row: { id: string; finca_id: string; operario_id: string; fecha: string; hora_inicio: string; hora_fin: string | null; area: string | null; observaciones: string | null; dias_semana: number[] | null; hasta: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; operario_id: string; fecha?: string; hora_inicio: string; hora_fin?: string | null; area?: string | null; observaciones?: string | null; dias_semana?: number[] | null; hasta?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; operario_id?: string; fecha?: string; hora_inicio?: string; hora_fin?: string | null; area?: string | null; observaciones?: string | null; dias_semana?: number[] | null; hasta?: string | null; created_at?: string }
        Relationships: []
      }
      tareas_operarios: {
        Row: { id: string; finca_id: string; operario_id: string | null; descripcion: string; fecha: string; hora_inicio: string | null; hora_fin: string | null; estado: string; created_at: string; instalacion_id: string | null; prioridad: 'normal' | 'alta'; repetir: 'no' | 'diaria' | 'semanal'; notas: string | null; completada_en: string | null; completada_por: string | null; consumo_lote_id: string | null; viene_de: string | null; labor: 'recoleccion' | 'vacunacion' | 'pesaje' | 'desinfeccion' | 'tratamiento' | 'otra' | null }
        Insert: { id?: string; finca_id: string; operario_id?: string | null; descripcion: string; fecha?: string; hora_inicio?: string | null; hora_fin?: string | null; estado?: string; created_at?: string; instalacion_id?: string | null; prioridad?: 'normal' | 'alta'; repetir?: 'no' | 'diaria' | 'semanal'; notas?: string | null; completada_en?: string | null; completada_por?: string | null; consumo_lote_id?: string | null; viene_de?: string | null; labor?: 'recoleccion' | 'vacunacion' | 'pesaje' | 'desinfeccion' | 'tratamiento' | 'otra' | null }
        Update: { id?: string; finca_id?: string; operario_id?: string | null; descripcion?: string; fecha?: string; hora_inicio?: string | null; hora_fin?: string | null; estado?: string; created_at?: string; instalacion_id?: string | null; prioridad?: 'normal' | 'alta'; repetir?: 'no' | 'diaria' | 'semanal'; notas?: string | null; completada_en?: string | null; completada_por?: string | null; consumo_lote_id?: string | null; viene_de?: string | null; labor?: 'recoleccion' | 'vacunacion' | 'pesaje' | 'desinfeccion' | 'tratamiento' | 'otra' | null }
        Relationships: []
      }
      // ── Aves Ponedoras ────────────────────────────────────────────────
      lechones_cerdos: {
        Row: { id: string; finca_id: string; lote_id: string | null; parto_id: string | null; madre_id: string | null; codigo: string; numero: number; sexo: string | null; peso_nacimiento_kg: number | null; peso_destete_kg: number | null; talla_destete: string | null; estado: string; fecha_nacimiento: string | null; fecha_salida: string | null; causa_salida: string | null; observaciones: string | null; registrado_por: string | null; created_at: string; nodriza_id: string | null }
        Insert: { id?: string; finca_id: string; lote_id?: string | null; parto_id?: string | null; madre_id?: string | null; codigo: string; numero?: number; sexo?: string | null; peso_nacimiento_kg?: number | null; peso_destete_kg?: number | null; talla_destete?: string | null; estado?: string; fecha_nacimiento?: string | null; fecha_salida?: string | null; causa_salida?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; nodriza_id?: string | null }
        Update: { id?: string; finca_id?: string; lote_id?: string | null; parto_id?: string | null; madre_id?: string | null; codigo?: string; numero?: number; sexo?: string | null; peso_nacimiento_kg?: number | null; peso_destete_kg?: number | null; talla_destete?: string | null; estado?: string; fecha_nacimiento?: string | null; fecha_salida?: string | null; causa_salida?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; nodriza_id?: string | null }
        Relationships: []
      }
      pesos_lechon_cerdos: {
        Row: { id: string; lechon_id: string; finca_id: string; fecha: string; peso_kg: number; etapa: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lechon_id: string; finca_id: string; fecha?: string; peso_kg: number; etapa?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lechon_id?: string; finca_id?: string; fecha?: string; peso_kg?: number; etapa?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      instalaciones: {
        Row: { id: string; finca_id: string; especie: string; tipo: string; nombre: string; area_m2: number | null; padre_id: string | null; puestos: number | null; uso: string | null; observaciones: string | null; registrado_por: string | null; created_at: string; vacio_desde: string | null }
        Insert: { id?: string; finca_id: string; especie: string; tipo?: string; nombre: string; area_m2?: number | null; padre_id?: string | null; puestos?: number | null; uso?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; vacio_desde?: string | null }
        Update: { id?: string; finca_id?: string; especie?: string; tipo?: string; nombre?: string; area_m2?: number | null; padre_id?: string | null; puestos?: number | null; uso?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; vacio_desde?: string | null }
        Relationships: []
      }
      cierres_semanales: {
        Row: { id: string; finca_id: string; especie: 'aves_ponedoras' | 'cerdos' | 'pollo_engorde'; lunes: string; datos: Json; notas: string | null; cerrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; especie: 'aves_ponedoras' | 'cerdos' | 'pollo_engorde'; lunes: string; datos: Json; notas?: string | null; cerrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; especie?: 'aves_ponedoras' | 'cerdos' | 'pollo_engorde'; lunes?: string; datos?: Json; notas?: string | null; cerrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      cambios_salida_lote: {
        Row: { id: string; lote_id: string; finca_id: string; fecha_anterior: string | null; fecha_nueva: string | null; motivo: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha_anterior?: string | null; fecha_nueva?: string | null; motivo?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha_anterior?: string | null; fecha_nueva?: string | null; motivo?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      lotes_aves: {
        Row: { id: string; finca_id: string; nombre: string; linea_genetica: string | null; fecha_inicio: string; fecha_fin: string | null; aves_iniciales: number; aves_actuales: number; origen_aves: string | null; estado: string; observaciones: string | null; area_galpon_m2: number | null; fecha_inicio_postura: string | null; semanas_ciclo_postura: number | null; meta_postura_pct: number | null; meta_huevos_diaria: number | null; precio_huevo: number | null; precio_huevo_c: number | null; precio_huevo_b: number | null; precio_huevo_a: number | null; precio_huevo_aa: number | null; precio_huevo_aaa: number | null; precio_huevo_jumbo: number | null; precio_gramo_alimento: number | null; peso_bulto_alimento_kg: number | null; alimento_activo_id: string | null; consumo_activo_kg: number | null; consumo_estimado_kg_dia: number | null; registrado_por: string | null; created_at: string; instalacion_id: string | null; fecha_salida_programada: string | null; fecha_nacimiento: string | null; referencia_id: string | null; metas_postura_semanal: Json | null; proposito: 'ciclo_completo' | 'venta_postura' | 'venta_levante'; motivo_cierre: 'fin_ciclo' | 'venta_pollas' | 'venta_postura' | 'otro' | null; vacio_sanitario_hasta: string | null; llegada: string | null; aves_muertas_llegada: number | null; aves_contadas: number | null; aves_facturadas: number | null; peso_llegada_g: number | null; uniformidad_llegada_pct: number | null; vacunas_llegada: string | null; factura_remision: string | null; machos_pct: number | null; metas_lote: Json | null; pct_inicio_postura: number | null; semana_pico_esperada: number | null; peso_huevo_esperado_g: number | null; peso_aves_inicio_postura_g: number | null; frecuencia_pesaje_dias: number | null }
        Insert: { id?: string; finca_id: string; nombre: string; linea_genetica?: string | null; fecha_inicio?: string; fecha_fin?: string | null; aves_iniciales?: number; aves_actuales?: number; origen_aves?: string | null; estado?: string; observaciones?: string | null; area_galpon_m2?: number | null; fecha_inicio_postura?: string | null; semanas_ciclo_postura?: number | null; meta_postura_pct?: number | null; meta_huevos_diaria?: number | null; precio_huevo?: number | null; precio_huevo_c?: number | null; precio_huevo_b?: number | null; precio_huevo_a?: number | null; precio_huevo_aa?: number | null; precio_huevo_aaa?: number | null; precio_huevo_jumbo?: number | null; precio_gramo_alimento?: number | null; peso_bulto_alimento_kg?: number | null; alimento_activo_id?: string | null; consumo_activo_kg?: number | null; consumo_estimado_kg_dia?: number | null; registrado_por?: string | null; created_at?: string; instalacion_id?: string | null; fecha_salida_programada?: string | null; fecha_nacimiento?: string | null; referencia_id?: string | null; metas_postura_semanal?: Json | null; proposito?: 'ciclo_completo' | 'venta_postura' | 'venta_levante'; motivo_cierre?: 'fin_ciclo' | 'venta_pollas' | 'venta_postura' | 'otro' | null; vacio_sanitario_hasta?: string | null; llegada?: string | null; aves_muertas_llegada?: number | null; aves_contadas?: number | null; aves_facturadas?: number | null; peso_llegada_g?: number | null; uniformidad_llegada_pct?: number | null; vacunas_llegada?: string | null; factura_remision?: string | null; machos_pct?: number | null; metas_lote?: Json | null; pct_inicio_postura?: number | null; semana_pico_esperada?: number | null; peso_huevo_esperado_g?: number | null; peso_aves_inicio_postura_g?: number | null; frecuencia_pesaje_dias?: number | null }
        Update: { id?: string; finca_id?: string; nombre?: string; linea_genetica?: string | null; fecha_inicio?: string; fecha_fin?: string | null; aves_iniciales?: number; aves_actuales?: number; origen_aves?: string | null; estado?: string; observaciones?: string | null; area_galpon_m2?: number | null; fecha_inicio_postura?: string | null; semanas_ciclo_postura?: number | null; meta_postura_pct?: number | null; meta_huevos_diaria?: number | null; precio_huevo?: number | null; precio_huevo_c?: number | null; precio_huevo_b?: number | null; precio_huevo_a?: number | null; precio_huevo_aa?: number | null; precio_huevo_aaa?: number | null; precio_huevo_jumbo?: number | null; precio_gramo_alimento?: number | null; peso_bulto_alimento_kg?: number | null; alimento_activo_id?: string | null; consumo_activo_kg?: number | null; consumo_estimado_kg_dia?: number | null; registrado_por?: string | null; created_at?: string; instalacion_id?: string | null; fecha_salida_programada?: string | null; fecha_nacimiento?: string | null; referencia_id?: string | null; metas_postura_semanal?: Json | null; proposito?: 'ciclo_completo' | 'venta_postura' | 'venta_levante'; motivo_cierre?: 'fin_ciclo' | 'venta_pollas' | 'venta_postura' | 'otro' | null; vacio_sanitario_hasta?: string | null; llegada?: string | null; aves_muertas_llegada?: number | null; aves_contadas?: number | null; aves_facturadas?: number | null; peso_llegada_g?: number | null; uniformidad_llegada_pct?: number | null; vacunas_llegada?: string | null; factura_remision?: string | null; machos_pct?: number | null; metas_lote?: Json | null; pct_inicio_postura?: number | null; semana_pico_esperada?: number | null; peso_huevo_esperado_g?: number | null; peso_aves_inicio_postura_g?: number | null; frecuencia_pesaje_dias?: number | null }
        Relationships: []
      }
      horarios_alimentacion_aves: {
        Row: { id: string; lote_id: string; finca_id: string; hora: string; descripcion: string | null; cantidad_kg: number | null; activo: boolean; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; hora: string; descripcion?: string | null; cantidad_kg?: number | null; activo?: boolean; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; hora?: string; descripcion?: string | null; cantidad_kg?: number | null; activo?: boolean; created_at?: string }
        Relationships: []
      }
      horarios_alimentacion_completados: {
        Row: { id: string; horario_id: string; lote_id: string; finca_id: string; fecha: string; created_at: string }
        Insert: { id?: string; horario_id: string; lote_id: string; finca_id: string; fecha?: string; created_at?: string }
        Update: { id?: string; horario_id?: string; lote_id?: string; finca_id?: string; fecha?: string; created_at?: string }
        Relationships: []
      }
      horarios_recoleccion_aves: {
        Row: { id: string; lote_id: string; finca_id: string; hora: string; descripcion: string | null; activo: boolean; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; hora: string; descripcion?: string | null; activo?: boolean; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; hora?: string; descripcion?: string | null; activo?: boolean; created_at?: string }
        Relationships: []
      }
      despachos_programados: {
        Row: { id: string; finca_id: string; especie: string; lote_id: string; fecha_programada: string; cantidad: number; peso_estimado_kg: number | null; precio_kg: number | null; cliente: string | null; destino: string | null; estado: string; venta_id: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; especie: string; lote_id: string; fecha_programada: string; cantidad: number; peso_estimado_kg?: number | null; precio_kg?: number | null; cliente?: string | null; destino?: string | null; estado?: string; venta_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; especie?: string; lote_id?: string; fecha_programada?: string; cantidad?: number; peso_estimado_kg?: number | null; precio_kg?: number | null; cliente?: string | null; destino?: string | null; estado?: string; venta_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      plan_vacunacion: {
        Row: { id: string; finca_id: string; especie: string; vacuna: string; dia_vida: number; via: string | null; dosis: string | null; obligatoria: boolean; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; especie: string; vacuna: string; dia_vida: number; via?: string | null; dosis?: string | null; obligatoria?: boolean; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; especie?: string; vacuna?: string; dia_vida?: number; via?: string | null; dosis?: string | null; obligatoria?: boolean; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      produccion_diaria_aves: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; huevos_totales: number; huevos_c: number; huevos_b: number; huevos_a: number; huevos_aa: number; huevos_aaa: number; huevos_jumbo: number; huevos_rotos: number; huevos_sucios: number; huevos_deformes: number; huevos_podridos: number; importado: boolean; aves_en_dia: number | null; alimento_kg: number; muertes: number; causa_muerte: string | null; observaciones: string | null; consumo_hasta: string | null; tipo_alimento_id: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; huevos_totales?: number; huevos_c?: number; huevos_b?: number; huevos_a?: number; huevos_aa?: number; huevos_aaa?: number; huevos_jumbo?: number; huevos_rotos?: number; huevos_sucios?: number; huevos_deformes?: number; huevos_podridos?: number; importado?: boolean; aves_en_dia?: number | null; alimento_kg?: number; muertes?: number; causa_muerte?: string | null; observaciones?: string | null; consumo_hasta?: string | null; tipo_alimento_id?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; huevos_totales?: number; huevos_c?: number; huevos_b?: number; huevos_a?: number; huevos_aa?: number; huevos_aaa?: number; huevos_jumbo?: number; huevos_rotos?: number; huevos_sucios?: number; huevos_deformes?: number; huevos_podridos?: number; importado?: boolean; aves_en_dia?: number | null; alimento_kg?: number; muertes?: number; causa_muerte?: string | null; observaciones?: string | null; consumo_hasta?: string | null; tipo_alimento_id?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      tipos_alimento_aves: {
        Row: { id: string; finca_id: string; nombre: string; marca: string | null; tipo_alimento_categoria: string | null; proteina_bruta_pct: number | null; grasa_pct: number | null; calcio_pct: number | null; fosforo_pct: number | null; precio_bulto: number | null; peso_bulto_kg: number; cantidad_entrada: number | null; fecha_entrada: string | null; activo: boolean; created_at: string; energia_metabolizable_kcal: number | null; registrado_por: string | null }
        Insert: { id?: string; finca_id: string; nombre: string; marca?: string | null; tipo_alimento_categoria?: string | null; proteina_bruta_pct?: number | null; grasa_pct?: number | null; calcio_pct?: number | null; fosforo_pct?: number | null; precio_bulto?: number | null; peso_bulto_kg?: number; cantidad_entrada?: number | null; fecha_entrada?: string | null; activo?: boolean; created_at?: string; energia_metabolizable_kcal?: number | null; registrado_por?: string | null }
        Update: { id?: string; finca_id?: string; nombre?: string; marca?: string | null; tipo_alimento_categoria?: string | null; proteina_bruta_pct?: number | null; grasa_pct?: number | null; calcio_pct?: number | null; fosforo_pct?: number | null; precio_bulto?: number | null; peso_bulto_kg?: number; cantidad_entrada?: number | null; fecha_entrada?: string | null; activo?: boolean; created_at?: string; energia_metabolizable_kcal?: number | null; registrado_por?: string | null }
        Relationships: []
      }
      requerimientos_nutricionales_aves: {
        Row: { id: string; lote_id: string; finca_id: string; mant_proteina_g: number; mant_calcio_g: number; mant_fosforo_g: number; mant_grasa_g: number; prod_proteina_g: number; prod_calcio_g: number; prod_fosforo_g: number; prod_grasa_g: number; vigente_desde: string; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; mant_proteina_g?: number; mant_calcio_g?: number; mant_fosforo_g?: number; mant_grasa_g?: number; prod_proteina_g?: number; prod_calcio_g?: number; prod_fosforo_g?: number; prod_grasa_g?: number; vigente_desde?: string; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; mant_proteina_g?: number; mant_calcio_g?: number; mant_fosforo_g?: number; mant_grasa_g?: number; prod_proteina_g?: number; prod_calcio_g?: number; prod_fosforo_g?: number; prod_grasa_g?: number; vigente_desde?: string; created_at?: string }
        Relationships: []
      }
      parametros_ambientales_aves: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; hora: string | null; temperatura_interior: number | null; temperatura_exterior: number | null; humedad_interior: number | null; humedad_exterior: number | null; nh3_ppm: number | null; co2_ppm: number | null; lux_intensidad: number | null; fuente: string; sensor_id: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; hora?: string | null; temperatura_interior?: number | null; temperatura_exterior?: number | null; humedad_interior?: number | null; humedad_exterior?: number | null; nh3_ppm?: number | null; co2_ppm?: number | null; lux_intensidad?: number | null; fuente?: string; sensor_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; hora?: string | null; temperatura_interior?: number | null; temperatura_exterior?: number | null; humedad_interior?: number | null; humedad_exterior?: number | null; nh3_ppm?: number | null; co2_ppm?: number | null; lux_intensidad?: number | null; fuente?: string; sensor_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      vacunaciones_aves: {
        Row: { id: string; lote_id: string; finca_id: string; fecha_aplicacion: string; vacuna: string; lote_vacuna: string | null; via_administracion: string | null; dosis: string | null; laboratorio: string | null; numero_aves: number | null; costo: number | null; proxima_dosis: string | null; veterinario: string | null; proveedor: string | null; observaciones: string | null; registrado_por: string | null; created_at: string; inventario_id: string | null }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha_aplicacion?: string; vacuna: string; lote_vacuna?: string | null; via_administracion?: string | null; dosis?: string | null; laboratorio?: string | null; numero_aves?: number | null; costo?: number | null; proxima_dosis?: string | null; veterinario?: string | null; proveedor?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; inventario_id?: string | null }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha_aplicacion?: string; vacuna?: string; lote_vacuna?: string | null; via_administracion?: string | null; dosis?: string | null; laboratorio?: string | null; numero_aves?: number | null; costo?: number | null; proxima_dosis?: string | null; veterinario?: string | null; proveedor?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; inventario_id?: string | null }
        Relationships: []
      }
      medicaciones_aves: {
        Row: { id: string; lote_id: string; finca_id: string; fecha_inicio: string; fecha_fin: string | null; medicamento: string; principio_activo: string | null; via_administracion: string | null; dosis: string | null; periodo_retiro_dias: number | null; motivo: string | null; costo: number | null; veterinario: string | null; proveedor: string | null; observaciones: string | null; evento_clinico_id: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha_inicio?: string; fecha_fin?: string | null; medicamento: string; principio_activo?: string | null; via_administracion?: string | null; dosis?: string | null; periodo_retiro_dias?: number | null; motivo?: string | null; costo?: number | null; veterinario?: string | null; proveedor?: string | null; observaciones?: string | null; evento_clinico_id?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha_inicio?: string; fecha_fin?: string | null; medicamento?: string; principio_activo?: string | null; via_administracion?: string | null; dosis?: string | null; periodo_retiro_dias?: number | null; motivo?: string | null; costo?: number | null; veterinario?: string | null; proveedor?: string | null; observaciones?: string | null; evento_clinico_id?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      eventos_clinicos_aves: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; tipo_evento: string; descripcion: string; aves_afectadas: number | null; aves_muertas: number | null; accion_tomada: string | null; veterinario: string | null; resuelto: boolean; observaciones: string | null; requiere_medicamento: boolean; causa: string | null; origen: string; produccion_id: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; tipo_evento: string; descripcion: string; aves_afectadas?: number | null; aves_muertas?: number | null; accion_tomada?: string | null; veterinario?: string | null; resuelto?: boolean; observaciones?: string | null; requiere_medicamento?: boolean; causa?: string | null; origen?: string; produccion_id?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; tipo_evento?: string; descripcion?: string; aves_afectadas?: number | null; aves_muertas?: number | null; accion_tomada?: string | null; veterinario?: string | null; resuelto?: boolean; observaciones?: string | null; requiere_medicamento?: boolean; causa?: string | null; origen?: string; produccion_id?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      encargos_huevos_aves: {
        Row: { id: string; lote_id: string | null; finca_id: string; fecha_pedido: string; fecha_entrega: string; cliente: string | null; cantidad_c: number; cantidad_b: number; cantidad_a: number; cantidad_aa: number; cantidad_aaa: number; cantidad_jumbo: number; estado: string; venta_id: string | null; observaciones: string | null; registrado_por: string | null; created_at: string; cliente_id: string | null }
        Insert: { id?: string; lote_id?: string | null; finca_id: string; fecha_pedido?: string; fecha_entrega: string; cliente?: string | null; cantidad_c?: number; cantidad_b?: number; cantidad_a?: number; cantidad_aa?: number; cantidad_aaa?: number; cantidad_jumbo?: number; estado?: string; venta_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; cliente_id?: string | null }
        Update: { id?: string; lote_id?: string | null; finca_id?: string; fecha_pedido?: string; fecha_entrega?: string; cliente?: string | null; cantidad_c?: number; cantidad_b?: number; cantidad_a?: number; cantidad_aa?: number; cantidad_aaa?: number; cantidad_jumbo?: number; estado?: string; venta_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; cliente_id?: string | null }
        Relationships: []
      }
      entradas_alimento_lote: {
        Row: { id: string; finca_id: string; especie: string; tipo_alimento_id: string; lote_id: string | null; fecha: string; cantidad_bultos: number; precio_bulto: number | null; proveedor: string | null; fecha_vencimiento: string | null; observaciones: string | null; registrado_por: string | null; created_at: string; lote_producto: string | null; factura: string | null }
        Insert: { id?: string; finca_id: string; especie: string; tipo_alimento_id: string; lote_id?: string | null; fecha?: string; cantidad_bultos: number; precio_bulto?: number | null; proveedor?: string | null; fecha_vencimiento?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; lote_producto?: string | null; factura?: string | null }
        Update: { id?: string; finca_id?: string; especie?: string; tipo_alimento_id?: string; lote_id?: string | null; fecha?: string; cantidad_bultos?: number; precio_bulto?: number | null; proveedor?: string | null; fecha_vencimiento?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; lote_producto?: string | null; factura?: string | null }
        Relationships: []
      }
      entradas_alimento_aves: {
        Row: { id: string; finca_id: string; lote_id: string | null; tipo_alimento_id: string; fecha: string; cantidad_bultos: number; precio_bulto: number | null; proveedor: string | null; observaciones: string | null; fecha_vencimiento: string | null; registrado_por: string | null; created_at: string; factura: string | null }
        Insert: { id?: string; finca_id: string; lote_id?: string | null; tipo_alimento_id: string; fecha?: string; cantidad_bultos: number; precio_bulto?: number | null; proveedor?: string | null; observaciones?: string | null; fecha_vencimiento?: string | null; registrado_por?: string | null; created_at?: string; factura?: string | null }
        Update: { id?: string; finca_id?: string; lote_id?: string | null; tipo_alimento_id?: string; fecha?: string; cantidad_bultos?: number; precio_bulto?: number | null; proveedor?: string | null; observaciones?: string | null; fecha_vencimiento?: string | null; registrado_por?: string | null; created_at?: string; factura?: string | null }
        Relationships: []
      }
      causas_clinicas_aves: {
        Row: { id: string; finca_id: string; nombre: string; created_at: string }
        Insert: { id?: string; finca_id: string; nombre: string; created_at?: string }
        Update: { id?: string; finca_id?: string; nombre?: string; created_at?: string }
        Relationships: []
      }
      costos_lote_aves: {
        Row: { id: string; lote_id: string | null; finca_id: string; fecha: string; categoria: string; descripcion: string; monto: number; proveedor: string | null; observaciones: string | null; equipo_id: string | null; medicacion_id: string | null; vacunacion_id: string | null; desinfeccion_id: string | null; tipo_alimento_id: string | null; entrada_alimento_id: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id?: string | null; finca_id: string; fecha?: string; categoria: string; descripcion: string; monto: number; proveedor?: string | null; observaciones?: string | null; equipo_id?: string | null; medicacion_id?: string | null; vacunacion_id?: string | null; desinfeccion_id?: string | null; tipo_alimento_id?: string | null; entrada_alimento_id?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string | null; finca_id?: string; fecha?: string; categoria?: string; descripcion?: string; monto?: number; proveedor?: string | null; observaciones?: string | null; equipo_id?: string | null; medicacion_id?: string | null; vacunacion_id?: string | null; desinfeccion_id?: string | null; tipo_alimento_id?: string | null; entrada_alimento_id?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      pagos_ventas_huevos: {
        Row: { id: string; venta_id: string; finca_id: string; fecha: string; titular: string | null; monto: number; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; venta_id: string; finca_id: string; fecha?: string; titular?: string | null; monto: number; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; venta_id?: string; finca_id?: string; fecha?: string; titular?: string | null; monto?: number; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      ventas_huevos_aves: {
        Row: { id: string; lote_id: string | null; finca_id: string; fecha: string; cantidad_c: number; cantidad_b: number; cantidad_a: number; cantidad_aa: number; cantidad_aaa: number; cantidad_jumbo: number; precio_c: number | null; precio_b: number | null; precio_a: number | null; precio_aa: number | null; precio_aaa: number | null; precio_jumbo: number | null; cliente: string | null; observaciones: string | null; registrado_por: string | null; created_at: string; cliente_id: string | null }
        Insert: { id?: string; lote_id?: string | null; finca_id: string; fecha?: string; cantidad_c?: number; cantidad_b?: number; cantidad_a?: number; cantidad_aa?: number; cantidad_aaa?: number; cantidad_jumbo?: number; precio_c?: number | null; precio_b?: number | null; precio_a?: number | null; precio_aa?: number | null; precio_aaa?: number | null; precio_jumbo?: number | null; cliente?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; cliente_id?: string | null }
        Update: { id?: string; lote_id?: string | null; finca_id?: string; fecha?: string; cantidad_c?: number; cantidad_b?: number; cantidad_a?: number; cantidad_aa?: number; cantidad_aaa?: number; cantidad_jumbo?: number; precio_c?: number | null; precio_b?: number | null; precio_a?: number | null; precio_aa?: number | null; precio_aaa?: number | null; precio_jumbo?: number | null; cliente?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; cliente_id?: string | null }
        Relationships: []
      }
      equipos_aves: {
        Row: { id: string; lote_id: string | null; finca_id: string; nombre: string; tipo: string; estado: string; marca: string | null; modelo: string | null; numero_serie: string | null; fecha_instalacion: string | null; horas_operacion: number | null; ultima_revision: string | null; proximo_mantenimiento: string | null; ubicacion: string | null; sensor_id: string | null; observaciones: string | null; costo_compra: number | null; fecha_compra: string | null; cantidad: number; created_at: string }
        Insert: { id?: string; lote_id?: string | null; finca_id: string; nombre: string; tipo: string; estado?: string; marca?: string | null; modelo?: string | null; numero_serie?: string | null; fecha_instalacion?: string | null; horas_operacion?: number | null; ultima_revision?: string | null; proximo_mantenimiento?: string | null; ubicacion?: string | null; sensor_id?: string | null; observaciones?: string | null; costo_compra?: number | null; fecha_compra?: string | null; cantidad?: number; created_at?: string }
        Update: { id?: string; lote_id?: string | null; finca_id?: string; nombre?: string; tipo?: string; estado?: string; marca?: string | null; modelo?: string | null; numero_serie?: string | null; fecha_instalacion?: string | null; horas_operacion?: number | null; ultima_revision?: string | null; proximo_mantenimiento?: string | null; ubicacion?: string | null; sensor_id?: string | null; observaciones?: string | null; costo_compra?: number | null; fecha_compra?: string | null; cantidad?: number; created_at?: string }
        Relationships: []
      }
      desinfecciones_aves: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; producto: string; previene: string | null; dosis: string | null; responsable: string | null; costo: number | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; producto: string; previene?: string | null; dosis?: string | null; responsable?: string | null; costo?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; producto?: string; previene?: string | null; dosis?: string | null; responsable?: string | null; costo?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      equipos_aves_logs: {
        Row: { id: string; equipo_id: string; finca_id: string; fecha: string; estado_registrado: string; horas_dia: number | null; lectura_sensor: Record<string, unknown> | null; alerta: boolean | null; descripcion_alerta: string | null; fuente: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; equipo_id: string; finca_id: string; fecha?: string; estado_registrado: string; horas_dia?: number | null; lectura_sensor?: Record<string, unknown> | null; alerta?: boolean | null; descripcion_alerta?: string | null; fuente?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; equipo_id?: string; finca_id?: string; fecha?: string; estado_registrado?: string; horas_dia?: number | null; lectura_sensor?: Record<string, unknown> | null; alerta?: boolean | null; descripcion_alerta?: string | null; fuente?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      costos_predefinidos_aves: {
        Row: { id: string; finca_id: string; categoria: string; monto_referencia: number; created_at: string }
        Insert: { id?: string; finca_id: string; categoria: string; monto_referencia?: number; created_at?: string }
        Update: { id?: string; finca_id?: string; categoria?: string; monto_referencia?: number; created_at?: string }
        Relationships: []
      }
      recordatorios_medicacion_aves: {
        Row: { id: string; medicacion_id: string; lote_id: string; finca_id: string; fecha: string; hora: string | null; completado: boolean; canal: string; created_at: string }
        Insert: { id?: string; medicacion_id: string; lote_id: string; finca_id: string; fecha: string; hora?: string | null; completado?: boolean; canal?: string; created_at?: string }
        Update: { id?: string; medicacion_id?: string; lote_id?: string; finca_id?: string; fecha?: string; hora?: string | null; completado?: boolean; canal?: string; created_at?: string }
        Relationships: []
      }
      revisiones_calidad_huevo_aves: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; cantidad_c: number; cantidad_b: number; cantidad_a: number; cantidad_aa: number; cantidad_aaa: number; cantidad_jumbo: number; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; cantidad_c?: number; cantidad_b?: number; cantidad_a?: number; cantidad_aa?: number; cantidad_aaa?: number; cantidad_jumbo?: number; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; cantidad_c?: number; cantidad_b?: number; cantidad_a?: number; cantidad_aa?: number; cantidad_aaa?: number; cantidad_jumbo?: number; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      // ── Cerdos ───────────────────────────────────────────────────────
      traslados_cerdas: {
        Row: { id: string; finca_id: string; reproductora_id: string; desde_id: string | null; hacia_id: string | null; desde_puesto: number | null; hacia_puesto: number | null; fecha: string; motivo: 'parto' | 'destete' | 'otro'; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; reproductora_id: string; desde_id?: string | null; hacia_id?: string | null; desde_puesto?: number | null; hacia_puesto?: number | null; fecha?: string; motivo?: 'parto' | 'destete' | 'otro'; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; reproductora_id?: string; desde_id?: string | null; hacia_id?: string | null; desde_puesto?: number | null; hacia_puesto?: number | null; fecha?: string; motivo?: 'parto' | 'destete' | 'otro'; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      lotes_cerdos: {
        Row: { id: string; finca_id: string; nombre: string; linea_genetica: string | null; fecha_ingreso: string; etapa_actual: string; numero_animales: number; animales_actuales: number; peso_promedio_inicial: number | null; origen_animales: string | null; corral: string | null; instalacion_id: string | null; estado: string; observaciones: string | null; area_corral_m2: number | null; peso_objetivo_kg: number | null; fecha_salida_estimada: string | null; precio_kg_objetivo: number | null; alimento_activo_id: string | null; consumo_activo_kg: number | null; consumo_estimado_kg_dia: number | null; frecuencia_pesaje_dias: number | null; proximo_pesaje: string | null; sistema: string; fecha_nacimiento: string | null; registrado_por: string | null; created_at: string; proximo_cambio_etapa: string | null }
        Insert: { id?: string; finca_id: string; nombre: string; linea_genetica?: string | null; fecha_ingreso?: string; etapa_actual?: string; numero_animales?: number; animales_actuales?: number; peso_promedio_inicial?: number | null; origen_animales?: string | null; corral?: string | null; instalacion_id?: string | null; estado?: string; observaciones?: string | null; area_corral_m2?: number | null; peso_objetivo_kg?: number | null; fecha_salida_estimada?: string | null; precio_kg_objetivo?: number | null; alimento_activo_id?: string | null; consumo_activo_kg?: number | null; consumo_estimado_kg_dia?: number | null; frecuencia_pesaje_dias?: number | null; proximo_pesaje?: string | null; sistema?: string; fecha_nacimiento?: string | null; registrado_por?: string | null; created_at?: string; proximo_cambio_etapa?: string | null }
        Update: { id?: string; finca_id?: string; nombre?: string; linea_genetica?: string | null; fecha_ingreso?: string; etapa_actual?: string; numero_animales?: number; animales_actuales?: number; peso_promedio_inicial?: number | null; origen_animales?: string | null; corral?: string | null; instalacion_id?: string | null; estado?: string; observaciones?: string | null; area_corral_m2?: number | null; peso_objetivo_kg?: number | null; fecha_salida_estimada?: string | null; precio_kg_objetivo?: number | null; alimento_activo_id?: string | null; consumo_activo_kg?: number | null; consumo_estimado_kg_dia?: number | null; frecuencia_pesaje_dias?: number | null; proximo_pesaje?: string | null; sistema?: string; fecha_nacimiento?: string | null; registrado_por?: string | null; created_at?: string; proximo_cambio_etapa?: string | null }
        Relationships: []
      }
      reproductoras_cerdos: {
        Row: { id: string; lote_id: string; ubicacion_id: string | null; puesto: number | null; nave_id: string | null; finca_id: string; codigo: string; nombre: string | null; linea_genetica: string | null; fecha_nacimiento: string | null; fecha_ingreso: string; cuarentena_hasta: string | null; partos_previos: number; numero_partos: number; tipo_identificacion: string | null; identificacion: string | null; estado: string; peso_kg: number | null; observaciones: string | null; registrado_por: string | null; created_at: string; origen: string | null; racion_kg_dia: number | null; fecha_descarte: string | null; motivo_descarte: string | null; destino_descarte: string | null; grupo_sincronizado: string | null }
        Insert: { id?: string; lote_id: string; ubicacion_id?: string | null; puesto?: number | null; nave_id?: string | null; finca_id: string; codigo: string; nombre?: string | null; linea_genetica?: string | null; fecha_nacimiento?: string | null; fecha_ingreso?: string; cuarentena_hasta?: string | null; partos_previos?: number; numero_partos?: number; tipo_identificacion?: string | null; identificacion?: string | null; estado?: string; peso_kg?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; origen?: string | null; racion_kg_dia?: number | null; fecha_descarte?: string | null; motivo_descarte?: string | null; destino_descarte?: string | null; grupo_sincronizado?: string | null }
        Update: { id?: string; lote_id?: string; ubicacion_id?: string | null; puesto?: number | null; nave_id?: string | null; finca_id?: string; codigo?: string; nombre?: string | null; linea_genetica?: string | null; fecha_nacimiento?: string | null; fecha_ingreso?: string; cuarentena_hasta?: string | null; partos_previos?: number; numero_partos?: number; tipo_identificacion?: string | null; identificacion?: string | null; estado?: string; peso_kg?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; origen?: string | null; racion_kg_dia?: number | null; fecha_descarte?: string | null; motivo_descarte?: string | null; destino_descarte?: string | null; grupo_sincronizado?: string | null }
        Relationships: []
      }
      inseminaciones_cerdos: {
        Row: { id: string; servicio_id: string; finca_id: string; fecha: string; hora: string | null; codigo_semen: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; servicio_id: string; finca_id: string; fecha?: string; hora?: string | null; codigo_semen?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; servicio_id?: string; finca_id?: string; fecha?: string; hora?: string | null; codigo_semen?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      celos_cerdos: {
        Row: { id: string; finca_id: string; reproductora_id: string; fecha: string; metodo: string | null; calidad: number | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; reproductora_id: string; fecha?: string; metodo?: string | null; calidad?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; reproductora_id?: string; fecha?: string; metodo?: string | null; calidad?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      pesos_reproductora_cerdos: {
        Row: { id: string; finca_id: string; reproductora_id: string; fecha: string; peso_kg: number; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; reproductora_id: string; fecha?: string; peso_kg: number; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; reproductora_id?: string; fecha?: string; peso_kg?: number; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      visitas_finca: {
        Row: { id: string; finca_id: string; fecha: string; hora: string | null; nombre: string; empresa: string | null; motivo: string | null; areas: string | null; ducha: boolean; cambio_ropa: boolean; desinfeccion: boolean; ultimo_contacto_animales: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; fecha?: string; hora?: string | null; nombre: string; empresa?: string | null; motivo?: string | null; areas?: string | null; ducha?: boolean; cambio_ropa?: boolean; desinfeccion?: boolean; ultimo_contacto_animales?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; fecha?: string; hora?: string | null; nombre?: string; empresa?: string | null; motivo?: string | null; areas?: string | null; ducha?: boolean; cambio_ropa?: boolean; desinfeccion?: boolean; ultimo_contacto_animales?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      pagos_ventas_cerdos: {
        Row: { id: string; finca_id: string; venta_id: string; fecha: string; monto: number; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; venta_id: string; fecha?: string; monto: number; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; venta_id?: string; fecha?: string; monto?: number; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      precios_mercado_cerdos: {
        Row: { id: string; finca_id: string; fecha: string; precio_kg_pie: number | null; precio_kg_canal: number | null; fuente: string | null; enlace: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; fecha: string; precio_kg_pie?: number | null; precio_kg_canal?: number | null; fuente?: string | null; enlace?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; fecha?: string; precio_kg_pie?: number | null; precio_kg_canal?: number | null; fuente?: string | null; enlace?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      cambios_proposito_lote: {
        Row: { id: string; finca_id: string; lote_id: string; fecha: string; anterior: string | null; nuevo: string; motivo: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; lote_id: string; fecha?: string; anterior?: string | null; nuevo: string; motivo?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; lote_id?: string; fecha?: string; anterior?: string | null; nuevo?: string; motivo?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      traslados_lote_aves: {
        Row: { id: string; finca_id: string; lote_id: string; fecha: string; desde_instalacion_id: string | null; hacia_instalacion_id: string | null; aves: number | null; motivo: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; lote_id: string; fecha?: string; desde_instalacion_id?: string | null; hacia_instalacion_id?: string | null; aves?: number | null; motivo?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; lote_id?: string; fecha?: string; desde_instalacion_id?: string | null; hacia_instalacion_id?: string | null; aves?: number | null; motivo?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      vacios_sanitarios: {
        Row: { id: string; finca_id: string; instalacion_id: string; lote_id: string | null; fecha_inicio: string; fecha_fin: string | null; producto: string | null; dosis: string | null; aplicaciones: number | null; control_roedores: boolean; control_insectos: boolean; cambio_cama: boolean; responsable: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; instalacion_id: string; lote_id?: string | null; fecha_inicio: string; fecha_fin?: string | null; producto?: string | null; dosis?: string | null; aplicaciones?: number | null; control_roedores?: boolean; control_insectos?: boolean; cambio_cama?: boolean; responsable?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; instalacion_id?: string; lote_id?: string | null; fecha_inicio?: string; fecha_fin?: string | null; producto?: string | null; dosis?: string | null; aplicaciones?: number | null; control_roedores?: boolean; control_insectos?: boolean; cambio_cama?: boolean; responsable?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      saldos_iniciales_huevos: {
        Row: { finca_id: string; fecha: string; huevos_c: number; huevos_b: number; huevos_a: number; huevos_aa: number; huevos_aaa: number; huevos_jumbo: number; registrado_por: string | null; created_at: string }
        Insert: { finca_id: string; fecha?: string; huevos_c?: number; huevos_b?: number; huevos_a?: number; huevos_aa?: number; huevos_aaa?: number; huevos_jumbo?: number; registrado_por?: string | null; created_at?: string }
        Update: { finca_id?: string; fecha?: string; huevos_c?: number; huevos_b?: number; huevos_a?: number; huevos_aa?: number; huevos_aaa?: number; huevos_jumbo?: number; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      machos_cerdos: {
        Row: { id: string; finca_id: string; nombre: string; funcion: string; linea_genetica: string | null; fecha_nacimiento: string | null; fecha_ingreso: string | null; activo: boolean; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; nombre: string; funcion?: string; linea_genetica?: string | null; fecha_nacimiento?: string | null; fecha_ingreso?: string | null; activo?: boolean; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; nombre?: string; funcion?: string; linea_genetica?: string | null; fecha_nacimiento?: string | null; fecha_ingreso?: string | null; activo?: boolean; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      adopciones_cerdos: {
        Row: { id: string; finca_id: string; lechon_id: string; madre_origen_id: string | null; madre_destino_id: string; fecha: string; razon: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; lechon_id: string; madre_origen_id?: string | null; madre_destino_id: string; fecha?: string; razon?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; lechon_id?: string; madre_origen_id?: string | null; madre_destino_id?: string; fecha?: string; razon?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      servicios_cerdos: {
        Row: { id: string; reproductora_id: string; lote_id: string; finca_id: string; fecha_servicio: string; tipo: string; verraco: string | null; codigo_semen: string | null; numero_dosis: number | null; fecha_probable_parto: string | null; prenez_confirmada: boolean; fecha_confirmacion: string | null; metodo_confirmacion: 'no_repeticion' | 'ecografia' | 'otro' | null; estado: string; observaciones: string | null; registrado_por: string | null; created_at: string; origen_semen: string | null; macho_id: string | null; fecha_recoleccion: string | null; inseminador: string | null; calidad_celo: number | null; grupo_sincronizado: string | null }
        Insert: { id?: string; reproductora_id: string; lote_id: string; finca_id: string; fecha_servicio?: string; tipo?: string; verraco?: string | null; codigo_semen?: string | null; numero_dosis?: number | null; fecha_probable_parto?: string | null; prenez_confirmada?: boolean; fecha_confirmacion?: string | null; metodo_confirmacion?: 'no_repeticion' | 'ecografia' | 'otro' | null; estado?: string; observaciones?: string | null; registrado_por?: string | null; created_at?: string; origen_semen?: string | null; macho_id?: string | null; fecha_recoleccion?: string | null; inseminador?: string | null; calidad_celo?: number | null; grupo_sincronizado?: string | null }
        Update: { id?: string; reproductora_id?: string; lote_id?: string; finca_id?: string; fecha_servicio?: string; tipo?: string; verraco?: string | null; codigo_semen?: string | null; numero_dosis?: number | null; fecha_probable_parto?: string | null; prenez_confirmada?: boolean; fecha_confirmacion?: string | null; metodo_confirmacion?: 'no_repeticion' | 'ecografia' | 'otro' | null; estado?: string; observaciones?: string | null; registrado_por?: string | null; created_at?: string; origen_semen?: string | null; macho_id?: string | null; fecha_recoleccion?: string | null; inseminador?: string | null; calidad_celo?: number | null; grupo_sincronizado?: string | null }
        Relationships: []
      }
      eventos_gestacion_cerdos: {
        Row: { id: string; finca_id: string; lote_id: string; reproductora_id: string; servicio_id: string | null; fecha: string; tipo: 'repeticion' | 'vacia' | 'aborto'; metodo: 'no_repeticion' | 'ecografia' | 'otro' | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; lote_id: string; reproductora_id: string; servicio_id?: string | null; fecha?: string; tipo: 'repeticion' | 'vacia' | 'aborto'; metodo?: 'no_repeticion' | 'ecografia' | 'otro' | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; lote_id?: string; reproductora_id?: string; servicio_id?: string | null; fecha?: string; tipo?: 'repeticion' | 'vacia' | 'aborto'; metodo?: 'no_repeticion' | 'ecografia' | 'otro' | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      partos_cerdos: {
        Row: { id: string; servicio_id: string | null; reproductora_id: string; lote_id: string; finca_id: string; fecha_parto: string; nacidos_vivos: number; nacidos_muertos: number; momificados: number; muertos_postparto: number; pesos_nacimiento_kg: number[] | null; peso_camada_kg: number | null; observaciones: string | null; registrado_por: string | null; created_at: string; hora_inicio: string | null; hora_fin: string | null; asistido: boolean | null; defectos: string | null }
        Insert: { id?: string; servicio_id?: string | null; reproductora_id: string; lote_id: string; finca_id: string; fecha_parto?: string; nacidos_vivos?: number; nacidos_muertos?: number; momificados?: number; muertos_postparto?: number; pesos_nacimiento_kg?: number[] | null; peso_camada_kg?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; hora_inicio?: string | null; hora_fin?: string | null; asistido?: boolean | null; defectos?: string | null }
        Update: { id?: string; servicio_id?: string | null; reproductora_id?: string; lote_id?: string; finca_id?: string; fecha_parto?: string; nacidos_vivos?: number; nacidos_muertos?: number; momificados?: number; muertos_postparto?: number; pesos_nacimiento_kg?: number[] | null; peso_camada_kg?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; hora_inicio?: string | null; hora_fin?: string | null; asistido?: boolean | null; defectos?: string | null }
        Relationships: []
      }
      destetes_cerdos: {
        Row: { id: string; parto_id: string | null; reproductora_id: string; lote_id: string; finca_id: string; fecha_destete: string; lechones_destetados: number; peso_promedio_kg: number | null; destino: 'corral' | 'venta' | null; destino_lote_id: string | null; venta_id: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; parto_id?: string | null; reproductora_id: string; lote_id: string; finca_id: string; fecha_destete?: string; lechones_destetados?: number; peso_promedio_kg?: number | null; destino?: 'corral' | 'venta' | null; destino_lote_id?: string | null; venta_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; parto_id?: string | null; reproductora_id?: string; lote_id?: string; finca_id?: string; fecha_destete?: string; lechones_destetados?: number; peso_promedio_kg?: number | null; destino?: 'corral' | 'venta' | null; destino_lote_id?: string | null; venta_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      etapas_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; etapa_anterior: string | null; etapa_nueva: string; peso_promedio: number | null; numero_animales: number | null; corral_destino: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; etapa_anterior?: string | null; etapa_nueva: string; peso_promedio?: number | null; numero_animales?: number | null; corral_destino?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; etapa_anterior?: string | null; etapa_nueva?: string; peso_promedio?: number | null; numero_animales?: number | null; corral_destino?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      pesos_lote_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; peso_promedio: number; peso_minimo: number | null; peso_maximo: number | null; numero_pesados: number | null; metodo: string | null; observaciones: string | null; registrado_por: string | null; created_at: string; pesos_individuales: number[] | null }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; peso_promedio: number; peso_minimo?: number | null; peso_maximo?: number | null; numero_pesados?: number | null; metodo?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; pesos_individuales?: number[] | null }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; peso_promedio?: number; peso_minimo?: number | null; peso_maximo?: number | null; numero_pesados?: number | null; metodo?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; pesos_individuales?: number[] | null }
        Relationships: []
      }
      mortalidad_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; cantidad: number; causa: string | null; descripcion: string | null; peso_estimado: number | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; cantidad?: number; causa?: string | null; descripcion?: string | null; peso_estimado?: number | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; cantidad?: number; causa?: string | null; descripcion?: string | null; peso_estimado?: number | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      movimientos_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; tipo: string; cantidad: number; peso_promedio: number | null; destino_origen: string | null; precio_unitario: number | null; valor_total: number | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; tipo: string; cantidad: number; peso_promedio?: number | null; destino_origen?: string | null; precio_unitario?: number | null; valor_total?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; tipo?: string; cantidad?: number; peso_promedio?: number | null; destino_origen?: string | null; precio_unitario?: number | null; valor_total?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      vacunaciones_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha_aplicacion: string; vacuna: string; lote_vacuna: string | null; via_administracion: string | null; dosis: string | null; laboratorio: string | null; numero_animales: number | null; costo: number | null; proxima_dosis: string | null; veterinario: string | null; observaciones: string | null; registrado_por: string | null; created_at: string; plan_id: string | null }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha_aplicacion?: string; vacuna: string; lote_vacuna?: string | null; via_administracion?: string | null; dosis?: string | null; laboratorio?: string | null; numero_animales?: number | null; costo?: number | null; proxima_dosis?: string | null; veterinario?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; plan_id?: string | null }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha_aplicacion?: string; vacuna?: string; lote_vacuna?: string | null; via_administracion?: string | null; dosis?: string | null; laboratorio?: string | null; numero_animales?: number | null; costo?: number | null; proxima_dosis?: string | null; veterinario?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; plan_id?: string | null }
        Relationships: []
      }
      desparasitaciones_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; producto: string; principio_activo: string | null; via_administracion: string | null; dosis: string | null; numero_animales: number | null; periodo_retiro_dias: number | null; costo: number | null; veterinario: string | null; proxima_aplicacion: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; producto: string; principio_activo?: string | null; via_administracion?: string | null; dosis?: string | null; numero_animales?: number | null; periodo_retiro_dias?: number | null; costo?: number | null; veterinario?: string | null; proxima_aplicacion?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; producto?: string; principio_activo?: string | null; via_administracion?: string | null; dosis?: string | null; numero_animales?: number | null; periodo_retiro_dias?: number | null; costo?: number | null; veterinario?: string | null; proxima_aplicacion?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      nutricion_diaria_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; alimento_kg: number; sobrante_kg: number | null; consumo_real_kg: number; tipo_alimento: string | null; tipo_alimento_id: string | null; agua_litros: number | null; aditivos: string | null; costo_alimento: number | null; observaciones: string | null; registrado_por: string | null; created_at: string; temperatura_c: number | null; humedad_pct: number | null }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; alimento_kg?: number; sobrante_kg?: number | null; tipo_alimento?: string | null; tipo_alimento_id?: string | null; agua_litros?: number | null; aditivos?: string | null; costo_alimento?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; temperatura_c?: number | null; humedad_pct?: number | null }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; alimento_kg?: number; sobrante_kg?: number | null; tipo_alimento?: string | null; tipo_alimento_id?: string | null; agua_litros?: number | null; aditivos?: string | null; costo_alimento?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; temperatura_c?: number | null; humedad_pct?: number | null }
        Relationships: []
      }
      parametros_ambientales_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; hora: string | null; temperatura_interior: number | null; temperatura_exterior: number | null; humedad_interior: number | null; nh3_ppm: number | null; co2_ppm: number | null; fuente: string; sensor_id: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; hora?: string | null; temperatura_interior?: number | null; temperatura_exterior?: number | null; humedad_interior?: number | null; nh3_ppm?: number | null; co2_ppm?: number | null; fuente?: string; sensor_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; hora?: string | null; temperatura_interior?: number | null; temperatura_exterior?: number | null; humedad_interior?: number | null; nh3_ppm?: number | null; co2_ppm?: number | null; fuente?: string; sensor_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      equipos_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; nombre: string; tipo: string; estado: string; marca: string | null; modelo: string | null; numero_serie: string | null; fecha_instalacion: string | null; horas_operacion: number | null; ultima_revision: string | null; proximo_mantenimiento: string | null; ubicacion: string | null; sensor_id: string | null; observaciones: string | null; costo_compra: number | null; fecha_compra: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; nombre: string; tipo: string; estado?: string; marca?: string | null; modelo?: string | null; numero_serie?: string | null; fecha_instalacion?: string | null; horas_operacion?: number | null; ultima_revision?: string | null; proximo_mantenimiento?: string | null; ubicacion?: string | null; sensor_id?: string | null; observaciones?: string | null; costo_compra?: number | null; fecha_compra?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; nombre?: string; tipo?: string; estado?: string; marca?: string | null; modelo?: string | null; numero_serie?: string | null; fecha_instalacion?: string | null; horas_operacion?: number | null; ultima_revision?: string | null; proximo_mantenimiento?: string | null; ubicacion?: string | null; sensor_id?: string | null; observaciones?: string | null; costo_compra?: number | null; fecha_compra?: string | null; created_at?: string }
        Relationships: []
      }
      desinfecciones_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; producto: string; previene: string | null; dosis: string | null; responsable: string | null; costo: number | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; producto: string; previene?: string | null; dosis?: string | null; responsable?: string | null; costo?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; producto?: string; previene?: string | null; dosis?: string | null; responsable?: string | null; costo?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      equipos_cerdos_logs: {
        Row: { id: string; equipo_id: string; finca_id: string; fecha: string; estado_registrado: string; horas_dia: number | null; lectura_sensor: Record<string, unknown> | null; alerta: boolean | null; descripcion_alerta: string | null; fuente: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; equipo_id: string; finca_id: string; fecha?: string; estado_registrado: string; horas_dia?: number | null; lectura_sensor?: Record<string, unknown> | null; alerta?: boolean | null; descripcion_alerta?: string | null; fuente?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; equipo_id?: string; finca_id?: string; fecha?: string; estado_registrado?: string; horas_dia?: number | null; lectura_sensor?: Record<string, unknown> | null; alerta?: boolean | null; descripcion_alerta?: string | null; fuente?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      // ── Pollo de Engorde ─────────────────────────────────────────────
      lotes_pollo: {
        Row: { id: string; finca_id: string; nombre: string; linea_genetica: string | null; fecha_ingreso: string; fecha_salida: string | null; pollos_iniciales: number; pollos_actuales: number; peso_promedio_inicial: number | null; origen_pollos: string | null; codigo_lote: string | null; proveedor: string | null; hora_llegada: string | null; costo_pollito: number | null; sexo: string | null; galpone: string | null; estado: string; observaciones: string | null; area_galpon_m2: number | null; peso_objetivo_kg: number | null; dias_ciclo: number | null; precio_kg_objetivo: number | null; alimento_activo_id: string | null; consumo_activo_kg: number | null; consumo_estimado_kg_dia: number | null; frecuencia_pesaje_dias: number | null; proximo_pesaje: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; finca_id: string; nombre: string; linea_genetica?: string | null; fecha_ingreso?: string; fecha_salida?: string | null; pollos_iniciales?: number; pollos_actuales?: number; peso_promedio_inicial?: number | null; origen_pollos?: string | null; codigo_lote?: string | null; proveedor?: string | null; hora_llegada?: string | null; costo_pollito?: number | null; sexo?: string | null; galpone?: string | null; estado?: string; observaciones?: string | null; area_galpon_m2?: number | null; peso_objetivo_kg?: number | null; dias_ciclo?: number | null; precio_kg_objetivo?: number | null; alimento_activo_id?: string | null; consumo_activo_kg?: number | null; consumo_estimado_kg_dia?: number | null; frecuencia_pesaje_dias?: number | null; proximo_pesaje?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string; nombre?: string; linea_genetica?: string | null; fecha_ingreso?: string; fecha_salida?: string | null; pollos_iniciales?: number; pollos_actuales?: number; peso_promedio_inicial?: number | null; origen_pollos?: string | null; codigo_lote?: string | null; proveedor?: string | null; hora_llegada?: string | null; costo_pollito?: number | null; sexo?: string | null; galpone?: string | null; estado?: string; observaciones?: string | null; area_galpon_m2?: number | null; peso_objetivo_kg?: number | null; dias_ciclo?: number | null; precio_kg_objetivo?: number | null; alimento_activo_id?: string | null; consumo_activo_kg?: number | null; consumo_estimado_kg_dia?: number | null; frecuencia_pesaje_dias?: number | null; proximo_pesaje?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      produccion_diaria_pollo: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; alimento_kg: number; agua_litros: number | null; muertes: number; causa_muerte: string | null; observaciones: string | null; tipo_alimento_id: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; alimento_kg?: number; agua_litros?: number | null; muertes?: number; causa_muerte?: string | null; observaciones?: string | null; tipo_alimento_id?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; alimento_kg?: number; agua_litros?: number | null; muertes?: number; causa_muerte?: string | null; observaciones?: string | null; tipo_alimento_id?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      ventas_aves_lote: {
        Row: { id: string; finca_id: string; lote_id: string | null; fecha: string; tipo: 'descarte' | 'pollas' | 'gallinaza' | 'otro'; descripcion: string | null; cantidad: number; unidad: string; precio_unitario: number; total: number; cliente: string | null; observaciones: string | null; registrado_por: string | null; created_at: string; peso_promedio_g: number | null; checklist: Json | null }
        Insert: { id?: string; finca_id: string; lote_id?: string | null; fecha?: string; tipo: 'descarte' | 'pollas' | 'gallinaza' | 'otro'; descripcion?: string | null; cantidad: number; unidad?: string; precio_unitario: number; cliente?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; peso_promedio_g?: number | null; checklist?: Json | null }
        Update: { id?: string; finca_id?: string; lote_id?: string | null; fecha?: string; tipo?: 'descarte' | 'pollas' | 'gallinaza' | 'otro'; descripcion?: string | null; cantidad?: number; unidad?: string; precio_unitario?: number; cliente?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; peso_promedio_g?: number | null; checklist?: Json | null }
        Relationships: []
      }
      naves_cerdos: {
        Row: { id: string; finca_id: string; lote_id: string; nombre: string; orden: number; created_at: string }
        Insert: { id?: string; finca_id: string; lote_id: string; nombre: string; orden?: number; created_at?: string }
        Update: { id?: string; finca_id?: string; lote_id?: string; nombre?: string; orden?: number; created_at?: string }
        Relationships: []
      }
      pesos_lote_aves: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; aves_pesadas: number; peso_promedio_g: number; peso_minimo_g: number | null; peso_maximo_g: number | null; uniformidad_pct: number | null; observaciones: string | null; registrado_por: string | null; created_at: string; pesos_g: number[] | null }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; aves_pesadas: number; peso_promedio_g: number; peso_minimo_g?: number | null; peso_maximo_g?: number | null; uniformidad_pct?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; pesos_g?: number[] | null }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; aves_pesadas?: number; peso_promedio_g?: number; peso_minimo_g?: number | null; peso_maximo_g?: number | null; uniformidad_pct?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; pesos_g?: number[] | null }
        Relationships: []
      }
      pesos_lote_pollo: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; peso_promedio: number; peso_minimo: number | null; peso_maximo: number | null; numero_pesados: number | null; dia_vida: number | null; metodo: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; peso_promedio: number; peso_minimo?: number | null; peso_maximo?: number | null; numero_pesados?: number | null; dia_vida?: number | null; metodo?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; peso_promedio?: number; peso_minimo?: number | null; peso_maximo?: number | null; numero_pesados?: number | null; dia_vida?: number | null; metodo?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      parametros_ambientales_pollo: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; hora: string | null; temperatura_interior: number | null; temperatura_exterior: number | null; humedad_interior: number | null; nh3_ppm: number | null; co2_ppm: number | null; fuente: string; sensor_id: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; hora?: string | null; temperatura_interior?: number | null; temperatura_exterior?: number | null; humedad_interior?: number | null; nh3_ppm?: number | null; co2_ppm?: number | null; fuente?: string; sensor_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; hora?: string | null; temperatura_interior?: number | null; temperatura_exterior?: number | null; humedad_interior?: number | null; nh3_ppm?: number | null; co2_ppm?: number | null; fuente?: string; sensor_id?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      vacunaciones_pollo: {
        Row: { id: string; lote_id: string; finca_id: string; fecha_aplicacion: string; vacuna: string; lote_vacuna: string | null; via_administracion: string | null; dosis: string | null; laboratorio: string | null; numero_aves: number | null; costo: number | null; proxima_dosis: string | null; veterinario: string | null; observaciones: string | null; registrado_por: string | null; created_at: string; plan_id: string | null }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha_aplicacion?: string; vacuna: string; lote_vacuna?: string | null; via_administracion?: string | null; dosis?: string | null; laboratorio?: string | null; numero_aves?: number | null; costo?: number | null; proxima_dosis?: string | null; veterinario?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; plan_id?: string | null }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha_aplicacion?: string; vacuna?: string; lote_vacuna?: string | null; via_administracion?: string | null; dosis?: string | null; laboratorio?: string | null; numero_aves?: number | null; costo?: number | null; proxima_dosis?: string | null; veterinario?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; plan_id?: string | null }
        Relationships: []
      }
      medicaciones_pollo: {
        Row: { id: string; lote_id: string; finca_id: string; fecha_inicio: string; fecha_fin: string | null; medicamento: string; principio_activo: string | null; via_administracion: string | null; dosis: string | null; periodo_retiro_dias: number | null; motivo: string | null; costo: number | null; veterinario: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha_inicio?: string; fecha_fin?: string | null; medicamento: string; principio_activo?: string | null; via_administracion?: string | null; dosis?: string | null; periodo_retiro_dias?: number | null; motivo?: string | null; costo?: number | null; veterinario?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha_inicio?: string; fecha_fin?: string | null; medicamento?: string; principio_activo?: string | null; via_administracion?: string | null; dosis?: string | null; periodo_retiro_dias?: number | null; motivo?: string | null; costo?: number | null; veterinario?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      eventos_clinicos_pollo: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; tipo_evento: string; descripcion: string; aves_afectadas: number | null; aves_muertas: number | null; accion_tomada: string | null; veterinario: string | null; resuelto: boolean; observaciones: string | null; requiere_medicamento: boolean; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; tipo_evento: string; descripcion: string; aves_afectadas?: number | null; aves_muertas?: number | null; accion_tomada?: string | null; veterinario?: string | null; resuelto?: boolean; observaciones?: string | null; requiere_medicamento?: boolean; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; tipo_evento?: string; descripcion?: string; aves_afectadas?: number | null; aves_muertas?: number | null; accion_tomada?: string | null; veterinario?: string | null; resuelto?: boolean; observaciones?: string | null; requiere_medicamento?: boolean; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      costos_lote_pollo: {
        Row: { id: string; lote_id: string | null; finca_id: string; fecha: string; categoria: string; descripcion: string; monto: number; proveedor: string | null; observaciones: string | null; equipo_id: string | null; medicacion_id: string | null; vacunacion_id: string | null; desinfeccion_id: string | null; tipo_alimento_id: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id?: string | null; finca_id: string; fecha?: string; categoria: string; descripcion: string; monto: number; proveedor?: string | null; observaciones?: string | null; equipo_id?: string | null; medicacion_id?: string | null; vacunacion_id?: string | null; desinfeccion_id?: string | null; tipo_alimento_id?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string | null; finca_id?: string; fecha?: string; categoria?: string; descripcion?: string; monto?: number; proveedor?: string | null; observaciones?: string | null; equipo_id?: string | null; medicacion_id?: string | null; vacunacion_id?: string | null; desinfeccion_id?: string | null; tipo_alimento_id?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      desinfecciones_pollo: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; producto: string; previene: string | null; dosis: string | null; responsable: string | null; costo: number | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; producto: string; previene?: string | null; dosis?: string | null; responsable?: string | null; costo?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; producto?: string; previene?: string | null; dosis?: string | null; responsable?: string | null; costo?: number | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      equipos_pollo: {
        Row: { id: string; lote_id: string; finca_id: string; nombre: string; tipo: string; estado: string; marca: string | null; modelo: string | null; numero_serie: string | null; fecha_instalacion: string | null; horas_operacion: number | null; ultima_revision: string | null; proximo_mantenimiento: string | null; ubicacion: string | null; sensor_id: string | null; observaciones: string | null; costo_compra: number | null; fecha_compra: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; nombre: string; tipo: string; estado?: string; marca?: string | null; modelo?: string | null; numero_serie?: string | null; fecha_instalacion?: string | null; horas_operacion?: number | null; ultima_revision?: string | null; proximo_mantenimiento?: string | null; ubicacion?: string | null; sensor_id?: string | null; observaciones?: string | null; costo_compra?: number | null; fecha_compra?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; nombre?: string; tipo?: string; estado?: string; marca?: string | null; modelo?: string | null; numero_serie?: string | null; fecha_instalacion?: string | null; horas_operacion?: number | null; ultima_revision?: string | null; proximo_mantenimiento?: string | null; ubicacion?: string | null; sensor_id?: string | null; observaciones?: string | null; costo_compra?: number | null; fecha_compra?: string | null; created_at?: string }
        Relationships: []
      }
      equipos_pollo_logs: {
        Row: { id: string; equipo_id: string; finca_id: string; fecha: string; estado_registrado: string; horas_dia: number | null; lectura_sensor: Record<string, unknown> | null; alerta: boolean | null; descripcion_alerta: string | null; fuente: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; equipo_id: string; finca_id: string; fecha?: string; estado_registrado: string; horas_dia?: number | null; lectura_sensor?: Record<string, unknown> | null; alerta?: boolean | null; descripcion_alerta?: string | null; fuente?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; equipo_id?: string; finca_id?: string; fecha?: string; estado_registrado?: string; horas_dia?: number | null; lectura_sensor?: Record<string, unknown> | null; alerta?: boolean | null; descripcion_alerta?: string | null; fuente?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      // ── Cerdos: finanzas, ventas, sanidad clínica y alimento ──────────
      eventos_clinicos_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; tipo_evento: string; descripcion: string; animales_afectados: number | null; animales_muertos: number | null; accion_tomada: string | null; veterinario: string | null; resuelto: boolean; requiere_medicamento: boolean; observaciones: string | null; registrado_por: string | null; created_at: string; reproductora_id: string | null; lechon_id: string | null; signos: string | null; areas_afectadas: string | null; necropsia: string | null; desenlace: string | null; fecha_desenlace: string | null }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; tipo_evento: string; descripcion: string; animales_afectados?: number | null; animales_muertos?: number | null; accion_tomada?: string | null; veterinario?: string | null; resuelto?: boolean; requiere_medicamento?: boolean; observaciones?: string | null; registrado_por?: string | null; created_at?: string; reproductora_id?: string | null; lechon_id?: string | null; signos?: string | null; areas_afectadas?: string | null; necropsia?: string | null; desenlace?: string | null; fecha_desenlace?: string | null }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; tipo_evento?: string; descripcion?: string; animales_afectados?: number | null; animales_muertos?: number | null; accion_tomada?: string | null; veterinario?: string | null; resuelto?: boolean; requiere_medicamento?: boolean; observaciones?: string | null; registrado_por?: string | null; created_at?: string; reproductora_id?: string | null; lechon_id?: string | null; signos?: string | null; areas_afectadas?: string | null; necropsia?: string | null; desenlace?: string | null; fecha_desenlace?: string | null }
        Relationships: []
      }
      medicaciones_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha_inicio: string; fecha_fin: string | null; medicamento: string; principio_activo: string | null; via_administracion: string | null; dosis: string | null; periodo_retiro_dias: number | null; numero_animales: number | null; motivo: string | null; costo: number | null; veterinario: string | null; proveedor: string | null; observaciones: string | null; evento_clinico_id: string | null; registrado_por: string | null; created_at: string; reproductora_id: string | null; lechon_id: string | null }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha_inicio?: string; fecha_fin?: string | null; medicamento: string; principio_activo?: string | null; via_administracion?: string | null; dosis?: string | null; periodo_retiro_dias?: number | null; numero_animales?: number | null; motivo?: string | null; costo?: number | null; veterinario?: string | null; proveedor?: string | null; observaciones?: string | null; evento_clinico_id?: string | null; registrado_por?: string | null; created_at?: string; reproductora_id?: string | null; lechon_id?: string | null }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha_inicio?: string; fecha_fin?: string | null; medicamento?: string; principio_activo?: string | null; via_administracion?: string | null; dosis?: string | null; periodo_retiro_dias?: number | null; numero_animales?: number | null; motivo?: string | null; costo?: number | null; veterinario?: string | null; proveedor?: string | null; observaciones?: string | null; evento_clinico_id?: string | null; registrado_por?: string | null; created_at?: string; reproductora_id?: string | null; lechon_id?: string | null }
        Relationships: []
      }
      recordatorios_medicacion_cerdos: {
        Row: { id: string; medicacion_id: string; lote_id: string; finca_id: string; fecha: string; hora: string | null; completado: boolean; canal: string; created_at: string }
        Insert: { id?: string; medicacion_id: string; lote_id: string; finca_id: string; fecha: string; hora?: string | null; completado?: boolean; canal?: string; created_at?: string }
        Update: { id?: string; medicacion_id?: string; lote_id?: string; finca_id?: string; fecha?: string; hora?: string | null; completado?: boolean; canal?: string; created_at?: string }
        Relationships: []
      }
      costos_lote_cerdos: {
        Row: { id: string; lote_id: string | null; finca_id: string; fecha: string; categoria: string; descripcion: string; monto: number; proveedor: string | null; observaciones: string | null; equipo_id: string | null; medicacion_id: string | null; vacunacion_id: string | null; desinfeccion_id: string | null; tipo_alimento_id: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id?: string | null; finca_id: string; fecha?: string; categoria: string; descripcion: string; monto: number; proveedor?: string | null; observaciones?: string | null; equipo_id?: string | null; medicacion_id?: string | null; vacunacion_id?: string | null; desinfeccion_id?: string | null; tipo_alimento_id?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string | null; finca_id?: string; fecha?: string; categoria?: string; descripcion?: string; monto?: number; proveedor?: string | null; observaciones?: string | null; equipo_id?: string | null; medicacion_id?: string | null; vacunacion_id?: string | null; desinfeccion_id?: string | null; tipo_alimento_id?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      costos_predefinidos_cerdos: {
        Row: { id: string; finca_id: string; categoria: string; monto_referencia: number; created_at: string }
        Insert: { id?: string; finca_id: string; categoria: string; monto_referencia?: number; created_at?: string }
        Update: { id?: string; finca_id?: string; categoria?: string; monto_referencia?: number; created_at?: string }
        Relationships: []
      }
      ventas_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; cantidad: number; peso_promedio_kg: number | null; modo_precio: string; precio_kg: number | null; precio_animal: number | null; tipo_venta: string; rendimiento_canal_pct: number | null; cliente: string | null; destino: string | null; observaciones: string | null; registrado_por: string | null; created_at: string; peso_total_kg: number | null; valor_total: number | null; costo_transporte: number | null; forma_pago: string | null; fecha_vencimiento: string | null; pagado: number }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; cantidad?: number; peso_promedio_kg?: number | null; modo_precio?: string; precio_kg?: number | null; precio_animal?: number | null; tipo_venta?: string; rendimiento_canal_pct?: number | null; cliente?: string | null; destino?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; peso_total_kg?: number | null; valor_total?: number | null; costo_transporte?: number | null; forma_pago?: string | null; fecha_vencimiento?: string | null; pagado?: number }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; cantidad?: number; peso_promedio_kg?: number | null; modo_precio?: string; precio_kg?: number | null; precio_animal?: number | null; tipo_venta?: string; rendimiento_canal_pct?: number | null; cliente?: string | null; destino?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string; peso_total_kg?: number | null; valor_total?: number | null; costo_transporte?: number | null; forma_pago?: string | null; fecha_vencimiento?: string | null; pagado?: number }
        Relationships: []
      }
      tipos_alimento_cerdos: {
        Row: { id: string; finca_id: string; nombre: string; marca: string | null; tipo_alimento_categoria: string | null; proteina_bruta_pct: number | null; grasa_pct: number | null; calcio_pct: number | null; fosforo_pct: number | null; lisina_pct: number | null; energia_kcal_kg: number | null; precio_bulto: number | null; peso_bulto_kg: number; cantidad_entrada: number | null; fecha_entrada: string | null; activo: boolean; created_at: string }
        Insert: { id?: string; finca_id: string; nombre: string; marca?: string | null; tipo_alimento_categoria?: string | null; proteina_bruta_pct?: number | null; grasa_pct?: number | null; calcio_pct?: number | null; fosforo_pct?: number | null; lisina_pct?: number | null; energia_kcal_kg?: number | null; precio_bulto?: number | null; peso_bulto_kg?: number; cantidad_entrada?: number | null; fecha_entrada?: string | null; activo?: boolean; created_at?: string }
        Update: { id?: string; finca_id?: string; nombre?: string; marca?: string | null; tipo_alimento_categoria?: string | null; proteina_bruta_pct?: number | null; grasa_pct?: number | null; calcio_pct?: number | null; fosforo_pct?: number | null; lisina_pct?: number | null; energia_kcal_kg?: number | null; precio_bulto?: number | null; peso_bulto_kg?: number; cantidad_entrada?: number | null; fecha_entrada?: string | null; activo?: boolean; created_at?: string }
        Relationships: []
      }
      requerimientos_nutricionales_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; etapa: string; consumo_kg_dia: number; proteina_pct: number; lisina_pct: number; calcio_pct: number; fosforo_pct: number; energia_kcal_kg: number; vigente_desde: string; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; etapa?: string; consumo_kg_dia?: number; proteina_pct?: number; lisina_pct?: number; calcio_pct?: number; fosforo_pct?: number; energia_kcal_kg?: number; vigente_desde?: string; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; etapa?: string; consumo_kg_dia?: number; proteina_pct?: number; lisina_pct?: number; calcio_pct?: number; fosforo_pct?: number; energia_kcal_kg?: number; vigente_desde?: string; created_at?: string }
        Relationships: []
      }
      horarios_alimentacion_cerdos: {
        Row: { id: string; lote_id: string; finca_id: string; hora: string; descripcion: string | null; cantidad_kg: number | null; activo: boolean; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; hora: string; descripcion?: string | null; cantidad_kg?: number | null; activo?: boolean; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; hora?: string; descripcion?: string | null; cantidad_kg?: number | null; activo?: boolean; created_at?: string }
        Relationships: []
      }
      horarios_alimentacion_cerdos_completados: {
        Row: { id: string; horario_id: string; lote_id: string; finca_id: string; fecha: string; created_at: string }
        Insert: { id?: string; horario_id: string; lote_id: string; finca_id: string; fecha?: string; created_at?: string }
        Update: { id?: string; horario_id?: string; lote_id?: string; finca_id?: string; fecha?: string; created_at?: string }
        Relationships: []
      }
      // ── Pollo de engorde: ventas, alimento y recordatorios ────────────
      ventas_pollo: {
        Row: { id: string; lote_id: string; finca_id: string; fecha: string; cantidad: number; peso_promedio_kg: number | null; modo_precio: string; precio_kg: number | null; precio_animal: number | null; tipo_venta: string; rendimiento_canal_pct: number | null; cliente: string | null; destino: string | null; observaciones: string | null; registrado_por: string | null; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fecha?: string; cantidad?: number; peso_promedio_kg?: number | null; modo_precio?: string; precio_kg?: number | null; precio_animal?: number | null; tipo_venta?: string; rendimiento_canal_pct?: number | null; cliente?: string | null; destino?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fecha?: string; cantidad?: number; peso_promedio_kg?: number | null; modo_precio?: string; precio_kg?: number | null; precio_animal?: number | null; tipo_venta?: string; rendimiento_canal_pct?: number | null; cliente?: string | null; destino?: string | null; observaciones?: string | null; registrado_por?: string | null; created_at?: string }
        Relationships: []
      }
      recordatorios_medicacion_pollo: {
        Row: { id: string; medicacion_id: string; lote_id: string; finca_id: string; fecha: string; hora: string | null; completado: boolean; canal: string; created_at: string }
        Insert: { id?: string; medicacion_id: string; lote_id: string; finca_id: string; fecha: string; hora?: string | null; completado?: boolean; canal?: string; created_at?: string }
        Update: { id?: string; medicacion_id?: string; lote_id?: string; finca_id?: string; fecha?: string; hora?: string | null; completado?: boolean; canal?: string; created_at?: string }
        Relationships: []
      }
      costos_predefinidos_pollo: {
        Row: { id: string; finca_id: string; categoria: string; monto_referencia: number; created_at: string }
        Insert: { id?: string; finca_id: string; categoria: string; monto_referencia?: number; created_at?: string }
        Update: { id?: string; finca_id?: string; categoria?: string; monto_referencia?: number; created_at?: string }
        Relationships: []
      }
      tipos_alimento_pollo: {
        Row: { id: string; finca_id: string; nombre: string; marca: string | null; tipo_alimento_categoria: string | null; proteina_bruta_pct: number | null; grasa_pct: number | null; calcio_pct: number | null; fosforo_pct: number | null; lisina_pct: number | null; energia_kcal_kg: number | null; precio_bulto: number | null; peso_bulto_kg: number; cantidad_entrada: number | null; fecha_entrada: string | null; activo: boolean; created_at: string }
        Insert: { id?: string; finca_id: string; nombre: string; marca?: string | null; tipo_alimento_categoria?: string | null; proteina_bruta_pct?: number | null; grasa_pct?: number | null; calcio_pct?: number | null; fosforo_pct?: number | null; lisina_pct?: number | null; energia_kcal_kg?: number | null; precio_bulto?: number | null; peso_bulto_kg?: number; cantidad_entrada?: number | null; fecha_entrada?: string | null; activo?: boolean; created_at?: string }
        Update: { id?: string; finca_id?: string; nombre?: string; marca?: string | null; tipo_alimento_categoria?: string | null; proteina_bruta_pct?: number | null; grasa_pct?: number | null; calcio_pct?: number | null; fosforo_pct?: number | null; lisina_pct?: number | null; energia_kcal_kg?: number | null; precio_bulto?: number | null; peso_bulto_kg?: number; cantidad_entrada?: number | null; fecha_entrada?: string | null; activo?: boolean; created_at?: string }
        Relationships: []
      }
      requerimientos_nutricionales_pollo: {
        Row: { id: string; lote_id: string; finca_id: string; fase: string; dia_desde: number; dia_hasta: number | null; consumo_g_dia: number; proteina_pct: number; lisina_pct: number; calcio_pct: number; fosforo_pct: number; energia_kcal_kg: number; vigente_desde: string; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; fase?: string; dia_desde?: number; dia_hasta?: number | null; consumo_g_dia?: number; proteina_pct?: number; lisina_pct?: number; calcio_pct?: number; fosforo_pct?: number; energia_kcal_kg?: number; vigente_desde?: string; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; fase?: string; dia_desde?: number; dia_hasta?: number | null; consumo_g_dia?: number; proteina_pct?: number; lisina_pct?: number; calcio_pct?: number; fosforo_pct?: number; energia_kcal_kg?: number; vigente_desde?: string; created_at?: string }
        Relationships: []
      }
      horarios_alimentacion_pollo: {
        Row: { id: string; lote_id: string; finca_id: string; hora: string; descripcion: string | null; cantidad_kg: number | null; activo: boolean; created_at: string }
        Insert: { id?: string; lote_id: string; finca_id: string; hora: string; descripcion?: string | null; cantidad_kg?: number | null; activo?: boolean; created_at?: string }
        Update: { id?: string; lote_id?: string; finca_id?: string; hora?: string; descripcion?: string | null; cantidad_kg?: number | null; activo?: boolean; created_at?: string }
        Relationships: []
      }
      horarios_alimentacion_pollo_completados: {
        Row: { id: string; horario_id: string; lote_id: string; finca_id: string; fecha: string; created_at: string }
        Insert: { id?: string; horario_id: string; lote_id: string; finca_id: string; fecha?: string; created_at?: string }
        Update: { id?: string; horario_id?: string; lote_id?: string; finca_id?: string; fecha?: string; created_at?: string }
        Relationships: []
      }
      // ── Referencias por línea genética (guías oficiales y copias de la finca) ──
      plantillas_lote_aves: {
        Row: { id: string; finca_id: string; nombre: string; linea_genetica: string | null; referencia_id: string | null; proposito: 'ciclo_completo' | 'venta_postura' | 'venta_levante'; estado_llegada: 'preparacion' | 'activo'; edad_llegada_semanas: number | null; semana_salida: number | null; semanas_ciclo_postura: number | null; meta_postura_pct: number | null; created_at: string }
        Insert: { id?: string; finca_id: string; nombre: string; linea_genetica?: string | null; referencia_id?: string | null; proposito?: 'ciclo_completo' | 'venta_postura' | 'venta_levante'; estado_llegada?: 'preparacion' | 'activo'; edad_llegada_semanas?: number | null; semana_salida?: number | null; semanas_ciclo_postura?: number | null; meta_postura_pct?: number | null; created_at?: string }
        Update: { id?: string; finca_id?: string; nombre?: string; linea_genetica?: string | null; referencia_id?: string | null; proposito?: 'ciclo_completo' | 'venta_postura' | 'venta_levante'; estado_llegada?: 'preparacion' | 'activo'; edad_llegada_semanas?: number | null; semana_salida?: number | null; semanas_ciclo_postura?: number | null; meta_postura_pct?: number | null; created_at?: string }
        Relationships: []
      }
      fases_alimento: {
        Row: { id: string; linea_id: string; orden: number; nombre: string; categoria: string; desde_semana: number | null; hasta_semana: number | null; peso_cambio_g: number | null; postura_min: number | null; bajo_pico: number | null; notas: string | null; consumo_g: number | null }
        Insert: { id?: string; linea_id: string; orden: number; nombre: string; categoria: string; desde_semana?: number | null; hasta_semana?: number | null; peso_cambio_g?: number | null; postura_min?: number | null; bajo_pico?: number | null; notas?: string | null; consumo_g?: number | null }
        Update: { id?: string; linea_id?: string; orden?: number; nombre?: string; categoria?: string; desde_semana?: number | null; hasta_semana?: number | null; peso_cambio_g?: number | null; postura_min?: number | null; bajo_pico?: number | null; notas?: string | null; consumo_g?: number | null }
        Relationships: []
      }
      veterinarios: {
        Row: { id: string; finca_id: string; nombre: string; telefono: string | null; correo: string | null; tarjeta_profesional: string | null; especialidad: string | null; notas: string | null; activo: boolean; created_at: string; frecuencia_cantidad: number | null; frecuencia_unidad: string | null }
        Insert: { id?: string; finca_id: string; nombre: string; telefono?: string | null; correo?: string | null; tarjeta_profesional?: string | null; especialidad?: string | null; notas?: string | null; activo?: boolean; created_at?: string; frecuencia_cantidad?: number | null; frecuencia_unidad?: string | null }
        Update: { id?: string; finca_id?: string; nombre?: string; telefono?: string | null; correo?: string | null; tarjeta_profesional?: string | null; especialidad?: string | null; notas?: string | null; activo?: boolean; created_at?: string; frecuencia_cantidad?: number | null; frecuencia_unidad?: string | null }
        Relationships: []
      }
      clientes_huevos: {
        Row: { id: string; finca_id: string; nombre: string; telefono: string | null; precio_c: number | null; precio_b: number | null; precio_a: number | null; precio_aa: number | null; precio_aaa: number | null; precio_jumbo: number | null; contrato: boolean; contrato_desde: string | null; contrato_hasta: string | null; huevos_semana: number | null; notas: string | null; activo: boolean; created_at: string }
        Insert: { id?: string; finca_id: string; nombre: string; telefono?: string | null; precio_c?: number | null; precio_b?: number | null; precio_a?: number | null; precio_aa?: number | null; precio_aaa?: number | null; precio_jumbo?: number | null; contrato?: boolean; contrato_desde?: string | null; contrato_hasta?: string | null; huevos_semana?: number | null; notas?: string | null; activo?: boolean; created_at?: string }
        Update: { id?: string; finca_id?: string; nombre?: string; telefono?: string | null; precio_c?: number | null; precio_b?: number | null; precio_a?: number | null; precio_aa?: number | null; precio_aaa?: number | null; precio_jumbo?: number | null; contrato?: boolean; contrato_desde?: string | null; contrato_hasta?: string | null; huevos_semana?: number | null; notas?: string | null; activo?: boolean; created_at?: string }
        Relationships: []
      }
      lineas_referencia: {
        Row: { id: string; finca_id: string | null; codigo: string; nombre: string; especie: string; fuente: string | null; url: string | null; notas: string | null; basada_en: string | null; created_at: string }
        Insert: { id?: string; finca_id?: string | null; codigo: string; nombre: string; especie?: string; fuente?: string | null; url?: string | null; notas?: string | null; basada_en?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string | null; codigo?: string; nombre?: string; especie?: string; fuente?: string | null; url?: string | null; notas?: string | null; basada_en?: string | null; created_at?: string }
        Relationships: []
      }
      referencia_semanal: {
        Row: { linea_id: string; semana: number; postura_min: number | null; postura_max: number | null; mortalidad_acum_pct: number | null; peso_ave_min_g: number | null; peso_ave_max_g: number | null; consumo_min_g: number | null; consumo_max_g: number | null; peso_huevo_min_g: number | null; peso_huevo_max_g: number | null }
        Insert: { linea_id: string; semana: number; postura_min?: number | null; postura_max?: number | null; mortalidad_acum_pct?: number | null; peso_ave_min_g?: number | null; peso_ave_max_g?: number | null; consumo_min_g?: number | null; consumo_max_g?: number | null; peso_huevo_min_g?: number | null; peso_huevo_max_g?: number | null }
        Update: { linea_id?: string; semana?: number; postura_min?: number | null; postura_max?: number | null; mortalidad_acum_pct?: number | null; peso_ave_min_g?: number | null; peso_ave_max_g?: number | null; consumo_min_g?: number | null; consumo_max_g?: number | null; peso_huevo_min_g?: number | null; peso_huevo_max_g?: number | null }
        Relationships: []
      }
      // ── Datos de referencia por especie (plantillas del sistema) ──────
      curvas_referencia: {
        Row: { id: string; finca_id: string | null; especie: string; linea_genetica: string; dia: number; semana: number | null; peso_g: number | null; consumo_acum_g: number | null; conversion: number | null; postura_pct: number | null; created_at: string }
        Insert: { id?: string; finca_id?: string | null; especie: string; linea_genetica: string; dia: number; semana?: number | null; peso_g?: number | null; consumo_acum_g?: number | null; conversion?: number | null; postura_pct?: number | null; created_at?: string }
        Update: { id?: string; finca_id?: string | null; especie?: string; linea_genetica?: string; dia?: number; semana?: number | null; peso_g?: number | null; consumo_acum_g?: number | null; conversion?: number | null; postura_pct?: number | null; created_at?: string }
        Relationships: []
      }
      planes_sanitarios: {
        Row: { id: string; finca_id: string | null; especie: string; nombre: string; descripcion: string | null; created_at: string }
        Insert: { id?: string; finca_id?: string | null; especie: string; nombre: string; descripcion?: string | null; created_at?: string }
        Update: { id?: string; finca_id?: string | null; especie?: string; nombre?: string; descripcion?: string | null; created_at?: string }
        Relationships: []
      }
      planes_sanitarios_items: {
        Row: { id: string; plan_id: string; edad_dias: number; tipo: string; producto: string; previene: string | null; via_administracion: string | null; dosis: string | null; obligatoria: boolean; notas: string | null; created_at: string }
        Insert: { id?: string; plan_id: string; edad_dias: number; tipo?: string; producto: string; previene?: string | null; via_administracion?: string | null; dosis?: string | null; obligatoria?: boolean; notas?: string | null; created_at?: string }
        Update: { id?: string; plan_id?: string; edad_dias?: number; tipo?: string; producto?: string; previene?: string | null; via_administracion?: string | null; dosis?: string | null; obligatoria?: boolean; notas?: string | null; created_at?: string }
        Relationships: []
      }
      rangos_ambientales: {
        Row: { id: string; finca_id: string | null; especie: string; etapa: string; semana: number | null; temp_min: number | null; temp_max: number | null; humedad_min: number | null; humedad_max: number | null; nh3_max_ppm: number | null; co2_max_ppm: number | null; densidad_max_animales_m2: number | null; area_min_m2_animal: number | null; created_at: string }
        Insert: { id?: string; finca_id?: string | null; especie: string; etapa: string; semana?: number | null; temp_min?: number | null; temp_max?: number | null; humedad_min?: number | null; humedad_max?: number | null; nh3_max_ppm?: number | null; co2_max_ppm?: number | null; densidad_max_animales_m2?: number | null; area_min_m2_animal?: number | null; created_at?: string }
        Update: { id?: string; finca_id?: string | null; especie?: string; etapa?: string; semana?: number | null; temp_min?: number | null; temp_max?: number | null; humedad_min?: number | null; humedad_max?: number | null; nh3_max_ppm?: number | null; co2_max_ppm?: number | null; densidad_max_animales_m2?: number | null; area_min_m2_animal?: number | null; created_at?: string }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
