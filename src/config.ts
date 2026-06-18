/**
 * EL CEREBRO EDITABLE DEL AGENTE.
 *
 * Todo lo que querrás cambiar con el tiempo vive aquí: hashtags, tipos de
 * cliente, cuántos prospectos por día, y el tono de los mensajes.
 * No necesitas tocar nada más para ajustar la cacería.
 */
export const CONFIG = {
  // ── FUENTE: hashtags donde buscamos candidatos ───────────────────────
  // El agente rota `hashtagsPerRun` cada día para cubrirlos todos y gastar poco.
  hashtags: [
    "#infoproductos", "#cursosonline", "#marketingdigital",
    "#emprendimiento", "#negociopropio", "#pyme",
    "#coaching", "#coachdenegocios", "#mentoria",
    "#terapeuta", "#psicologia", "#clinicaestetica",
  ],

  // (OPCIONAL · v2) Cuentas competidoras de las que scrapear engagers.
  // Déjalo vacío por ahora; cuando quieras lo activamos.
  competitorHandles: [] as string[],

  hashtagsPerRun: 4,      // cuántos hashtags revisa por corrida
  postsPerHashtag: 25,    // publicaciones recientes por hashtag
  maxProfilesPerRun: 40,  // tope de perfiles a scrapear (control de costo)
  followerMin: 1000,      // filtro duro de seguidores
  dailyTarget: 15,        // cuántos prospectos calificados entregar/día

  // ── ICP: a quién aceptamos como prospecto válido ─────────────────────
  icp: `La cuenta debe ser de un DUEÑO u OPERADOR de uno de estos negocios:
1) Infoproductor / vende infoproductos (cursos, mentorías, membresías)
2) Negocio físico (tienda, restaurante, servicio local, etc.)
3) Clínica (estética, dental, médica, etc.)
4) Coach (de negocios, vida, fitness, etc.)
5) Terapeuta / psicólogo / salud mental
NO válido: marcas gigantes/corporativas, empleados, cuentas personales sin negocio,
agencias de publicidad (son competencia), cuentas fake/spam o inactivas.

IDIOMA (regla dura): SOLO cuentas de habla hispana (LATAM o España). Descarta
cualquier cuenta cuya bio/contenido esté en portugués, inglés u otro idioma.
Ante la duda por el idioma, descártala.`,

  // ── TONO: cómo redacta el primer DM en frío ──────────────────────────
  toneGuide: `Experto en publicidad de pago (Meta Ads) que ayuda a negocios a escalar.
NO suena a agencia, NO suena a gurú, NO es vendedor. Castellano neutro LATAM
(natural, cero "parce/bacano", cero "vos"). Directo y con criterio. El objetivo
del mensaje es ABRIR conversación, no vender ni pitchear.`,
};
