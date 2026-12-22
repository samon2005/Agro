# Contexto del software · En Granja

Qué hace la app: pantallas, campos, roles y fórmulas. Describe la app con CB-01 a CB-36, CB-61 a CB-86, CB-88 a CB-119 y CB-121 a CB-139, CB-144, CB-153 y CB-154 a CB-169 publicados (incluido CB-120 nuevo), y los cambios del 19 de diciembre de 2026 (programa de alimentación, líneas de la finca, secciones por persona y Mi perfil), la nueva página de Alimento y las fases propias de la finca, el nuevo diseño de Galpones, Huevos y las pestañas de Alimento, y la comparación general de proveedores.

**Publicado el:** 22 de diciembre de 2026, segunda tanda (CB-162 a CB-169: una sola guía activa por línea, Banco con ojito, lápiz y papelera, guía desde un documento con IA, Registrar aves en 4 pasos, botones del galpón arriba, pestañas sueltas, Equipo en tarjetas con el perfil de cada persona y vacunas cumplidas en el Calendario); primera tanda (CB-157 a CB-161: guía editable antes de guardar, «+» de líneas, botones fuera de la tarjeta, Banco con la activa sombreada, Registrar aves solo con la guía activa y sección nueva **Bioseguridad**; y limpieza del diseño en todas las secciones: menos textos y botones repetidos, sin quitar funciones); 21 de diciembre de 2026 (CB-153: «+ Alimento» para el Zootecnista; CB-154: aviso «Falta el precio» del alimento; CB-155: programa de alimentación por pasos y solo con las guías activas; CB-156: guías registradas al registrar aves); 20 de diciembre de 2026 (CB-144: Guía Activa, Banco de Guías y Agregar Guía); 19 de diciembre de 2026 (nueva estética con el menú arriba, accesos «¿Qué necesitas hoy?», buscador y animaciones; CB-138 y CB-139); 18 de diciembre (CB-131 a CB-137 en la segunda tanda del día; CB-126 a CB-130 en la primera; el día antes: CB-120, CB-124 y CB-125)

**Cómo usar este archivo**
- Cada sección empieza con `##` y su número. Cuando cambie una pantalla, se manda la sección completa con el mismo nombre para reemplazarla.
- Si la app y este archivo no coinciden, gana la app.
- Los valores "por defecto" son los de una finca nueva. Cada finca los cambia en Parámetros; mira siempre los de la finca de prueba.

---

## 1. Reglas generales

- **No se registran fechas futuras.** Días pasados sí, pero nunca antes de la fecha de entrada del lote o grupo.
- **Un día por lote.** Si el día ya existe, se edita; no se crea otro.
- **La finca actual** se elige tocando su nombre, arriba a la derecha (22 dic; también en el menú de la cuenta, el círculo con las iniciales). Todo lo que se ve es de esa finca.
- **Cómo se ven las pantallas** (22 dic): todas las secciones tienen la franja verde con el título y, a la derecha, el botón de lo más usado. El botón principal siempre es verde (amarillo dentro de la franja) y el rojo es solo para borrar. Las explicaciones largas quedaron en una **(i)** al lado del título. Una pantalla vacía no repite el botón que ya está arriba. Los decimales van con coma.
- **Menú arriba** (19 dic; reemplaza el menú lateral de CB-65; todas las especies y perfiles): logo **Engranja**, las secciones de cada rol, el **nombre de la finca** (lleva al Resumen, CB-95), la campana y el círculo con las iniciales.
  - **Menú de la cuenta** (el círculo): **Cambiar de finca**, **Cómo usas la app** (solo Dueño), **Datos de la finca**, **Cargar datos viejos**, **Mi perfil** y **Cerrar sesión**.
  - **Celular:** las secciones se abren con el botón de las tres rayas.
  - **Buscador** (19 dic; solo computador): la lupa de arriba o **⌘K / Ctrl+K**. Se escribe lo que se quiere hacer («vendí», «alimento») y Enter lleva a la pantalla.
  - Ya no existe **Plegar menú**.
- **Varias especies:** si la finca tiene más de una (aves, cerdos, pollo), el menú las separa y el Resumen tiene una pestaña por especie.
- **Nombres según la especie:**
  - con una sola especie, la sección se llama por el lugar: "Galpones" (aves) o "Naves" (cerdos);
  - con varias, por la especie: "Aves ponedoras", "Cerdos", "Pollo de engorde".
- **Números (CB-17 y CB-72):** punto de miles y millones y coma decimal en lo que se ve y mientras se escribe una cantidad (1.250.000 · 38,5). Al escribir, la coma es el decimal; un punto seguido de 1 o 2 cifras también (6.5 = 6,5).
  - **Al borrar** (CB-72): el punto de miles nunca se vuelve decimal. 5.000 → borrar un cero → 500 → otro → 50. 12.500 → 1.250. En 1.250,5, borrar el 5 deja 1.250 (sin coma sola).
  - Escribir o pegar 6.5 sigue dando 6,5.
- **Barra del registro de la finca** (CB-71): mientras falte algún paso del registro (sección 4), sale arriba de todas las pantallas. Sección 4.
- **Lo que depende de la fecha de hoy** está en la sección 14. En una granja simulada atrasada, esos datos no cuadran con el día simulado y no son fallas.

---

## 2. Roles y permisos

Cada persona tiene un rol o una categoría propia en la finca. Solo el administrador lo cambia (Equipo).

- Si alguien pega la dirección de una pantalla que no le toca, sale "No tienes acceso" con el botón **Ir a mi inicio**. La campana solo le muestra avisos de sus pantallas (CB-12).

| Perfil de la guía | Rol en la app | Secciones que ve |
|---|---|---|
| Dueño | Dueño (propietario) | Todas; con "Solo ver resultados", solo Resumen, Reportes, Finanzas, Ventas y Equipo (CB-75) |
| Administrador | Administrador de finca | Todas |
| Zootecnista | Zootecnista | Resumen, Galpones/Naves, Huevos, Bioseguridad (aves), Alimento, Inventario, Calendario, Historial, Reportes, Mis tareas |
| Operario | Operario | Resumen, Galpones/Naves, Huevos, Bioseguridad (aves), Alimento, Inventario, Calendario, Historial, Mis tareas |
| Contador | Contabilidad y nómina | Resumen, Reportes, Ventas, Finanzas, Nómina |
| Asesor o veterinario | Asesor o profesor | Todo menos manejar el equipo (no invita ni cambia roles) |
| — | Recolector | Galpones (solo la pestaña Producción) y Mis tareas. Entra directo a su primera pantalla |
| — | Categoría propia de la finca (ej: Aseador) | Las pantallas que el Administrador marcó al crearla (CB-11) |

**Secciones por persona** (19 dic; Equipo → **Elegir secciones**, debajo del rol; lo hace el Dueño o el Administrador):
- Se prenden las secciones que va a ver: Resumen, Galpones y naves, Huevos, Alimento, Inventario, Calendario, Historial de cría, Reportes, Ventas, Finanzas, Nómina y Mis tareas. Lo marcado reemplaza lo del rol; **Volver a lo de su rol** lo quita.
- Marcar Ventas, Finanzas o Nómina le muestra plata (también lo aplica la base de datos); con secciones marcadas y ninguna de esas tres, no ve plata.
- Quien entró hace menos de 14 días y no las tiene elegidas sale como **Nueva: elige sus secciones**.
- **Bioseguridad** (CB-161) va con **Galpones y naves**: quien ve los galpones la ve, menos el Recolector.
- Cambiar el rol borra lo marcado. Al Dueño y al Administrador no se les quitan secciones.
- Lo marcado controla el menú y las pantallas; el rol sigue decidiendo qué se puede registrar o editar.

**Mi perfil** (19 dic; en el menú de todas las personas): nombre, rol, pago e inicio del trabajo; **Mi progreso** de los últimos 30 días (estrellas de 1 a 5: la mitad por tareas cumplidas y la mitad por hacerlas el día que tocaba; % de tareas cumplidas, puntualidad, turnos programados y barras de tareas por semana de las últimas 8 semanas); **Historial de mi nómina** (cada pago con su fecha, periodo, valor y si fue completo o abono; cada quien ve solo los suyos); sus turnos y sus tareas. Desde el 22 dic la nómina, las estrellas y los turnos solo salen a quien tiene pago o turnos anotados. En el menú reemplaza a "Mis tareas". **El Dueño y el Administrador** abren este mismo perfil de cada persona del equipo desde **Equipo → Personas**, tocando el nombre (CB-167); los demás solo ven el suyo.

**Permisos dentro de las pantallas**
- **Ver dinero** (costos, ventas, precios, utilidad, rentabilidad): Dueño, Administrador, Contador y Asesor. El Zootecnista y el Operario **no ven ni registran dinero** (CB-27): en vacunación, medicación, desinfección, equipos, entrada y tipo de alimento, registrar y cerrar lotes, lotes anteriores, configurar galpón, destete con venta e inventario no les sale ningún campo de costo o precio, y si el campo es obligatorio para los demás, a ellos no se les pide.
- **Manejar lotes** (registrar aves, cerrar lotes, cambiar la salida, ajustar metas, importar Excel, crear, editar o borrar tipos de alimento de aves, poner o cambiar el consumo de alimento, programar pesajes): Administrador, Zootecnista y Asesor.
- **Labores con los animales** (CB-30): cada persona inicia y finaliza las suyas. El Administrador y el Zootecnista corrigen las horas de todos.
- **Completar tareas** (CB-93): solo la persona designada marca su tarea como hecha (o la vuelve a pendiente). El Dueño y el Administrador las crean, editan, borran y ven su estado, pero no las completan por otros. La base de datos también lo bloquea.
- **Dueño y Administrador** (CB-75): tienen los mismos permisos en todas las pantallas, botones y reglas de la base de datos. Solo del Dueño: eliminar personas del equipo, cambiar quién es el Dueño y elegir **Cómo usas la app**. Eliminar la finca es de los dos (CB-94). En el menú, los dos ven "Tu rol: Dueño" o "Tu rol: Administrador de finca".
- **Cómo usas la app** (CB-75; solo el Dueño, en el menú, debajo del nombre de la finca): **Ver resultados y también registrar** (por defecto) o **Solo ver resultados**.
  - Con **Solo ver resultados** el menú muestra Resumen, Reportes, Finanzas, Ventas y Equipo. No salen los botones de registrar, editar ni borrar (ventas, encargos, precios, costos, clientes), ni el registro de la finca por pasos.
  - Equipo y la Zona de peligro siguen, porque son del Dueño. Resumen conserva el botón Datos de la finca.
  - Si abre otra sección con un enlace, sale "Estás en “Solo ver resultados”" y cómo cambiarlo.
  - Si la finca no tiene Administrador, al elegirla avisa que nadie más podrá registrar.
  - Es una vista, no quita permisos: vale solo para el Dueño, en esa finca, y vuelve a todo al cambiarla.
- **Eliminar personas del equipo:** solo el Dueño (CB-08).
- **Eliminar fincas** (CB-66 y CB-94): el Dueño y el **Administrador** de la finca, y la cuenta administradora de la plataforma, en las fincas a su cargo. Los demás perfiles no ven el botón. La base de datos tiene la misma regla.
- **Registro de la finca por pasos** (CB-62, CB-71 y CB-79, sección 4): lo ven el Dueño y el Administrador (el Dueño no, si eligió Solo ver resultados).
- **Configurar la finca** (datos de la finca, galpones, naves, precios del huevo, parámetros): solo el Dueño y el Administrador.
  - El Dueño y el Administrador guardan todo lo de esta lista. El Administrador no puede cambiar quién es el Dueño.
  - Al sacar las aves de un galpón, la casilla **Usar estos días para los próximos lotes** (vacío sanitario) solo les sale al Dueño y al Administrador.
- **Parámetros de cerdos:** no los ve el Operario.
- **Alertas de cerdos:** el Administrador y el Asesor ven todas. El Operario y el Zootecnista ven las de su trabajo diario (las marcadas para el encargado).
- La base de datos también bloquea el dinero por rol: aunque alguien intente leerlo, no lo recibe.

---

## 3. Finca, galpones y naves

**Crear la finca:** nombre, ubicación (con el clima de la zona), área, especies y sus lugares iniciales (galpones o naves). En aves, opcional: **Precio de venta por huevo** de cada tamaño (C, B, A, AA, AAA, Jumbo), en $ por huevo (CB-09).

**Ubicación de la finca** (CB-68; todas las especies, en Crear la finca y en Datos de la finca): **Departamento** y luego **Municipio**, de listas del DANE (33 departamentos y 1.122 municipios). El municipio solo muestra los del departamento elegido; si se cambia el departamento, el municipio se borra. Los dos son obligatorios.
- Bogotá D.C. sale como departamento, con el municipio "Bogotá D.C.".
- Las coordenadas siguen siendo opcionales. Si se cambia el municipio y no se tocan las coordenadas, la app pone las del nuevo municipio para el clima.
- Las fincas viejas con el municipio escrito a mano muestran "Hoy dice “Bello”. Elige el departamento y el municipio de la lista." y lo piden al guardar Datos de la finca.

**Orden del registro en una finca de aves ponedoras** (CB-62, CB-63 y CB-67): información de la finca → alimento → lotes. El equipo de trabajo (las personas) se agrega en cualquier momento, y los equipos (las máquinas) también, pero no son parte de la guía. La guía sale en Resumen (sección 4).

**Eliminar finca** (CB-07, CB-66 y CB-94; todas las especies): en el menú de la cuenta → **Datos de la finca** → **Zona de peligro**, al final de la ventana (19 dic: el botón ya no está en el Resumen). Lo ven el Dueño y el Administrador de la finca, y la cuenta administradora de la plataforma, en las fincas que tiene a cargo. No se le avisa al Dueño cuando la elimina el Administrador. Muestra lo que se pierde (lotes, registros diarios, ventas y personas) y pide escribir el nombre de la finca; si no coincide, no elimina. Se borra para siempre, con todo lo de la finca, y desaparece para todos. Si la persona tiene más fincas, la app pasa a otra.

**Galpones y finca / Naves y finca** (botón en la sección de cada especie; solo el Administrador)
- **Aves:** galpones con su área en m².
- **Cerdos:** naves con su uso: gestación, parideras, precebo, levante, ceba, clínica, cuarentena o berraco.
  - Las naves de **gestación y parideras** tienen jaulas o parideras numeradas (cuántas).
  - Las naves de **engorde** tienen corrales (nombre y m²). El corral toma el uso de su nave.
  - No se borra una nave o corral que alguna vez tuvo animales.
  - Una nave con animales no puede pasar de cría a engorde ni al revés.
- **Sistema de la granja (cerdos):** ciclo completo, solo cría, cría y precebo, solo engorde, o levante y ceba. Define las etapas que maneja la granja:
  - la última etapa termina en venta ("listo para la venta" en vez de "listo para pasar a…");
  - en **solo cría**, el destete propone vender la camada.

---

## 4. Resumen

**Registra tu finca en orden** (CB-62, CB-67, CB-71 y CB-79; solo fincas con aves ponedoras; lo ven el Dueño y el Administrador, hasta completar los 4 pasos). En Resumen sale debajo de las cifras, como **«Registra tu finca paso a paso»**: barra de avance, los 4 pasos siempre a la vista unidos por una línea (en celular, uno debajo del otro) y el botón **Continuar**. Cada uno dice **Hecho**, **Siguiente**, **Bloqueado** o **Disponible**, y al tocarlo lleva a su pantalla (los bloqueados no se tocan).

| Paso | Queda hecho cuando | Espera a | Lleva a |
|---|---|---|---|
| 1. Información de la finca | Tiene departamento y municipio (CB-68) y al menos un galpón | — | Resumen (Datos de la finca) |
| 2. Alimento | Hay al menos un alimento activo | Paso 1 | Alimento |
| 3. Lotes | Hay al menos un lote registrado | Pasos 1 y 2 | Galpones |
| 4. Equipo de trabajo (las personas) | Hay al menos una persona, además del Dueño, que ya entró a **esta** finca (CB-79) | Nada: siempre está disponible | Equipo |

- **Se pone al día solo** (CB-84): al crear o quitar un galpón, un alimento o un lote, la guía y la barra cambian en ese momento, sin recargar. Si otra persona lo hace, se ve al cambiar de pantalla.
- Con los 4 hechos, desaparece y no vuelve a salir, aunque después se borre el alimento o se elimine a la persona. Las fincas que ya estaban completas no lo ven.
- La píldora «Registro 2 de 4» que salía en las demás pantallas (CB-71) **se quitó** el 22 dic: el paso a paso está solo en el Resumen.
- **Paso 4** (CB-67 y CB-79): registrar máquinas en Inventario no cuenta. Dice "Agrega a las personas de la finca, cuando quieras"; si ya hay alguien agregado que no ha entrado, "Falta que entre a la finca la persona que agregaste".
  - Cuenta cuando la persona abre **esta finca** por primera vez. Que ya haya usado la app en otra finca no cuenta (CB-79: por eso el registro desaparecía antes de tiempo).
  - Las personas que ya estaban en una sola finca cuentan como que ya entraron. Las que están en varias cuentan cuando vuelvan a abrir la finca.
- **Lo que se bloquea:** Alimento espera al paso 1 (sección 12) y Galpones espera al alimento (sección 5). Equipo de trabajo no espera a nadie.

La portada de la finca. Se abre tocando el nombre de la finca arriba (CB-95). De arriba abajo (19 dic):
1. **Entrada** (franja verde): fecha, finca y municipio, saludo, una frase del día («Falta registrar el día de 1 galpón.») y el botón **Registrar el día** (o **Ver galpones** / **Ver naves**).
2. **Cifras grandes:** aves: huevos hoy, postura, aves y utilidad del mes; cerdos: alimento hoy, muertes en 7 días, animales y utilidad del mes. La utilidad solo la ve quien ve dinero.
3. **Lo que hay que atender:** las 3 alertas más urgentes y **Ver los N →**. Al **Administrador y al Dueño** también les sale **«Completar el precio de [alimento]»** por cada alimento sin precio (CB-154), con **Poner el precio**.
4. **Acciones directas** (22 dic, reemplazan «¿Qué necesitas hoy?»): **Registrar día**, **Entrada de alimento**, **Registrar venta** y **Registrar costo**. Cada una abre su formulario de una vez. Salen según lo que la persona puede registrar; con **Solo ver resultados** no salen.
5. **Registro de la finca** (si falta): el paso a paso, debajo de las cifras.
6. Los recuadros: dinero, galpones o naves, radar de galpones, alimento en bodega, registros del mes e inventario.

