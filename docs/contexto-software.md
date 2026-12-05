# Contexto del software · En Granja

Qué hace la app: pantallas, campos, roles y fórmulas. Describe la app con el lote CB-07 a CB-36 publicado (menos CB-30), sobre lo que ya estaba (hasta CB-06).

**Publicado el:** 4 de diciembre de 2026

**Cómo usar este archivo**
- Cada sección empieza con `##` y su número. Cuando cambie una pantalla, se manda la sección completa con el mismo nombre para reemplazarla.
- Si la app y este archivo no coinciden, gana la app.
- Los valores "por defecto" son los de una finca nueva. Cada finca los cambia en Parámetros; mira siempre los de la finca de prueba.

---

## 1. Reglas generales

- **No se registran fechas futuras.** Días pasados sí, pero nunca antes de la fecha de entrada del lote o grupo.
- **Un día por lote.** Si el día ya existe, se edita; no se crea otro.
- **La finca actual** se elige arriba. Todo lo que se ve es de esa finca.
- **Varias especies:** si la finca tiene más de una (aves, cerdos, pollo), el menú las separa y el Resumen tiene una pestaña por especie.
- **Nombres según la especie:**
  - con una sola especie, la sección se llama por el lugar: "Galpones" (aves) o "Naves" (cerdos);
  - con varias, por la especie: "Aves ponedoras", "Cerdos", "Pollo de engorde".
- **Números (CB-17):** punto de miles y millones y coma decimal en lo que se ve y mientras se escribe una cantidad (1.250.000 · 38,5). Al escribir, la coma es el decimal; un punto seguido de 1 o 2 cifras también (6.5 = 6,5).
- **Lo que depende de la fecha de hoy** está en la sección 14. En una granja simulada atrasada, esos datos no cuadran con el día simulado y no son fallas.

---

## 2. Roles y permisos

Cada persona tiene un rol o una categoría propia en la finca. Solo el administrador lo cambia (Equipo).

- Si alguien pega la dirección de una pantalla que no le toca, sale "No tienes acceso" con el botón **Ir a mi inicio**. La campana solo le muestra avisos de sus pantallas (CB-12).

| Perfil de la guía | Rol en la app | Secciones que ve |
|---|---|---|
| Dueño | Administrador de finca (propietario) | Todas |
| Administrador | Administrador de finca | Todas |
| Zootecnista | Zootecnista | Resumen, Galpones/Naves, Huevos de la finca, Alimento, Inventario, Calendario, Historial, Reportes, Mis tareas |
| Operario | Operario | Resumen, Galpones/Naves, Huevos de la finca, Alimento, Inventario, Calendario, Historial, Mis tareas |
| Contador | Contabilidad y nómina | Resumen, Reportes, Ventas de la finca, Finanzas, Nómina |
| Asesor o veterinario | Asesor o profesor | Todo menos manejar el equipo (no invita ni cambia roles) |
| — | Recolector | Galpones (solo la pestaña Producción) y Mis tareas. Entra directo a su primera pantalla |
| — | Categoría propia de la finca (ej: Aseador) | Las pantallas que el Administrador marcó al crearla (CB-11) |

**Permisos dentro de las pantallas**
- **Ver dinero** (costos, ventas, precios, utilidad, rentabilidad): Administrador, Contador y Asesor. El Zootecnista y el Operario **no ven ni registran dinero** (CB-27): en vacunación, medicación, desinfección, equipos, entrada y tipo de alimento, registrar y cerrar lotes, lotes anteriores, configurar galpón e inventario no les sale ningún campo de costo o precio, y si el campo es obligatorio para los demás, a ellos no se les pide.
- **Manejar lotes** (registrar aves, cerrar lotes, cambiar la salida, ajustar metas, importar Excel, poner o cambiar el consumo de alimento, programar pesajes): Administrador, Zootecnista y Asesor.
- **Eliminar personas del equipo:** solo el Dueño (CB-08).
- **Eliminar fincas:** solo la cuenta administradora de la plataforma (CB-07). Ni el Dueño ni el Administrador.
- **Configurar la finca** (datos de la finca, galpones, naves, precios del huevo): solo el Administrador.
- **Parámetros de cerdos:** no los ve el Operario.
- **Alertas de cerdos:** el Administrador y el Asesor ven todas. El Operario y el Zootecnista ven las de su trabajo diario (las marcadas para el encargado).
- La base de datos también bloquea el dinero por rol: aunque alguien intente leerlo, no lo recibe.

