export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface CalculatorPreset {
  id: 'clinica-dental' | 'centro-estetico' | 'barberia' | 'fisioterapia';
  label: string;
  avgTicketUsd: number;
  weeklyCancels: number;
  recoveryRatePct: number;
  verticalSlug: string;
}

export interface VerticalServiceSample {
  name: string;
  durationMinutes: number;
  bufferMinutes: number;
  bufferLabel: string;
  priceUsd: number;
}

export interface RecoveryTimelineStep {
  time: string;
  stage: string;
  detail: string;
}

export interface VerticalPageData {
  slug: string;
  shortLabel: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  h1: string;
  lead: string;
  presetId: CalculatorPreset['id'];
  painPoints: readonly { title: string; detail: string }[];
  sampleServices: readonly VerticalServiceSample[];
  recoveryTimeline: readonly RecoveryTimelineStep[];
  highlights: readonly { title: string; detail: string }[];
  faqs: readonly SeoFaqItem[];
}

export interface ComparisonRow {
  criterion: string;
  cupoflow: string;
  alternative: string;
}

export interface ComparisonPageData {
  slug: string;
  competitorName: string;
  shortLabel: string;
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  h1: string;
  lead: string;
  verdict: {
    chooseCompetitorIf: readonly string[];
    chooseCupoFlowIf: readonly string[];
  };
  comparisonRows: readonly ComparisonRow[];
  deepDives: readonly { title: string; body: string }[];
  faqs: readonly SeoFaqItem[];
}

export const CALCULATOR_PRESETS: readonly CalculatorPreset[] = [
  {
    id: 'clinica-dental',
    label: 'Clínica dental',
    avgTicketUsd: 75,
    weeklyCancels: 6,
    recoveryRatePct: 70,
    verticalSlug: 'clinicas-dentales',
  },
  {
    id: 'centro-estetico',
    label: 'Centro estético',
    avgTicketUsd: 120,
    weeklyCancels: 5,
    recoveryRatePct: 70,
    verticalSlug: 'centros-esteticos',
  },
  {
    id: 'barberia',
    label: 'Barbería o salón',
    avgTicketUsd: 25,
    weeklyCancels: 12,
    recoveryRatePct: 75,
    verticalSlug: 'barberias',
  },
  {
    id: 'fisioterapia',
    label: 'Fisioterapia',
    avgTicketUsd: 55,
    weeklyCancels: 7,
    recoveryRatePct: 70,
    verticalSlug: 'fisioterapia',
  },
];

export const DEFAULT_CALCULATOR_PRESET: CalculatorPreset = {
  id: 'clinica-dental',
  label: 'Clínica dental',
  avgTicketUsd: 75,
  weeklyCancels: 6,
  recoveryRatePct: 70,
  verticalSlug: 'clinicas-dentales',
};