**Movimiento** (19 dic): las cifras suben desde cero, las tarjetas entran en fila, el punto de una alerta urgente late, los anillos y barras se llenan y el símbolo de la marca gira en la franja. Con «reducir movimiento» en el equipo, todo queda quieto.

**Animales en la finca** = aves actuales de los lotes de aves + animales actuales de los grupos de cerdos (el pie de cría cuenta sus cerdas activas) + pollos actuales.

---

## 5. Galpones (aves ponedoras) → Registrar aves

**Sin alimento, Galpones no abre** (CB-63, reemplaza a CB-13). Si la finca no tiene ningún alimento, en Galpones sale **"Registra alimento primero"** con el botón **Ir a Alimento**.
- Quien no puede crear alimento (Operario, Recolector) lee: "La finca todavía no tiene alimento registrado. Avisa al Administrador o Zootecnista para que lo registre."
- Si la finca ya tiene o tuvo lotes y se queda sin alimento, Galpones sí abre y los lotes siguen funcionando; solo se bloquea registrar aves nuevas.
- Que el alimento no tenga existencias en la bodega no bloquea: solo avisa.

Registrar aves se abre desde un galpón vacío con el botón **Registrar aves**; la ventana se llama "Registrar aves en un galpón". Lo usan Administrador, Zootecnista y Asesor.

**Cuatro pasos** (CB-165, 22 dic): **1. Aves**, **2. Datos de origen**, **3. Alimento** y **4. Costos y fechas**.

**Paso 2 · Datos de origen:** Proveedor o incubadora \* (obligatorio: sin él no deja seguir), Peso promedio al llegar, Uniformidad al llegar, Vacunas que traen, Machos en el lote, Observaciones y Factura o remisión (opcional). Los del medio llevan la marca azul **Importante**, que se quita al llenarlos. Si falta alguno, al seguir sale un aviso («Faltan la uniformidad al llegar y las observaciones. Puedes seguir y completarlo después.») y se repite en el último paso, pero **no bloquea**. Se completan después en Configurar lote → Editar datos del lote. Los lotes de antes no cambian.

**Campos**
| Campo | Unidad | Obligatorio | Notas |
|---|---|---|---|
| ¿Cómo llegan las aves? | Polla de levante · Levantadas, listas para poner · Ya en postura | Sí | "Polla de levante": llegan de días o de semanas para levantarlas (CB-16) |
| ¿Para qué entran? | Ciclo completo · Vender en postura · Levante y venta | Sí | "Ya en postura" no permite "Levante y venta" |
| Galpón | | Sí | |
| Línea genética | Hy-Line, Lohmann, ISA, Bovans… | Sí | Define la guía de referencia |
| Fecha de entrada | fecha | Sí | |
| Edad al llegar, o "…o la fecha de nacimiento, si el proveedor la dio" | días o semanas | Sí | Al cambiar de días a semanas el número no se convierte |
| Aves que entraron (contadas) | aves | Sí | |
| Aves facturadas | aves | No | |
| Muertas en el transporte | aves | No | **Aves vivas = contadas − muertas** (CB-15). Con las vivas arrancan las aves del lote, la densidad y la postura. Bloquea si las muertas igualan o pasan a las contadas |
| Costo del lote | $ | No | Solo quien ve dinero. Queda como costo "Pollitas" |
| Alimento | | Sí | Se elige de los que la finca ya tiene. Ya no se crea desde esta ventana (CB-63) |
| Consumo | g por ave al día o kg del galpón | Sí | 990 aves × 112 g = 110,88 kg/día. Compara con la guía (CB-73, sección 6.4); **Usar** pone el dato de la guía si el campo está vacío |
| Rige hasta | fecha | Sí | Último día en que rige ese consumo (CB-64, sección 6.4). No puede ser antes de la entrada |
| Programa de alimentación | Texto | No se llena | Debajo de la línea genética (CB-160, reemplaza las tarjetas de CB-156). Solo un texto pequeño: **«Programa de alimentación: ISA Brown clima cálido (guía activa)»**. Aquí no se elige otra guía ni se editan fases. Si la línea no tiene guía activa: **«Esta línea no tiene guía activa: defínela en Programa de alimentación»**, con el enlace (se abre en otra pestaña para no perder lo escrito; al volver se actualiza). El lote queda con la guía activa de su línea |
| ¿En qué semana de vida empiezan a poner? | semana | No | |
| Semana de vida en que se venden / Semana en que termina la producción | semana de vida | No | Por defecto 16 (venta de pollas) u 80 (fin de producción) |
| Vacunas que traen | | No, importante | Paso 2. Se tocan las de la lista de la finca (CB-74) o se escriben. Al final, **+ Agregar vacuna** (CB-85; quien define el esquema): la vacuna queda en la lista de la finca y marcada como traída. Cuentan como aplicadas el día de la llegada |
| Peso promedio al llegar | g | No, importante | Mayor que cero, con coma o punto. No recibe cero, negativos ni letras |
| Uniformidad al llegar | % | No, importante | De 0 a 100 |
| Machos en el lote | % | No, importante | De 0 a 100 |
| Observaciones | texto | No, importante | |
| Factura o remisión | texto | No | Sin aviso si falta |

- Orden de los campos del alimento (CB-76): **Alimento → Consumo → Rige hasta**.
- **Ya no pide las metas** (CB-78). El lote queda con las que propone la guía de su línea y la plantilla de la finca; **Aves a vender = aves vivas** y **Precio de venta** queda vacío. Se ajustan en **Configurar lote → Metas** (abajo).
- **Semana de venta de las metas** (CB-18): se llena sola con la semana de vida de la salida (fin del ciclo) y se puede cambiar en Metas. Si no se toca, sigue a la salida cuando se usa Cambiar la salida.

**Metas del lote según el propósito** (se ven y cambian en Configurar lote → Metas → Metas del lote)
| Meta | Unidad | Ciclo completo | Vender en postura | Levante y venta |
|---|---|---|---|---|
| Postura en el pico | % | ✓ | | |
| Postura al vender | % | | ✓ | |
| Huevos por ave alojada al final | huevos/ave | ✓ | | |
| Huevos acumulados | huevos | ✓ | ✓ | |
| Mortalidad de la semana | % | ✓ | ✓ | ✓ |
| Mortalidad acumulada | % | ✓ | ✓ | ✓ |
| Semanas de ciclo | semanas | ✓ | | |
| Semana de venta | semana de vida | | ✓ | ✓ |
| Peso promedio del huevo | g | ✓ | | |
| Alimento por ave al día | g/ave/día | ✓ | | ✓ |
| Conversión | kg alimento/kg huevo | ✓ | | |
| Peso de las aves (al vender o por semana) | g | ✓ | ✓ | ✓ |
| Ganancia de peso (levante) | g/semana | ✓* | ✓* | ✓ |
| Uniformidad (levante) | % | ✓* | ✓* | ✓ |
| Precio de venta | $ por ave | | ✓ | ✓ |
| Aves a vender | aves | | ✓ | ✓ |

\* No se piden si las aves llegan "Ya en postura".

- "Vender en postura" son gallinas que se venden a mitad de la postura. "Solo postura" es "¿Cómo llegan las aves? → Ya en postura".
- Los lotes que ya existen conservan las metas que se pidieron al registrarlos.

**Botón Metas** (CB-14, CB-77 y CB-102; en **Configurar lote → Metas** desde el 22 dic, con **cualquier lote**, también en levante). Antes no salía mientras el lote estaba en levante (estado "preparación"), que es el estado en que queda al registrar las aves: por eso no se veía. Lo editan quienes manejan lotes (Dueño, Administrador, Zootecnista, Asesor); los demás lo consultan. Mientras el galpón no tenga el inicio de postura marcado (CB-112), **Postura por semana** solo muestra el aviso «Marca el inicio de postura para definir las metas por semana»: no salen cuadros, ni guía, ni Volver a la guía. Al marcar el inicio de postura aparecen las semanas sin recargar. Metas del lote no cambia. Dos partes y un solo **Guardar metas**:
- **Metas del lote:** las de la tabla de arriba según el propósito. Al lado, "Guía X" y **Usar** donde la guía tiene el dato (postura en el pico, huevos por ave alojada).
- **Postura por semana:** la postura esperada de cada semana con la guía al lado ("Guía X %") y **Volver a la guía** por semana. Va de 0 a 100 %: fuera de eso no guarda.
- Con el lote cerrado o sin permiso de manejar lotes, solo se ve.

**Al guardar**
- Se crean tareas: preparar el galpón 2 semanas antes de la postura y preparar la venta 7 días antes, con su lista de chequeo.
- **Configurar lote → Editar datos del lote** corrige después la llegada, las aves contadas, facturadas y muertas en el viaje, el origen y el costo. Si cambian las aves que entraron, las aves actuales cambian con la misma diferencia.
- **Configurar lote** también tiene: Cambiar para qué están, Configurar galpón y Metas. **Movimientos** tiene: Programar o cambiar la salida, Trasladar a otro galpón y Vender aves.
- **Vender aves desde el galpón** (CB-19): propone la cantidad = aves a vender de las metas − las ya vendidas (sin pasar de las vivas) y el precio de venta de las metas. Los dos se pueden cambiar; se puede vender por partes. Rentabilidad usa lo que se vendió de verdad.

---

## 6. Galpones → pestañas del galpón

**Cómo se ve** (19 dic): franja verde con **Registrar aves** y las tarjetas de los galpones montadas encima. Los demás botones van en **desplegables por categoría** (si a una categoría le queda una sola opción, sale como botón normal):
- Arriba: **Editar galpones** (abre solo los galpones: nombre, medida y agregar; los datos de la finca ya no se editan desde aquí), **Visitas** y **Datos** (Importar Excel, Lotes anteriores). Los datos de la finca se editan con **Editar finca** en el Resumen (junto a «Registrar el día», para quien configura la finca) o en el menú de la cuenta → Datos de la finca.
- En la tarjeta del galpón, **arriba a la derecha, a la altura del nombre** (CB-166; en celular, justo debajo del nombre): **Configurar lote** (Editar datos del lote, Cambiar para qué están, Configurar galpón, Metas) y **Movimientos** (Programar o cambiar la salida, Trasladar, Vender aves).
- **Pestañas sueltas, a un toque** (CB-168; ya no hay grupos Cuidado ni Informes): **Producción, Resumen semanal, Pesajes, Alimento, Sanitario, Ambiental, Equipos, Rentabilidad** (solo quien ve dinero)**, Estadísticas** y **Análisis**. La abierta queda en verde. En celular la fila se desliza hacia los lados. **Estadísticas** son las gráficas del galpón con filtro de tiempo (no sale en un lote que ya salió); **Análisis** son los indicadores, el mejor y peor mes y la mortalidad frente a la guía. El Recolector solo ve Producción.

En Producción quedan **Registrar día** y los registros del día. **Metas** y **Configurar galpón** pasaron a **Configurar lote**, e **Importar Excel** a **Datos** (22 dic). **Editar galpones** propone el nombre del galpón que sigue y tiene un solo **Guardar** abajo, que cierra la ventana.

### 6.1 Producción → Registrar día

**Iniciar recolección / Finalizar recolección** (CB-30): arriba del formulario, en galpones en postura, al registrar el día o al editar el de hoy. Mide cuánto demora la recolección (sección 6.4, Duración de las labores).

Antes de registrar días, el galpón necesita un alimento y un consumo por día mayor que cero, y que ese consumo no esté vencido.

**Consumo vencido** (CB-64): un día posterior a la fecha "Rige hasta" no se puede registrar (ni con Registrar día ni con Día sin novedades) hasta definir un consumo nuevo.
- Mira la **fecha del día que se registra**, no la de hoy: los días dentro de la vigencia sí se registran.
- Administrador, Zootecnista y Asesor ven "El consumo venció el 14 dic. Define el consumo nuevo, con su fecha "Rige hasta", para registrar los días que siguen." y el botón **Definir consumo**. Los demás ven "El consumo venció, avisa al Zootecnista o Administrador."
- Si queda un hueco entre dos consumos, los días del hueco no se registran hasta cubrirlos.
- No bloquea: corregir un día ya registrado, marcar el inicio de postura ni las otras pestañas del galpón.

| Campo | Unidad | Obligatorio | Notas |
|---|---|---|---|
| Fecha | fecha | Sí | Si ya tiene registro (por ejemplo el consumo del día de entrada), lo abre para completarlo: "Completar el día" |
| Aves en producción | aves | — | Viene con las aves actuales del galpón |
| Huevos por tamaño: C, B, A, AA, AAA, JUMBO | huevos | No | El total de huevos es la suma de los seis |
| Rotos, Sucios, Deformes, Podridos | huevos | No | Juntos no pueden pasar del total |
| Muertes y causa probable | aves | No | La causa se pide si hay muertes |
| Evento clínico: tipo, aves afectadas, aves muertas por el evento, descripción | | No | Las muertas del evento también se descuentan |
| Observaciones | | No | |

- Un lote de **Levante y venta**, o uno en preparación, no pide huevos ni muestra postura.
- Al guardar, las muertes se descuentan de las aves actuales del galpón.

**Cifras de Producción**
- **% de postura del día** = huevos del día ÷ aves en producción de ese día × 100.
- **Mortalidad acumulada** = muertes acumuladas (del día + de eventos clínicos) ÷ aves que entraron × 100.
- **HAA (huevos por ave alojada)** = huevos acumulados ÷ aves del primer día de postura (si no hay, las aves que entraron).
- **Ciclo de postura:** la meta de cada semana es la propia del lote; si no tiene, la de la tabla base de la finca; si no, la del pico.
- **Levante y venta:** muestra la semana de vida, el camino a la venta y la venta de las pollas, en vez de la postura.

### 6.2 Resumen semanal

Una fila por semana. Las semanas se cuentan desde la entrada en levante y desde el inicio de postura en postura. Cuentan todos los días desde la entrada hasta hoy, aunque no estén registrados.
- **Aves de cada día** = aves que entraron − muertas y vendidas de los días anteriores (las bajas del día cuentan desde el día siguiente).
- **% de postura semanal** = huevos de la semana ÷ aves-día de los días **registrados** × 100. Un día sin registro no cuenta como día sin huevos.
- **Alimento de cada día** = el último consumo registrado (rige hasta el siguiente).
- **Consumo (g/ave/día)** = kg de la semana × 1.000 ÷ aves-día de los días con consumo.
- **Peso del huevo (g)** = (C×43 + B×49,5 + A×56,5 + AA×63,5 + AAA×72,5 + JUMBO×80) ÷ huevos clasificados.
- **Conversión** = kg de alimento de la semana ÷ (huevos × peso del huevo ÷ 1.000).
- **Mortalidad semanal** = muertes de la semana ÷ aves al empezar la semana × 100.
- **Mortalidad acumulada** = muertes acumuladas ÷ aves que entraron × 100.
- **HAA** = huevos acumulados ÷ aves que entraron.
- **Peso de las aves:** el último pesaje de la semana.
- En **Levante y venta** no hay columnas de huevo.

### 6.3 Rentabilidad (solo quien ve dinero)

**Lote de postura (costo por huevo, semana a semana)**
- **Alimento** = kg comidos cada día × precio por kg del alimento. El precio por kg = lo pagado en sus entradas ÷ kg que entraron.
- **Directos:** costos del galpón en la semana (sanidad, mano de obra, equipos…), sin alimento ni compra de aves.
- **Parte de la finca:** costos generales de la semana × (aves del galpón ÷ aves de la finca).
- **Inversión** = compra de las aves + todo lo del levante. Se reparte entre las semanas del ciclo de postura (60 si el lote no las tiene).
- **Costo total de la semana** = alimento + directos + parte de la finca + inversión de la semana.
- **Costo por huevo** = costo total ÷ huevos de la semana.
- **Punto de equilibrio (% de postura)** = costo total ÷ (aves-día × precio promedio del huevo) × 100.
- **Utilidad** = huevos × precio promedio − costo total. El precio promedio sale de los tamaños de la semana y los precios de la finca.

**Lote de Levante y venta**
- **Invertido** = compra + alimento + sanidad y otros + parte de los gastos de la finca.
- **Costo por polla** = invertido ÷ (aves vivas + vendidas).
- **Ganancia por polla** = precio por polla − costo por polla. El precio es el promedio de lo vendido o, si no hay ventas, la meta "Precio de venta".

