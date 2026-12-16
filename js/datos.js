/* ============================================================
   datos.js  ·  Datos del caso, catálogos, precios, Gantt y riesgos
   Caso: Distribuidora Elqui SpA (La Serena) · Unidad 3 · Red UTP
   ============================================================ */
(function () {
  const ppm0 = 1304 / 64; // 64,00 m = 1304 px (muro oeste x=116 → muro este x=1420)

  /* Recintos (px sobre la imagen 1720×985). zona: of=oficinas (cielo falso), bod=bodega (bandeja 6 m), pat=patio exterior */
  const habitaciones = [
    { cod: 'OA',   nombre: 'Oficina abierta',   x0: 118,  y0: 186, x1: 443,  y1: 490, zona: 'of' },
    { cod: 'CONT', nombre: 'Contabilidad',      x0: 443,  y0: 186, x1: 566,  y1: 490, zona: 'of' },
    { cod: 'RRHH', nombre: 'RR.HH.',            x0: 566,  y0: 186, x1: 688,  y1: 490, zona: 'of' },
    { cod: 'PAS',  nombre: 'Pasillo',           x0: 118,  y0: 490, x1: 688,  y1: 533, zona: 'of' },
    { cod: 'BI',   nombre: 'Bodega insumos',    x0: 118,  y0: 533, x1: 220,  y1: 677, zona: 'of' },
    { cod: 'MDF',  nombre: 'Sala de telecom.',  x0: 118,  y0: 677, x1: 220,  y1: 797, zona: 'of' },
    { cod: 'REC',  nombre: 'Recepción',         x0: 220,  y0: 533, x1: 383,  y1: 797, zona: 'of' },
    { cod: 'SR',   nombre: 'Sala de reuniones', x0: 383,  y0: 533, x1: 546,  y1: 797, zona: 'of' },
    { cod: 'GER',  nombre: 'Gerencia',          x0: 546,  y0: 533, x1: 688,  y1: 797, zona: 'of' },
    { cod: 'OB',   nombre: 'Oficina bodega',    x0: 690,  y0: 677, x1: 810,  y1: 797, zona: 'of' },
    { cod: 'BOD',  nombre: 'Bodega',            x0: 690,  y0: 186, x1: 1420, y1: 797, zona: 'bod' },
    { cod: 'PAT',  nombre: 'Patio de carga',    x0: 1420, y0: 186, x1: 1670, y1: 797, zona: 'pat' }
  ];

  /* Salidas del caso resuelto (posiciones en px). rack: R1 (MDF) o R2 (Oficina bodega) */
  function outletsBase() {
    const o = [];
    const add = (id, tipo, x, y, z, rack) => o.push({ id, tipo, x, y, z, rack: rack || 'R1', ruta: [], manual: false });
    add('REC-01', 'D', 232, 720, 0.4); add('REC-02', 'S', 374, 720, 0.4);
    add('SR-01', 'D', 470, 785, 0.4);  add('SR-02', 'S', 540, 640, 0.4); add('SR-03', 'AP', 465, 640, 2.7);
    add('GER-01', 'D', 560, 780, 0.4); add('GER-02', 'D', 676, 780, 0.4);
    for (let i = 0; i < 8; i++) add('OA-' + String(i + 1).padStart(2, '0'), 'D', Math.round(150 + i * 37.1), 200, 0.4);
    for (let i = 0; i < 8; i++) add('OA-' + String(i + 9).padStart(2, '0'), 'D', Math.round(150 + i * 37.1), 478, 0.4);
    add('OA-17', 'S', 126, 340, 0.4); add('OA-18', 'AP', 230, 340, 2.7); add('OA-19', 'AP', 350, 340, 2.7);
    add('CONT-01', 'D', 455, 250, 0.4); add('CONT-02', 'D', 455, 380, 0.4);
    add('CONT-03', 'D', 555, 250, 0.4); add('CONT-04', 'D', 555, 380, 0.4); add('CONT-05', 'S', 500, 478, 0.4);
    add('RRHH-01', 'D', 580, 260, 0.4); add('RRHH-02', 'D', 580, 400, 0.4); add('RRHH-03', 'D', 676, 330, 0.4);
    add('OB-01', 'D', 700, 740, 0.4); add('OB-02', 'D', 800, 740, 0.4);
    add('BOD-01', 'AP', 953, 430, 6.0, 'R2'); add('BOD-02', 'AP', 1198, 430, 6.0, 'R2');
    add('BOD-03', 'CAM', 700, 200, 5.5, 'R2'); add('BOD-04', 'CAM', 1400, 780, 5.5, 'R2');
    add('PAT-01', 'AP', 1428, 480, 5.0, 'R2'); add('PAT-02', 'CAM', 1428, 260, 4.5, 'R2'); add('PAT-03', 'CAM', 1428, 600, 4.5, 'R2');
    return o;
  }

  const caso = {
    ppm: ppm0,
    calib: { p1: { x: 116, y: 143 }, p2: { x: 1420, y: 143 }, m: 64 },
    meta: { grupo: 'Grupo N° __', integrantes: ['Integrante 1', 'Integrante 2', 'Integrante 3'], asignatura: '', docente: '', fecha: '' },
    params: {
      cielo: 2.70, bandeja: 6.00, zRackPiso: 1.2, zRackMural: 1.5, minBajada: 0.5,
      reservaRack: 3.0, reservaSalida: 0.30, merma: 0.10, maxEnlace: 90, aviso: 85,
      reservaU: 0.30, dias: 10, tecnicos: 2, supervisores: 1, diasPlataforma: 4, diasCertificador: 2,
      holguraCanal: 0.10, gg: 0.10, iva: 0.19
    },
    racks: [
      { id: 'R1', nombre: 'MDF · Sala de telecomunicaciones', tipo: 'piso', u: 32, x: 150, y: 745, trunkY: 511, principal: true, equipos: [] },
      { id: 'R2', nombre: 'IDF · Oficina de bodega', tipo: 'mural', u: 12, x: 796, y: 690, trunkY: 690, principal: false, equipos: [] }
    ],
    outlets: outletsBase(),
    precios: {},
    riesgos: null
  };

  /* Catálogo de equipos de rack: h = alto en U, sku = precio asociado */
  const catEq = {
    pp:      { nombre: 'Patch panel Cat6 24p',        h: 1, color: '#5b7c99' },
    org:     { nombre: 'Organizador horizontal',      h: 1, color: '#7a8794' },
    sw:      { nombre: 'Switch 24p Gigabit',          h: 1, color: '#2f6f4f' },
    swpoe:   { nombre: 'Switch 24p PoE+',             h: 1, color: '#1f8a70' },
    router:  { nombre: 'Router / firewall',           h: 1, color: '#7b4ea3' },
    bandeja: { nombre: 'Bandeja fija (módem ISP)',    h: 1, color: '#8a6d3b' },
    nvr:     { nombre: 'NVR (grabador de video)',     h: 1, color: '#b0522f' },
    ups:     { nombre: 'UPS rackeable 1500 VA',       h: 2, color: '#3b3b3b' },
    ups_s:   { nombre: 'UPS rackeable 1000 VA',       h: 2, color: '#4a4a4a' },
    pdu:     { nombre: 'PDU (regleta de energía)',    h: 1, color: '#555d66' },
    odf:     { nombre: 'ODF fibra óptica 12p',        h: 1, color: '#c28b1a' }
  };

  /* Tabla de precios. precio en CLP; iva:true = el precio de lista YA incluye IVA (retail).
     verif:true = precio comprobado en tienda chilena (fecha en "fecha"). El resto es REFERENCIAL: cotizar y reemplazar. */
  const P = (sku, desc, un, precio, iva, verif, fuente, url, nota) => ({ sku, desc, un, precio, iva, verif, fuente: fuente || 'Estimación referencial (cotizar)', url: url || '', nota: nota || '' });
  const precios = [
    P('cable_lszh', 'Cable U/UTP Cat6 LSZH, caja 305 m (cobre)', 'caja', 185000, true, false),
    P('cable_ext', 'Cable U/UTP Cat6 exterior PE, caja 305 m (100 % cobre)', 'caja', 150000, true, false, 'Estimación referencial (cotizar). Ref. piso: Falabella "UTP exterior Cat6 305 m aleación" $80.290 (CCA, NO cumple TIA-568.2-D)', 'https://www.falabella.com/falabella-cl/product/133343651/UTP-EXTERIOR-CAT6-305-MTS-ALEACION-doble-chaqueta/133343652'),
    P('jack', 'Jack RJ45 Cat6 keystone', 'un', 3500, true, false),
    P('placa2', 'Placa frontal doble + caja de superficie', 'un', 5500, true, false),
    P('placa1', 'Placa frontal simple + caja de superficie', 'un', 4000, true, false),
    P('caja_ip', 'Caja estanca IP65 exterior', 'un', 8500, true, false),
    P('pc2', 'Patch cord Cat6 2 m', 'un', 3500, true, false),
    P('pc05', 'Patch cord Cat6 0,5 m', 'un', 2200, true, false),
    P('pp', 'Patch panel Cat6 24 puertos 1U (cargado)', 'un', 42000, true, false),
    P('org', 'Organizador de cables horizontal 1U', 'un', 9000, true, false),
    P('rack_piso', 'Rack de piso 19" 32U 600×800 mm', 'un', 360000, true, false),
    P('rack_mural', 'Rack mural 19" 12U, profundidad 600 mm', 'un', 135000, true, false),
    P('sw', 'Switch 24p Gigabit administrable + 4 SFP', 'un', 190000, true, false),
    P('swpoe', 'Switch TP-Link TL-SG2428P 24p PoE+ (250 W) + 4 SFP', 'un', 387990, true, true, 'Paris.cl (consultado 15-12-2026)', 'https://www.paris.cl/switch-tplink-tl-sg2428p-28-puertos-gigabit-56-gbps-sfp-poe-MK9B0MLGQY.html'),
    P('router', 'Router / firewall rackeable 1U', 'un', 190000, true, false),
    P('bandeja', 'Bandeja fija 1U (módem ISP)', 'un', 12000, true, false),
    P('nvr', 'NVR 8 canales 1U', 'un', 120000, true, false),
    P('hdd', 'Disco duro 4 TB videovigilancia', 'un', 95000, true, false),
    P('ups', 'UPS rackeable 2U 1500 VA (tipo APC SMT1500RMI2UNC)', 'un', 850000, true, false, 'Estimación referencial (cotizar). Modelo: se.com/cl SMT1500RMI2UNC', 'https://www.se.com/cl/es/product/SMT1500RMI2UNC/smartups-de-apc-l%C3%ADnea-interactiva-1500-va-montaje-en-rack-2u-230-v-4-salidas-iec-c13-tarjeta-de-red-avr-lcd'),
    P('ups_s', 'UPS rackeable 2U 1000 VA', 'un', 420000, true, false),
    P('pdu', 'PDU 1U 8 salidas', 'un', 28000, true, false),
    P('odf', 'ODF 1U 12 puertos LC', 'un', 45000, true, false),
    P('ap', 'Access Point Ubiquiti U6 Pro (Wi-Fi 6, PoE)', 'un', 261990, true, true, 'Paris.cl (consultado 15-12-2026)', 'https://www.paris.cl/punto-de-acceso-ubiquiti-u6-pro-wifi-6-poe-13w-MKKUKBPO0K.html'),
    P('ap_ext', 'Access Point exterior IP67 PoE+ (tipo TP-Link EAP610-Outdoor)', 'un', 140000, true, false),
    P('cam', 'Cámara IP bullet 4 MP PoE', 'un', 55000, true, false),
    P('mont_ap', 'Kit de montaje AP/cámara (soporte + tornillería)', 'un', 6500, true, false),
    P('mont_ext', 'Kit montaje exterior (brazo, sellos, abrazaderas inox)', 'un', 18000, true, false),
    P('fibra', 'Fibra óptica OM3 4 hilos interior/exterior', 'm', 1800, true, false),
    P('pigtail', 'Pigtail LC OM3', 'un', 4500, true, false),
    P('sfp', 'Módulo SFP 1G SX multimodo LC', 'un', 25000, true, false),
    P('pc_fo', 'Patch cord fibra LC-LC dúplex OM3 1 m', 'un', 6000, true, false),
    P('bandeja_c', 'Bandeja portacable tipo malla 100×50 mm, barra 3 m', 'un', 14000, true, false),
    P('soporte', 'Soporte / colgador de bandeja', 'un', 2500, true, false),
    P('canaleta', 'Canaleta plástica 40×25 mm con tapa, barra 2 m', 'un', 4500, true, false),
    P('emt', 'Tubo conduit EMT 3/4", barra 3 m', 'un', 3200, true, false),
    P('abraz', 'Abrazadera EMT 3/4"', 'un', 350, true, false),
    P('conect', 'Conector EMT 3/4"', 'un', 500, true, false),
    P('velcro', 'Cinta velcro organizadora (pack 100)', 'un', 6000, true, false),
    P('etiq', 'Kit etiquetado TIA-606 (rollo + termocontraíble)', 'un', 22000, true, false),
    /* Herramientas y servicios (precios netos, sin IVA) */
    P('h_plat', 'Arriendo plataforma elevadora tijera 8 m', 'día', 110000, false, false, 'Estimación referencial (cotizar en arrendadora de La Serena)'),
    P('h_cert', 'Arriendo equipo certificador Cat6 (tipo Fluke DSX)', 'día', 150000, false, false),
    P('h_kit', 'Kit herramientas (crimpadora, impacto, tester, taladro, pasacable)', 'gl', 120000, false, false),
    P('h_epp', 'EPP y seguridad (arnés, casco, guantes, conos, cinta, extintor)', 'gl', 150000, false, false),
    P('h_fus', 'Servicio de fusión de fibra y pruebas (4 empalmes)', 'gl', 120000, false, false),
    /* Mano de obra (neto) */
    P('mo_tec', 'Mano de obra · Técnico instalador (costo empresa)', 'día', 60000, false, false, 'Estimación referencial (cotizar / costo empresa)'),
    P('mo_sup', 'Mano de obra · Supervisor', 'día', 95000, false, false)
  ];

  /* Carta Gantt: ini y dur en días (día d ocupa [d, d+1)). franja = horario de trabajo */
  const gantt = [
    { id: 1,  nombre: 'Charla de seguridad (ODI), replanteo en terreno y acopio de materiales', resp: 'Supervisor + Téc. 1 y 2', franja: 'Diurno 08:30–17:30', ini: 1,   dur: 0.5, pred: '' },
    { id: 2,  nombre: 'Instalación de rack R1, UPS y PDU en MDF',                                resp: 'Téc. 1 y 2',            franja: 'Diurno',            ini: 1.5, dur: 1,   pred: '1' },
    { id: 3,  nombre: 'Canalización oficinas: bandeja en cielo falso y canaletas (única labor permitida en horario de oficina)', resp: 'Téc. 1 y 2', franja: 'Diurno', ini: 2.5, dur: 1.5, pred: '2' },
    { id: 4,  nombre: 'Canalización bodega: bandeja a 6 m y EMT (plataforma elevadora + área segregada)', resp: 'Téc. 1 y 2 + Sup.', franja: 'Día 4 diurno · Días 5–6 13:00–18:00', ini: 4, dur: 2, pred: '3' },
    { id: 5,  nombre: 'Canalización exterior patio (EMT) y soportes de AP y cámaras',            resp: 'Téc. 2',                franja: '13:00–18:00',       ini: 6,   dur: 1,   pred: '4' },
    { id: 6,  nombre: 'Montaje de rack R2 en Oficina bodega y tendido de fibra R1–R2',            resp: 'Téc. 1',                franja: '13:00–18:00',       ini: 7,   dur: 1,   pred: '4' },
    { id: 7,  nombre: 'Tendido de cable UTP en oficinas desde MDF',                              resp: 'Téc. 1 y 2',            franja: 'Fuera de horario 18:00–22:00', ini: 5, dur: 3, pred: '3' },
    { id: 8,  nombre: 'Tendido de cable UTP en bodega y patio desde R2',                         resp: 'Téc. 1 y 2',            franja: '13:00–18:00',       ini: 8,   dur: 1,   pred: '5,6' },
    { id: 9,  nombre: 'Etiquetado TIA-606 y terminación de jacks y patch panels',                resp: 'Téc. 1 y 2',            franja: 'Oficinas 18:00–22:00 · Bodega 13:00–18:00', ini: 8, dur: 1.5, pred: '7' },
    { id: 10, nombre: 'Instalación y energizado de switches, router, NVR, APs y cámaras',        resp: 'Téc. 1 + Sup.',         franja: '13:00–18:00',       ini: 8.5, dur: 1,   pred: '6' },
    { id: 11, nombre: 'Configuración y pruebas funcionales (Internet, PoE, video, Wi-Fi)',       resp: 'Supervisor',            franja: '13:00–18:00',       ini: 9,   dur: 1,   pred: '10' },
    { id: 12, nombre: 'Certificación del 100 % de los enlaces con equipo certificador',          resp: 'Téc. 1 y 2',            franja: 'Oficinas 18:00–22:00 · Bodega 13:00–18:00', ini: 9, dur: 1.5, pred: '8,9' },
    { id: 13, nombre: 'Correcciones, documentación as-built y entrega al cliente',               resp: 'Supervisor + Téc. 1 y 2', franja: '13:00–22:00',     ini: 10,  dur: 1,   pred: '11,12' }
  ];

  const riesgos = [
    { t: 'Técnico', d: 'Enlace permanente > 90 m en bodega/patio', p: 3, i: 5, m: 'Rack secundario R2 en Oficina bodega con fibra R1–R2; verificación automática en la herramienta; medir en terreno antes de tender.' },
    { t: 'Técnico', d: 'Diferencia entre plano y medidas reales (escala, alturas)', p: 3, i: 4, m: 'Replanteo en terreno el día 1 con huincha láser; holgura de 3 m en rack y 0,3 m en salida; merma 10 %.' },
    { t: 'Técnico', d: 'Cable exterior de aleación (CCA) o sin certificación', p: 2, i: 4, m: 'Exigir cobre 100 % sólido (TIA-568.2-D) y certificar el 100 % de los enlaces.' },
    { t: 'Técnico', d: 'Interferencia electromagnética por cercanía a cables de fuerza', p: 3, i: 3, m: 'Separar bandejas de datos y de energía (TIA-569) y cruzar a 90°.' },
    { t: 'Técnico', d: 'Sin circuito eléctrico dedicado o energía inestable en R1/R2', p: 3, i: 4, m: 'Coordinar con el cliente circuito dedicado; UPS en ambos racks; PDU con protección.' },
    { t: 'Plazo', d: 'Restricción horaria en oficinas (08:30–18:00) retrasa el cableado', p: 4, i: 3, m: 'Turno 13:00–22:00 desde el día 5; solo canalización en horario de oficina.' },
    { t: 'Plazo', d: 'Interferencia con grúas horquilla en bodega (08:00–18:00)', p: 3, i: 4, m: 'Área segregada con conos y cinta, señalero, coordinar con jefe de bodega.' },
    { t: 'Plazo', d: 'Quiebre de stock o demora en despacho de materiales', p: 3, i: 4, m: 'Comprar y acopiar antes del día 1; proveedor alternativo; pedido de equipos con anticipación.' },
    { t: 'Plazo', d: 'Plataforma elevadora no disponible el día requerido', p: 2, i: 4, m: 'Reservar con anticipación y confirmar 48 h antes.' },
    { t: 'Plazo', d: 'Enlaces que fallan la certificación (retrabajo de terminaciones)', p: 3, i: 3, m: 'Probar con tester cada terminación; reservar medio día de holgura en días 9–10.' },
    { t: 'Plazo', d: 'Viento o polvo en el patio (trabajo exterior)', p: 2, i: 2, m: 'Programar exterior en la franja de mejor clima; protección de equipos.' },
    { t: 'Costo', d: 'Alza del dólar en equipos importados (APs, switches)', p: 4, i: 3, m: 'Cotización con vigencia; precio fijo con proveedor; actualizar presupuesto antes de aprobar.' },
    { t: 'Costo', d: 'Metraje real mayor al cubicado (merma sobre 10 %)', p: 3, i: 3, m: 'Control de bobinas por enlace; reutilizar sobrantes; holgura revisada tras el replanteo.' },
    { t: 'Costo', d: 'Cambio de alcance del cliente (más puestos o cámaras)', p: 3, i: 3, m: 'Reserva de 30 % en puertos y U; cambios con adendum y nueva cotización.' },
    { t: 'Costo', d: 'Pérdida o robo de materiales en obra', p: 2, i: 3, m: 'Bodega con llave, inventario diario, devolución de sobrantes.' },
    { t: 'Seguridad', d: 'Caída en trabajo en altura (6 m en bodega)', p: 2, i: 5, m: 'Plataforma elevadora con operador certificado, arnés con línea de vida, área segregada.' },
    { t: 'Seguridad', d: 'Contacto eléctrico en cielo falso o tableros', p: 2, i: 5, m: 'Verificar circuitos, no intervenir instalación eléctrica, herramienta aislada, supervisión.' }
  ];

  const seguridad = [
    'Charla de seguridad e Obligación de Informar los Riesgos (ODI) antes de iniciar, con registro firmado (Ley 16.744 y DS 40).',
    'EPP obligatorio: casco, zapatos de seguridad, guantes, lentes y chaleco reflectante; arnés de doble cola en trabajo sobre 1,8 m.',
    'Trabajo a 6 m solo con plataforma elevadora operada por personal certificado; revisión previa (check-list) del equipo.',
    'Área segregada con conos, cinta y señalero mientras operan las grúas horquilla; prohibido trabajar bajo carga suspendida.',
    'Escaleras certificadas (nunca sobre pasillos de tránsito); herramientas con cordón anticaída en altura.',
    'No intervenir tableros ni cables de energía; verificar ausencia de tensión antes de abrir cielo falso.',
    'Orden y aseo: retiro diario de restos de cable y embalajes; canaleta y bandeja sin bordes cortantes.',
    'Manejo manual de carga: rack, UPS y bobinas entre 2 personas; cuidado con la espalda.',
    'Extintor y botiquín en obra; punto de reunión definido; teléfonos de emergencia visibles.'
  ];

  window.DATOS = {
    imagen: 'assets/plano_caso_estudio.png', imgW: 1720, imgH: 985,
    muroOf: 688, muroEste: 1420, ppm0,
    habitaciones, caso, catEq, precios, gantt, riesgos, seguridad, outletsBase,
    tipos: { S: 'Salida simple', D: 'Salida doble', AP: 'Access Point', CAM: 'Cámara IP' }
  };
})();