---

## 3. Finca, galpones y naves

**Crear la finca:** nombre, ubicación (con el clima de la zona), área, especies y sus lugares iniciales (galpones o naves). En aves, opcional: **Precio de venta por huevo** de cada tamaño (C, B, A, AA, AAA, Jumbo), en $ por huevo (CB-09).

**Eliminar finca** (CB-07): Datos de la finca → **Zona de peligro**. Solo la ve la cuenta administradora de la plataforma, en las fincas que tiene a cargo. Muestra lo que se pierde (personas, lotes, registros, ventas) y pide escribir el nombre de la finca. Se borra para siempre, con todo lo de la finca.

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

La portada de la finca. De arriba abajo:
1. **Pendientes de la finca:** las alertas.
2. **Cifras:** animales en la finca, huevos hoy (aves), alimento hoy, postura de hoy (aves), mortalidad y utilidad del mes (solo quien ve dinero).
3. **Dinero:** ingresos y costos (solo quien ve dinero).
4. **Tus galpones / Tus naves:**
   - cada galpón con su anillo de postura;
   - cada nave de cría con "cerdas · x de N jaulas"; cada nave de engorde con "cerdos · x de N corrales".
5. **Radar de galpones** (aves): el perfil de cada galpón frente a la guía.
6. **Alimento en bodega**, **Registros del mes** e **Inventario**.

**Animales en la finca** = aves actuales de los lotes de aves + animales actuales de los grupos de cerdos (el pie de cría cuenta sus cerdas activas) + pollos actuales.

---

## 5. Galpones (aves ponedoras) → Registrar aves

Se abre desde un galpón vacío con el botón **Registrar aves**; la ventana se llama "Registrar aves en un galpón". Lo usan Administrador, Zootecnista y Asesor.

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
| Alimento · Kg al día para el galpón | kg/día | No | Sugiere el consumo con la guía. Si se pone, el galpón ya puede registrar días. Sin alimentos en la finca sale "Primero registra el alimento" con el botón **Registrar alimento**, que lo crea ahí mismo (CB-13). Ya no existe "Otro (escribirlo)" |
| ¿En qué semana de vida empiezan a poner? | semana | No | |
| Semana de vida en que se venden / Semana en que termina la producción | semana de vida | No | Por defecto 16 (venta de pollas) u 80 (fin de producción) |
| Metas del lote | según el propósito | No | Ver abajo |
| Proveedor o incubadora, Factura o remisión, Peso promedio al llegar (g), Uniformidad al llegar (%), Vacunas que traen, Machos en el lote (%), Observaciones | | No | |

- **Semana de venta de las metas** (CB-18): se llena sola con la semana de vida de la salida (fin del ciclo) y se puede cambiar. Si no se toca, sigue a la salida cuando se usa Cambiar la salida.

**Metas del lote según el propósito**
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

**Metas del lote después de registrar** (CB-14): botón **Metas** en Producción (no sale en un galpón en preparación). Muestra la postura esperada de cada semana con la guía al lado ("Guía X %") y **Volver a la guía** por semana. La postura va de 0 a 100 %: fuera de eso no guarda. Con el lote cerrado o sin permiso de manejar lotes, solo se ve.

**Al guardar**
- Se crean tareas: preparar el galpón 2 semanas antes de la postura y preparar la venta 7 días antes, con su lista de chequeo.
- **Acciones del lote → Editar datos del lote** corrige después la llegada, las aves contadas, facturadas y muertas en el viaje, el origen y el costo. Si cambian las aves que entraron, las aves actuales cambian con la misma diferencia.
- **Acciones del lote** también tiene: Cambiar para qué están, Cambiar la salida, Trasladar a otro galpón y Vender aves.
- **Vender aves desde el galpón** (CB-19): propone la cantidad = aves a vender de las metas − las ya vendidas (sin pasar de las vivas) y el precio de venta de las metas. Los dos se pueden cambiar; se puede vender por partes. Rentabilidad usa lo que se vendió de verdad.

---

## 6. Galpones → pestañas del galpón