### 6.4 Otras pestañas del galpón
- **Alimento:** consumo, horarios y balance del galpón y su programa de alimentación (CB-129): una **línea de tiempo** con una barra por fase, del color de su tipo de alimento, con la fase de hoy marcada (▶ y borde oscuro), cuánto lleva el lote en ella, la fase que le corresponde, el consumo esperado y el real. Aquí **no se edita**: el botón **Ver o ajustar el programa →** lleva a Alimento (menú izquierdo) → pestaña **Programa de alimentación**.
  - **Ventana para ver (CB-120):** tabla con Fase, Tipo, **Semanas** («1 a 8»; una sola se lee «Semana 18»), **Cambia por** (peso de cambio en g, o la postura/puntos bajo el pico en las de postura), el rango de gramos por ave al día que dice la guía en esas semanas (si la guía lo trae) y la nota completa. La fase que le toca hoy al galpón (por la edad o la postura, CB-101) sale marcada «Hoy» y la siguiente «Sigue».
  - **Ventana «Ajustar fases» (CB-120):** cada fase es una tarjeta igual a las demás, con cada casilla con su nombre siempre visible: Nombre de la fase, Tipo, Desde la semana, Hasta la semana y, según el tipo, **Peso de cambio (g)** (crecimiento) o **Postura mínima (%)** y **Puntos bajo el pico** (postura), cada una con un texto de ayuda. La nota se ve completa. Quitar es una papelera que pide confirmar («¿Quitar fase?»). Si las semanas de dos fases se cruzan, sale un aviso amarillo (no impide guardar).
  - **Registrar consumo** (CB-36 y CB-73): se escribe en **g por ave al día** o en **kg del galpón**. **kg/día = g por ave × aves actuales ÷ 1.000** (990 aves × 115 g = 113,85 kg). En kg muestra los gramos: **g por ave = kg × 1.000 ÷ aves** (100 kg con 990 aves = 101,0 g). Los kg quedan fijos desde ese día hasta el próximo cambio (no se recalculan solos cuando mueren aves).
  - **Semana de la guía** (CB-101, en toda la app: Registrar aves, Agregar consumo, Registrar día, Pesajes, Radar, metas, Programa de alimentación y Calendario): **semana = días de edad ÷ 7, redondeando hacia arriba, mínimo 1**. Días 0 a 7 = semana 1; 106 a 112 = semana 16; desde 113 = semana 17. Un lote que llega con **16 semanas** está en la **semana 16** (antes la app usaba la 17). Lo guardado no cambia; solo la comparación.
  - **Comparación con la guía** (CB-73 y CB-101): con la guía de la línea en la semana de vida de "Rige desde" (promedio del mínimo y el máximo), y dice qué semana usó: "Faltan 8,5 g por ave frente a la guía (18,5 g, semana 3)", "Sobran …" o "Igual a la guía (18,5 g por ave)" si la diferencia es menor de 2 g. No bloquea. Si el galpón tiene guía pero esa semana no trae consumo, dice "La guía de la línea no trae consumo para la semana N: no hay con qué comparar" (CB-86).
  - **Guía Lohmann Brown-Classic completa** (CB-98, reemplaza lo de CB-86): trae **consumo y peso todas las semanas, de la 1 a la 100**. El consumo de levante (semanas 1 a 19) sale de la **Management Guide Alternative Systems de Lohmann Tierzucht (edición 04/18), tabla 9, columna LB-CLASSIC**: 11, 17, 22, 28, 35, 41, 47, 51, 55, 58, 60, 64, 65, 68, 70, 71, 72, 75 y 81 g/ave/día. Desde la semana 20, el rango de postura de la guía de jaula (Performance Data 08.21): 115–125 g/ave/día, porque esa guía no lo da por semana. El peso, la postura, el peso del huevo y la mortalidad siguen saliendo de la guía de jaula. Los lotes Lohmann nuevos y los que ya existían usan la guía completa; lo registrado no cambia. La guía anterior **ya no está en la lista** (CB-135): se quitó y lo que la usaba pasó a la guía completa. Ejemplo: lote Lohmann en la semana 4 con 30 g → "Sobran 2,0 g por ave frente a la guía (28 g)".
  - **Orden** (CB-76): Galpón → Alimento → Consumo → Rige desde y Rige hasta. Igual en Registrar aves y en Agregar consumo.
  - **Rige desde** y **Rige hasta** (CB-64): las dos son obligatorias. "Rige hasta" no puede ser antes de "Rige desde". Si se cambia el consumo a mitad de camino, manda la fecha del nuevo.
  - La pestaña muestra "Consumo vigente: 115 g/ave/día · hasta 14 dic". Vencido, dice "El consumo venció el 14 dic: 115 g/ave/día".
  - **Aviso 2 días antes de vencer**, a Administrador, Zootecnista y Asesor: en la campana y con una tarea urgente, "Cambiar el consumo de Galpón 1: rige hasta el 14 dic", con fecha 12 dic. Si se define otro consumo, la tarea se cambia sola; si el lote se cierra, se quita.
  - Los consumos de antes del 7 de diciembre no tienen "Rige hasta": no bloquean, y la campana pide ponérsela ("Ponle fecha "Rige hasta" al consumo de …").
  - Cuando un consumo vence, la bodega lo sigue descontando cada día hasta que se defina el nuevo.
  - Solo Administrador, Zootecnista y Asesor ponen o cambian el consumo. El Operario lo ve pero no lo edita.
  - Al cambiarlo, a las personas con tareas de alimentar (las que nombran el galpón; si ninguna lo nombra, todas las de alimentar) les llega una tarea de hoy, urgente: "Galpón A: ahora 110,9 kg/día de alimento". Si nadie tiene esas tareas, avisa para hacerlo a mano.
  - Si el alimento elegido no tiene existencias en la bodega, avisa y deja guardar.
- **Ambiental:** temperatura y humedad interior, amoníaco (NH₃) y CO₂, con el clima de la zona.
- **Duración de las labores** (CB-30): los formularios nuevos de **Registrar pesaje, Registrar vacuna, Registrar tratamiento, Registrar desinfección** y **Registrar día** tienen arriba un botón con el nombre de la labor: **Iniciar vacunación** y después **Finalizar vacunación**.
  - Guarda hora de inicio, hora de fin y duración, con la persona, el galpón y la fecha. **Duración = hora de fin − hora de inicio**, en minutos. Ejemplo: 7:02 a 7:47 = 45 minutos. La hora la pone el sistema, no se escribe.
  - Es opcional: se puede guardar el registro sin medir. Se puede cerrar el formulario y volver; la labor sigue en curso.
  - Si la persona tiene una tarea pendiente de esa misma labor en ese galpón, al finalizar queda hecha.
  - Lo demás (Mis tareas, avisos, correcciones y promedios) está en la sección 13.
- **Sanitario** (CB-161): **Eventos Clínicos**, **Tratamientos** (con su período de retiro), **Esquema de Vacunación** y **Muertes**. **Vacunaciones, Veterinarios y Desinfecciones ya no están aquí**: pasaron a **Bioseguridad** (sección 7.1). El enlace **Vacunar y ver Bioseguridad** lleva allá.
  - **Esquema de vacunación de la finca** (CB-74): en Sanitario → Esquema de Vacunación y en Bioseguridad → Vacunaciones; es el mismo. **Definir esquema** (luego **Editar esquema**; Dueño, Administrador, Zootecnista y Asesor; los demás ven **Ver esquema**). Lista de vacunas de la finca: marca cuáles van en el esquema, semana de vida (opcional, 0 a 120), orden; se quitan o se suben y bajan. Al final, botón verde **+ Agregar vacuna** (CB-81 y CB-85): nombre y semana (opcional) y la casilla **Va en el esquema** (marcada); no deja un nombre repetido (sin importar mayúsculas ni tildes); queda guardada con **Guardar esquema**. Empieza con Marek, Newcastle + Bronquitis, Gumboro, Viruela aviar y Encefalomielitis aviar, sin marcar. Un esquema por finca. **La lista no se achica** (CB-121): registrar una vacuna en Inventario solo la suma (o la une si ya hay una con el mismo nombre); que esté en Inventario no decide si va en el esquema.
  - **Resumen del lote:** "2 de 5 aplicadas · faltan 3: Gumboro, …". Cada una dice **Toca ahora** (su semana es la de hoy), **Atrasada** (ya pasó) o "semana N". Las "Vacunas que traen" al registrar las aves cuentan como aplicadas el día de la llegada. En lotes cerrados o galpones sin aves no se cuentan faltantes. Las vacunas escritas a mano que no están en la lista salen en "Sin clasificar"; se asignan editándolas.
- **Pesajes:** peso de una muestra frente a la guía.
  - **Registrar pesaje** (CB-31): se escribe el **peso de cada ave** en gramos, separados por espacio (acepta coma o punto decimal). La app saca sola: aves pesadas, promedio, mínimo, máximo, **uniformidad** y CV. Ya no se escriben a mano.
  - **Uniformidad (%) = aves con peso entre promedio − 10 % y promedio + 10 % ÷ aves pesadas × 100.** Ejemplo: 960, 975, 1000, 1010, 1020, 1030, 1040, 1050, 1060 y 1150 g → promedio 1.029,5 g, rango 926,6 a 1.132,5 g, 9 de 10 adentro: **90 %**.
  - Con un solo peso no calcula la uniformidad. Un peso en cero, negativo o con letras no guarda. No hay muestra mínima.
  - Los pesajes viejos, anotados solo con el promedio, se quedan así; si se les escriben los pesos, se recalculan.
  - **Programar pesaje** (CB-33; Administrador, Zootecnista, Asesor): **una fecha** o **cada cuánto** (N días o semanas). Con frecuencia, el próximo = último pesaje + frecuencia (sin pesajes, hoy + frecuencia), y al registrar cada pesaje se programa el siguiente. Al registrar un pesaje, los programados hasta ese día quedan hechos. No deja fechas pasadas ni programa en lotes cerrados o vendidos. Sale arriba "Próximo pesaje: …", en el Calendario y en la campana desde 2 días antes.
  - **¿Quién hace el pesaje?** (CB-115, obligatorio): una persona del equipo de trabajo. Sin elegirla no guarda. El pesaje le sale en **Mis tareas** de esa persona ("Pesaje · galpón") el día programado y en el Calendario. Al registrar el pesaje, la tarea queda completada. El siguiente pesaje (con frecuencia) queda con la misma persona. Si la persona sale del equipo, el pesaje queda sin responsable y la tarea desaparece de Mis tareas.
  - **Editar o eliminar el pesaje programado** (CB-122; Administrador, Zootecnista, Asesor): junto a "Próximo pesaje" hay un **lápiz** y una **papelera** (ya no están "Quitar este" ni "Quitar frecuencia"). El lápiz abre **Editar pesaje programado**: Fecha, Se pesa cada (vacío = no se repite) y ¿Quién hace el pesaje? (obligatorio); la tarea cambia sola. La papelera pide confirmar; con frecuencia pregunta **Solo este (queda el siguiente)** o **Este y los siguientes**. Sale de Mis tareas y del Calendario; los pesajes ya registrados no se tocan.
- **Equipos:** equipos con su estado, bitácora y mantenimientos. **Editar** (CB-117): botón en cada equipo de Inventario → Equipos (y el lápiz en el galpón) que abre el mismo formulario con los datos puestos; se cambia todo (tipo, nombre, marca, cantidad, lugar, estado, serie, fechas, observaciones). La bitácora se conserva. El **costo** solo lo ve y lo cambia quien ve dinero, y al cambiarlo se corrige también en Finanzas. Si cambia el lugar a otro galpón, el equipo pasa a ese galpón y los conteos se actualizan.
  - **Registrar equipo** (CB-25). Obligatorios: **Tipo, Equipo** (nombre), **Marca, Cantidad** (entero desde 1), **Galpón o lugar de la finca, Estado** y **Costo** (solo para quien ve dinero; a los demás no se les muestra ni se les pide). Opcionales: N.° de serie, Fecha de compra, Próximo mantenimiento y Observaciones.
  - También se registra en **Inventario → Equipos → + Registrar equipo** (aves ponedoras), aunque la finca no tenga alimento ni lotes (CB-62). Si el lugar escrito es un galpón con aves, el equipo queda en ese galpón.
  - Un registro puede ser de varios equipos iguales: sale "Ventilador norte ×4" y los conteos de la categoría suman la cantidad.
- **Análisis** (22 dic; une las antiguas Estadísticas y Análisis): el tablero de Reportes filtrado al galpón (sección 13) y, debajo, el análisis del lote.

### 6.5 Alertas de aves
**En el galpón ("Alertas del galpón"):**
- temperatura interior mayor de 30 °C (urgente);
- NH₃ mayor de 25 ppm (urgente);
- postura del último día menor de 70 %, solo después de 6 semanas de postura;
- medicamento en período de retiro;
- equipos con falla.

**En la campana del menú:**
- **Completar el precio de [alimento]** (CB-154), solo para el Administrador y el Dueño: con quién lo registró y cuándo, y cuántas entradas esperan costo. Sigue hasta que se completa el precio; toca el aviso y abre el alimento.
- tareas pendientes y atrasadas;
- recordatorio de cada labor con los animales, desde su hora: "Recoger los huevos (07:00): toca aquí para iniciar recolección". Abre la tarea con su botón (CB-30). La campana se actualiza cada 5 minutos con la app abierta; no llega al celular si está cerrada;
- labor sin finalizar: desde las 6:00 p. m. del mismo día, a la persona y a quien corrige (Administrador y Zootecnista) (CB-30);
- stock bajo en inventario;
- mantenimiento de equipos próximo o vencido;
- cambio de fase de alimento (con días de anticipación);
- consumo que vence en 2 días o menos, consumo vencido y consumo sin fecha "Rige hasta" (solo Administrador, Zootecnista y Asesor; CB-64);
- recolección pendiente hoy (galpón sin registro del día);
- salida programada cerca o vencida;
- inicio de postura cerca o atrasado;
- huevos sin vender en los últimos 7 días.

**Sugerencias del lote:** salen solo cuando hay algo fuera de lo normal; son posibles causas, no un diagnóstico. Las de huevo y postura salen solo si hay huevos registrados o el lote está en postura:
- huevos deformes por encima del 2 %;
- rotos por encima del umbral de la finca (3 % por defecto);
- podridos;
- sucios por encima del 3 %;
- postura más de 5 puntos debajo del mínimo de la guía.

### 6.6 Parámetros de aves (Datos de la finca)
| Parámetro | Por defecto |
|---|---|
| Aviso de huevos rotos (7 días) | 3 % |
| Semana de venta de las pollas | 16 |
| Semana de fin de producción | 80 |
| Aviso antes de la postura | 2 semanas |
| Aviso antes de una venta | 7 días |
| Densidad máxima | 8 aves/m² |
| Tabla base de la finca | ninguna |
| Puntos propios de la lista de chequeo de venta | ninguno |

---

## 7. Huevos y Ventas (aves)

- **Huevos:** el saldo de huevo por tamaño = lo puesto por todos los galpones (también los lotes cerrados) − lo vendido.
  - **Cómo se ve** (19 dic): franja verde con 3 cifras (Disponibles, Puestos, Vendidos); gráfica **Huevos puestos** por **Días** (últimos 30 con registro), **Semanas** (12) o **Meses** (12), que incluye lo importado; gráfica **Por tamaño** (puestos y vendidos) con lo que hay en bodega de cada uno; y **Lo que ha puesto cada galpón** con barras y porcentaje.
- **Ventas** (solo quien ve dinero): ventas y encargos de huevo de toda la finca, por tamaño.
  - Cada cliente puede tener precio propio o contrato. El precio de una venta es el del cliente (si su contrato rige en esa fecha) o, si no, el de la finca.
  - Cada venta puede recibir pagos parciales.
  - Muestra la utilidad estimada de cada venta con el costo por gramo de huevo de la finca.
- **Finanzas cuenta el huevo cuando se paga**, en la fecha del pago.

### 7.1 Bioseguridad (aves ponedoras; CB-161, 22 dic)

Sección nueva del menú, después de Huevos. Reúne lo sanitario de **toda la finca** en tres pestañas: **Vacunaciones**, **Veterinarios** y **Desinfecciones**. La ve quien ve los galpones, menos el Recolector. Los registros viejos se conservan y salen aquí.

**Vacunaciones** (vista nueva). El botón de arriba es **Registrar Vacunación**.
- **Por Vacunar:** cuántas vacunas del esquema faltan y cuántas van atrasadas. Una fila por vacuna y, en ella, los galpones que la necesitan: en rojo la atrasada («Era en la semana 3») y en amarillo la que **toca esta semana**. Al tocar un galpón se abre el registro con ese galpón y esa vacuna puestos.
- **Por Galpón:** una tarjeta por galpón con un anillo («1/4» = aplicadas de las del esquema), aves, semana, línea, el estado de cada vacuna, **Vacunar** y **Ver Registros**.
- **Por Fecha:** el historial de la finca por mes, con editar y eliminar.
- **Editar Esquema** (o **Definir Esquema** / **Ver Esquema**): el esquema de vacunación de la finca.
- **Registrar Vacunación** pide primero el **Galpón \*** y sigue con la fecha, la vacuna y lo demás de siempre.
- **Stock** (CB-113, CB-114 y CB-130, sin cambios): descuenta **una dosis por ave**; corregir cambia el descuento y eliminar devuelve las dosis. Si no alcanzan, avisa y deja registrar. Ejemplo: 990 aves con 1 frasco de 500 dosis → «Faltan 490 dosis para vacunar las 990 aves» y el stock queda en −0,98 frascos; al corregir a 500 aves queda en 0, y al eliminarla vuelve a 1.

**Veterinarios** y **Desinfecciones** se ven como antes. Desinfecciones muestra las de toda la finca con la columna **Galpón**, y **Registrar Desinfección** pide primero el galpón.

- **Registrar vacuna:** el nombre se elige de la lista de la finca. Quien define el esquema tiene, debajo de Vacuna, el botón verde **+ Agregar vacuna** (CB-81 y CB-85): la vacuna queda en la lista de la finca al momento, ya elegida, y no entra sola al esquema. El Operario y los demás no ven el +: siguen con "Otra", que queda sin clasificar. "Otra" también sale al editar una vacuna vieja escrita a mano.
- **Desinfección** (CB-26): fecha, producto, dosis o dilución, responsable, costo (solo quien ve dinero) y observaciones. Ya no pide ni muestra "Qué previene" (lo ya guardado se conserva, no se ve).
- **Veterinarios** (CB-28 y CB-29): nombre, teléfono, correo, tarjeta profesional, especialidad, **Frecuencia de visita** (opcional: cada N días, semanas o meses; 0 o negativo no guarda) y notas. La ficha dice "Visita cada 15 días · Última visita · Próxima".
- **Programar próxima visita:** propone **última visita + frecuencia** (sin visitas, hoy + frecuencia; sin frecuencia, la fecha va a mano). No deja fechas pasadas. La visita sale en el Calendario y en la campana desde 2 días antes.
- Última visita = el caso más reciente donde el veterinario aparece como encargado, o la última visita programada que ya pasó.

---

## 8. Cerdos → Naves

**Fila de naves:** en orden de flujo (gestación → parideras → precebo → levante → ceba → clínica).
- **Nave de cría:** "gestación · 3 cerdas de 30". En parideras se cuentan cerdas y lechones juntos: "parideras · 14 animales" (1 animal, 0 animales). El número grande cuenta solo cerdas.
- **Nave de engorde:** sus animales y corrales. Debajo va la fila de corrales.

**Pestañas**
| Pestaña | Dónde |
|---|---|
| Diario | Siempre. En naves de cría va primero, con el resumen de las cerdas de la nave arriba |
| Cerdas | Solo naves de cría |
| Alimento | Siempre |
| Crecimiento | Solo grupos de engorde |
| Sanitario, Ambiental, Equipos | Siempre |
| Ventas | Solo grupos de engorde y solo quien ve dinero |
| Estadísticas | Siempre |

