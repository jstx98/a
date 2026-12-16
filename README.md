# NetCAD Elqui · Diseño, cubicación y presupuesto de red UTP

Herramienta web (HTML + CSS + JavaScript, sin dependencias ni instalación) para resolver el **Caso de Estudio Unidad 3: Distribuidora Elqui SpA** (La Serena): red de datos de cobre U/UTP Cat 6, red inalámbrica y videovigilancia IP.

**Enlace público (Cloudflare Pages):** _pegar aquí la URL_  
**Integrantes:** _Nombre 1 · Nombre 2 · Nombre 3_  
**Asignatura / docente:** _completar_

## Qué hace

| Pestaña | Función |
|---|---|
| 1 · Plano y trazado | Carga el plano de fondo, **calibra la escala** con la cota de 64,00 m, ubica rack, salidas simples/dobles, Access Points y cámaras; traza rutas en **topología estrella** (automáticas o dibujadas a mano) y valida que ningún enlace supere **90 m** (TIA/EIA-568). Incluye registro de enlaces (ID, destino, longitud). |
| 2 · Racks | Crea racks (mural/piso, alturas en U), los asocia al plano, agrega equipos desde un catálogo, los mueve en la elevación U1…Un validando solapamientos y capacidad, muestra % ocupado/libre (reserva ≥ 30 %) y genera el **plan de conexionado** salida → patch panel → switch (nomenclatura TIA-606). |
| 3 · Cubicación | Metros de cable con holguras (3,0 m rack, 0,30 m salida) y merma 10 %, jacks, placas, patch cords, patch panels, organizadores, canalización (bandeja, canaleta, EMT), fibra y equipos. Suma automáticamente los elementos de los racks. |
| 4 · Presupuesto | CLP con desglose de materiales, herramientas, mano de obra e **IVA 19 %**. Cada precio tiene columna de fuente/cotización. |
| 5 · Gantt | Carta Gantt de 10 días hábiles, responsables, secuencia y metodología (exportable a CSV). |
| 6 · Riesgos | Tabla de riesgos Probabilidad × Impacto y medidas de seguridad. |
| 7 · Informe | Informe técnico imprimible (Guardar como PDF) con plano trazado, enlaces, elevaciones, conexionado, cubicación y presupuesto. |

## Cómo se calcula un enlace

`longitud = recorrido horizontal (ruta en el plano ÷ escala) + subida rack→bandeja + bajada a la salida + 3,0 m reserva en rack + 0,30 m reserva en salida`

Si supera 90 m la herramienta lo marca en rojo. En el caso resuelto, las cámaras de la bodega y del patio superarían el límite desde el MDF (≈ 95 m), por lo que se agrega un **rack secundario R2** en la Oficina de bodega, enlazado al MDF con **fibra óptica OM3**. Los botones "Bodega/patio → R1 / R2" del panel permiten demostrarlo.

## Uso local

Abrir `index.html` en el navegador (no requiere servidor). Los cambios se guardan en el navegador; use **Guardar proyecto** para descargar un `.json` y **Abrir…** para recuperarlo.

## Estructura

```
index.html          página principal
css/style.css       estilos
assets/             plano del caso (plano_caso_estudio.png)
js/datos.js         datos del caso, catálogos, precios, Gantt, riesgos
js/nucleo.js        estado y cálculo de enlaces y canalización
js/plano.js         editor del plano
js/racks.js         módulo de racks
js/cubicacion.js    cubicación y presupuesto
js/plan.js          Gantt y riesgos
js/informe.js       informe técnico
js/main.js          pestañas y arranque
docs/               guía de despliegue
```

## Despliegue

Ver `docs/GUIA_GITHUB_CLOUDFLARE.md`.

## Notas sobre precios

Los precios marcados **referencial** son estimaciones y deben reemplazarse por cotizaciones o precios de tiendas con su fuente. Los precios de retail chileno incluyen IVA; la herramienta los convierte a neto.