Pestañas: Producción, Alimento, Ambiental, Sanitario, Equipos, Pesajes, Resumen semanal, Rentabilidad (solo quien ve dinero) y Estadísticas. El Recolector solo ve Producción.

### 6.1 Producción → Registrar día

Antes de registrar días, el galpón necesita un alimento y un consumo por día mayor que cero.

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
- **Alimento:** tipos de alimento, entradas a bodega, consumo diario y programa de alimentación por edad. "Ver o cambiar programa": si es la guía oficial, "Hacer el programa de la finca" crea una copia propia que se puede editar.
  - **Registrar consumo** (CB-36): se escribe en **g por ave al día** o en **kg del galpón**. **kg/día = g por ave × aves actuales ÷ 1.000** (990 aves × 115 g = 113,85 kg). Los kg quedan fijos desde ese día hasta el próximo cambio (no se recalculan solos cuando mueren aves).
  - Solo Administrador, Zootecnista y Asesor ponen o cambian el consumo. El Operario lo ve pero no lo edita.
  - Al cambiarlo, a las personas con tareas de alimentar (las que nombran el galpón; si ninguna lo nombra, todas las de alimentar) les llega una tarea de hoy, urgente: "Galpón A: ahora 110,9 kg/día de alimento". Si nadie tiene esas tareas, avisa para hacerlo a mano.
  - Si el alimento elegido no tiene existencias en la bodega, avisa y deja guardar.
- **Ambiental:** temperatura y humedad interior, amoníaco (NH₃) y CO₂, con el clima de la zona.
- **Sanitario:** vacunas, medicaciones con su período de retiro, eventos clínicos, desinfecciones y veterinarios.
  - **Desinfección** (CB-26): fecha, producto, dosis o dilución, responsable, costo (solo quien ve dinero) y observaciones. Ya no pide ni muestra "Qué previene" (lo ya guardado se conserva, no se ve).
  - **Veterinarios** (CB-28 y CB-29): nombre, teléfono, correo, tarjeta profesional, especialidad, **Frecuencia de visita** (opcional: cada N días, semanas o meses; 0 o negativo no guarda) y notas. La ficha dice "Visita cada 15 días · Última visita · Próxima".
  - **Programar próxima visita:** propone **última visita + frecuencia** (sin visitas, hoy + frecuencia; sin frecuencia, la fecha va a mano). No deja fechas pasadas. La visita sale en el Calendario y en la campana desde 2 días antes.
  - Última visita = el caso más reciente donde el veterinario aparece como encargado, o la última visita programada que ya pasó.
- **Pesajes:** peso de una muestra frente a la guía.
  - **Registrar pesaje** (CB-31): se escribe el **peso de cada ave** en gramos, separados por espacio (acepta coma o punto decimal). La app saca sola: aves pesadas, promedio, mínimo, máximo, **uniformidad** y CV. Ya no se escriben a mano.
  - **Uniformidad (%) = aves con peso entre promedio − 10 % y promedio + 10 % ÷ aves pesadas × 100.** Ejemplo: 960, 975, 1000, 1010, 1020, 1030, 1040, 1050, 1060 y 1150 g → promedio 1.029,5 g, rango 926,6 a 1.132,5 g, 9 de 10 adentro: **90 %**.
  - Con un solo peso no calcula la uniformidad. Un peso en cero, negativo o con letras no guarda. No hay muestra mínima.
  - Los pesajes viejos, anotados solo con el promedio, se quedan así; si se les escriben los pesos, se recalculan.
  - **Programar pesaje** (CB-33; Administrador, Zootecnista, Asesor): **una fecha** o **cada cuánto** (N días o semanas). Con frecuencia, el próximo = último pesaje + frecuencia (sin pesajes, hoy + frecuencia), y al registrar cada pesaje se programa el siguiente. Al registrar un pesaje, los programados hasta ese día quedan hechos. No deja fechas pasadas ni programa en lotes cerrados o vendidos. Sale arriba "Próximo pesaje: …", en el Calendario y en la campana desde 2 días antes.