**Pie de cría:** las cerdas de la granja son un solo grupo. Cada nave de cría muestra solo las cerdas que están en ella.

---

## 9. Cerdos → Cerdas (naves de cría)

**Subpestañas según la nave**
- **Gestación** (si la granja tiene parideras): Hembras y Servicios.
- **Parideras:** Hembras, Partos, Lechones y Destetes.
- **Cuarentena y berraco:** Hembras.
- Si la granja no tiene parideras, la nave de gestación tiene todas.

### 9.1 Estado de la cerda
Se calcula solo, con su historia, en este orden:
| Estado | Cuándo |
|---|---|
| En cuarentena | Sin historia y con cuarentena hasta hoy o después |
| Vacía | Sin historia; o destetada hace menos días que "Destete a servicio máx." (7); o el servicio salió vacío |
| En recuperación | Destetada hace más de 7 días (el máximo) y sin servir |
| Servida | Último hecho: un servicio sin confirmar |
| Gestante | Último hecho: un servicio con preñez confirmada |
| Lactante | Último hecho: un parto |
| Repetidora | Repitió celo |
| Abortó | Abortó |
| Descartada | Marcada como descartada al editarla |

### 9.2 Hembras: botones de cada fila
| Botón | Cuándo sale | Qué hace |
|---|---|---|
| Servir | Nave con Servicios; cerda vacía, repetidora o que abortó | Abre Registrar Servicio con la cerda elegida |
| Enviar a parideras | Nave de gestación, la granja tiene parideras; cerda servida o gestante | Abre el traslado (nave, paridera, fecha). Si faltan más días que el "Aviso de parto" (7), avisa "Faltan N días para el parto" |
| Parió | Nave donde se pare; cerda servida o gestante | Abre Registrar Parto con la cerda, su servicio y la hora de ahora |
| Flecha (Trasladar a otra nave) | Hay más de una nave de cría | Traslado a cualquier nave |
| Editar / Borrar | Siempre | |

### 9.3 Registrar Hembra Reproductora
| Campo | Unidad | Obligatorio | Notas |
|---|---|---|---|
| Nave y Jaula/Paridera n.º | | Nave sí | Dos cerdas no pueden tener el mismo número en la misma nave |
| Marca con la que se identifica | arete, tatuaje, muesca, chip | Sí | |
| Número de la marca | | Sí | Es el código de la cerda en toda la app |
| Nombre | | No | |
| Línea genética, Fecha de nacimiento, Fecha de ingreso al lote, Origen (comprada o propia) | | No | |
| Partos antes de llegar | partos | No | Los de esta granja se suman solos |
| Peso | kg | No | |
| Grupo sincronizado | texto | No | Sugiere los grupos ya usados. Se actualiza solo con cada servicio |
| Entra a cuarentena + Días de cuarentena | días | No | Por defecto, los de Parámetros (30) |
| Descartada (solo al editar) | | No | Sale del pie de cría y conserva su historia |

Si se cambia la nave al editarla, el paso queda en su historia ("Por dónde ha pasado").

### 9.4 Registrar Servicio
| Campo | Unidad | Obligatorio | Notas |
|---|---|---|---|
| Hembra | | **Bloquea** | Al elegirla, el grupo se llena con el de la cerda si está vacío |
| Semen | Comprado (pajilla) · Propio de la finca · Monta natural | Siempre tiene uno | |
| Genética o proveedor / Código del semen | | **Avisa** si faltan los dos (comprado) | |
| Macho / Macho del que se recogió | | **Avisa** (propio o monta) | De la lista de Machos y celadores |
| Fecha de recolección | fecha | No | Solo semen propio |
| Quién inseminó | | **Avisa** (no en monta natural) | |
| Calidad del celo | Bueno · Regular · Débil | No | |
| Grupo sincronizado | texto | **Avisa** | |
| Aplicaciones (1 a 3): fecha | fecha | **Bloquea** | |
| Aplicaciones: hora | hora | **Avisa** | Por número: "hora de la aplicación 1" |
| Observaciones | | No | |
| Parto probable | fecha | Se calcula | Se puede corregir a mano |

- **Bloquea:** no deja guardar.
- **Avisa:** al guardar sale un solo mensaje "Falta: …" con **Completar** y **Guardar así**. Con Guardar así, el servicio queda marcado **"Incompleto · falta: …"** en Servicios y en la ficha de la cerda. La marca se calcula con lo que tenga el servicio y desaparece al completarlo.
- Un servicio incompleto cuenta igual en todos los indicadores.
- Al guardar con grupo, la cerda queda en ese grupo (el de su último servicio). Cada servicio conserva el suyo.

**Cálculos**
- Parto probable = primera aplicación + días de gestación (114).
- Repetición de celo esperada = primera aplicación + ciclo estral (21).

**¿Cómo va? (resultado del servicio):** Preñez confirmada (con fecha y cómo se supo), repitió celo, salió vacía o abortó. Cambia el estado de la cerda.

### 9.5 Traslados
- **Pasa a:** la nave de destino. **Paridera/Jaula:** propone la primera libre. **Fecha:** no futura.
- Si no hay puesto libre, la cerda pasa sin número.
- Cada traslado queda en la ficha de la cerda ("Por dónde ha pasado").

### 9.6 Registrar Parto
| Campo | Unidad | Obligatorio | Notas |
|---|---|---|---|
| Hembra | | Sí | |
| Servicio que originó el parto | | No | Se elige solo el servicio abierto. "Sin vincular a un servicio" se permite (datos viejos), con el aviso "Esta cerda no tiene servicio registrado para este parto" |
| Fecha del parto | fecha | Sí | |
| Nacidos vivos | lechones | Sí | |
| Nacidos muertos, Momias, Muertos en posparto | lechones | No | |
| Peso y sexo de cada lechón al nacer | kg | No | Crea cada lechón con código (205-01, 205-02…) |
| Peso total de la camada | kg | No | |
| Hora de inicio | hora | No | Sale con la hora del momento; se puede cambiar |
| Hora de fin, ¿Necesitó asistencia?, Defectos de los lechones, Observaciones | | No | |

- Al guardar, el servicio queda "Parió" y la cerda pasa a **lactante**.
- **Nacidos totales** = vivos + muertos + momias.
- No existe el parto "en curso": se guarda completo.

### 9.7 Registrar Destete
| Campo | Unidad | Obligatorio | Notas |
|---|---|---|---|
| Camada | | Sí | |
| Fecha del destete | fecha | Sí | Muestra los días de lactancia |
| Lechones destetados | lechones | Sí | |
| Peso promedio | kg | No | |
| ¿A dónde va la camada? | a un corral · a la venta | Sí | En "solo cría" propone la venta |
| Precio por lechón | $ | Sí si se vende | Solo le sale a quien ve dinero (CB-27) |
| Cliente | | No | Si se vende |
| La cerda vuelve a | nave | — | Por defecto la de gestación, en la primera jaula libre |

- **Si se vende la camada** (CB-27): quien ve dinero pone el **Precio por lechón** (obligatorio). Al Zootecnista y al Operario no les sale: la venta queda sin precio y lo pone después quien ve dinero, en Historial → Destetes → **Poner precio**.
- Un destete se anula desde el Historial.

### 9.8 Resumen de la nave (arriba en Diario)
- Cifras: vacías, gestando, pasan a parideras en los próximos 7 días, otras.
- **Vacías y su celo:** celo esperado = destete + 5 a 7 días; si repitió, servicio + 21.
- **Gestación / Esperan parto:** día de gestación, fecha de parto y de paso a parideras. "Registrar parto" sale desde 7 días antes del parto en la nave donde se pare.
- **Lactancia:** días de lactancia y destete programado (lactancia objetivo).
- **Ya destetadas** (en parideras): "Volver a gestación".

### 9.9 Indicadores del pie de cría
- Nacidos vivos por parto = nacidos vivos ÷ partos.
- Mortinatos + momias (%) = (nacidos totales − vivos) ÷ nacidos totales × 100.
- Mortalidad antes del destete = (nacidos vivos − destetados) ÷ nacidos vivos × 100, solo con camadas destetadas.
- Tasa de parto = partos ÷ servicios × 100, solo servicios que ya tuvieron tiempo de parir (servicio + 114 días ≤ hoy).
- Repetición (%) = servicios que repitieron ÷ servicios × 100.
- Intervalo entre partos = promedio de días entre partos seguidos de la misma cerda.
- Partos por cerda al año = 365 ÷ intervalo entre partos. Sin dos partos de una misma cerda, se estima con gestación + lactancia objetivo + destete a servicio.
- Destetados por cerda al año = partos/cerda/año × destetados por parto.
- Días no productivos = 365 − partos/cerda/año × (gestación + lactancia objetivo).
- **Candidata a descarte:** puntaje de 0 a 100 con partos, repeticiones, abortos, nacidos vivos y días en recuperación (límites en Parámetros → Descarte). Desde 40 se sugiere revisarla. Es una sugerencia, no una decisión.

---

## 10. Cerdos → Diario, Alimento y Crecimiento

### 10.1 Diario → Registrar día
| Campo | Unidad | Obligatorio | Notas |
|---|---|---|---|
| Fecha | fecha | Sí | |
| Alimento servido | kg | Sí | |
| Sobrante | kg | No | No puede ser mayor que lo servido |
| Agua | litros | No | Solo si la finca mide agua (Parámetros → Registro) |
| Temperatura, Humedad | °C, % | No | |
| Muertes: cantidad, peso de la muerte, causa | | La causa es obligatoria si hay muertes | |
| Observaciones | | No | |

**Cálculos**
- **Comieron** = servido − sobrante.
- **Sobrante (%)** = sobrante ÷ servido × 100.
- La **bodega descuenta lo servido**. Los indicadores (conversión, consumo) usan **lo comido**.

### 10.2 Alimento
**Cómo se ve** (22 dic): con el mismo diseño del alimento de aves; arriba, **+ Consumo**, **+ Entrada** y **+ Alimento**.

Qué alimento come el grupo, consumo por día y bultos que quedan. El bulto pesa 40 kg por defecto (Parámetros → Registro). El consumo vigente se descuenta solo de la bodega cada día.

### 10.3 Crecimiento (engorde)
- **Pesaje:** pesos de cada cerdo (separados por espacio, con coma o punto). Muestra sugerida: todos si son 30 o menos; si no, el 10 % (mínimo 30).
- **Peso promedio**, **uniformidad** = cerdos a ±10 % del promedio ÷ pesados × 100, y **CV**.
- **Ganancia diaria (kg/día)** = (peso final − peso inicial) ÷ días entre los dos pesajes (o desde el ingreso).
- **Kilos ganados** = peso de los que están + peso de los muertos − peso con que entraron.
- **Conversión** = alimento comido ÷ kilos ganados.
- **Proyección:** peso de hoy y fecha de salida, con la ganancia reciente.
- **Peso esperado en la etapa** = peso de entrada + (peso de salida − peso de entrada) × (días en la etapa ÷ días de la etapa).
- **Cambiar de etapa:** propone la etapa siguiente según el sistema de la granja y deja elegir un corral vacío de la nave de esa etapa. El grupo pasa a ese corral.

### 10.4 Alertas de cerdos ("Para hacer" y la bandeja del Diario)
**Cerdas**
| Alerta | Cuándo |
|---|---|
| Cerda N: parto en X días | Desde 7 días antes del parto (Aviso de parto) hasta 7 días después |
| Pasar la cerda N a parideras | Desde 2 días antes de la fecha de traslado (parto − 3 días), si no está ya en parideras |
| Revisar si la cerda N repite celo | De 3 días antes a 2 días después de servicio + 21, si el servicio no está confirmado |
| Destetar la camada de la cerda N | Desde 3 días antes de la lactancia objetivo. Pasados los días máximos: "pasó los N días sin destetar" (alta) |
| La cerda N debe entrar en celo | Destete + 5 a destete + 7, si no la han servido |
| La cerda N no ha entrado en celo | Pasado destete + 7 sin servir: queda en recuperación |
| Volver a servir a la cerda N: repitió celo | Cerda repetidora |
| La cerda N abortó: revisar su celo | Cerda que abortó |
| N hembras servidas llevan 21 días o más sin confirmar preñez | Servicio sin confirmar desde el día de confirmación |
| Candidata a descarte | Puntaje de 40 o más (60 o más: urgente) |

**Grupos**
| Alerta | Cuándo |
|---|---|
| Falta el registro de ayer | Ayer no se registró y el grupo ya había entrado |
| Mortalidad alta esta semana (urgente) | Muertos de 7 días ÷ (animales actuales + esos muertos) × 100 > límite de la etapa |
| Comieron X % menos de lo esperado (urgente) | Último día (de hoy o ayer): (consumo vigente − comido) ÷ consumo vigente × 100 > 15 % |
| Peso por debajo de lo esperado | Último pesaje < peso esperado × (1 − 10 %) |
| Listo para pasar a [etapa] / listo para la venta | Último pesaje ≥ 97 % del peso de salida; o faltan 2 días o menos para cumplir los días de la etapa |
| Cambio de etapa programado | Para la fecha programada |
| Temperatura fuera del rango | Último registro (de hoy o ayer) fuera del rango de la etapa |
| Casos clínicos abiertos | Hay casos sin desenlace |

### 10.5 Parámetros de cerdos (botón Parámetros; no lo ve el Operario)
| Grupo | Parámetro | Por defecto |
|---|---|---|
| Reproducción | Días de gestación | 114 |
| | Lactancia mínima · objetivo · máxima | 21 · 21 · 28 días |
| | Destete a servicio | 5 a 7 días |
| | Ciclo estral | 21 días |
| | Pasa a parideras antes del parto | 3 días |
| | Aviso de parto | 7 días |
| | Día de confirmación de preñez | 21 (por no repetición) |
| Etapas | Precebo | 6,5 → 30 kg, 49 días |
| | Levante | 30 → 80 kg, sin días |
| | Ceba | 80 → 120 kg, sin días |
| Reemplazo | Ganancia máxima · edad mínima · peso de ingreso | 600 g/día · 210 días · 140 kg |
| | Celo del primer servicio · días de cuarentena | 3.º · 30 días |
| Alertas | Mortalidad semanal | gestación 0,5 %, lactancia 3 %, precebo 1 %, levante 0,5 %, ceba 0,5 % |
| | Consumo bajo · bajo peso · días de alimento en bodega | 15 % · 10 % · 7 días |
| | Temperatura | gestación 16–22, lactancia 18–24, precebo 22–28, levante 18–24, ceba 16–22 °C |
| | Humedad | 50–75 % |
| Metas | Partos/cerda/año · destetados/cerda/año · kg destetados/cerda/año | 2,4 · 28 · 180 |
| | Nacidos vivos/parto · mortalidad predestete · tasa de parto | 13 · 10 % · 85 % |
| | Conversión | precebo 1,5 · levante 2,4 · ceba 2,9 |
| Descarte | Máx. partos · repeticiones · abortos | 8 · 2 · 2 |
| | Mín. nacidos vivos · máx. días en recuperación | 10 · 30 |
| Manejo del lechón (día de vida) | Tatuaje y colmillos · hierro y cola · castración · chapeta y papillas | 1 · 2 · 5 · 7 |
| Registro | Vacío sanitario del corral · mide agua · peso del bulto | 7 días · no · 40 kg |

### 10.6 Historial (cerdos)
Todo lo que pasó: servicios, partos, lechones, destetes y ventas, con la nave de cada cerda. Desde aquí se anula un destete.

**Ventas sin precio** (CB-27): una camada vendida por alguien que no ve dinero sale como **"Vendida · sin precio"** con el botón **Poner precio** (solo quien ve dinero). En Resumen sale el aviso "Una venta de lechones al destete está sin precio". Mientras no tenga precio, suma $ 0 en Finanzas.

---

## 11. Pollo de engorde

**Crear lote:** nombre, código, línea, proveedor, fecha y hora de llegada, peso al llegar (g), costo por pollito, galpón, machos, hembras y cantidad de pollitos.
- Días de ciclo por sexo (se pueden cambiar en el lote): machos 42, hembras 48, mixto 45.
- Fecha de salida prevista = llegada + días de ciclo.

**Producción**
- **Registro diario:** fecha, alimento (kg, obligatorio), agua (L), muertes y su causa, observaciones.
- **Pesaje:** fecha, peso promedio (kg, obligatorio), peso mínimo y máximo, día de vida, número de pesados, método.
- **Mortalidad** = muertes acumuladas ÷ pollos que llegaron × 100.
- **Peso esperado:** curva de referencia de una línea comercial por día de vida.

Pestañas: Producción, Ambiental, Sanitario, Ventas, Finanzas, Equipos y Estadísticas.

---

## 12. Alimento, Inventario, Calendario

**Alimento (toda la finca)**
- **Espera a la información de la finca** (CB-62; solo aves ponedoras): si a la finca le falta la ubicación o un galpón, sale **"Completa la información de la finca primero"**, dice qué falta y trae el botón **Datos de la finca** (Dueño y Administrador). A los demás les dice que avisen al Dueño o al Administrador. Una finca que ya tiene alimento o lotes no se bloquea.
- **Sin alimento** (CB-82 y CB-96; aves): si la finca no tiene ningún alimento activo, la pestaña Alimento (de la finca y de cada galpón) es una **pantalla completa**, con el mismo estilo de Galpones sin alimento: ícono, **"Aún no hay alimento registrado"**, "Registra el primer alimento para seguir con los lotes" y el botón grande **Registrar alimento**, que abre la misma ventana de + Tipo de alimento. Quien no puede crear alimento lee "Avisa al Administrador o Zootecnista para que registre el alimento", sin botón. Con un alimento activo vuelve la pantalla normal.
  - Si la finca tiene alimentos, pero todos desactivados, cuenta como sin alimento. En Alimento de la finca sale además **Ver los alimentos desactivados**, para volver a activarlos.