export const VERTICAL_PAGES: readonly VerticalPageData[] = [
  {
    slug: 'clinicas-dentales',
    shortLabel: 'Clínicas dentales',
    seoTitle: 'Agenda y lista de espera para clínicas dentales',
    seoDescription:
      'Reduce sillones vacíos por cancelaciones de última hora. Reservas online sin contraseña, tiempos de esterilización automáticos y lista de espera con bloqueo exclusivo para odontología.',
    eyebrow: 'Software para clínicas dentales',
    h1: 'Mantén cada sillón dental productivo cuando un paciente cancela.',
    lead: 'CupoFlow separa el tiempo de atención del bloque de esterilización, envía recordatorios automáticos antes de cada consulta y ofrece los huecos liberados a pacientes en lista de espera con un pase exclusivo de 15 minutos.',
    presetId: 'clinica-dental',
    painPoints: [
      {
        title: 'Cancelaciones que dejan el sillón parado',
        detail:
          'Cuando alguien avisa dos horas antes que no llegará a su limpieza o control, recepción termina escribiendo uno por uno por WhatsApp para llenar una hora de consulta ya pagada en costos fijos.',
      },
      {
        title: 'Desinfección invisible en el calendario',
        detail:
          'En odontología una cita de 45 minutos rara vez libera el consultorio en el minuto 45. Si el calendario no contempla el tiempo de esterilización y montaje, el retraso se acumula toda la tarde.',
      },
      {
        title: 'Pacientes con ausencias repetidas',
        detail:
          'Sin historial de cumplimiento, recepción vuelve a reservar horarios pico de la tarde para personas que ya faltaron dos veces sin avisar.',
      },
    ],
    sampleServices: [
      {
        name: 'Limpieza dental profunda',
        durationMinutes: 45,
        bufferMinutes: 15,
        bufferLabel: 'esterilización',
        priceUsd: 65,
      },
      {
        name: 'Blanqueamiento LED',
        durationMinutes: 60,
        bufferMinutes: 15,
        bufferLabel: 'preparación de lámpara',
        priceUsd: 180,
      },
      {
        name: 'Control de ortodoncia',
        durationMinutes: 30,
        bufferMinutes: 10,
        bufferLabel: 'limpieza de unidad',
        priceUsd: 50,
      },
      {
        name: 'Evaluación y diseño de sonrisa',
        durationMinutes: 45,
        bufferMinutes: 15,
        bufferLabel: 'desinfección de cabina',
        priceUsd: 90,
      },
    ],
    recoveryTimeline: [
      {
        time: '13:42',
        stage: 'Cancelación registrada',
        detail:
          'El paciente de la limpieza dental de las 16:00 cancela desde su enlace personal sin llamar a recepción.',
      },
      {
        time: '13:42',
        stage: 'Selección automática',
        detail:
          'CupoFlow cruza la lista de espera con el servicio, la doctora asignada y la ventana de 16:00 a 16:45 más 15 minutos de esterilización.',
      },
      {
        time: '13:43',
        stage: 'Pase exclusivo por 15 minutos',
        detail:
          'El primer paciente compatible recibe un enlace de reclamo por correo o Telegram. Mientras decide, el horario queda bloqueado en base de datos para evitar cruces.',
      },
      {
        time: '13:47',
        stage: 'Sillón recuperado',
        detail:
          'El paciente confirma con un toque. La cita entra confirmada en la agenda diaria y el panel de analíticas suma $65 USD como ingreso recuperado.',
      },
    ],
    highlights: [
      {
        title: 'Enlace directo para la bio de Instagram',
        detail:
          'Tus pacientes agendan en segundos desde el móvil eligiendo tratamiento, odontólogo o cualquier especialista disponible, sin crear cuenta ni contraseña.',
      },
      {
        title: 'Portal aislado por odontólogo',
        detail:
          'Cada profesional entra con su rol de especialista y consulta únicamente sus citas, bloqueos de horario y métricas de ocupación.',
      },
      {
        title: 'Score de puntualidad en cada ficha',
        detail:
          'Cada cita completada suma +5 puntos, una cancelación tardía resta -15 y una inasistencia resta -35 para que recepción priorice horarios pico con criterio.',
      },
    ],
    faqs: [
      {
        question: '¿Funciona si tenemos varios odontólogos con horarios diferentes?',
        answer:
          'Sí. Cada especialista tiene su propia agenda semanal, plantillas reutilizables, bloques de ausencia y ajustes individuales de duración, buffer y precio por servicio.',
      },
      {
        question: '¿El paciente ve los 15 minutos de esterilización?',
        answer:
          'No. El paciente ve únicamente la duración comercial del tratamiento (por ejemplo, 45 minutos), mientras CupoFlow bloquea automáticamente el tiempo extra de preparación para impedir reservas pegadas.',
      },
      {
        question: '¿Qué pasa si el primer paciente en espera no responde en 15 minutos?',
        answer:
          'El bloqueo temporal expira de forma automática y la oferta pasa al siguiente candidato compatible en la lista de espera sin que recepción tenga que intervenir.',
      },
    ],
  },
  {
    slug: 'centros-esteticos',
    shortLabel: 'Centros estéticos',
    seoTitle: 'Agenda y recuperación de turnos para centros estéticos',
    seoDescription:
      'Convierte cancelaciones en cabinas estéticas y dermatológicas en citas confirmadas. Reservas online sin app, buffers por cabina y recordatorios automáticos.',
    eyebrow: 'Software para centros de estética',
    h1: 'Llena tus cabinas estéticas aunque te cancelen el mismo día.',
    lead: 'Los tratamientos faciales y corporales combinan ticket alto y tiempos de cabina estrictos. CupoFlow automatiza reservas desde Instagram, protege la limpieza entre sesiones y rescata huecos mediante lista de espera prioritaria.',
    presetId: 'centro-estetico',
    painPoints: [
      {
        title: 'Ticket alto perdido en cada hueco',
        detail:
          'En estética facial y aparatología, una sola cancelación de hidratación profunda o radiofrecuencia representa entre $90 y $180 USD que difícilmente se recuperan respondiendo mensajes tarde.',
      },
      {
        title: 'Tráfico de Instagram sin reserva inmediata',
        detail:
          'Muchos clientes escriben de noche tras ver un reel o historia. Si deben esperar hasta el día siguiente para confirmar disponibilidad, el impulso de compra se enfría.',
      },
      {
        title: 'Cambio de insumos y preparación de cabina',
        detail:
          'Limpiar cabezales, preparar camilla y ventilar la cabina entre procedimientos exige márgenes fijos que una agenda simple suele pasar por alto.',
      },
    ],
    sampleServices: [
      {
        name: 'Hidratación facial clínica',
        durationMinutes: 50,
        bufferMinutes: 15,
        bufferLabel: 'preparación de cabina',
        priceUsd: 120,
      },
      {
        name: 'Peeling químico renovador',
        durationMinutes: 45,
        bufferMinutes: 15,
        bufferLabel: 'reposición de insumos',
        priceUsd: 140,
      },
      {
        name: 'Radiofrecuencia facial',
        durationMinutes: 60,
        bufferMinutes: 15,
        bufferLabel: 'higiene de cabezales',
        priceUsd: 150,
      },
      {
        name: 'Drenaje linfático manual',
        durationMinutes: 50,
        bufferMinutes: 15,
        bufferLabel: 'cambio de camilla',
        priceUsd: 75,
      },
    ],
    recoveryTimeline: [
      {
        time: '10:15',
        stage: 'Hueco de cabina detectado',
        detail:
          'Una clienta reprograma o cancela su hidratación facial de las 15:00 con menos de cinco horas de margen.',
      },
      {
        time: '10:15',
        stage: 'Priorización de lista de espera',
        detail:
          'El sistema busca personas interesadas en hidratación facial para la tarde y las ordena por historial de puntualidad y preferencia de especialista.',
      },
      {
        time: '10:16',
        stage: 'Invitación con temporizador',
        detail:
          'Se envía una oferta exclusiva con cuenta regresiva de 15 minutos y bloqueo físico del intervalo para evitar doble reserva desde la web pública.',
      },
      {
        time: '10:21',
        stage: 'Cabina reasignada',
        detail:
          'La clienta reclama el turno en un clic y el centro rescata $120 USD antes de que comience el turno de la tarde.',
      },
    ],
    highlights: [
      {
        title: 'Reservas abiertas las 24 horas',
        detail:
          'Tu enlace cupoflow.tech/book/tu-centro en Instagram recibe citas incluso cuando recepción está cerrada y muestra solo horarios realmente libres.',
      },
      {
        title: 'Lista de espera integrada en días llenos',
        detail:
          'Cuando una fecha popular está agotada, el cliente se apunta directamente a la lista de espera desde la misma pantalla para aprovechar futuras cancelaciones.',
      },
      {
        title: 'Recordatorios 24h y 3h antes',
        detail:
          'Confirmación previa por correo o Telegram opcional para reducir olvidos en procedimientos de larga duración.',
      },
    ],
    faqs: [
      {
        question: '¿Puedo exigir más tiempo de preparación para tratamientos con aparatología?',
        answer:
          'Sí. Cada servicio y cada especialista aceptan un tiempo de preparación independiente que se suma al bloqueo interno del horario sin mostrarse como duración al cliente.',
      },
      {
        question: '¿Qué ve una clienta cuando mi sábado ya está lleno?',
        answer:
          'En lugar de abandonar la página, la pantalla habilita la inscripción directa a la lista de espera indicando su ventana horaria preferida.',
      },
      {
        question: '¿Puedo medir cuánto dinero recupera realmente el centro cada mes?',
        answer:
          'El panel de analíticas separa ingresos regulares, pérdidas por cancelaciones o ausencias, ocupación neta por especialista y monto exacto recuperado desde la lista de espera.',
      },
    ],
  },
  {
    slug: 'barberias',
    shortLabel: 'Barberías y salones',
    seoTitle: 'Agenda online y lista de espera para barberías y salones',
    seoDescription:
      'Evita sillones vacíos los viernes y sábados. Enlace de reserva rápido sin app, recordatorios automáticos y lista de espera que avisa al instante cuando alguien falla.',
    eyebrow: 'Software para barberías y salones',
    h1: 'No regales sillones vacíos un viernes por la tarde.',
    lead: 'En barberías y salones el volumen diario manda: un par de clientes que avisan tarde rompen la agenda de todo el día. CupoFlow permite reservar desde Instagram en 30 segundos y rellena huecos sin frenar tu corte.',
    presetId: 'barberia',
    painPoints: [
      {
        title: 'Interrupciones constantes con el teléfono en la mano',
        detail:
          'Responder mensajes preguntando si queda un turno hoy a las 17:00 corta el ritmo de atención y termina perdiendo clientes cuando tardas diez minutos en contestar.',
      },
      {
        title: 'Horas pico desperdiciadas por faltas',
        detail:
          'Una ausencia un viernes a las 18:00 o un sábado por la mañana duele el doble porque tenías clientes regulares pidiendo ese mismo horario días antes.',
      },
      {
        title: 'Retrasos entre cortes y trabajos de color',
        detail:
          'Mezclar cortes rápidos de 30 minutos con barbas o colorimetría requiere pausas cortas para barrer, desinfectar herramientas y lavar sin encimar turnos.',
      },
    ],
    sampleServices: [
      {
        name: 'Corte clásico y styling',
        durationMinutes: 30,
        bufferMinutes: 5,
        bufferLabel: 'orden de estación',
        priceUsd: 18,
      },
      {
        name: 'Corte + ritual de barba',
        durationMinutes: 45,
        bufferMinutes: 10,
        bufferLabel: 'limpieza y toallas',
        priceUsd: 25,
      },
      {
        name: 'Diseño y perfilado de barba',
        durationMinutes: 25,
        bufferMinutes: 5,
        bufferLabel: 'higiene de navaja',
        priceUsd: 15,
      },
      {
        name: 'Colorimetría y balayage',
        durationMinutes: 120,
        bufferMinutes: 20,
        bufferLabel: 'lavado y estación',
        priceUsd: 110,
      },
    ],
    recoveryTimeline: [
      {
        time: '15:10',
        stage: 'Baja antes de hora pico',
        detail:
          'Un cliente cancela su turno de corte y barba de las 17:30 del viernes desde el enlace de su confirmación.',
      },
      {
        time: '15:10',
        stage: 'Búsqueda en la cola del viernes',
        detail:
          'CupoFlow identifica a los clientes que se anotaron para la tarde del viernes cuando la agenda ya aparecía completa.',
      },
      {
        time: '15:11',
        stage: 'Oferta directa al móvil',
        detail:
          'El primero en la lista recibe un enlace con 15 minutos para tomar el espacio del barbero asignado.',
      },
      {
        time: '15:14',
        stage: 'Sillón ocupado sin soltar la tijera',
        detail:
          'El cliente confirma y la cita aparece en el panel del barbero con el horario protegido y $25 USD asegurados.',
      },
    ],
    highlights: [
      {
        title: 'Opción "cualquier barbero disponible"',
        detail:
          'Si un cliente solo busca atenderse rápido hoy, CupoFlow calcula el primer sillón libre entre todo tu equipo en tiempo real.',
      },
      {
        title: 'Cierre en un toque desde recepción o móvil',
        detail:
          'Al terminar cada corte marcas completado o inasistencia desde la línea de tiempo y el sistema actualiza el historial de puntualidad del cliente.',
      },
      {
        title: 'Sin descargas ni cuentas obligatorias',
        detail:
          'Tus clientes abren el link de tu bio, eligen servicio y hora en segundos. Si el día está lleno, quedan anotados para cualquier cancelación.',
      },
    ],
    faqs: [
      {
        question: '¿Cada barbero puede ver solo su propia agenda?',
        answer:
          'Sí. Al crear una cuenta con rol de especialista, cada barbero consulta exclusivamente sus turnos, sus horas libres y su ocupación sin acceder a los datos de otros compañeros.',
      },
      {
        question: '¿Sirve también para salones con servicios largos como tintes o balayage?',
        answer:
          'Sí. Puedes combinar servicios de 25 minutos con procedimientos de 2 horas y definir pausas diferentes por servicio y por estilista.',
      },
      {
        question: '¿Cómo ayuda con clientes que reservan y no llegan?',
        answer:
          'Los recordatorios 24h y 3h antes reducen olvidos, y el score de confiabilidad resta 35 puntos por inasistencia para identificar fácilmente clientes reincidentes.',
      },
    ],
  },
  {
    slug: 'fisioterapia',
    shortLabel: 'Fisioterapia',
    seoTitle: 'Agenda online y control de ausencias para fisioterapia',
    seoDescription:
      'Organiza camillas, sesiones de rehabilitación y evaluaciones con recordatorios 24h y 3h, score de puntualidad y recuperación automática ante cancelaciones.',
    eyebrow: 'Software para fisioterapia y rehabilitación',
    h1: 'Menos sesiones perdidas por olvido y camillas mejor aprovechadas.',
    lead: 'En fisioterapia cada paciente suele seguir un plan de varias sesiones. CupoFlow ayuda a confirmar asistencia antes de cada visita, protege el tiempo de reacondicionamiento de equipo y reasigna cancelaciones a pacientes en espera.',
    presetId: 'fisioterapia',
    painPoints: [
      {
        title: 'Pacientes que olvidan su sesión semanal',
        detail:
          'Cuando un tratamiento incluye entre 6 y 10 sesiones, el olvido de una cita deja al fisioterapeuta esperando una hora sin poder adelantar al siguiente paciente.',
      },
      {
        title: 'Transiciones entre equipos y camillas',
        detail:
          'Cambiar sábanas desechables, limpiar electrodos y ajustar equipos entre una sesión de rehabilitación y una evaluación biomecánica consume entre 10 y 15 minutos reales.',
      },
      {
        title: 'Coordinación manual de adelantos',
        detail:
          'Muchos pacientes piden que les avisen si se libera un horario más temprano esta semana. Llevar esas peticiones en notas sueltas hace que el hueco termine perdiéndose.',
      },
    ],
    sampleServices: [
      {
        name: 'Evaluación biomecánica inicial',
        durationMinutes: 50,
        bufferMinutes: 10,
        bufferLabel: 'registro clínico y camilla',
        priceUsd: 55,
      },
      {
        name: 'Sesión de rehabilitación física',
        durationMinutes: 45,
        bufferMinutes: 15,
        bufferLabel: 'desinfección de equipos',
        priceUsd: 45,
      },
      {
        name: 'Terapia manual profunda',
        durationMinutes: 60,
        bufferMinutes: 10,
        bufferLabel: 'cambio de camilla',
        priceUsd: 60,
      },
      {
        name: 'Descarga muscular deportiva',
        durationMinutes: 45,
        bufferMinutes: 10,
        bufferLabel: 'preparación de sala',
        priceUsd: 50,
      },
    ],
    recoveryTimeline: [
      {
        time: '09:20',
        stage: 'Recordatorio y cancelación anticipada',
        detail:
          'Un paciente recibe el aviso previo de su sesión de las 14:30 y avisa con un toque que no podrá asistir.',
      },
      {
        time: '09:20',
        stage: 'Cruce con pacientes que piden adelanto',
        detail:
          'CupoFlow revisa la lista de espera de ese servicio y selecciona a quien solicitó atención en la franja de la tarde.',
      },
      {
        time: '09:21',
        stage: 'Reserva temporal exclusiva',
        detail:
          'Se bloquea el intervalo de 14:30 a 15:15 más el buffer de equipos durante 15 minutos mientras el candidato confirma.',
      },
      {
        time: '09:28',
        stage: 'Sesión confirmada',
        detail:
          'El paciente en espera reclama el turno, recibe su enlace de gestión y el consultorio mantiene completa su ocupación de la tarde.',
      },
    ],
    highlights: [
      {
        title: 'Confirmación en dos pasos antes de la cita',
        detail:
          'El recordatorio automático 24h y 3h antes permite confirmar asistencia o liberar el espacio con tiempo suficiente para que entre otro paciente.',
      },
      {
        title: 'Historial claro por paciente',
        detail:
          'Consulta citas previas, solicitudes en lista de espera y puntaje de puntualidad desde un CRM deduplicado por teléfono internacional.',
      },
      {
        title: 'Métricas reales de ocupación neta',
        detail:
          'Compara horas facturadas contra la capacidad neta de cada fisioterapeuta descontando bloqueos de descanso y ausencias.',
      },
    ],
    faqs: [
      {
        question: '¿Puedo bloquear días de descanso o capacitaciones sin borrar el horario semanal?',
        answer:
          'Sí. Los bloqueos de tiempo libre pueden aplicarse a toda la clínica o a un fisioterapeuta específico y se descuentan automáticamente de la disponibilidad pública y de la ocupación.',
      },
      {
        question: '¿Cómo gestiona pacientes que piden que les avisen si hay un hueco antes?',
        answer:
          'Se registran en la lista de espera con su servicio y rango horario preferido. Cuando se cancela un turno compatible, el sistema les envía la invitación en orden de prioridad.',
      },
      {
        question: '¿Necesito instalar algo en la computadora de recepción?',
        answer:
          'No. CupoFlow funciona en cualquier navegador y también puede instalarse como aplicación web progresiva (PWA) en escritorio o móvil.',
      },
    ],
  },
];