- **Equipos:** equipos con su estado, bitácora y mantenimientos.
  - **Registrar equipo** (CB-25). Obligatorios: **Tipo, Equipo** (nombre), **Marca, Cantidad** (entero desde 1), **Galpón o lugar de la finca, Estado** y **Costo** (solo para quien ve dinero; a los demás no se les muestra ni se les pide). Opcionales: N.° de serie, Fecha de compra, Próximo mantenimiento y Observaciones.
  - Un registro puede ser de varios equipos iguales: sale "Ventilador norte ×4" y los conteos de la categoría suman la cantidad.
- **Estadísticas:** el tablero de Reportes filtrado al galpón (sección 12).

### 6.5 Alertas de aves
**En el galpón ("Alertas del galpón"):**
- temperatura interior mayor de 30 °C (urgente);
- NH₃ mayor de 25 ppm (urgente);
- postura del último día menor de 70 %, solo después de 6 semanas de postura;
- medicamento en período de retiro;
- equipos con falla.

**En la campana del menú:**
- tareas pendientes y atrasadas;
- stock bajo en inventario;
- mantenimiento de equipos próximo o vencido;
- cambio de fase de alimento (con días de anticipación);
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

## 7. Huevos de la finca y Ventas de la finca (aves)

- **Huevos de la finca:** el saldo de huevo por tamaño = lo puesto por todos los galpones (también los lotes cerrados) − lo vendido.
- **Ventas de la finca** (solo quien ve dinero): ventas y encargos de huevo de toda la finca, por tamaño.
  - Cada cliente puede tener precio propio o contrato. El precio de una venta es el del cliente (si su contrato rige en esa fecha) o, si no, el de la finca.
  - Cada venta puede recibir pagos parciales.
  - Muestra la utilidad estimada de cada venta con el costo por gramo de huevo de la finca.
- **Finanzas cuenta el huevo cuando se paga**, en la fecha del pago.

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
| Precio por lechón y Cliente | $ | Sí si se vende | Hoy se le pide a todos, también a quien no ve dinero (ver Preguntas abiertas, 11) |
| La cerda vuelve a | nave | — | Por defecto la de gestación, en la primera jaula libre |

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
- Bodega, tipos de alimento y consumo de cada galpón o corral. El consumo vigente se descuenta solo cada día.
- **Tipo de alimento:** nombre, marca, tipo, proteína, grasa, calcio, fósforo, **Energía metabolizable (kcal/kg)** (CB-34; opcional; 0 o negativo no guarda), precio por bulto (solo quien ve dinero) y peso del bulto. La lista de alimentos muestra los nutrientes: "Proteína 16,5 % · Calcio 4 % · … · EM 2.750 kcal/kg". La EM todavía no entra al balance nutricional.
- **+ Agregar consumo** (CB-35; Administrador, Zootecnista, Asesor): elige el galpón, el alimento y la cantidad (g por ave al día o kg) sin entrar al galpón. Queda igual que si se pusiera dentro del galpón (sección 6.4). Avisa si el galpón no tiene aves.

**Inventario** (CB-23 y CB-24)
- Ya **no** lleva huevo ni alimento: el huevo está en Huevos de la finca y el alimento en Alimento. Tampoco salen sus avisos de stock bajo en la campana.
- Pestañas: **General**, una por categoría (**Fármacos, Insumos, Objetos** salen siempre, más las que cree la finca), **Otros** (ítems sin categoría, si hay) y **Equipos** (los de todas las especies).
- **Agregar categoría:** botón arriba. Pide el nombre; no deja repetir ni crear "Huevos" o "Alimento". Sale como un cuadro nuevo, vacío.
- **+ Agregar ítem a [categoría]:** desde la pestaña de la categoría ya la trae elegida. El formulario ya no crea categorías.
- Avisa stock bajo y lo que vence en 30 días.

**Calendario** (CB-32; en el menú y en la pantalla dice "Calendario"; antes "Calendario sanitario"; sale en fincas con aves)
- Todas las fechas de la finca, **programadas y hechas**: vacunas y siguientes dosis, tratamientos y retiros, dosis por aplicar, eventos clínicos, desinfecciones, **visitas del veterinario**, **pesajes** (hechos y programados), cambios de alimento, inicio de postura, entradas, salidas, vacío sanitario y **ventas** (de huevo y de aves, **sin valores**, para todo el equipo).
- Cada actividad dice **programado** o **hecho**.
- No salen las labores diarias (recolección, lavado de bebederos): esas están en Tareas.
- **Filtro por tipo de actividad:** se eligen uno o varios; "Todas" quita el filtro. Además, el filtro por galpón. Por mes o en lista ("Lo que viene").