- **Pestañas de Alimento** (19 dic): Alimentos en tarjetas con sus nutrientes en cifras grandes; Consumos con barras y el historial por mes; Bodega con tarjetas de existencias y los movimientos en línea de tiempo; Programa como línea de tiempo por fases; Balance con barras frente al requerimiento.
- Bodega, tipos de alimento y consumo de cada galpón o corral. El consumo vigente se descuenta solo cada día.
- **+ Alimento** (CB-127; antes "+ Tipo de alimento"; en toda la app, lo que era un "tipo de alimento" ahora es un **alimento**): en aves se usa aunque la finca no tenga lotes, y solo lo ven Administrador, Zootecnista y Asesor (CB-63). **CB-153 (21 dic):** el Zootecnista siempre lo tiene, también cuando la finca todavía no tiene ningún alimento (antes, con la pantalla vacía, la franja se quedaba sin el botón y el de la pantalla decía «Registrar alimento»; ahora los dos dicen **+ Alimento**), en **Registrar aves → Consumo** (junto a **Alimento \***) y en **+ Registrar consumo** dentro del galpón. El Zootecnista **no ve ni se le pide el precio por bulto** (CB-27); el Operario ve la lista sin botones para crear, editar o borrar. Ya **no hay campo Nombre del alimento**: el **Nombre completo (con la marca) \*** se escribe en un solo campo (ej.: "Soya Postura Gallina Feliz") y sale en toda la app. El **Tipo** se elige entre los tipos del programa de alimentación de la finca y **no rellena el nombre**. Cada tipo tiene su **color fijo** en toda la app (lista de alimentos, bodega, consumos activos, programa y sugerencia), igual en todas las fincas. Si ya hay un alimento con el mismo nombre completo, avisa y deja guardar si se toca de nuevo. Campos: nombre completo, tipo, proteína, grasa, calcio, fósforo, **Energía metabolizable (kcal/kg)** (CB-34; opcional; 0 o negativo no guarda), precio por bulto (solo quien ve dinero) y peso del bulto. La lista de alimentos muestra los nutrientes: "Proteína 16,5 % · Calcio 4 % · … · EM 2.750 kcal/kg". La EM todavía no entra al balance nutricional.
- **Alimento sin precio** (CB-154, 21 dic): quien no ve dinero (Zootecnista, Operario) registra el alimento sin precio por bulto. Queda con la etiqueta **Falta el precio** (sin cifras) y la entrada de bultos que haga queda con **Falta el costo** (Finanzas no la cuenta). **Quien ve dinero (Administrador y Dueño) recibe el aviso**: en la **campana** («Completar el precio de Soya Postura Gallina Feliz (lo registró Ana el 12 dic)», con cuántas entradas esperan costo) y en **Lo que hay que atender** del Resumen, con **Poner el precio**. Al tocar el aviso o la etiqueta **Falta el precio · completar** se abre el alimento; al guardar el precio, la etiqueta y el aviso desaparecen y **las entradas que no tenían precio pasan a Finanzas** con la fecha de cada entrada. En **Entradas de alimento**, **Falta el costo · completar** abre la entrada para ponerle el precio (también pasa a Finanzas). El aviso sigue en la campana y en Resumen hasta que se complete el precio (un aviso por alimento). Quien ve dinero **no puede guardar un alimento sin precio**: el campo es obligatorio para el Administrador y el Dueño. El alimento sin precio se puede usar en los consumos. Solo avisa al Administrador y al Dueño (no al Contador ni al Asesor).
- **Página de Alimento de la finca (aves)** (rediseño): arriba, franja verde con los botones **+ Consumo**, **+ Entrada** y **+ Alimento** (según el rol). Pestañas: **Inicio**, Alimentos, Consumos, Bodega y entradas, Programa de alimentación y Balance.
  - **Inicio:** un resumen por tema (Consumo, Bodega, Alimentos y Programa), con su cifra principal, hasta 4 renglones, su botón y **Ver … →**.
  - **Consumos:** los consumos activos y el **Historial de consumos** (los últimos 30), agrupado: los consumos seguidos iguales salen en un solo renglón (22 dic).
- **Etapas y gramos de las fases:** las etapas del sistema son Pre-inicio, Iniciación, Crecimiento, Desarrollo, Pre-postura y Postura; con **Otra (escribirla)** la finca pone la suya. Cada fase puede llevar **Gramos por ave al día**: si los tiene y tiene semanas, son los que la app usa para sugerir y comparar; si no, los de la guía. Las etapas propias también salen como tipo en **+ Alimento** (color gris).
- Los tipos de alimento se muestran como un punto de su color y el nombre.
- **Programa de alimentación** (rediseño del 19 dic y por pasos desde CB-155, 21 dic; Administrador, Zootecnista y Asesor lo manejan, los demás lo ven). Se arma en tres pasos y **las pantallas salen conforme se completan**:
  - **Paso 1 · «¿Qué líneas genéticas maneja tu finca?»:** en una finca que todavía no tiene líneas (ni galpones con línea) es lo único que sale. Se marcan las líneas y **Guardar y seguir**. Lo puede completar el **Zootecnista, el Administrador o el Dueño**; los demás ven «Avisa al Administrador o al Zootecnista». Una finca que ya tenía líneas o galpones con línea **no repite** los pasos.
  - **Paso 2 · «Deja activa la guía de cada línea»:** para cada línea, las guías registradas (la oficial viene sugerida y elegida; las propias, si hay). **Dejar Activas y ver el programa** las guarda. Después se cambia en el **Banco de Guías**, tocando la guía que se quiera usar. Solo sale si ninguna línea tiene guía activa; si solo falta una línea, la pantalla de esa línea lo pide ahí mismo.
  - **Paso 3 · el programa:** un botón grande por **cada línea de la finca**, con cuántos galpones tiene. **No salen las guías de otras líneas** ni el desplegable **Otras Guías** (ya no existe). De cada línea sale **una sola guía: la activa** (CB-162). Si un galpón usa otra, aquí igual se ve la activa y la otra dice «En 1 galpón» en el Banco.
  - El programa se ve en dos bloques, **Levante** y **Postura**, una fila por fase: **semanas**, alimento, **g por ave al día**, **peso del ave** al terminar la fase, **cambio de alimento** (al pesar X g en levante; en qué semana en postura), la nota y **Aquí hoy**. Debajo, **Ver Semana por Semana**: tabla con alimento, gramos, peso, postura y peso del huevo de cada semana. Arriba sale la fuente y **Abrir la Guía Oficial**.
  - **«+» para agregar una línea** (CB-157): al final de la fila de líneas hay un cuadro con un **+**, del mismo tamaño que los de las líneas. Abre la lista de las que faltan; se toca una y queda en la fila. Lo usan el Zootecnista, el Administrador y el Dueño. Configurar sigue quitando líneas.
  - Tres botones pequeños: **Banco de Guías**, **Agregar Guía** y **Configurar** (los dos de edición, solo para Administrador, Zootecnista y Asesor). Desde CB-158 están **fuera de la tarjeta de la guía**, arriba a la derecha, a la altura de las líneas (en celular, en su propia fila). La tarjeta solo muestra la guía: nombre, estado, fuente y fases. La guía activa se cambia **solo en el Banco**.
  - **Banco de Guías** (CB-164): separado **por línea genética**; las líneas de la finca salen primero y abiertas, las demás al final y cerradas. Cada fila lleva el nombre y sus iconos:
    - **Ojito:** abre el detalle de la guía. **Lápiz:** cambia el nombre (obligatorio y sin repetir) y las fases. **Papelera:** la elimina, con confirmación. Lápiz y papelera no salen en las oficiales.
    - La papelera no elimina una guía que usa un galpón ni la activa de la línea, y dice por qué («No se puede borrar: la usa Galpón D…»).
    - **Tocar el resto de la fila** pregunta «¿Dejar «X» como la guía activa de ISA Brown?», Sí o No. Con Sí queda activa para la línea y para los lotes nuevos. **Los galpones que ya usan otra guía no cambian** (eso se hace en Configurar galpón); los que no tenían guía toman la activa. Tocar la que ya está activa no hace nada.
    - La activa sale sombreada en verde con **En uso**. La única etiqueta es **Oficial** (ya no hay «Propia» ni el botón «Dejar Activa»). Una guía que usa un galpón sin ser la activa dice «En 1 galpón».
    - El Asesor agrega, edita y elimina guías propias, pero no cambia la activa (la cambian Dueño, Administrador y Zootecnista).
  - **Agregar Guía** pregunta **«¿Cómo quieres hacer la guía?»**: **En base a una guía oficial**, **Desde cero** o **Desde un documento**. En base a una oficial (CB-157): se elige la guía, se le pone nombre y con **Seguir a las Fases** se abren **sus fases para editarlas antes de guardar** (semanas, tipo, peso de cambio, nota; agregar o quitar fases). **Guardar Guía** crea la copia; la oficial no cambia. Sin tocar nada, la copia queda igual. Al cancelar no queda nada. Desde cero: se escriben las fases. En todos los casos el **Nombre de la guía** es obligatorio y no puede repetir otro (ni el de una oficial; sin importar mayúsculas ni tildes). La guía nueva queda en el Banco de Guías.
  - **Desde un documento** (CB-163; **la lectura con IA está publicada pero todavía no activa**: por ahora «Leer Documento» dice que no está disponible y deja llenar a mano): se elige la **línea genética**, el **nombre** y el **documento** (PDF de hasta 4 MB, foto o Excel .xlsx; puede estar en inglés). Con **Leer Documento** una IA lo lee y llena las fases: semanas, tipo de alimento, gramos por ave al día, peso del ave, cambio de alimento y nota. Las fases quedan en pantalla para revisarlas y **nada se guarda hasta tocar Guardar Guía**. Lo que el documento no dice queda **vacío y marcado «Falta»**; no se inventa ni se completa con la guía oficial. Si trae varias líneas, pregunta cuál usar. Libras y kilos se convierten a gramos y queda dicho en la nota; de un rango queda el promedio, con el rango en la nota. Si no se puede leer, lo dice y deja **Llenar las fases a mano**. El documento no se guarda. Lo usan los mismos que Agregar Guía.
  - **Configurar** (CB-162): solo las líneas genéticas de la finca: se quitan y agregan; **al quitar una línea que tiene un galpón con su guía activa avisa antes** y pide tocarla otra vez. Las fases ya no se editan aquí: se editan con el lápiz del Banco. «Duplicar esta Guía» salió: se hace con Agregar Guía → En base a una guía oficial.
  - Ya no están: Comparar con otro programa, Quitar suelto, ni el selector por galpón debajo.
  - Los tipos que ofrece **+ Alimento** salen de los programas que usan los galpones y de los programas propios de la finca.
- **Líneas genéticas de la finca** (19 dic): se marcan en el **paso 1** del programa o en Configurar (CB-155: las guardan el Dueño, el Administrador y el Zootecnista). Con ellas marcadas, el programa, Registrar aves, Configurar galpón y los selectores de guía solo muestran esas líneas. Sin marcar nada: el programa muestra las de los galpones con aves y los formularios, todas.
- **Sugerencia de alimento al poner un consumo** (CB-128; **+ Registrar consumo**, **+ Agregar consumo** y el paso de consumo de **Registrar aves**): una ventana dice qué tipo le toca al galpón: "Para este galpón (aves de 8 semanas, último peso 660 g) el alimento indicado es Desarrollo". Sale de la fase del programa de la semana de vida (regla CB-101); si la fase cambia por peso y el último peso ya lo alcanzó, sugiere la siguiente. El peso es el del último pesaje; si no hay, el peso promedio al llegar; si tampoco, solo la edad. Muestra los alimentos de la finca de ese tipo (con su color) para elegir con un toque; si no hay, lo dice y ofrece **+ Alimento**. No bloquea: se puede elegir otro. Un lote en postura recibe la fase de postura que le toca.
- **Las dos ayudas del consumo** (CB-138): al **Registrar aves → Consumo**, **+ Registrar consumo** y **+ Agregar consumo** salen el recuadro del **alimento indicado** y **«La guía dice X g por ave. Usar»** (Usar pone el dato en el campo, en gramos por ave o en kg del galpón). Tienen programa y guía: **Hy-Line Brown, Lohmann Brown, ISA Brown, Bovans Brown y Babcock B-380**; **Otra** no tiene. **ISA, Bovans y Babcock** (19 dic) usan las guías de producto oficiales de Hendrix Genetics (L6230-1, semanas 1–100) y las fases de su guía de nutrición 2025: Iniciación 1–5, Crecimiento 6–10, Desarrollo 11–16, Pre-postura 17, Postura 1 18–40, Postura 2 41–65, Postura 3 66–90 y Postura 4 desde la 91. Babcock B-380 usa la guía que el fabricante publica como Babcock Brown.
- **Registrar entrada** (Inventario de Alimento; CB-69 y CB-70): **Proveedor \*** (CB-83, reemplaza CB-80; **obligatorio**, CB-133: sin él dice «Escribe el proveedor para controlar el precio»): sale **vacío**. Al tocarlo o escribir sugiere los proveedores de la finca que coinciden, el usado hace menos primero, y al tocar uno se pone; debajo, **Recientes** para elegir con un toque. Nada viene puesto. Uno nuevo queda recordado ("Nuevo: queda recordado para las próximas veces"). Escrito casi igual a uno recordado (mayúsculas, tildes, espacios) se guarda como el recordado. Ya no está **Dejar como predeterminado**. La lista empezó con los proveedores de las entradas viejas. **Número de factura** (opcional) sale debajo del proveedor en las entradas y en Movimiento de bultos.
- **+ Agregar consumo** (CB-35; Administrador, Zootecnista, Asesor): elige el galpón, el alimento y la cantidad (g por ave al día o kg) sin entrar al galpón. También pide **Rige desde** y **Rige hasta** (CB-64). Queda igual que si se pusiera dentro del galpón (sección 6.4). Avisa si el galpón no tiene aves.

**Inventario** (CB-23, CB-24, CB-108 y CB-109)
- Ya **no** lleva huevo ni alimento: el huevo está en Huevos y el alimento en Alimento. Tampoco salen sus avisos de stock bajo en la campana.
- **Cinco categorías fijas** (CB-108), en este orden: **General**, **Fármacos**, **Desinfectantes**, **Empaque**, **Equipos** (las máquinas; si la finca tiene varias especies, las de la primera) e **Insumos generales**; después, las que cree la finca. Ya no están Insumos, Objetos ni Otros: lo que había ahí (y los ítems sin categoría) pasó a Insumos generales.
- **Campos según la categoría** (CB-108). * = obligatorio; "opcional" sale y puede quedar vacío; "no" ni sale ni avisa:

| Categoría | Ejemplos | Stock mínimo | Vencimiento | Fecha de compra |
|---|---|---|---|---|
| Fármacos | vacunas, antibióticos, vitaminas | sí | sí * | sí * |
| Desinfectantes | desinfectantes, cal, insecticidas, rodenticidas | sí | sí * | opcional |
| Empaque | bandejas, cubetas, cartones, cajas, bolsas, etiquetas | sí | no | opcional |
| Equipos | criadoras, ventiladores, bebederos, comederos, nidos, jaulas, herramientas | no | no | con su formulario (fecha de compra y mantenimiento, CB-25) |
| Insumos generales | cama, gas, dotación y EPP, aseo, repuestos | sí | opcional | opcional |

  - El stock mínimo nunca es obligatorio: en 0 no avisa.
  - En la pestaña de una categoría, la tabla solo muestra las columnas que usa (Mínimo, Vencimiento, Compra). La nueva columna **Compra** es la fecha de compra; no acepta fechas futuras.
