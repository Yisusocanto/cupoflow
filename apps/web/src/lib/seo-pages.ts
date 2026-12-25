import type { AppLocale } from '@cupoflow/shared';

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export type CalculatorPresetId =
  | 'dental-clinics'
  | 'aesthetic-clinics'
  | 'barbershops'
  | 'physiotherapy';

export interface CalculatorPreset {
  id: CalculatorPresetId;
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
  presetId: CalculatorPresetId;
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

const VERTICAL_SLUG_MAP: ReadonlyArray<{ en: string; es: string }> = [
  { en: 'dental-clinics', es: 'clinicas-dentales' },
  { en: 'aesthetic-clinics', es: 'centros-esteticos' },
  { en: 'barbershops', es: 'barberias' },
  { en: 'physiotherapy', es: 'fisioterapia' },
];

const COMPARISON_SLUG_MAP: ReadonlyArray<{ en: string; es: string }> = [
  { en: 'cupoflow-vs-whatsapp', es: 'cupoflow-vs-whatsapp' },
  { en: 'cupoflow-vs-calendly', es: 'cupoflow-vs-calendly' },
  { en: 'cupoflow-vs-agendapro', es: 'cupoflow-vs-agendapro' },
];

const CALCULATOR_PRESETS_BY_LOCALE: Record<AppLocale, readonly CalculatorPreset[]> = {
  en: [
    {
      id: 'dental-clinics',
      label: 'Dental clinic',
      avgTicketUsd: 110,
      weeklyCancels: 6,
      recoveryRatePct: 70,
      verticalSlug: 'dental-clinics',
    },
    {
      id: 'aesthetic-clinics',
      label: 'Aesthetic clinic',
      avgTicketUsd: 150,
      weeklyCancels: 5,
      recoveryRatePct: 70,
      verticalSlug: 'aesthetic-clinics',
    },
    {
      id: 'barbershops',
      label: 'Barbershop or salon',
      avgTicketUsd: 40,
      weeklyCancels: 12,
      recoveryRatePct: 75,
      verticalSlug: 'barbershops',
    },
    {
      id: 'physiotherapy',
      label: 'Physiotherapy',
      avgTicketUsd: 80,
      weeklyCancels: 7,
      recoveryRatePct: 70,
      verticalSlug: 'physiotherapy',
    },
  ],
  es: [
    {
      id: 'dental-clinics',
      label: 'Clínica dental',
      avgTicketUsd: 75,
      weeklyCancels: 6,
      recoveryRatePct: 70,
      verticalSlug: 'clinicas-dentales',
    },
    {
      id: 'aesthetic-clinics',
      label: 'Centro estético',
      avgTicketUsd: 120,
      weeklyCancels: 5,
      recoveryRatePct: 70,
      verticalSlug: 'centros-esteticos',
    },
    {
      id: 'barbershops',
      label: 'Barbería o salón',
      avgTicketUsd: 25,
      weeklyCancels: 12,
      recoveryRatePct: 75,
      verticalSlug: 'barberias',
    },
    {
      id: 'physiotherapy',
      label: 'Fisioterapia',
      avgTicketUsd: 55,
      weeklyCancels: 7,
      recoveryRatePct: 70,
      verticalSlug: 'fisioterapia',
    },
  ],
};

const VERTICAL_PAGES_BY_LOCALE: Record<AppLocale, readonly VerticalPageData[]> = {
  en: [
    {
      slug: 'dental-clinics',
      shortLabel: 'Dental clinics',
      seoTitle: 'Scheduling and smart waitlist for dental clinics',
      seoDescription:
        'Reduce empty dental chairs from last-minute cancellations. Passwordless online booking, automatic sterilization buffers, and exclusive 15-minute waitlist holds.',
      eyebrow: 'Software for dental clinics',
      h1: 'Keep every dental chair productive when a patient cancels.',
      lead: 'CupoFlow separates chair time from sterilization buffers, sends automated reminders before each visit, and offers cancelled slots to waiting patients with an exclusive 15-minute claim window.',
      presetId: 'dental-clinics',
      painPoints: [
        {
          title: 'Last-minute cancellations leaving chairs idle',
          detail:
            'When someone cancels two hours before a cleaning or check-up, front-desk staff end up texting patients one by one to rescue an hour whose fixed costs are already paid.',
        },
        {
          title: 'Invisible disinfection time on the calendar',
          detail:
            'In dentistry, a 45-minute cleaning rarely frees the operatory at minute 45. Without built-in sterilization and reset buffers, delays snowball all afternoon.',
        },
        {
          title: 'Repeat no-shows taking peak slots',
          detail:
            'Without reliability tracking, peak afternoon times keep getting booked by patients who already missed twice without notice.',
        },
      ],
      sampleServices: [
        {
          name: 'Deep dental cleaning',
          durationMinutes: 45,
          bufferMinutes: 15,
          bufferLabel: 'sterilization',
          priceUsd: 110,
        },
        {
          name: 'LED teeth whitening',
          durationMinutes: 60,
          bufferMinutes: 15,
          bufferLabel: 'lamp setup',
          priceUsd: 240,
        },
        {
          name: 'Orthodontics check-up',
          durationMinutes: 30,
          bufferMinutes: 10,
          bufferLabel: 'chair turnover',
          priceUsd: 75,
        },
        {
          name: 'Smile design consultation',
          durationMinutes: 45,
          bufferMinutes: 15,
          bufferLabel: 'room disinfection',
          priceUsd: 120,
        },
      ],
      recoveryTimeline: [
        {
          time: '13:42',
          stage: 'Cancellation logged',
          detail:
            'The 16:00 deep cleaning patient cancels from their personal self-manage link without calling reception.',
        },
        {
          time: '13:42',
          stage: 'Automatic candidate ranking',
          detail:
            'CupoFlow matches the waitlist against the service, assigned dentist, and the 16:00–16:45 window plus the 15-minute sterilization buffer.',
        },
        {
          time: '13:43',
          stage: 'Exclusive 15-minute pass',
          detail:
            'The top compatible patient receives a claim link via email or Telegram. While they decide, the slot is physically locked in PostgreSQL to prevent overlaps.',
        },
        {
          time: '13:47',
          stage: 'Chair recovered',
          detail:
            'The patient confirms in one tap. The visit lands on the daily calendar and analytics add $110 USD as recovered revenue.',
        },
      ],
      highlights: [
        {
          title: 'Direct link for your Instagram bio',
          detail:
            'Patients book in seconds on mobile by choosing treatment, dentist, or first available specialist — no account or password required.',
        },
        {
          title: 'Isolated portal per dentist',
          detail:
            'Each specialist signs in with their own role and sees only their appointments, time-off blocks, and occupancy metrics.',
        },
        {
          title: 'Reliability score on every profile',
          detail:
            'Completed visits add +5 points, late cancellations deduct -15, and no-shows deduct -35 so reception can protect peak hours.',
        },
      ],
      faqs: [
        {
          question: 'Does it work if we have multiple dentists with different schedules?',
          answer:
            'Yes. Each specialist has their own weekly hours, reusable schedule templates, time-off blocks, and custom duration, buffer, and pricing overrides per service.',
        },
        {
          question: 'Do patients see the 15-minute sterilization buffer?',
          answer:
            'No. Patients only see the client-facing duration (for example, 45 minutes), while CupoFlow silently blocks the extra prep time so back-to-back bookings never collide.',
        },
        {
          question: 'What happens if the first waiting patient does not respond in 15 minutes?',
          answer:
            'The temporary HOLD expires automatically and the offer cascades to the next compatible waitlist candidate with zero manual work.',
        },
      ],
    },
    {
      slug: 'aesthetic-clinics',
      shortLabel: 'Aesthetic clinics',
      seoTitle: 'Scheduling and cancellation recovery for aesthetic clinics',
      seoDescription:
        'Turn cancelled facial and dermatology room slots into confirmed bookings. Passwordless online booking, room prep buffers, and automated reminders.',
      eyebrow: 'Software for aesthetic clinics',
      h1: 'Keep treatment rooms booked even on same-day cancellations.',
      lead: 'Facial and body treatments pair high ticket values with strict room turnover. CupoFlow captures bookings from Instagram 24/7, protects room prep buffers, and refills gaps from a prioritized waitlist.',
      presetId: 'aesthetic-clinics',
      painPoints: [
        {
          title: 'High-ticket revenue lost per empty slot',
          detail:
            'In facial aesthetics and device treatments, a single cancelled hydration or RF session represents $120–$220 USD that rarely comes back through manual texting.',
        },
        {
          title: 'Instagram demand without instant booking',
          detail:
            'Clients often browse reels and stories late at night. Making them wait until morning for a reply kills booking momentum.',
        },
        {
          title: 'Equipment resets and room prep',
          detail:
            'Sanitizing handpieces, changing linens, and ventilating treatment rooms require fixed buffers that generic calendars overlook.',
        },
      ],
      sampleServices: [
        {
          name: 'Clinical facial hydration',
          durationMinutes: 50,
          bufferMinutes: 15,
          bufferLabel: 'room prep',
          priceUsd: 160,
        },
        {
          name: 'Renewing chemical peel',
          durationMinutes: 45,
          bufferMinutes: 15,
          bufferLabel: 'supply reset',
          priceUsd: 175,
        },
        {
          name: 'Facial radiofrequency',
          durationMinutes: 60,
          bufferMinutes: 15,
          bufferLabel: 'device hygiene',
          priceUsd: 190,
        },
        {
          name: 'Manual lymphatic drainage',
          durationMinutes: 50,
          bufferMinutes: 15,
          bufferLabel: 'bed turnover',
          priceUsd: 95,
        },
      ],
      recoveryTimeline: [
        {
          time: '10:15',
          stage: 'Room opening detected',
          detail:
            'A client cancels her 15:00 facial hydration less than five hours before the visit.',
        },
        {
          time: '10:15',
          stage: 'Waitlist prioritization',
          detail:
            'The engine finds clients waiting for facial hydration that afternoon and ranks them by reliability score and specialist preference.',
        },
        {
          time: '10:16',
          stage: 'Timed invitation sent',
          detail:
            'An exclusive offer goes out with a 15-minute countdown and a database-level lock that prevents public booking conflicts.',
        },
        {
          time: '10:21',
          stage: 'Room reassigned',
          detail:
            'The next client claims the slot in one click and the clinic rescues $160 USD before the afternoon shift begins.',
        },
      ],
      highlights: [
        {
          title: '24/7 booking from social bio',
          detail:
            'Your link cupoflow.tech/book/your-clinic takes appointments even after closing hours and shows only genuinely open slots.',
        },
        {
          title: 'Built-in waitlist on sold-out days',
          detail:
            'When a popular date is full, clients join the waitlist right from the same screen to catch future cancellations.',
        },
        {
          title: 'Automated 24h and 3h reminders',
          detail:
            'Pre-visit confirmations via email or optional Telegram reduce forgotten high-value appointments.',
        },
      ],
      faqs: [
        {
          question: 'Can I require longer prep buffers for device-based treatments?',
          answer:
            'Yes. Every service and specialist supports an independent buffer added silently to the internal block without inflating the duration shown to clients.',
        },
        {
          question: 'What does a client see when Saturday is fully booked?',
          answer:
            'Instead of bouncing, they can enroll directly on the waitlist for their preferred time window.',
        },
        {
          question: 'Can I see how much revenue the waitlist actually recovers each month?',
          answer:
            'The analytics dashboard separates regular revenue, lost cancellations/no-shows, specialist occupancy, and exact recovered revenue.',
        },
      ],
    },
    {
      slug: 'barbershops',
      shortLabel: 'Barbershops & salons',
      seoTitle: 'Online booking and waitlist for barbershops and salons',
      seoDescription:
        'Stop losing peak Friday and Saturday chairs. Fast passwordless booking links, automatic reminders, and instant waitlist alerts when someone cancels.',
      eyebrow: 'Software for barbershops & salons',
      h1: 'Stop leaving chairs empty on Friday afternoons.',
      lead: 'Volume drives barbershops and salons: two late cancellations can throw off the whole day. CupoFlow lets clients book from Instagram in 30 seconds and refills gaps without interrupting your cut.',
      presetId: 'barbershops',
      painPoints: [
        {
          title: 'Constant phone interruptions mid-cut',
          detail:
            'Answering DMs asking "any openings today at 5?" breaks focus and loses clients whenever you reply ten minutes too late.',
        },
        {
          title: 'Wasted peak hours from no-shows',
          detail:
            'A Friday 6 PM no-show hurts twice because loyal regulars were asking for that exact time days earlier.',
        },
        {
          title: 'Delays mixing quick cuts and color work',
          detail:
            'Combining 30-minute fades with beard rituals or color sessions needs short reset buffers to sweep, sanitize tools, and avoid falling behind.',
        },
      ],
      sampleServices: [
        {
          name: 'Classic cut & styling',
          durationMinutes: 30,
          bufferMinutes: 5,
          bufferLabel: 'station reset',
          priceUsd: 35,
        },
        {
          name: 'Haircut + beard ritual',
          durationMinutes: 45,
          bufferMinutes: 10,
          bufferLabel: 'cleanup & towels',
          priceUsd: 50,
        },
        {
          name: 'Beard shaping & line-up',
          durationMinutes: 25,
          bufferMinutes: 5,
          bufferLabel: 'razor hygiene',
          priceUsd: 25,
        },
        {
          name: 'Color & balayage',
          durationMinutes: 120,
          bufferMinutes: 20,
          bufferLabel: 'wash & reset',
          priceUsd: 165,
        },
      ],
      recoveryTimeline: [
        {
          time: '15:10',
          stage: 'Peak-hour cancellation',
          detail:
            'A client cancels their Friday 17:30 haircut and beard slot using their confirmation link.',
        },
        {
          time: '15:10',
          stage: 'Friday queue matched',
          detail:
            'CupoFlow spots clients who joined the Friday afternoon waitlist when the day looked full.',
        },
        {
          time: '15:11',
          stage: 'Mobile claim link sent',
          detail:
            'The first matching client gets 15 minutes to claim the exact barber slot.',
        },
        {
          time: '15:14',
          stage: 'Chair filled hands-free',
          detail:
            'The client confirms and lands right on the barber timeline with $50 USD protected.',
        },
      ],
      highlights: [
        {
          title: '"First available barber" option',
          detail:
            'When a client just wants the quickest slot today, CupoFlow computes the earliest open chair across your team in real time.',
        },
        {
          title: 'One-tap checkout from desk or phone',
          detail:
            'Mark visits completed or no-show right from the timeline and automatically update each client’s reliability score.',
        },
        {
          title: 'Zero apps or forced signups',
          detail:
            'Clients tap the link in your bio, pick a service and time in seconds, or join the waitlist when a day is booked out.',
        },
      ],
      faqs: [
        {
          question: 'Can each barber view only their own schedule?',
          answer:
            'Yes. With the Specialist role, each barber sees only their own bookings, open hours, and occupancy without viewing coworkers’ data.',
        },
        {
          question: 'Does it work for salons with long color or balayage services?',
          answer:
            'Yes. Mix 25-minute quick services with 2-hour color appointments and set custom prep buffers per service and stylist.',
        },
        {
          question: 'How does it handle repeat no-shows?',
          answer:
            '24h and 3h reminders curb forgotten visits, while the reliability score deducts 35 points per no-show so problem repeaters stand out immediately.',
        },
      ],
    },
    {
      slug: 'physiotherapy',
      shortLabel: 'Physiotherapy',
      seoTitle: 'Online booking and no-show control for physiotherapy',
      seoDescription:
        'Manage treatment tables, rehab sessions, and evaluations with 24h and 3h reminders, reliability scoring, and automatic cancellation recovery.',
      eyebrow: 'Software for physiotherapy & rehab',
      h1: 'Fewer forgotten sessions and higher table utilization.',
      lead: 'Physiotherapy patients typically follow multi-session care plans. CupoFlow confirms attendance ahead of each visit, protects equipment reset buffers, and reassigns cancellations to patients waiting for an earlier slot.',
      presetId: 'physiotherapy',
      painPoints: [
        {
          title: 'Patients forgetting weekly sessions',
          detail:
            'Across a 6–10 session treatment plan, a single forgotten appointment leaves a therapist waiting an hour with no way to pull another patient forward.',
        },
        {
          title: 'Transitions between gear and tables',
          detail:
            'Changing disposable linens, sanitizing electrodes, and recalibrating rehab equipment takes a real 10–15 minutes between visits.',
        },
        {
          title: 'Manual "call me if something opens" lists',
          detail:
            'Sticky notes asking for an earlier slot rarely get checked fast enough before the cancelled hour goes to waste.',
        },
      ],
      sampleServices: [
        {
          name: 'Initial biomechanical assessment',
          durationMinutes: 50,
          bufferMinutes: 10,
          bufferLabel: 'charting & table',
          priceUsd: 85,
        },
        {
          name: 'Physical rehab session',
          durationMinutes: 45,
          bufferMinutes: 15,
          bufferLabel: 'equipment sanitize',
          priceUsd: 70,
        },
        {
          name: 'Deep manual therapy',
          durationMinutes: 60,
          bufferMinutes: 10,
          bufferLabel: 'table reset',
          priceUsd: 95,
        },
        {
          name: 'Sports recovery flush',
          durationMinutes: 45,
          bufferMinutes: 10,
          bufferLabel: 'room prep',
          priceUsd: 75,
        },
      ],
      recoveryTimeline: [
        {
          time: '09:20',
          stage: 'Reminder & early cancellation',
          detail:
            'A patient receives their reminder for the 14:30 session and cancels in one tap.',
        },
        {
          time: '09:20',
          stage: 'Matched with earlier-slot requests',
          detail:
            'CupoFlow checks the waitlist for that service and selects a patient hoping for an afternoon opening.',
        },
        {
          time: '09:21',
          stage: 'Exclusive temporary hold',
          detail:
            'The 14:30–15:15 slot plus equipment buffer is locked for 15 minutes while the candidate confirms.',
        },
        {
          time: '09:28',
          stage: 'Session confirmed',
          detail:
            'The waiting patient claims the slot, gets their self-manage link, and the clinic keeps its afternoon full.',
        },
      ],
      highlights: [
        {
          title: 'Two-step pre-visit confirmation',
          detail:
            'Automated 24h and 3h reminders let patients confirm or release the slot early enough to refill it.',
        },
        {
          title: 'Clear history per patient',
          detail:
            'Review past visits, waitlist entries, and punctuality score inside a CRM deduplicated by international phone number.',
        },
        {
          title: 'True net occupancy analytics',
          detail:
            'Compare billed hours against each therapist’s net capacity after breaks and time-off blocks.',
        },
      ],
      faqs: [
        {
          question: 'Can I block days off or training without deleting weekly hours?',
          answer:
            'Yes. Time-off blocks can apply clinic-wide or to one therapist and are automatically subtracted from public availability and occupancy metrics.',
        },
        {
          question: 'How does it handle patients wanting an earlier opening?',
          answer:
            'They enroll on the waitlist with their preferred service and time window. Any matching cancellation triggers an automatic invite in priority order.',
        },
        {
          question: 'Do we need to install software on the reception PC?',
          answer:
            'No. CupoFlow runs in any browser and can also be installed as a Progressive Web App (PWA) on desktop or mobile.',
        },
      ],
    },
  ],
  es: [
    {
      slug: 'clinicas-dentales',
      shortLabel: 'Clínicas dentales',
      seoTitle: 'Agenda y lista de espera para clínicas dentales',
      seoDescription:
        'Reduce sillones vacíos por cancelaciones de última hora. Reservas online sin contraseña, tiempos de esterilización automáticos y lista de espera con bloqueo exclusivo para odontología.',
      eyebrow: 'Software para clínicas dentales',
      h1: 'Mantén cada sillón dental productivo cuando un paciente cancela.',
      lead: 'CupoFlow separa el tiempo de atención del bloque de esterilización, envía recordatorios automáticos antes de cada consulta y ofrece los huecos liberados a pacientes en lista de espera con un pase exclusivo de 15 minutos.',
      presetId: 'dental-clinics',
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
      presetId: 'aesthetic-clinics',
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
      presetId: 'barbershops',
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
      presetId: 'physiotherapy',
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
  ],
};

const COMPARISON_PAGES_BY_LOCALE: Record<AppLocale, readonly ComparisonPageData[]> = {
  en: [
    {
      slug: 'cupoflow-vs-whatsapp',
      competitorName: 'Manual WhatsApp',
      shortLabel: 'CupoFlow vs WhatsApp',
      seoTitle: 'CupoFlow vs manual WhatsApp scheduling: what changes',
      seoDescription:
        'Practical comparison between booking appointments over manual WhatsApp chats and running CupoFlow with 24/7 online booking, overlap protection, and automated waitlists.',
      eyebrow: 'Operational comparison',
      h1: 'CupoFlow vs manual WhatsApp for appointment scheduling',
      lead: 'WhatsApp is great for human questions and patient care. Trouble starts when it doubles as your calendar, cancellation tracker, and waitlist.',
      verdict: {
        chooseCompetitorIf: [
          'You see fewer than 10 clients per week and know every customer personally.',
          'Every service needs a custom quote or long consultation before setting a time.',
          'You rarely get cancellations and only one person manages the schedule.',
        ],
        chooseCupoFlowIf: [
          'You spend time every day replying with open hours and copying visits into another sheet.',
          'Last-minute cancellations go unfilled because nobody can text interested clients fast enough.',
          'You need prep buffers, overlap protection, and clear metrics on lost vs. recovered revenue.',
        ],
      },
      comparisonRows: [
        {
          criterion: 'After-hours bookings',
          cupoflow: 'Open 24/7 with live availability',
          alternative: 'Depends on someone answering chat',
        },
        {
          criterion: 'Double-booking prevention',
          cupoflow: 'Physical PostgreSQL exclusion lock (zero overlaps)',
          alternative: 'Manual; error-prone across two staff members',
        },
        {
          criterion: 'Sterilization or cleanup time',
          cupoflow: 'Automatic buffer hidden from clients',
          alternative: 'Must remember it while reading each chat',
        },
        {
          criterion: 'Waitlist on cancellation',
          cupoflow: 'Automatic cascade with 15-min exclusive hold',
          alternative: 'Manually texting people one by one',
        },
        {
          criterion: '24h and 3h reminders',
          cupoflow: 'Automated via email or optional Telegram',
          alternative: 'Manual messages sent every morning',
        },
        {
          criterion: 'Punctuality / no-show history',
          cupoflow: 'Automatic score (+5 / -15 / -35) per client',
          alternative: 'Team memory or scattered notes',
        },
        {
          criterion: 'Recovered revenue metrics',
          cupoflow: '30-day dashboard with occupancy & rescued USD',
          alternative: 'No automatic tracking',
        },
        {
          criterion: 'Client friction',
          cupoflow: 'One link from IG or WhatsApp, no app download',
          alternative: 'Quick chat, but requires back-and-forth',
        },
      ],
      deepDives: [
        {
          title: 'Do not replace WhatsApp — remove the repetitive scheduling work',
          body: 'Put your link cupoflow.tech/book/your-business in your Instagram bio and WhatsApp Business greeting. Staff keep chat for real clinical or service questions while bookings flow in organized.',
        },
        {
          title: 'The hidden cost of a manual waitlist',
          body: 'When someone cancels two hours ahead, texting ten contacts usually ends in three late replies or two people claiming the same slot. CupoFlow locks the slot for one person at a time and moves on automatically if they pass or time out.',
        },
        {
          title: 'Real visibility into empty hours',
          body: 'Inside a chat thread you can never see how many dollars slipped away this month or which specialist has lower net occupancy. Analytics turns every cancellation and recovery into clear numbers.',
        },
      ],
      faqs: [
        {
          question: 'Can I keep answering questions on WhatsApp with CupoFlow?',
          answer:
            'Yes. Most businesses keep WhatsApp for specific questions and drop the booking link so clients lock in their time without back-and-forth.',
        },
        {
          question: 'What if an older client prefers reception to book for them?',
          answer:
            'Reception can enter any appointment manually in seconds from the daily board, protected by the same anti-overlap database rule.',
        },
        {
          question: 'Do clients need to create an account to book?',
          answer:
            'No. They just choose a service, specialist, date, time, and enter their name, phone, and optional email.',
        },
      ],
    },
    {
      slug: 'cupoflow-vs-calendly',
      competitorName: 'Calendly',
      shortLabel: 'CupoFlow vs Calendly',
      seoTitle: 'CupoFlow vs Calendly for clinics and local businesses',
      seoDescription:
        'Key differences between a meeting scheduler like Calendly and a booking engine built with automated waitlists, prep buffers, and revenue recovery like CupoFlow.',
      eyebrow: 'Product focus comparison',
      h1: 'CupoFlow vs Calendly for in-person service businesses',
      lead: 'Calendly excels at video calls and sales meetings. CupoFlow is built from scratch for in-person operations with priced services, prep buffers, and a waitlist engine that rescues cancellations.',
      verdict: {
        chooseCompetitorIf: [
          'Your work is mostly remote video calls, consulting meetings, or recruiting interviews.',
          'You rely on enterprise CRM connectors or automatic Zoom/Google Meet links.',
          'You do not run a waitlist or track lost vs. recovered service revenue.',
        ],
        chooseCupoFlowIf: [
          'You run a clinic, aesthetic studio, barbershop, or therapy practice with priced services and multiple specialists.',
          'You want to turn last-minute cancellations into confirmed visits using exclusive 15-minute holds.',
          'You want anti-no-show scoring, true net occupancy, and open-source transparency (AGPL-3.0).',
        ],
      },
      comparisonRows: [
        {
          criterion: 'Primary design',
          cupoflow: 'Clinics, studios & in-person appointment businesses',
          alternative: 'Office meetings, demos & video calls',
        },
        {
          criterion: 'Automatic cancellation recovery',
          cupoflow: 'Cascading waitlist with 15-min exclusive HOLD',
          alternative: 'Simply re-exposes the slot on the booking link',
        },
        {
          criterion: 'Service catalog & specialist overrides',
          cupoflow: 'Custom price, duration & buffer per specialist',
          alternative: 'Generic event types without revenue analytics',
        },
        {
          criterion: 'Waitlist signup on full days',
          cupoflow: 'Built into the public booking screen',
          alternative: 'Visitors see no openings and leave',
        },
        {
          criterion: 'Anti-no-show reliability score',
          cupoflow: 'Automatic client score (+5 / -15 / -35)',
          alternative: 'Not included natively',
        },
        {
          criterion: 'Recovered revenue analytics',
          cupoflow: '30-day breakdown (regular, lost, recovered)',
          alternative: 'Meeting stats, not recovered revenue',
        },
        {
          criterion: 'Role isolation for staff',
          cupoflow: 'OWNER, ADMIN, RECEPTIONIST & SPECIALIST roles',
          alternative: 'Built around individual/sales calendars',
        },
        {
          criterion: 'License & self-hosting',
          cupoflow: 'Open source (GNU AGPL-3.0) & self-hostable',
          alternative: 'Proprietary closed SaaS',
        },
      ],
      deepDives: [
        {
          title: 'When a day fills up, a meeting link loses customers',
          body: 'On a standard meeting link, if Friday has no openings the visitor closes the tab and books a competitor. CupoFlow converts that exact visit into a waitlist entry ready to fill the next cancellation.',
        },
        {
          title: 'Moving a call costs far less than an empty chair',
          body: 'In B2B sales, pushing a Zoom call from Tuesday to Thursday rarely loses money. In a dental clinic or aesthetic studio, an empty chair today is clinical time and rent gone forever.',
        },
        {
          title: 'Daily reception ops on one board',
          body: 'CupoFlow brings together the multi-specialist timeline, unclosed-visit alerts, one-click completion/no-show actions, inline notes, and active waitlist into one fast workspace.',
        },
      ],
      faqs: [
        {
          question: 'Can I switch from a simple meeting scheduler quickly?',
          answer:
            'Yes. Create your workspace, add your services with duration and buffer, configure weekly hours per specialist, and share your public booking link.',
        },
        {
          question: 'Can I explore a live demo before signing up?',
          answer:
            'Yes. Visit /demo to step straight into Aura Dental & Aesthetics as Owner or Receptionist in one click, or test the public client booking flow.',
        },
        {
          question: 'Is CupoFlow open source?',
          answer:
            'Yes. It is licensed under GNU AGPL-3.0 so you can inspect how concurrency and slot locks work or host it on your own infrastructure.',
        },
      ],
    },
    {
      slug: 'cupoflow-vs-agendapro',
      competitorName: 'AgendaPro',
      shortLabel: 'CupoFlow vs AgendaPro',
      seoTitle: 'CupoFlow vs AgendaPro: comparison for clinics and salons',
      seoDescription:
        'Compare CupoFlow and AgendaPro: automatic cancellation recovery with exclusive holds, streamlined operations, free Public Beta, and open-source licensing.',
      eyebrow: 'AgendaPro alternative',
      h1: 'CupoFlow vs AgendaPro: simplicity and slot recovery',
      lead: 'AgendaPro is a broad suite for businesses wanting POS, inventory, and all-in-one billing. CupoFlow focuses intensely on what protects revenue most: overlap-free scheduling, anti-no-show controls, and automated waitlist recovery.',
      verdict: {
        chooseCompetitorIf: [
          'You need built-in POS, physical inventory tracking, complex staff commissions, or fiscal invoicing from day one.',
          'You prefer a long-standing commercial suite with traditional enterprise contracts.',
          'Automated waitlist recovery and open source are not top priorities.',
        ],
        chooseCupoFlowIf: [
          'Your biggest leak is last-minute cancellations and empty slots.',
          'You want a fast, uncluttered tool you can try free in Public Beta with no card.',
          'You value open-source transparency (AGPL-3.0) and database-level overlap protection.',
        ],
      },
      comparisonRows: [
        {
          criterion: 'Product focus',
          cupoflow: 'Specialized scheduling & slot recovery engine',
          alternative: 'Broad management, POS & admin suite',
        },
        {
          criterion: 'Waitlist cascade with exclusive HOLD',
          cupoflow: 'Core engine (15-min database-locked hold)',
          alternative: 'Focused on general booking management',
        },
        {
          criterion: 'Front-desk learning curve',
          cupoflow: 'Minimalist daily timeline & 1-click checkout',
          alternative: 'More modules and setup overhead',
        },
        {
          criterion: 'No-signup interactive demo',
          cupoflow: 'Live 1-click demo (/demo) with 30 days of data',
          alternative: 'Typically requires signup or sales demo',
        },
        {
          criterion: 'Current entry cost',
          cupoflow: 'Free during Public Beta (no card required)',
          alternative: 'Paid commercial tiers after trial',
        },
        {
          criterion: 'POS & inventory modules',
          cupoflow: 'Out of scope (focused on calendar & recovery)',
          alternative: 'Included within commercial suite',
        },
        {
          criterion: 'Specialist isolation',
          cupoflow: 'Dedicated portal with strict 403 isolation',
          alternative: 'Multi-user roles depending on plan',
        },
        {
          criterion: 'License & self-hosting',
          cupoflow: 'Open source (GNU AGPL-3.0)',
          alternative: 'Closed SaaS platform',
        },
      ],
      deepDives: [
        {
          title: 'Fewer modules, sharper execution where cash flows',
          body: 'Many clinics pay for inventory or bulk marketing tools they never touch while chairs still go empty each week. CupoFlow concentrates on getting booked clients through the door and refilling every cancellation.',
        },
        {
          title: 'Concurrency enforced at the database layer',
          body: 'Public bookings and temporary waitlist holds share the same PostgreSQL table protected by EXCLUDE USING gist constraints. Two clients can never physically claim the same time block.',
        },
        {
          title: 'Test it before committing anything',
          body: 'Open the Aura Dental demo without entering an email, run your real numbers through the cancellation calculator, or spin up a free Public Beta workspace alongside your current workflow.',
        },
      ],
      faqs: [
        {
          question: 'Does CupoFlow replace my accounting or invoicing software?',
          answer:
            'No. CupoFlow focuses on operational scheduling, no-show reduction, automated waitlist recovery, and tracking completed, lost, and recovered revenue.',
        },
        {
          question: 'Can I test CupoFlow alongside my current tool first?',
          answer:
            'Yes. During Public Beta you can sign up free, add a few core services, and measure client response to your public booking and waitlist link.',
        },
        {
          question: 'Which currency and timezones are supported?',
          answer:
            'The reference demo and calculator run in USD, while every tenant workspace supports configurable currency and IANA timezones.',
        },
      ],
    },
  ],
  es: [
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
  ],
};

export const VERTICAL_SLUG_PAIRS = VERTICAL_SLUG_MAP;
export const COMPARISON_SLUG_PAIRS = COMPARISON_SLUG_MAP;

export function getVerticalPages(locale: AppLocale): readonly VerticalPageData[] {
  return VERTICAL_PAGES_BY_LOCALE[locale];
}

export function getComparisonPages(locale: AppLocale): readonly ComparisonPageData[] {
  return COMPARISON_PAGES_BY_LOCALE[locale];
}

export function getCalculatorPresets(locale: AppLocale): readonly CalculatorPreset[] {
  return CALCULATOR_PRESETS_BY_LOCALE[locale];
}

export function getVerticalPageBySlug(
  locale: AppLocale,
  slug: string,
): VerticalPageData | undefined {
  return VERTICAL_PAGES_BY_LOCALE[locale].find((item) => item.slug === slug);
}

export function getComparisonPageBySlug(
  locale: AppLocale,
  slug: string,
): ComparisonPageData | undefined {
  return COMPARISON_PAGES_BY_LOCALE[locale].find((item) => item.slug === slug);
}

export function translateVerticalSlug(slug: string, targetLocale: AppLocale): string {
  const pair = VERTICAL_SLUG_MAP.find((item) => item.en === slug || item.es === slug);
  return pair ? pair[targetLocale] : slug;
}

export function translateComparisonSlug(slug: string, targetLocale: AppLocale): string {
  const pair = COMPARISON_SLUG_MAP.find((item) => item.en === slug || item.es === slug);
  return pair ? pair[targetLocale] : slug;
}

const LEGACY_PRESET_ID_MAP: Record<string, CalculatorPresetId> = {
  'clinica-dental': 'dental-clinics',
  'dental-clinics': 'dental-clinics',
  'centro-estetico': 'aesthetic-clinics',
  'aesthetic-clinics': 'aesthetic-clinics',
  barberia: 'barbershops',
  barbershops: 'barbershops',
  fisioterapia: 'physiotherapy',
  physiotherapy: 'physiotherapy',
};

export function getCalculatorPresetById(
  locale: AppLocale,
  id: string | null,
): CalculatorPreset {
  const presets = CALCULATOR_PRESETS_BY_LOCALE[locale];
  const mappedId = id ? LEGACY_PRESET_ID_MAP[id] : undefined;
  return (mappedId ? presets.find((preset) => preset.id === mappedId) : undefined) ?? presets[0]!;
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