---

## 13. Finanzas, Reportes y Equipo

**Finanzas** (Administrador, Contador, Asesor)
- **General:** Ventas, Costos, Utilidad = ventas − costos, Margen = utilidad ÷ ventas × 100, la utilidad mes a mes y el costo por huevo de cada galpón.
- **Costos:** por categoría: Pollitas/Lechones/Pollitos (compra de animales), Alimento, Servicios públicos, Mano de obra, Mantenimiento, Sanitario, Equipos, Otro. Los costos generales de la finca se reparten entre los lotes.
- **Ventas:**
  - el huevo cuenta cuando se paga, en la fecha del pago;
  - aves, gallinaza y otros cuentan el día de la venta;
  - cerdos y pollo cuentan el día de la venta.

**Reportes** y la pestaña **Estadísticas** (Administrador, Zootecnista, Contador, Asesor)
- **Producción:** huevos, postura promedio, peso promedio, mortalidad del período y animales.
- **Alimento:** alimento consumido, por ave o animal, costo del alimento y balance de la dieta. En cerdos usa lo **comido**.
- **Rentabilidad:** ingresos, costos, utilidad, margen y costo por huevo (solo quien ve dinero).
- **Sanidad:** eventos clínicos, muertos, causa principal y huevo roto, sucio o deforme.
- Cada cifra compara con el período anterior. Se exporta a Excel.

**Equipo** (antes "Operarios", CB-10; Administrador). En el menú dice **Equipo** para el Administrador, **Nómina** para el Contador y **Mis tareas** para Operario, Zootecnista y Recolector. Pestañas: Turnos, Tareas y Nómina.
- **Personas:** nombre, rol o categoría (se cambia ahí mismo), correo, contraseña temporal, pago y estado. Ya no hay "Cargo / función" (CB-11). Botones Editar, Desactivar y **Eliminar** (CB-08): solo lo ve el Dueño; avisa cuántas tareas pendientes tiene la persona, que quedan sin responsable. Saca a la persona de la finca; su cuenta sigue y se puede volver a agregar.
- **Categorías propias** (CB-11): en el rol de cada persona, "+ Nueva categoría…" pide un nombre (ej: Aseador) y las pantallas que ve. Quien tiene la categoría ve solo esas pantallas y su nombre sale en el menú. No se borra una categoría que alguien tiene.
- **+ Agregar persona:** crea la cuenta con un rol y muestra el correo y una **contraseña temporal**. Si el correo ya tiene cuenta, la agrega a la finca y le dice que entre con su contraseña de siempre. Si ya está en la finca, lo avisa.
- **Contraseña temporal:** solo la ve el Administrador, oculta hasta tocar "Ver". **Dar una nueva** crea otra. Cuando la persona pone la suya, sale "Sin contraseña temporal".
- **Primera entrada:** quien entra con la contraseña temporal va a **"Pon tu contraseña"** y no puede usar la app hasta poner una suya (mínimo 8 caracteres, repetida). Después entra directo.
- **Código de la finca** (CB-20): ya no ocupa la pantalla; se abre con el botón **Código de la finca**. Cada código lleva rol o categoría, vence en (1, 7 o 30 días, o sin vencer) y cuántas personas. Cada código se puede Pausar o **Borrar**. Quien ya entró con un código sigue en la finca.
- **Crear cuenta con código:** si el correo ya tiene cuenta, dice "Ya existe una cuenta con ese correo" y que entre por Iniciar sesión.
- **Tareas:** con galpón o nave, hora, urgencia, repetición diaria o semanal (al completarla se crea la siguiente) y **Descripción** (CB-21; antes "Notas"), que la persona ve en Mis tareas. Filtros Hoy, Próximas y Hechas.
- **Nómina** (CB-22; Administrador, Contador, Asesor). El Contador no ve las contraseñas.
  - **Desempeño:** Persona, Tareas hechas, A tiempo, Atrasadas, Días · horas, por semana, quincena, mes u otro periodo.
  - **Pago** (solo quien ve dinero): Contrato y pago, Toca pagar, Pagado, Saldo y el botón **Pagar** (monto y "pago completo"; acepta pagos por partes y avisa si se paga de más). **Saldo = toca pagar − pagado** en el periodo elegido.
  - **Pago atrasado:** sale cuando el periodo ya terminó y queda saldo.
  - **Contrato a término fijo:** pide la fecha en que **Termina** (Agregar persona y Editar). En Pago sale "Termina: …" o "Vencido el …".
  - Los pagos de nómina todavía no entran a Finanzas.