- **Agregar categoría:** botón arriba. Pide el nombre y **qué datos piden sus ítems** (CB-108): Stock mínimo, Fecha de vencimiento y Fecha de compra, para marcar; los marcados salen opcionales. Sin ninguno marcado, sus ítems solo piden nombre y cantidad. No deja repetir ni crear "Huevos", "Alimento" o "Equipos". Sale como un cuadro nuevo, vacío. Las categorías propias que ya existían siguen pidiendo los tres.
- **+ Agregar ítem** (CB-109): desde **General**, el formulario empieza por **1. Categoría \*** y sigue con **2. Nombre del ítem \***; los demás campos salen al elegir la categoría y sin categoría no guarda. Debajo de la categoría salen sus ejemplos; sin elegir dice "Si no sabes dónde va, usa Insumos generales". Elegir **Equipos** cierra el formulario y lleva a la pestaña Equipos (+ Registrar equipo). Desde la pestaña de una categoría (**+ Agregar ítem a Fármacos**) ya viene elegida: el título dice "Agregar al Inventario · Fármacos" y empieza por el nombre. Al guardar: "Ítem registrado en Empaque".
- Avisa stock bajo y lo que vence en 30 días, solo en las categorías que usan ese campo.
- **Orden del formulario** (CB-118 y CB-124): en Fármacos, primero **¿Qué tipo de fármaco es? \*** y después **Nombre del ítem** (CB-126: ya no hay campo Mecanismo; lo escrito antes queda guardado pero no se muestra); en las demás categorías empieza por el nombre. Sigue: Cantidad comprada; Unidad de medida; (vacuna) Dosis que trae cada frasco; Precio por unidad y Total de la compra; Stock mínimo; Fecha de compra; Vencimiento; Proveedor; Descripción.
- **Editar un ítem** (CB-119): el **lápiz** de cada fila abre el mismo formulario con los datos puestos; se cambia todo, también la categoría. La cantidad no se escribe a mano: abajo, en **Compras registradas**, cada compra se corrige (cantidad, fecha, precio, total) o se elimina, y el stock y Finanzas se ajustan. Quien no ve dinero no ve ni cambia precios. Pueden editar los mismos que agregan (todos menos el Dueño en "Solo ver resultados"). Cambiar el nombre de una vacuna la enlaza con la del nombre nuevo sin quitar la anterior de la lista.
- **Contenido de cada envase** (CB-125): en **Fármacos** y **Desinfectantes**, cuando la unidad es de envase (frascos, tarros, sobres, galones…), sale **Contenido de cada envase \*** (un número y su unidad: ml, litros, g, kg o dosis; ej. 500 ml). Es obligatorio. En **vacunas** se usa **Dosis que trae cada frasco** (no se pide dos veces). Si el ítem ya se cuenta en ml, litros, g o kg, la unidad misma es el contenido y no se pide.
- **Comparar precios entre proveedores** (CB-125, solo quien ve dinero): el precio por ml, g o dosis = precio de la unidad ÷ contenido (litros y kilos se pasan a ml y g; vacunas, precio por dosis). Los productos se reconocen como el mismo por el **nombre**, sin mayúsculas ni tildes. Al registrar una compra con proveedor (formulario de agregar o **+ Compra**), si ya hay compras de **otro proveedor** del mismo producto, sale un aviso informativo (no bloquea), por ejemplo: «Con Proveedor X el ml cuesta $ 100 (envase de 500 ml a $ 50.000). Con Proveedor Y cuesta $ 160 (envase de 500 ml a $ 80.000). Proveedor X es 37,5 % más barato por ml.» Se compara la última compra de cada proveedor y solo precios de la misma unidad (ml con ml, g con g, dosis con dosis). En **Compras registradas** (al editar el ítem) cada compra con proveedor muestra su **precio por ml, g o dosis**, la más barata sale marcada **Más barata** y abajo va la misma frase de comparación. Quien no ve dinero (Zootecnista y Operario) no ve nada de esto. Sin proveedor o con un solo proveedor, no hay comparación. Lo que ya estaba registrado sin contenido sigue igual; se compara cuando se le ponga el contenido al editarlo (sale un aviso «Falta cuánto trae cada envase»).
- **Precios en todo Inventario, alimento y aves** (CB-133, solo quien ve dinero): la comparación ya no es solo de Fármacos y Desinfectantes. **Empaque, Insumos generales y las categorías propias** comparan el precio **por unidad** (cubeta X $ 450 y cubeta Y $ 520: «Proveedor X es 13,5 % más barato por unidad»). **Alimento:** al registrar una entrada del mismo alimento con otro proveedor, el aviso compara el **precio por kg** (precio del bulto ÷ peso del bulto). **Aves:** al registrar un lote de la misma línea con otro proveedor o incubadora, compara el **costo por ave** (costo del lote ÷ aves facturadas, o contadas si no hay facturadas). **Contenido de cada envase en todas las categorías** (Empaque, Insumos generales y las propias también): si la unidad es un envase (cajas, tarros, bultos…) se pide cuánto trae (ml, litros, g, kg o **unidades**; «10 cajas de 300 cubetas» = 3.000 cubetas); si la unidad ya es la medida, no se pide. El stock se ve en envases y en contenido («15 tarros · 15 litros») y la comparación sale por unidad de contenido (caja de 300 a $ 135.000 = $ 450 por unidad). Las compras de cada proveedor se suman en **Comprado a cada proveedor** (envases y contenido), dentro del desplegable de CB-134. Lo ya registrado sin contenido avisa «Falta cuánto trae cada envase». **Proveedor obligatorio** en toda compra de Inventario, toda entrada de alimento y todo lote de aves (lo escriben todos los perfiles, también los que no ven dinero): sin él no guarda y dice «Escribe el proveedor para controlar el precio». Las compras viejas sin proveedor salen con «falta el proveedor», no se comparan y piden el proveedor al corregirlas.
- **Contenido en todas las categorías** (CB-139, menos Equipos): si la unidad es de envase (cajas, tarros, bultos, frascos, galones, sobres) se pide **Contenido de cada envase**: un número y ml, litros, g, kg, **unidades, cubetas, bandejas o bolsas** (dosis solo en Fármacos). Al escribirlo se ve el total («10 cajas · 3.000 cubetas»). El stock sale en envases y contenido («15 tarros · 15 litros»), el precio por cada uno («$ 450 por cubeta») y lo comprado a cada proveedor. Un ítem viejo sin contenido dice «Falta cuánto trae cada envase» y sigue funcionando; se pide al editarlo. Metros, kg, litros y unidades no piden contenido.
- **Compras de un ítem** (CB-134): al tocar la fila de un ítem en Inventario se **despliegan sus compras** (más reciente primero: fecha, cantidad, total, proveedor, precio por ml, g, dosis o unidad, «Más barata» y la frase de comparación); al tocar de nuevo se cierra. Desde ahí se corrige, se elimina o se agrega una compra con **+ Compra** (mismos permisos que antes; quien solo ve, solo lee). **Editar un ítem ya no muestra las compras.** Un ítem sin compras dice «Aún no hay compras.» Quien no ve dinero ve cantidad, fecha y proveedor, sin precios.
- **Sin nada registrado** (CB-97): si la finca no tiene ningún ítem ni ningún equipo, la pestaña General es una pantalla completa (como la de Alimento): **"Aún no hay nada en el inventario"**, "Agrega tu primer ítem: fármacos, desinfectantes, empaque, equipos o insumos generales" y el botón grande **Agregar ítem**, que abre el formulario de siempre.
  - Una categoría vacía (por ejemplo Fármacos) muestra lo mismo, más corto: "Aún no hay nada en Fármacos" y **Agregar ítem a Fármacos**.
  - Con un ítem o un equipo, General vuelve a la vista normal.
  - Todos los que ven Inventario agregan ítems. El Dueño en "Solo ver resultados" lee "Avisa al Administrador o Zootecnista para que agregue el inventario", sin botón.

**Inventario conectado con Finanzas, vacunas y números** (CB-110, CB-111, CB-113 y CB-114)
- **Miles con punto** (CB-110): Cantidad, Stock mínimo, Precio y Total muestran 5.000 mientras se escribe, en todos los formularios de Inventario y en Registrar animal (peso). Al borrar, el punto nunca se vuelve decimal.
- **Compras** (CB-111): al registrar un ítem con cantidad, y con el botón **Compra** de cada fila, la compra guarda **Cantidad comprada**, **Precio por unidad** y **Total** (cantidad × precio; se escribe uno y sale el otro), **Fecha** (no futura) y **Proveedor**. El total entra a **Finanzas → Costos** en la fecha de la compra, **con el nombre de su categoría de Inventario** (CB-123): Fármacos, Desinfectantes, Empaque, Insumos generales o la categoría propia. Si el ítem cambia de categoría (o la categoría de nombre), sus compras cambian con él. Una compra a crédito cuenta en la fecha de compra.
  - **Presentación:** en Fármacos ya no se pide (CB-118): la dicen el tipo y la unidad; lo que estaba guardado se conserva. **CB-132: el campo Presentación ya no se pide ni se ve en ninguna categoría** (ni en el formulario, ni en la lista); lo que estaba escrito se conserva en la base, oculto. El contenido de cada envase (ml, g, dosis) lo dice el campo de contenido.
  - **Quien no ve dinero** (Zootecnista, Operario): solo registra la cantidad. La fila queda con **Falta el costo**, Finanzas no la cuenta, y el Administrador toca esa etiqueta para completar el precio o el total; ahí entra a Finanzas.
  - Corregir o borrar una compra ajusta el stock y el costo en Finanzas. Los ítems que ya existían no se tocan.
- **Tipo de fármaco** (CB-118, reemplaza la casilla «Es una vacuna»). El tipo decide las unidades:

| Tipo | Unidades |
|---|---|
| Vacuna | frascos (pide **Dosis que trae cada frasco**), dosis |
| Antibiótico | ml, litros, g, kg, frascos, sobres |
| Antiparasitario | ml, litros, g, kg, frascos, sobres, unidades |
| Vitamina y suplemento | ml, litros, g, kg, sobres, tarros, bultos |
| Antiinflamatorio | ml, litros, g, frascos, sobres |
| Otro | todas las de su lista |

  - Los fármacos que eran vacuna quedaron como **Vacuna**; los demás, como **Otro**.
  - **Nombre sugerido para vacunas** (CB-124): con el tipo **Vacuna**, al tocar **Nombre del ítem** salen las vacunas de la lista de la finca: primero las marcadas **Va en el esquema** (con "Del esquema · semana N") y después las demás; al escribir se filtran. Al tocar una, el nombre queda exacto y la vacuna se une a la de la lista. Se puede escribir una vacuna nueva ("Vacuna nueva: queda en la lista de la finca, pero no entra sola al esquema"). Con otros tipos no salen sugerencias. Sugerir no mete la vacuna al esquema (CB-121). Al editar el ítem, el tipo también va primero.
  - **Vacuna** (CB-113 y CB-130): en la compra, quien ve dinero ve el **Precio por dosis** (precio del frasco ÷ dosis del frasco); la lista muestra el stock en frascos **y en dosis** (ej.: "3 frascos · 3.000 dosis"); al programar o registrar una vacunación, y en el Calendario para las vacunas del esquema, si las dosis no alcanzan avisa "Faltan 400 dosis para vacunar las 3.400 aves del Galpón 2" (no bloquea; cuenta solo el stock actual). Un fármaco viejo se marca con **Marcar vacuna** en su fila o editándolo. Registrar una vacunación (Bioseguridad → Vacunaciones) descuenta una dosis por ave del stock (aves ÷ dosis por unidad); corregir o borrar la vacunación devuelve el stock. Si no alcanza, avisa pero deja registrar. Si la vacuna está en Inventario, la vacunación no pide costo (ya se pagó en la compra).
- **Una sola vacuna** (CB-114): la vacuna del esquema, la del Inventario y la de la vacunación son la misma (se unen por el nombre). Al agregarla desde Inventario queda en la lista de vacunas de la finca. **Desde Inventario ya no se vacuna** (CB-161): el botón **Vacunar** salió de la fila; se vacuna en Bioseguridad → Vacunaciones.

**Calendario** (CB-32; en el menú y en la pantalla dice "Calendario"; antes "Calendario sanitario"; sale en fincas con aves)
- Todas las fechas de la finca, **programadas y hechas**: vacunas y siguientes dosis, tratamientos y retiros, dosis por aplicar, eventos clínicos, desinfecciones, **visitas del veterinario**, **pesajes** (hechos y programados), cambios de alimento, inicio de postura, entradas, salidas, vacío sanitario y **ventas** (de huevo y de aves, **sin valores**, para todo el equipo).
- Cada actividad dice **programado** o **hecho**.
- No salen las labores diarias (recolección, lavado de bebederos): esas están en Tareas.
- **Qué ve cada perfil** (CB-116): todos ven sus **tareas** y sus **turnos** (los de quien maneja los galpones: los de todos). Quien maneja los galpones (Dueño, Administrador, Zootecnista, Asesor) ve además vacunas, pesajes (con su responsable), visitas, ventas, entradas y salidas, vacío sanitario, **mantenimiento de equipos** y **vencimientos del inventario**. Quien ve dinero ve las **ventas** y los **pagos de nómina** (el Contador entra al Calendario y ve esto). El Operario y el Recolector solo ven lo suyo.
  - Las **vacunas del esquema** con semana de vida salen programadas por galpón (con la fecha por semana de vida) hasta que se pone la vacuna; las atrasadas dicen "atrasada". **Una vacuna ya cumplida no sale atrasada** (CB-169): ni la que el lote traía al llegar (sale hecha el día de la llegada, «La traían al llegar») ni la que ya se registró. La que toca esta semana sale pendiente, no atrasada. Es el mismo criterio de Por Vacunar.
  - Si el mes no tiene nada dice **Sin actividades este mes** y un botón **Ir a la próxima**; el calendario abre en el mes más cercano con actividades. Si falla la carga, lo dice (antes quedaba en blanco).
  - Lo hecho y lo pendiente se distinguen (hecho / programado). Solo salen los filtros de tipos que existen.
- **Cambios de consumo** (CB-137): cada vez que se anota un consumo con «rige hasta», sale en el Calendario (para quien maneja los galpones).
- **Filtro por tipo de actividad:** se eligen uno o varios (se suman); "Todas" quita el filtro. **Con un filtro, la tarjeta de la derecha lista todas las actividades de ese tipo, de todas las fechas** (las próximas primero, luego las pasadas): fecha completa, programada o hecha y galpón; al tocar una, el calendario va a su mes. La cuadrícula sigue mostrando solo el mes. Vacío: «No hay actividades de este tipo.» Además, el filtro por galpón. Por mes o en lista ("Lo que viene").

---

## 13. Finanzas, Reportes y Equipo

**Finanzas** (Administrador, Contador, Asesor)
- **Cómo se ve** (19 dic): franja verde con el título y los botones **Registrar costo** y **Registrar venta**, las 4 cifras grandes (Ventas, Costos, Utilidad, Margen) montadas sobre la franja, y debajo las pestañas, los filtros y las tablas.
- **Proveedores** (19 dic, pestaña nueva; «Con quién sale más barato»): junta todas las compras de la finca, sin importar la fecha, y compara el **último precio de cada proveedor** por cada cosa: insumos, vacunas y fármacos del Inventario (por ml, g, dosis o unidad), alimento de todas las especies (por kg), aves y pollitos (por ave) y vacunaciones pagadas sin inventario (por ave). Arriba dice qué proveedor es el más barato en más cosas; abajo, cada producto del más barato al más caro, y lo comprado a un solo proveedor. No compara gastos sueltos ni medicaciones sin inventario (no tienen cantidad). Lo mismo se reconoce por el nombre. El aviso al guardar sale también al crear un lote de pollo y en las entradas de alimento de cerdos y pollo.
- **General:** Ventas, Costos, Utilidad = ventas − costos, Margen = utilidad ÷ ventas × 100, la utilidad mes a mes y el costo por huevo de cada galpón.
- **Costos:** arriba, «En qué se va la plata»: solo las categorías con gasto, de mayor a menor, con barra y porcentaje; al tocar una se filtra la tabla. Ventas tiene lo mismo («De dónde entra la plata»). Categorías: Pollitas/Lechones/Pollitos (compra de animales), Alimento, Servicios públicos, Mano de obra, Mantenimiento, Sanitario, Equipos, las categorías de Inventario que tengan compras (CB-123: Fármacos, Desinfectantes, Empaque, Insumos generales o las propias) y Otro. **Sanitario** queda para vacunaciones, tratamientos y desinfecciones registrados en los galpones. Los costos generales de la finca se reparten entre los lotes.
- **Ventas:**
  - el huevo cuenta cuando se paga, en la fecha del pago;
  - aves, gallinaza y otros cuentan el día de la venta;
  - cerdos y pollo cuentan el día de la venta.

**Reportes**, la pestaña **Análisis** de Galpones y **Estadísticas** de cerdos y pollo (Administrador, Zootecnista, Contador, Asesor)
- **Producción:** huevos, postura promedio, peso promedio, mortalidad del período y animales.
- **Alimento:** alimento consumido, por ave o animal, costo del alimento y balance de la dieta. En cerdos usa lo **comido**.
- **Rentabilidad:** ingresos, costos, utilidad, margen y costo por huevo (solo quien ve dinero).
- **Sanidad:** eventos clínicos, muertos, causa principal y huevo roto, sucio o deforme.
- Cada cifra compara con el período anterior. Se exporta a Excel.

**Equipo** (antes "Operarios", CB-10; Administrador). En el menú dice **Equipo** para el Administrador, **Nómina** para el Contador y **Mis tareas** para Operario, Zootecnista y Recolector. Pestañas: Turnos, Tareas y Nómina.
- **Personas** (CB-167): una **tarjeta por persona** (en celular, una debajo de otra) con la inicial y el nombre, rol o categoría (se cambia ahí mismo), Elegir secciones, correo, pago y estado. **Tocar el nombre abre su perfil** (Dueño y Administrador): progreso de 30 días, estrellas, tareas, puntualidad, turnos, barras por semana, historial de nómina, turnos y tareas, solo para ver. Si no tiene pago ni turnos, no salen nómina, estrellas ni turnos; si está desactivada, lo dice. Ya no hay "Cargo / función" (CB-11). Desde el 22 dic las acciones de cada persona están en el menú **⋯**: Editar, Ver contraseña temporal, Dar contraseña nueva, Desactivar y **Eliminar del equipo** (CB-08): solo lo ve el Dueño; avisa cuántas tareas pendientes tiene la persona, que quedan sin responsable. Saca a la persona de la finca; su cuenta sigue y se puede volver a agregar.
- **Categorías propias** (CB-11): en el rol de cada persona, "+ Nueva categoría…" pide un nombre (ej: Aseador) y las pantallas que ve. Quien tiene la categoría ve solo esas pantallas y su nombre sale en el menú. No se borra una categoría que alguien tiene.
- **+ Agregar persona:** crea la cuenta con un rol y muestra el correo y una **contraseña temporal**. Si el correo ya tiene cuenta, la agrega a la finca y le dice que entre con su contraseña de siempre. Si ya está en la finca, lo avisa.
- **Contraseña temporal:** solo la ve el Administrador, oculta hasta tocar **⋯ → Ver contraseña temporal**. **Dar contraseña nueva** crea otra. Cuando la persona pone la suya, esa opción desaparece.
- **Primera entrada:** quien entra con la contraseña temporal va a **"Pon tu contraseña"** y no puede usar la app hasta poner una suya (mínimo 8 caracteres, repetida). Después entra directo.
- **Código de la finca** (CB-20): ya no ocupa la pantalla; se abre con el botón **Código de la finca**. Cada código lleva rol o categoría, vence en (1, 7 o 30 días, o sin vencer) y cuántas personas. Cada código se puede Pausar o **Borrar**. Quien ya entró con un código sigue en la finca.
- **Crear cuenta con código:** si el correo ya tiene cuenta, dice "Ya existe una cuenta con ese correo" y que entre por Iniciar sesión.
- **Turnos** (CB-88 a CB-91, CB-99 y CB-100; todas las especies): **+ Registrar turno** pide:
  - **Persona \*:** la lista muestra el nombre (CB-88). Si dos se llaman igual, sale también su rol y su correo. Solo salen las personas activas.
  - **Desde:** no se escribe (CB-90). Es la **fecha de inicio del trabajo** de la persona (ver Nómina → Contrato), de solo lectura. En término fijo dice además hasta cuándo (el fin del contrato). Si a la persona le falta esa fecha, dice "Falta su fecha de inicio del trabajo" con el enlace **Completarla**, y no guarda el turno.
  - **Días del turno \*:** siete botones con la letra, **L M X J V S D** (CB-103), que se activan y desactivan al tocarlos; al pasar el mouse dicen el día completo. Sin ningún día marcado no guarda.
  - **Entrada \*** y **Salida** (CB-91; antes "Hora inicio" y "Hora fin"), por separado. Son **campos de hora** (CB-106, reemplaza lo de CB-105): al tocarlos se abre el selector de hora (en el celular, el reloj del teléfono) y debajo se ve la hora con am o pm, por ejemplo **4:00 am** o **5:00 pm**. Se elige o se escribe en el campo (hora, minutos y am/pm). Ya no se escriben números sueltos; al **pegar** una hora ("20", "8 pm", "20:30", con espacios o saltos de línea) la toma bien. Si quedó a medias: "Completa la hora, con minutos y am o pm". Un turno que cruza la medianoche (10:00 pm - 6:00 am) se acepta. Lo mismo al agregar y al editar. Los turnos guardados se ven igual. Ya no pide **Área** (CB-100); lo que se había escrito se queda guardado, pero no se muestra.
  - El turno se repite cada semana en los días marcados, desde el inicio del trabajo. En término fijo llega hasta el fin del contrato; en los demás, no tiene fin. Una persona puede tener varios turnos (por ejemplo, uno de mañana entre semana y otro de tarde el sábado). Los festivos no se manejan aparte.
  - La lista tiene las columnas **Persona**, **Días** y **Horario** (CB-99 y CB-100). **Días**: las siete letras **L M X J V S D** (X es miércoles), con las del turno resaltadas en verde y las demás apagadas; ya no sale la fecha "desde" (está en Nómina → Contrato). **Horario**: entrada y salida juntas, "4:00 am - 5:00 pm" o "6:30 am - 2:30 pm"; sin salida, solo la entrada ("10:00 pm"); si cruza la medianoche se ve igual ("10:00 pm - 6:00 am"). Ya no hay columna Área. Cada turno tiene un botón para borrarlo.
  - **Editar turno** (CB-104; quien ve Turnos: Dueño y Administrador): el lápiz de cada turno abre el mismo formulario con lo que tenía (la persona no se cambia). Se cambian los días, la entrada y la salida, con las mismas validaciones. **El cambio vale desde hoy**: si el turno ya venía corriendo, el de antes queda cerrado ayer (la Nómina de los días pasados no cambia) y sigue uno nuevo desde hoy; si aún no empezaba, se corrige tal cual. Dice "Turno actualizado". Los turnos viejos de una sola fecha y los de personas desactivadas no tienen lápiz.
  - Los turnos de antes, de una sola fecha, se conservan y dicen "Solo el 3 dic 2026".
  - En Nómina, los días y las horas cuentan cada día de turno dentro del periodo elegido.