export const COMPARISON_PAGES: readonly ComparisonPageData[] = [
  {
    slug: 'cupoflow-vs-whatsapp',
    competitorName: 'WhatsApp manual',
    shortLabel: 'CupoFlow vs WhatsApp',
    seoTitle: 'CupoFlow vs WhatsApp manual: qué cambia en tu agenda',
    seoDescription:
      'Comparativa práctica entre agendar citas por WhatsApp manual y usar CupoFlow con reservas online 24/7, protección contra cruces y lista de espera automática.',
    eyebrow: 'Comparativa operativa',
    h1: 'CupoFlow vs WhatsApp manual para gestionar citas',
    lead: 'WhatsApp es ideal para responder dudas humanas y acompañar a tus pacientes. El problema aparece cuando lo usas también como calendario, registro de cancelaciones y lista de espera.',
    verdict: {
      chooseCompetitorIf: [
        'Atiendes menos de 10 citas por semana y conoces personalmente a todos tus clientes.',
        'Cada servicio requiere un presupuesto previo o una conversación larga antes de asignar horario.',
        'No tienes cancelaciones frecuentes ni múltiples especialistas compartiendo agenda.',
      ],
      chooseCupoFlowIf: [
        'Pierdes tiempo todos los días contestando disponibilidad por chat y anotando turnos en otra hoja.',
        'Sufres cancelaciones de última hora y nadie alcanza a escribir a los clientes interesados.',
        'Necesitas proteger tiempos de preparación, evitar dobles reservas y medir cuánto dinero se pierde o se recupera.',
      ],
    },
    comparisonRows: [
      {
        criterion: 'Reservas fuera de horario laboral',
        cupoflow: 'Abiertas 24/7 con horarios reales en vivo',
        alternative: 'Dependen de que alguien responda el chat',
      },
      {
        criterion: 'Prevención de doble reserva',
        cupoflow: 'Bloqueo físico en PostgreSQL (sin cruces)',
        alternative: 'Manual; propensa a errores con dos recepcionistas',
      },
      {
        criterion: 'Tiempo de esterilización o limpieza',
        cupoflow: 'Buffer automático oculto al cliente en cada cita',
        alternative: 'Hay que recordarlo al leer cada mensaje',
      },
      {
        criterion: 'Lista de espera al cancelar',
        cupoflow: 'Cascada automática con pase exclusivo de 15 min',
        alternative: 'Escribir manualmente a cada persona por chat',
      },
      {
        criterion: 'Recordatorios 24h y 3h antes',
        cupoflow: 'Automáticos por correo o Telegram opcional',
        alternative: 'Envío manual uno por uno cada mañana',
      },
      {
        criterion: 'Historial de puntualidad (no-shows)',
        cupoflow: 'Score automático (+5 / -15 / -35) en cada ficha',
        alternative: 'Memoria del equipo o notas dispersas',
      },
      {
        criterion: 'Métricas de ingresos recuperados',
        cupoflow: 'Panel de 30 días con ocupación y montos rescatados',
        alternative: 'No existe trazabilidad automática',
      },
      {
        criterion: 'Fricción para el cliente final',
        cupoflow: 'Un enlace desde IG o WhatsApp, sin descargar app',
        alternative: 'Conversación rápida, pero con idas y vueltas',
      },
    ],
    deepDives: [
      {
        title: 'No reemplazas WhatsApp: le quitas el trabajo repetitivo',
        body: 'Colocas tu enlace cupoflow.tech/book/tu-negocio en la bio de Instagram y en el mensaje de bienvenida de WhatsApp Business. Tu equipo sigue usando el chat para preguntas clínicas o seguimiento humano mientras las reservas entran ordenadas.',
      },
      {
        title: 'El costo oculto de una lista de espera manual',
        body: 'Cuando alguien cancela dos horas antes, escribir a diez contactos por WhatsApp suele terminar en tres respuestas tardías o dos personas queriendo el mismo turno. CupoFlow aparta el espacio para una persona a la vez y avanza automáticamente si declina o vence el plazo.',
      },
      {
        title: 'Visibilidad real sobre tus horas vacías',
        body: 'En un chat es casi imposible saber cuántos dólares se perdieron este mes por ausencias o qué especialista tiene menor ocupación neta. El panel de analíticas convierte cada cancelación y cada recuperación en un dato concreto.',
      },
    ],
    faqs: [
      {
        question: '¿Puedo seguir atendiendo preguntas por WhatsApp si uso CupoFlow?',
        answer:
          'Sí. La mayoría de los negocios mantiene WhatsApp para consultas específicas y envía el enlace de reserva automática para que el cliente elija su hora sin idas y vueltas.',
      },
      {
        question: '¿Qué pasa si un cliente mayor prefiere que recepción le agende la cita?',
        answer:
          'Recepción puede cargar la cita manualmente en segundos desde el panel diario. Ese turno queda protegido por la misma regla anti-solapamiento que las reservas online.',
      },
      {
        question: '¿Mis clientes deben crearse una cuenta para reservar?',
        answer:
          'No. Solo eligen servicio, especialista, fecha, hora e ingresan nombre, teléfono y correo opcional.',
      },
    ],
  },
  {
    slug: 'cupoflow-vs-calendly',
    competitorName: 'Calendly',
    shortLabel: 'CupoFlow vs Calendly',
    seoTitle: 'CupoFlow vs Calendly para clínicas y negocios locales',
    seoDescription:
      'Diferencias clave entre una agenda para reuniones de oficina como Calendly y un motor de reservas con lista de espera y recuperación de ingresos como CupoFlow.',
    eyebrow: 'Comparativa de enfoque',
    h1: 'CupoFlow vs Calendly para negocios que venden tiempo presencial',
    lead: 'Calendly resuelve muy bien videollamadas y reuniones comerciales. CupoFlow está construido desde cero para operaciones presenciales con servicios, tarifas, buffers de preparación y lista de espera que rescata cancelaciones.',
    verdict: {
      chooseCompetitorIf: [
        'Tu negocio consiste principalmente en videollamadas comerciales, asesorías remotas o entrevistas.',
        'Necesitas conectores específicos con CRMs corporativos o enlaces automáticos de Zoom y Meet.',
        'No trabajas con lista de espera ni necesitas medir ingresos perdidos o recuperados en USD.',
      ],
      chooseCupoFlowIf: [
        'Operas una clínica, centro estético, barbería o estudio con múltiples especialistas y servicios con precio.',
        'Quieres convertir cancelaciones de última hora en turnos confirmados con bloqueos exclusivos de 15 minutos.',
        'Buscas control operativo en español con score anti-ausencias, ocupación real y opción de código abierto (AGPL-3.0).',
      ],
    },
    comparisonRows: [
      {
        criterion: 'Diseño principal',
        cupoflow: 'Clínicas, estudios y negocios presenciales por citas',
        alternative: 'Reuniones, entrevistas y videollamadas de oficina',
      },
      {
        criterion: 'Recuperación automática de cancelaciones',
        cupoflow: 'Lista de espera en cascada con bloqueo HOLD de 15 min',
        alternative: 'Solo vuelve a mostrar el horario libre en el enlace',
      },
      {
        criterion: 'Catálogo de servicios con tarifa y overrides',
        cupoflow: 'Precio, duración y buffer ajustables por especialista',
        alternative: 'Tipos de evento genéricos sin analítica de ingresos',
      },
      {
        criterion: 'Inscripción a espera en días llenos',
        cupoflow: 'Integrada en la misma vista pública de reservas',
        alternative: 'El visitante simplemente no encuentra huecos y se va',
      },
      {
        criterion: 'Score de confiabilidad anti-ausencias',
        cupoflow: 'Puntaje automático por cliente (+5 / -15 / -35)',
        alternative: 'No incluido de forma nativa',
      },
      {
        criterion: 'Analítica de ingresos rescatados',
        cupoflow: 'Reporte de 30 días (regular, perdido, recuperado)',
        alternative: 'Métricas de reuniones, no de facturación recuperada',
      },
      {
        criterion: 'Aislamiento para recepción y especialistas',
        cupoflow: 'Roles OWNER, ADMIN, RECEPTIONIST y SPECIALIST',
        alternative: 'Orientado a calendarios individuales o de ventas',
      },
      {
        criterion: 'Transparencia y licencia',
        cupoflow: 'Open source (GNU AGPL-3.0) y auto-hospedable',
        alternative: 'Software propietario cerrado',
      },
    ],
    deepDives: [
      {
        title: 'Cuando el día se llena, un enlace de reuniones pierde clientes',
        body: 'En un enlace tradicional, si no hay huecos disponibles para el viernes, el cliente cierra la pestaña y busca otro lugar. En CupoFlow esa misma pantalla lo convierte en un candidato de lista de espera listo para cubrir la primera cancelación.',
      },
      {
        title: 'Reagendar una videollamada no cuesta lo mismo que un sillón vacío',
        body: 'En ventas B2B mover una llamada de martes a jueves suele tener costo mínimo. En una clínica dental o un centro estético, un turno vacío hoy es tiempo clínico y alquiler de espacio que no se recupera nunca.',
      },
      {
        title: 'Operación diaria de recepción en un solo tablero',
        body: 'CupoFlow reúne la línea de tiempo multi-especialista, alertas de citas sin cerrar, cierre en un clic (completado o inasistencia), notas inline y lista de espera activa en una pantalla diseñada para el ritmo de un local.',
      },
    ],
    faqs: [
      {
        question: '¿Puedo migrar mi operación de reuniones o citas simples a CupoFlow rápido?',
        answer:
          'Sí. Solo creas tu negocio, cargas tus servicios con duración y buffer, defines el horario semanal de cada especialista y compartes tu enlace público.',
      },
      {
        question: '¿CupoFlow incluye un demo antes de crear cuenta?',
        answer:
          'Sí. Desde /demo puedes entrar en un clic como Dueña o Recepción en Clínica Aura y probar tanto el panel completo como la vista pública de reserva.',
      },
      {
        question: '¿El código de CupoFlow es abierto?',
        answer:
          'Sí. Se distribuye bajo licencia GNU AGPL-3.0, lo que permite auditar cómo protege la concurrencia y las citas o desplegarlo en infraestructura propia.',
      },
    ],
  },
  {
    slug: 'cupoflow-vs-agendapro',
    competitorName: 'AgendaPro',
    shortLabel: 'CupoFlow vs AgendaPro',
    seoTitle: 'CupoFlow vs AgendaPro: comparativa para clínicas y salones',
    seoDescription:
      'Compara CupoFlow frente a AgendaPro: recuperación automática de cancelaciones con bloqueo exclusivo, simplicidad operativa, Beta Pública gratuita y código abierto.',
    eyebrow: 'Alternativa a AgendaPro',
    h1: 'CupoFlow vs AgendaPro: simplicidad y recuperación de turnos',
    lead: 'AgendaPro es una suite amplia para negocios consolidados que buscan facturación, inventario o punto de venta todo-en-uno. CupoFlow apuesta por resolver con máxima precisión lo que más dinero protege: agenda sin cruces, anti-ausencias y llenado automático de cancelaciones.',
    verdict: {
      chooseCompetitorIf: [
        'Necesitas desde el primer día módulos de punto de venta, control de inventario físico, comisiones complejas o facturación fiscal integrada.',
        'Prefieres una plataforma comercial con años en el mercado y soporte empresarial tradicional.',
        'Tu prioridad no es la automatización de lista de espera ni el código abierto.',
      ],
      chooseCupoFlowIf: [
        'Tu problema principal son las cancelaciones de última hora y los huecos vacíos en agenda.',
        'Buscas una herramienta rápida, sin menús pesados, que puedas probar gratis en Beta Pública sin tarjeta.',
        'Valoras la transparencia del código abierto (AGPL-3.0) y una protección física anti-solapamientos en base de datos.',
      ],
    },
    comparisonRows: [
      {
        criterion: 'Enfoque de producto',
        cupoflow: 'Motor especializado en agenda y recuperación de huecos',
        alternative: 'Suite amplia de gestión, POS y administración',
      },
      {
        criterion: 'Cascada de lista de espera con HOLD exclusivo',
        cupoflow: 'Núcleo del producto (bloqueo temporal de 15 min en BD)',
        alternative: 'Enfoque centrado en gestión general de reservas',
      },
      {
        criterion: 'Curva de adopción en recepción',
        cupoflow: 'Minimalista: línea de tiempo diaria y cierre en 1 clic',
        alternative: 'Más módulos y configuración inicial',
      },
      {
        criterion: 'Prueba interactiva sin registro',
        cupoflow: 'Demo vivo en 1 clic (/demo) con 30 días de datos',
        alternative: 'Suele requerir registro o solicitud de demo',
      },
      {
        criterion: 'Costo de entrada actual',
        cupoflow: 'Gratis en Beta Pública (sin tarjeta para empezar)',
        alternative: 'Planes comerciales de pago tras periodo de prueba',
      },
      {
        criterion: 'Módulos de inventario y caja POS',
        cupoflow: 'Fuera de alcance actual (enfocado en agenda y métricas)',
        alternative: 'Disponibles dentro de su suite comercial',
      },
      {
        criterion: 'Aislamiento por especialista',
        cupoflow: 'Portal propio con 403 estricto sobre datos ajenos',
        alternative: 'Gestión multi-usuario según plan contratado',
      },
      {
        criterion: 'Licencia y auto-alojamiento',
        cupoflow: 'Open source (GNU AGPL-3.0)',
        alternative: 'Plataforma SaaS cerrada',
      },
    ],
    deepDives: [
      {
        title: 'Menos módulos, mejor ejecución en lo que impacta la caja',
        body: 'Muchas clínicas pagan por funciones de inventario o marketing masivo que nunca usan mientras sus sillones siguen quedando vacíos cada semana. CupoFlow concentra su diseño en que cada cita confirmada asista y cada cancelación se rellene.',
      },
      {
        title: 'Concurrencia garantizada a nivel de base de datos',
        body: 'Tanto las reservas públicas como las ofertas temporales de la lista de espera compiten dentro de la misma tabla protegida por EXCLUDE USING gist en PostgreSQL. Eso evita físicamente que dos personas reclamen el mismo bloque.',
      },
      {
        title: 'Pruébalo antes de decidir nada',
        body: 'Puedes entrar ahora mismo al demo de Clínica Aura sin dejar tu correo, usar la calculadora con tus números reales o crear una cuenta gratuita en Beta Pública y probar con tres servicios en paralelo a tu flujo actual.',
      },
    ],
    faqs: [
      {
        question: '¿CupoFlow reemplaza mi sistema contable o facturación electrónica?',
        answer:
          'No. CupoFlow se enfoca en la agenda operativa, el control de inasistencias, la lista de espera automática y la medición de ingresos completados, perdidos y recuperados.',
      },
      {
        question: '¿Puedo probar CupoFlow junto con mi sistema actual antes de cambiar?',
        answer:
          'Sí. Durante la Beta Pública puedes crear tu cuenta gratis, cargar tus servicios principales y validar cómo responden tus clientes al enlace público de reserva y lista de espera.',
      },
      {
        question: '¿En qué moneda muestra el análisis financiero?',
        answer:
          'El entorno de referencia y la calculadora trabajan en USD con soporte de zona horaria IANA configurable por negocio.',
      },
    ],
  },
];

export function getVerticalPageBySlug(slug: string): VerticalPageData | undefined {
  return VERTICAL_PAGES.find((item) => item.slug === slug);
}

export function getComparisonPageBySlug(slug: string): ComparisonPageData | undefined {
  return COMPARISON_PAGES.find((item) => item.slug === slug);
}

export function getCalculatorPresetById(id: string | null): CalculatorPreset {
  if (!id) {
    return DEFAULT_CALCULATOR_PRESET;
  }
  return CALCULATOR_PRESETS.find((preset) => preset.id === id) ?? DEFAULT_CALCULATOR_PRESET;
}

export function buildBreadcrumbJsonLd(
  items: ReadonlyArray<{ name: string; url: string }>,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildFaqPageJsonLd(faqs: ReadonlyArray<SeoFaqItem>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