- **Mis tareas** (Operario, Zootecnista, Recolector): su perfil, turnos y tareas.

**Arrancar con datos viejos** (Administrador): asistente para cargar el historial de una finca (lotes, cerdas, partos) sin ventas.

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
  - medicamento en retiro.
- **Aves (programado):**
  - "Próximo pesaje … (atrasado)" y los avisos de la campana de pesajes y visitas del veterinario (desde 2 días antes);
  - la fecha que propone Programar próxima visita sin visitas anteriores (hoy + frecuencia) y Programar pesaje sin pesajes (hoy + frecuencia);
  - no deja programar visitas ni pesajes antes de hoy.
- **Equipo:** "Pago atrasado" (periodo terminado con saldo) y "Vencido el …" del contrato a término fijo.
- **Pollo:** días de vida y estado de los pesajes programados.
- **Todas:** "Registros del mes" y "este mes" son el mes real.

## Preguntas abiertas para José

Del lote CB-07 a CB-36. Cada una se contesta con sí/no o con A/B. Entre paréntesis, lo que hace la app hoy.

1. **CB-07 · Eliminar finca:** ¿A) borrarla para siempre o B) archivarla y poder recuperarla? (Hoy: A)
2. **CB-10 · Pestaña "Equipos" de las máquinas:** ¿le cambiamos el nombre para no confundirla con "Equipo" (las personas)? Sí / No (Hoy: no)
3. **CB-11 · Cargo viejo:** ¿pasamos el cargo que ya tenía cada persona a una categoría propia? Sí / No (Hoy: no; se guarda pero no se ve)
4. **CB-12 · Operario general:** ¿A) ve lo mismo que hoy (Resumen, Galpones/Naves, Huevos de la finca, Alimento, Inventario, Calendario, Historial, Mis tareas) o B) solo Galpones/Naves y Mis tareas? (Hoy: A)
5. **CB-13 · Registrar aves sin alimento:** ¿A) bloquear hasta que haya alimento o B) avisar y dejar crearlo ahí mismo? (Hoy: B)
6. **CB-17 · Excel exportado:** ¿también con punto de miles y coma decimal? Sí / No (Hoy: no)
7. **CB-18 · Semana de venta:** ¿unimos "Semana de vida en que se venden" y la "Semana de venta" de las metas en un solo campo? Sí / No (Hoy: no; la de las metas se llena sola)
8. **CB-19 · Aves no vendidas al cerrar el lote:** ¿A) se cuentan como descarte o B) se pregunta al cerrar qué pasó con ellas? (Hoy: no se pregunta nada)
9. **CB-22 · Pagos de nómina:** ¿entran a Finanzas como costo de Mano de obra? Sí / No (Hoy: no)
10. **CB-27 · Asesor:** ¿sigue viendo el dinero? Sí / No (Hoy: sí)
11. **CB-27 · Venta de lechones al destetar:** el Zootecnista no ve precios, pero la venta pide precio. ¿A) el Zootecnista no puede elegir "a la venta" o B) la registra sin precio y el Administrador lo pone después? (Hoy: le pide el precio)
12. **CB-29 y CB-33 · Aviso de visitas y pesajes:** ¿la campana avisa 2 días antes? Sí / No, otro número (Hoy: 2)
13. **CB-30 · Iniciar y Finalizar en tareas:** ¿lo llevan todas las labores de la primera entrega? Sí / No, solo las que diga (Hoy: no se hizo)
14. **CB-34 · Energía:** ¿calculamos la energía por ave al día y la comparamos con la guía? Sí / No (Hoy: no)
15. **CB-36 · Kg al día del consumo:** ¿A) se recalculan cada día con las aves vivas o B) quedan fijos desde el cambio? (Hoy: B)