- **Tareas:** con galpón o nave, hora, urgencia, repetición diaria o semanal (al completarla se crea la siguiente) y **Descripción** (CB-21; antes "Notas"), que la persona ve en Mis tareas. Filtros Hoy y atrasadas, Próximas, Hechas y Todas.
  - **Asignar a \*** (CB-93): obligatorio al crear o editar una tarea ("Elige a quién se le asigna la tarea"). Las tareas viejas sin designado las sigue completando cualquiera del equipo.
  - **Quién la completa** (CB-93): solo la persona designada, desde Mis tareas (o desde Tareas si es ella misma, por ejemplo el Administrador con una tarea suya). El Dueño y el Administrador ven un círculo con el estado (vacío o con chulo), sin casilla.
  - **Labor con los animales** (CB-30 y CB-92): ya no se pregunta "¿Es una labor con los animales?". La app la reconoce sola por lo que dice la tarea ("Vacunar el galpón" → Vacunación; también recolección, pesaje, desinfección y tratamiento), sin mostrar nada al crearla. La tarea que se repite y las tareas viejas conservan su labor.
  - Las tareas que son una labor no se chulean: tienen los botones **Iniciar …** y **Finalizar …**, solo para la persona designada. Al finalizar, la tarea queda hecha. Las demás tareas tienen su casilla.
  - **Ya se hizo, sin medir:** marca la tarea hecha sin horas. Solo la ve la persona designada (CB-93). No cuenta en los promedios.
  - **La inicié por error:** borra el inicio y la tarea vuelve a estar pendiente.
  - **Una labor a la vez por persona:** al iniciar otra sale "Ya tienes una labor en curso: finalízala antes de iniciar otra". La que quedó abierta otro día no bloquea las de hoy.
  - **Si olvida Finalizar:** la labor queda en curso y sale en rojo en Tareas y en la campana desde las 6:00 p. m. Si la finaliza otro día, la app le pregunta a qué hora terminó y queda marcada "hora de fin escrita después".
  - Vale para todas las especies. Los botones dentro de los formularios son solo de aves ponedoras.
- **Nómina** (CB-22; Administrador, Contador, Asesor). El Contador no ve las contraseñas.
  - **Desempeño:** Persona, Tareas hechas, A tiempo, Atrasadas, Días · horas, por semana, quincena, mes u otro periodo.
  - **Duración de las labores** (CB-30; en Desempeño): por cada labor, Veces, **Duración promedio**, La más corta y La más larga, de todo el equipo o de una persona. **Duración promedio = suma de las duraciones ÷ veces**, solo con las labores finalizadas. Debajo, cada labor con fecha, persona, galpón, inicio, fin y duración. El Excel trae las hojas Duración promedio y Labores.
    - **Corregir** (Administrador y Zootecnista): cambia el día, la hora de inicio y la de fin, o la anula. Queda "corregida por …". No acepta horas futuras ni más de 24 horas. El Contador y el Asesor solo las ven.
    - Todavía no se cruza con la producción: cada labor guarda el lote de aves del galpón para hacerlo después.
  - **Pago** (solo quien ve dinero): Contrato y pago, Toca pagar, Pagado, Saldo y el botón **Pagar** (monto y "pago completo"; acepta pagos por partes y avisa si se paga de más). **Saldo = toca pagar − pagado** en el periodo elegido.
  - **Fecha del pago** (CB-107): Pagar trae **Fecha del pago**, que sale con **hoy**, se cambia a un día pasado y el botón **Hoy** la vuelve a hoy. No acepta fechas futuras ("La fecha del pago no puede ser futura") ni antes del inicio del trabajo de la persona ("Es antes del inicio del trabajo (1 feb 2026)"); la base de datos también lo revisa. Debajo de **Pagado** salen las fechas: "el 10 dic" o "los días 10 dic, 14 dic". El Excel de Pago trae la columna **Fechas de pago**.
  - El pago cuenta en el **periodo que se está pagando** (el que está elegido al tocar Pagar), aunque su fecha caiga después: así una quincena pagada el día 16 queda saldada.
  - **Cada pago entra a Finanzas** (CB-107, decisión de José; antes no entraba, CB-22) como costo de **Mano de obra** de **toda la finca**, **en la fecha del pago**, con la descripción "Nómina · María Gómez · del 01/12/2026 al 14/12/2026". Un pago por partes entra parte por parte, cada una en su fecha. Si un pago se corrige o se borra en la base, Finanzas se ajusta solo. Hasta hoy no había pagos anotados, así que no hubo nada viejo que pasar.
  - **Pago atrasado:** sale cuando el periodo ya terminó y queda saldo.
  - **Fecha de inicio del trabajo** (CB-89; todas las especies y **todos los tipos de contrato**, también "Sin anotar"): obligatoria en Agregar persona y en Editar ("Pon la fecha de inicio del trabajo"). Es el día en que la persona empezó o empieza a trabajar, distinto del día en que se registró en la app: se acepta una fecha pasada o futura. Es la misma fecha de inicio de CB-61, ahora para todos.
    - Sale en Pago ("Inicio del trabajo: 14 dic 2026"), en el Excel de Pago (columna Empieza) y en el perfil de la persona (Mis tareas). Es la fecha desde la que corren sus turnos (CB-90).
    - Las personas que ya estaban sin esa fecha la piden la próxima vez que se edite a la persona.
  - **Contrato a término fijo** (CB-61): además pide **Fecha de fin**, obligatoria. Si el inicio es después del fin, no guarda: "La fecha de inicio no puede ser después de la fecha de fin". El mismo día sí se acepta (1 día).
    - En Pago sale "1 feb 2026 → 31 ene 2027 · 12 meses". La duración cuenta el primer y el último día, en meses y días.
    - Los contratos viejos sin inicio siguen igual ("Termina: …" o "Vencido el …") hasta que se edite a la persona.
    - Las fechas las ve quien ve Pago y la propia persona en su perfil.
  - Los pagos de nómina todavía no entran a Finanzas.
- **Mis tareas** (Operario, Zootecnista, Recolector): su perfil (con su **Inicio del trabajo**), su calendario de turnos (los días con su letra y el Horario, como en Turnos) y sus tareas, con la casilla y los botones Iniciar y Finalizar (CB-30). El Zootecnista ve además **Labores del equipo, últimos 15 días**, para corregir las horas.

**Arrancar con datos viejos** (Administrador): asistente para cargar el historial de una finca (lotes, cerdas, partos) sin ventas.

---

## 13.1 Panel del equipo Engranja (/empresa)

Solo para Samuel y José (19 dic). Con otra cuenta sale «Esta cuenta no tiene acceso», con los botones **Cambiar de Cuenta** e **Ir a la App**. Entra la cuenta que se enlaza a mano en la base; no basta con registrarse con el correo. Al iniciar sesión, el equipo llega a este panel; **Ir a la app** lleva al Resumen.
- **Resumen:** fincas creadas, activas en 7 días, aves, prospectos abiertos, embudo, próximos pasos y metas.
- **Fincas:** todas las de la app, de consulta, con dueño, aves, personas y último registro. Se anota su estado (Sin clasificar, Cliente, Piloto, De prueba, Inactiva) y notas.
- **Prospectos:** persona, finca, celular (abre WhatsApp), correo, municipio, especie, animales, etapa (Nuevo, Contactado, Demostración, Propuesta, Ganado, Perdido), próximo paso, fecha y responsable.
- **Plan 2027:** misión, visión, valores y metas con su avance. Lo cargado es un borrador para cambiar.

---

## 14. Lo que depende de la fecha de hoy

Se calcula con la fecha **real** del celular o computador, no con la del registro. En una granja simulada atrasada no cuadra con el día simulado y **no es una falla**:
- **Cerdos:**
  - día de gestación, días de lactancia y estado de la cerda (en cuarentena, vacía, en recuperación);
  - cuándo salen "Pasar a parideras", "Registrar parto", "Faltan N días para el parto" y las alertas de celo, destete y parto;
  - "Falta el registro de ayer";
  - mortalidad de "esta semana" (los últimos 7 días), consumo bajo y temperatura (último registro de hoy o ayer);
  - la tasa de parto (solo servicios con 114 días cumplidos a hoy);
  - la hora de inicio que propone Registrar Parto.
- **Aves:**
  - el Resumen semanal llega hasta hoy: los días sin registro cuentan aves pero no huevos;
  - recolección pendiente hoy;
  - avisos de postura, salida y venta;
  - postura menor de 70 % después de 6 semanas de postura (semanas contadas a hoy);
  - medicamento en retiro;
  - los avisos de la campana y la fecha de la tarea del consumo por vencer (2 días antes; si ya pasó, hoy). El **bloqueo** de Registrar día no: usa la fecha del día que se registra.
- **Aves (programado):**
  - "Próximo pesaje … (atrasado)" y los avisos de la campana de pesajes y visitas del veterinario (desde 2 días antes);
  - la fecha que propone Programar próxima visita sin visitas anteriores (hoy + frecuencia) y Programar pesaje sin pesajes (hoy + frecuencia);
  - no deja programar visitas ni pesajes antes de hoy.
- **Labores con los animales** (todas las especies): el inicio y el fin son la hora **real** en que se toca el botón. En una granja simulada atrasada, el Administrador o el Zootecnista les pone el día y las horas con Corregir. También dependen de hoy el recordatorio y el aviso de labor sin finalizar.
- **Equipo:** "Pago atrasado" (periodo terminado con saldo) y "Vencido el …" del contrato a término fijo.
- **Pollo:** días de vida y estado de los pesajes programados.
- **Todas:** "Registros del mes" y "este mes" son el mes real.

## Preguntas abiertas para José

Cada una se contesta con sí/no o con A/B. Entre paréntesis, lo que hace la app hoy.

**De CB-61 a CB-66**

1. **CB-61 · Contrato por vencer:** ¿la campana avisa cuando un contrato a término fijo está por terminar? Sí, cuántos días antes / No (Hoy: no)
2. **CB-61 · Contratos viejos sin fecha de inicio:** ¿basta con pedirla la próxima vez que se edite a la persona? Sí / No, hay que completarlos todos (Hoy: sí)
3. **CB-62 · Paso 1 del registro:** ¿basta con la ubicación y un galpón para darlo por hecho? Sí / No, qué otro dato (Hoy: sí)
4. **CB-62 · Ocultar los pasos:** ¿se pueden ocultar a mano antes de completarlos? Sí / No (Hoy: no)
5. **CB-62 · Cerdos y pollo:** ¿hacemos los mismos pasos para esas especies? Sí / No (Hoy: no, solo aves ponedoras)
6. **CB-63 · Registrar aves:** ¿el alimento, el consumo y "Rige hasta" son obligatorios al registrar las aves? Sí / No (Hoy: sí; antes eran opcionales)
7. **CB-63 · Alimento sin existencias:** si el único alimento no tiene bultos en la bodega, ¿A) solo avisa o B) bloquea Galpones? (Hoy: A)
8. **CB-64 · Aviso del consumo:** ¿está bien avisar 2 días antes? Sí / No, otro número (Hoy: 2)
9. **CB-64 · Consumos viejos sin "Rige hasta":** ¿A) la campana pide la fecha sin bloquear o B) se bloquean hasta ponerla? (Hoy: A)
10. **CB-64 · Qué se bloquea:** ¿A) solo registrar el día o B) también las otras pestañas del galpón? (Hoy: A)
11. **CB-64 · Bodega con el consumo vencido:** ¿A) sigue descontando el consumo viejo hasta definir el nuevo o B) deja de descontar? (Hoy: A)
12. **CB-65 · Menú plegado en computador:** ¿A) quedan los íconos o B) se esconde por completo? (Hoy: A)
13. **CB-65 · Recordar el menú:** ¿A) por persona en cada dispositivo o B) igual en todos sus dispositivos? (Hoy: A)
14. **CB-66 · Finca con varios dueños:** hoy cada finca tiene un solo Dueño. ¿Debe poder tener varios? Sí / No (Hoy: no)

**Siguen abiertas, de CB-07 a CB-36**

15. **CB-07, CB-66 y CB-94 · Eliminar finca:** ahora que el Dueño y el Administrador también pueden, ¿A) se borra para siempre o B) se archiva unos días y se puede recuperar? (Hoy: A)
16. **CB-10 · Pestaña "Equipos" de las máquinas:** ¿le cambiamos el nombre para no confundirla con "Equipo" (las personas)? Sí / No (Hoy: no)
17. **CB-11 · Cargo viejo:** ¿pasamos el cargo que ya tenía cada persona a una categoría propia? Sí / No (Hoy: no; se guarda pero no se ve)
18. **CB-12 · Operario general:** ¿A) ve lo mismo que hoy (Resumen, Galpones/Naves, Huevos, Alimento, Inventario, Calendario, Historial, Mis tareas) o B) solo Galpones/Naves y Mis tareas? (Hoy: A)
19. **CB-18 · Semana de venta:** ¿unimos "Semana de vida en que se venden" y la "Semana de venta" de las metas en un solo campo? Sí / No (Hoy: no; la de las metas se llena sola)
20. **CB-19 · Aves no vendidas al cerrar el lote:** ¿A) se cuentan como descarte o B) se pregunta al cerrar qué pasó con ellas? (Hoy: no se pregunta nada)
21. **CB-22 · Pagos de nómina:** ya no aplica; con CB-107 cada pago entra a Finanzas como Mano de obra.
22. **CB-27 · Asesor:** ¿sigue viendo el dinero? Sí / No (Hoy: sí)
23. **CB-29 y CB-33 · Aviso de visitas y pesajes:** ¿la campana avisa 2 días antes? Sí / No, otro número (Hoy: 2)
24. **CB-30 · Labores que se miden:** ¿están bien recolección, vacunación, pesaje, desinfección, tratamiento y "otra labor"? Sí / No, cuáles quitar o agregar (Hoy: esas seis)
25. **CB-30 · Dos labores a la vez:** ¿una persona puede tener dos en curso? Sí / No (Hoy: no)
26. **CB-30 · Aviso de labor sin finalizar:** ¿está bien avisar desde las 6:00 p. m.? Sí / No, otra hora (Hoy: 6:00 p. m.)
27. **CB-30 · Labor olvidada de otro día:** ¿A) la misma persona escribe a qué hora terminó o B) solo el Administrador o el Zootecnista? (Hoy: A, y queda marcada)
28. **CB-30 · "Ya se hizo, sin medir":** ¿se puede marcar hecha una labor sin medirla? Sí / No (Hoy: sí)
29. **CB-34 · Energía:** ¿calculamos la energía por ave al día y la comparamos con la guía? Sí / No (Hoy: no)
30. **CB-36 · Kg al día del consumo:** ¿A) se recalculan cada día con las aves vivas o B) quedan fijos desde el cambio? (Hoy: B)

**De CB-67**

31. **CB-67 · Persona que no ha entrado:** ¿A) cuenta solo cuando ya entró a la app o B) desde que se agrega? (Hoy: A, como propusiste)
32. **CB-67 · Cuántas personas:** ¿basta con una además del Dueño? Sí / No, otro mínimo (Hoy: sí)

**De CB-68 a CB-79**

33. **CB-68 · Lista de municipios:** ¿sirve la del DANE? Sí / No, cuál (Hoy: DANE)
34. **CB-68 · Bogotá D.C.:** ¿como departamento con su propio municipio? Sí / No (Hoy: sí)
35. **CB-68 · Cerdos y pollo:** la pantalla es la misma; ¿está bien que también les pida departamento y municipio? Sí / No (Hoy: sí)
36. **CB-69 · Proveedor predeterminado:** ya no aplica; lo reemplazó CB-83.
37. **CB-70 · Factura repetida:** ¿avisa si el número ya se usó en otra entrada? Sí / No (Hoy: no)
38. **CB-70 · Factura en Excel:** ¿se agrega a un Excel de entradas? Sí / No (Hoy: no hay Excel de entradas)
39. **CB-71 · Barra del registro:** ¿se puede cerrar por esa sesión? Sí / No (Hoy: no)
40. **CB-73 · "Kilogramo por ave":** ¿era kg del galpón? Sí / No (Hoy: kg del galpón)
41. **CB-73 · "Igual a la guía":** ¿desde menos de 2 g por ave? Sí / No, otro número (Hoy: 2 g)
42. **CB-74 · Esquema:** ¿A) uno por finca o B) uno por lote? (Hoy: A)
43. **CB-74 · Calendario:** ya no aplica; con CB-114 las vacunas del esquema con semana de vida salen programadas en el Calendario.
44. **CB-74 · Lotes en levante:** ¿la comparación también sale en lotes de levante? Sí / No (Hoy: sí)
45. **CB-75 · Finca sin Administrador:** si el Dueño elige Solo ver resultados, ¿A) solo avisa o B) no lo deja? (Hoy: A)
46. **CB-77 · Galpón en preparación:** ya no aplica; con CB-102 el botón Metas sale con cualquier lote.
47. **CB-79 · Personas en varias fincas:** ¿está bien que cuenten para el paso 4 cuando vuelvan a abrir la finca? Sí / No (Hoy: sí)
48. **CB-80 · Al elegir un proveedor:** ¿se llena algo más, como el último alimento que se le compró? Sí / No (Hoy: no, solo el nombre)
49. **CB-80 · Entrada nueva:** ya no aplica; CB-83 la deja vacía.
50. **CB-81 · "Otra":** ¿A) el + la reemplaza para quien define el esquema y el Operario sigue con "Otra", o B) se quita para todos? (Hoy: A)
51. **CB-81 · Desde el esquema:** ¿la vacuna nueva entra marcada en el esquema? Sí / No (Hoy: sí, se puede desmarcar antes de agregarla)
52. **CB-82 · Botón grande en el galpón:** ¿sale también en Alimento de cada galpón? Sí / No, solo en la finca (Hoy: sí, en los dos)
53. **CB-83 · Listas de proveedores:** ¿A) separadas (alimento y Proveedor o incubadora) o B) una sola? (Hoy: A)
54. **CB-84 · Paso 2:** ¿basta con crear el alimento, sin su primera entrada a bodega? Sí / No (Hoy: sí)
55. **CB-85 · Vacunas que traen:** ¿se saca de "Datos de origen del lote (opcional)" para que se vea sin abrir nada? Sí / No (Hoy: no)
56. **CB-86 · Guía Lohmann en levante:** ya no aplica; CB-98 carga el consumo de la semana 1 a la 19.

**De CB-88 a CB-97**

57. **CB-89 · Contrato por obra o por días:** ¿necesita algo más que la fecha de inicio del trabajo? Sí, qué / No (Hoy: no)
58. **CB-90 · Festivos:** ¿los turnos manejan los festivos aparte? Sí / No (Hoy: no)
59. **CB-90 · Varios turnos por persona:** ¿está bien un turno por grupo de días (por ejemplo, mañana entre semana y tarde el sábado)? Sí / No (Hoy: sí)
60. **CB-92 · Labor sin preguntar:** ¿está bien que la app reconozca la labor por el nombre de la tarea, sin mostrar nada? Sí / No, que se vea qué labor reconoció (Hoy: sí, sin mostrar)
61. **CB-93 · Corregir las horas:** ¿el Administrador y el Zootecnista siguen corrigiendo las horas de las labores de otros? Sí / No (Hoy: sí, queda "corregida por …")
62. **CB-93 · Tareas viejas sin designado:** ¿A) las completa cualquiera del equipo o B) hay que asignarlas primero? (Hoy: A; las nuevas ya piden a quién)
63. **CB-94 · Eliminar personas del equipo:** ¿el Administrador también puede (CB-08)? Sí / No (Hoy: no, solo el Dueño)
64. **CB-94 · Aviso al Dueño:** ¿se le avisa al Dueño cuando el Administrador elimina la finca? Sí / No (Hoy: no)
65. **CB-95 · Otras especies:** ¿está bien quitar Resumen del menú también en cerdos y pollo? Sí / No (Hoy: sí, en todas)
66. **CB-96 · Textos:** ¿están bien "Aún no hay alimento registrado" y "Registra el primer alimento para seguir con los lotes"? Sí / No, cuáles (Hoy: esos)
67. **CB-97 · Inventario vacío:** ¿está bien que cuente como vacío solo si no hay ítems ni equipos? Sí / No (Hoy: sí)
68. **CB-97 · Quién agrega ítems:** ¿A) todos los que ven Inventario o B) solo Dueño, Administrador y Zootecnista? (Hoy: A)

**De CB-98 a CB-100**
69. **CB-98 · Variedad:** ¿tus aves son Lohmann Brown-Classic? Sí / No, son Brown-Lite (la misma tabla trae los valores de Lite) (Hoy: Classic)
70. **CB-98 · Semana 19 a 20:** la guía pasa de 81 g (semana 19, levante) a 115–125 g (semana 20, postura). ¿Está bien así? Sí / No (Hoy: sí)
71. **CB-98 · Respaldo:** ya no aplica; CB-135 quitó la guía de respaldo.
72. **CB-99 · Letras:** ¿te sirven L, M, X, J, V, S, D (X = miércoles)? Sí / No, cuáles (Hoy: sí)
73. **CB-99 · Formulario:** ¿los botones para elegir los días también con una letra? Sí / No (Hoy: no, nombre completo)
74. **CB-100 · Área:** ¿está bien quitarla también del formulario? Sí / No (Hoy: sí)

**De CB-101 a CB-105**
75. **CB-101 · Regla de la semana:** ¿te sirve "semana = días ÷ 7, subiendo" (106 a 112 días = semana 16)? Sí / No (Hoy: sí)
76. **CB-102 · Por qué no salía:** se escondía con el lote en levante. ¿Lo ves ahora en tu galpón? Sí / No, con qué perfil y en qué galpón
77. **CB-104 · Desde cuándo vale el cambio:** ¿A) desde hoy, guardando el turno de antes para la Nómina pasada, o B) corrige todo el turno? (Hoy: A)
78. **CB-104 · Turnos viejos de una sola fecha:** ¿también se editan? Sí / No (Hoy: no, solo se borran)
79. **CB-105 · Formato:** ¿está bien que al salir del campo quede "8:00 pm" aunque se haya escrito "20"? Sí / No (Hoy: sí)

**De CB-106 a CB-109**
80. **CB-106 · Pegar:** ¿dejamos que se pueda pegar una hora ("20", "8 pm") en el campo de hora? Sí / No (Hoy: sí)
81. **CB-107 · Periodo del pago:** ¿A) el pago cuenta en el periodo que se está pagando o B) en el periodo de su fecha? (Hoy: A)
82. **CB-107 · Fecha antes del inicio del trabajo:** ¿A) no deja guardar o B) avisa y deja guardar? (Hoy: A)
83. **CB-108 · Obligatorios:** ¿está bien que en Fármacos el vencimiento y la fecha de compra sean obligatorios, y en Desinfectantes el vencimiento? Sí / No (Hoy: sí)
84. **CB-108 · Stock mínimo:** ¿lo hacemos obligatorio en Fármacos, Desinfectantes, Empaque e Insumos generales? Sí / No (Hoy: no; en 0 no avisa)
85. **CB-108 · Equipos desde General:** ¿está bien que elegir Equipos lleve a la pestaña Equipos con su propio formulario? Sí / No (Hoy: sí)

**De CB-110 a CB-117**
86. **CB-111 · Compras a crédito:** ¿cuentan en Finanzas desde la fecha de compra? Sí / No, desde que se pagan (Hoy: sí)
87. **CB-111 · Ítems que ya existían:** ¿se dejan sin costo? Sí / No, ayudamos a completarlos (Hoy: sí, no se tocan)
88. **CB-111 · Presentaciones:** ¿basta con comprar en frascos, tarros o galones y una nota opcional de presentación? Sí / No, hace falta algo más (Hoy: sí)
89. **CB-111 · Quien no ve dinero:** ¿el Administrador completa el costo desde "Falta el costo"? Sí / No (Hoy: sí)
90. **CB-113 · Una dosis por ave:** ¿está bien descontar una dosis por ave (o la presentación: frasco de 1.000 dosis)? Sí / No (Hoy: sí)
91. **CB-113 · Stock que no alcanza:** ¿A) avisa y deja registrar o B) no deja? (Hoy: A)
92. **CB-114 · Quién recibe la vacuna programada:** hoy sale en el Calendario de quien maneja los galpones. ¿También en Mis tareas de alguien? Sí, de quién / No (Hoy: no)
93. **CB-115 · Operario y pesajes:** ¿el Operario puede registrar el pesaje que le tocó? Sí / No (Hoy: sí)
94. **CB-116 · Contador y Recolector:** ¿está bien que vean el Calendario con solo lo suyo (nómina y ventas / sus tareas y turnos)? Sí / No (Hoy: sí)
95. **CB-117 · Editar equipos:** ¿quién puede editar un equipo? Sí, todos los que ven Inventario / No, solo quienes manejan los galpones (Hoy: todos menos "Solo ver resultados")

**De CB-118 a CB-124**
96. **CB-118 · Mecanismo:** ¿A) es cómo actúa el fármaco o B) cómo se aplica (en el agua, inyectado, en spray)? (Hoy: texto libre, sirve para las dos)
97. **CB-118 · Tipos de fármaco:** ¿está completa la lista Vacuna, Antibiótico, Antiparasitario, Vitamina y suplemento, Antiinflamatorio, Otro? Sí / No, cuál falta o sobra (Hoy: esos seis)
98. **CB-123 · Fármacos y Sanitario:** ¿está bien que Fármacos y Desinfectantes salgan separados de Sanitario? Sí / No, juntos (Hoy: separados)
99. **CB-124 · Sugeridas:** ¿la lista debajo del campo Nombre, con el esquema primero, es lo que querías? Sí / No, cómo prefieres verlas (Hoy: lista al tocar el campo)
100. **CB-120 · Alimento por fase:** la tabla muestra el rango de gramos por ave al día que trae la guía para las semanas de cada fase. ¿Te sirve así? Sí / No, quitarlo (Hoy: se muestra cuando la guía lo trae)
101. **CB-120 · Un programa por galpón:** hoy cada galpón usa su propia copia del programa (la guía no se toca). ¿Prefieres uno solo para toda la finca? Sí, uno para toda la finca / No, uno por galpón (Hoy: uno por galpón)
102. **CB-125 · Desinfectantes y Empaque:** la comparación y el contenido de cada envase también están en Desinfectantes. En Empaque no se pide contenido (el precio ya es por unidad) y no hay aviso. ¿Está bien así? Sí / No, también en Empaque (Hoy: Fármacos y Desinfectantes)
103. **CB-125 · Fármacos ya registrados:** al editar un fármaco que se cuenta por envases, el contenido es obligatorio para guardar. ¿Prefieres que no bloquee el guardado? Sí, que sea obligatorio / No, que solo avise (Hoy: obligatorio)
104. **CB-126 · Mecanismo ya escrito:** el campo se quitó de todas las pantallas; lo que ya estaba escrito se conserva en la base pero no se ve. ¿Está bien o prefieres borrarlo? Sí, solo ocultarlo / No, borrarlo (Hoy: solo oculto)
105. **CB-127 · Nombre del campo:** el campo se llama "Nombre completo (con la marca)". ¿Prefieres otro texto? Sí, ese / No, otro (Hoy: Nombre completo (con la marca))
106. **CB-127 · Colores de los tipos:** Iniciación amarillo, Crecimiento verde, Desarrollo azul, Pre-postura violeta, Postura rosado, sin tipo gris. ¿Te sirven? Sí / No, otros (Hoy: esos)
107. **CB-128 · Peso de cambio:** si el último peso ya alcanzó el peso de cambio de la fase, la sugerencia propone la fase siguiente aunque la semana no haya llegado. ¿Está bien? Sí / No, esperar a la semana (Hoy: propone la siguiente)
108. **CB-129 · Programa propio por finca:** los programas de la finca se comparten entre sus galpones y cada galpón elige uno. ¿Está bien así? Sí / No, uno solo para toda la finca (Hoy: cada galpón elige)
109. **CB-130 · Dosis reservadas:** el aviso de dosis cuenta solo el stock de hoy, sin descontar las dosis de otras vacunaciones programadas. ¿Está bien? Sí / No, descontar las programadas (Hoy: solo el stock de hoy)
110. **CB-131 · Líneas sin guía:** Babcock B-380 y «Otra» no tienen guía de consumo (la app lo dice: «Esta línea no tiene guía de consumo»). ISA Brown y Bovans Brown tienen guía hasta la semana 90 (el límite de sus guías publicadas). ¿Se agregan guías de esas líneas (con fuente) o se deja así? Sí, agregarlas / No, dejar así (Hoy: no se inventó ningún dato)
111. **CB-133 · Mismo producto:** el producto se reconoce por el nombre (sin mayúsculas ni tildes). ¿Está bien o se prefiere elegirlo de una lista? Sí / No, lista
112. **CB-133 · Aves sin costo:** si un lote no tiene costo, no entra en la comparación por ave. ¿Está bien? Sí / No, pedir el costo
113. **CB-136 · En uso por galpón:** el programa en uso se define por galpón (no por finca) y «Usar este programa» pregunta en qué galpones. ¿Está bien? Sí / No, uno solo para toda la finca
114. **CB-137 · Pasadas:** con un filtro, la lista trae también las actividades pasadas, sin límite de fechas. ¿Está bien o solo el último año? Sí / No, solo el último año
115. **Estrellas del perfil:** hoy valen mitad tareas cumplidas y mitad puntualidad en los últimos 30 días; los turnos se muestran pero no puntúan. ¿Está bien? Sí / No, que los turnos también cuenten
116. **Secciones por persona:** marcar una sección deja verla, pero lo que puede registrar sigue saliendo del rol. ¿Está bien? Sí / No, la sección también debe dar permiso de registrar
117. **Programa de alimentación · Comparar:** «Comparar con otro programa» no está; en el **Banco de Guías** se abre una guía a la vez con **Ver**. ¿Hace falta ver dos guías lado a lado? Sí / No (Hoy: no)
118. **CB-138 · Bovans Brown:** resuelto el 19 dic: ya usa su propia guía oficial.
119. **CB-138 · Babcock B-380:** resuelto el 20 dic: usa la guía oficial que el fabricante publica como Babcock Brown (no hay una aparte para B-380). ¿Tu proveedor confirma que sirve? Sí / No, mando la de mi proveedor
120. **CB-138 · Iniciación a las 6 semanas:** depende de la línea: en Hy-Line a las 6 semanas es Iniciación; en ISA, Bovans y Babcock Iniciación llega hasta la semana 5 y la 6 ya es Crecimiento; en Lohmann es Crecimiento. ¿Está bien que mande la guía de cada línea? Sí / No
121. **CB-139 · Unidades de contenido:** se ofrecen ml, litros, g, kg, unidades, cubetas, bandejas y bolsas. ¿Falta alguna? No / Sí, cuál
122. **CB-144 · Guía activa por galpón:** en **Guía Activa** se marcan los galpones donde queda la guía (cada galpón tiene una sola). ¿A) una por galpón, como hoy, o B) una sola para toda la línea? (Hoy: A)
123. **CB-144 · Borrar una guía propia:** no se borra si algún galpón la usa; hay que dejar activa otra antes. ¿Está bien? Sí / No (Hoy: sí)
124. **CB-153 · + Alimento en Registrar aves y en el galpón:** además de Alimento, el botón sale en **Registrar aves → Consumo** y en **+ Registrar consumo** dentro del galpón, para quien maneja los lotes. ¿Está bien? Sí / No, solo en Alimento

125. **CB-154 · Quién recibe el aviso del precio:** hoy solo el Administrador y el Dueño. ¿También el Contador y el Asesor (ven dinero)? Sí / No, solo Administrador y Dueño
126. **CB-154 · Alimento sin precio:** mientras no tenga precio, se puede usar en consumos y el aviso sigue. ¿Está bien? Sí / No, que no se pueda usar hasta tener precio
127. **CB-154 · Costo en Finanzas al completar el precio:** las entradas sin precio entran a Finanzas con **la fecha de cada entrada** (igual que Inventario, CB-111). ¿Está bien? A) con la fecha de la entrada / B) con la fecha en que se completa el precio
128. **CB-155 · Tarea «Completar el precio»:** hoy sale como aviso en la campana y en **Lo que hay que atender** del Resumen, no como tarea en Mis tareas. ¿Está bien? Sí / No, también en Mis tareas del Administrador
129. *(Ya no aplica: CB-164 deja activa la guía con un toque y sin escoger galpones.)*
130. **CB-155 · Líneas que la finca no eligió en el Banco:** salen al final, cerradas (propuesta). ¿Está bien? Sí / No, que se oculten
131. *(Ya no aplica: CB-160 dejó solo el texto con la guía activa.)*
132. **CB-161 · Nombre de la sección:** quedó **Bioseguridad**. ¿Está bien? Sí / No, otro nombre
133. **CB-161 · Esquema de vacunación:** se edita en Bioseguridad y también en Sanitario del galpón (es el mismo). ¿Está bien? A) en los dos, como hoy / B) solo en Bioseguridad
134. **CB-161 · Recolector:** no ve Bioseguridad (antes tampoco veía Sanitario). ¿Está bien? Sí / No, que la vea
135. **CB-161 · Otras especies:** Bioseguridad sale solo en fincas con aves ponedoras; en cerdos y pollo de engorde, Sanitario sigue igual. ¿Está bien? Sí / No, llevarla también a cerdos y pollo
136. **CB-160 · Lote sin guía activa:** se puede registrar; queda sin guía y la toma cuando se deja activa una para su línea. ¿Está bien? Sí / No, que no deje registrar sin guía activa
137. **CB-163 · Rangos del documento:** si la guía dice «90 a 100 g», queda 95 y el rango en la nota. ¿Está bien? A) el promedio, como hoy / B) dejarlo vacío para escribirlo
138. **CB-163 · Documento original:** hoy no se guarda, solo las fases. ¿Está bien? Sí / No, que quede guardado con la guía
139. **CB-164 · Asesor:** agrega y edita guías, pero no cambia la activa. ¿Está bien? Sí / No, que también la cambie
140. **CB-168 · Estadísticas y Análisis:** quedaron en dos pestañas. ¿Está bien? Sí / No, volver a unirlas
141. **CB-169 · Lote que llega mayor sin decir qué vacunas trae:** las vacunas de semanas anteriores salen atrasadas. ¿Está bien? A) sí, como hoy / B) que no salgan
