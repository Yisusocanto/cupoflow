import { ChevronDown } from 'lucide-react';

export interface LandingFaqItem {
  question: string;
  answer: string;
}

export const LANDING_FAQS: readonly LandingFaqItem[] = [
  {
    question: '¿Mis pacientes o clientes tienen que descargar una app o crear contraseña?',
    answer:
      'No. Cada negocio recibe un enlace público como cupoflow.tech/book/tu-negocio que funciona en cualquier navegador móvil o de escritorio. Tus clientes eligen servicio, especialista y horario en segundos sin registrarse ni recordar contraseñas.',
  },
  {
    question: '¿Cómo evita CupoFlow que dos personas reserven la misma hora o se cruce con mi lista de espera?',
    answer:
      'La agenda protege cada intervalo directamente en la base de datos con bloqueo físico contra superposiciones. Cuando se libera un turno por cancelación, la lista de espera aparta ese espacio de forma exclusiva durante 15 minutos (estado HOLD) para el primer candidato compatible mientras decide confirmar.',
  },
  {
    question: '¿Puedo agregar tiempo de esterilización o limpieza entre citas sin mostrárselo al cliente?',
    answer:
      'Sí. Cada servicio separa la duración comercial que ve el cliente del tiempo de preparación o limpieza posterior. Por ejemplo, tu paciente ve una limpieza dental de 45 minutos mientras CupoFlow bloquea 15 minutos adicionales para desinfectar la consulta antes de la siguiente cita.',
  },
  {
    question: '¿Cómo ayuda a reducir las inasistencias (no-shows)?',
    answer:
      'CupoFlow programa recordatorios automáticos 24 horas y 3 horas antes de cada cita por correo o Telegram opcional, con enlace de confirmación o cancelación en un toque. Además, lleva un puntaje de confiabilidad por cliente (inicia en 100, suma +5 al completar, resta -15 por cancelación tardía y -35 por inasistencia) para identificar ausencias repetidas a tiempo.',
  },
  {
    question: '¿Cómo funciona junto con WhatsApp e Instagram?',
    answer:
      'Colocas tu enlace directo en la biografía de Instagram y en el mensaje automático de WhatsApp Business. Así tus clientes consultan disponibilidad real 24/7 y se anotan en la lista de espera si el día está lleno, mientras tu equipo deja de responder horarios manualmente.',
  },
  {
    question: '¿Cuánto cuesta usar CupoFlow durante la Beta Pública?',
    answer:
      'Durante la Beta Pública puedes crear la cuenta de tu negocio y operar sin costo ni tarjeta requerida. Si quieres explorar el sistema antes de registrarte, el centro de demo interactivo de Clínica Aura permite probar el panel completo y la vista de cliente en un clic.',
  },
];

export function LandingFaq() {
  return (
    <section
      id="preguntas"
      className="relative scroll-mt-16 border-t border-dashed border-[var(--cf-border-strong)] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <div className="mb-10 max-w-2xl">
          <span className="cf-kicker">Preguntas frecuentes</span>
          <h2 className="mt-3 font-display text-[clamp(1.85rem,3.6vw,3rem)] leading-[1.06] font-semibold tracking-[-0.032em] text-balance text-[var(--cf-ink)]">
            Respuestas claras antes de probarlo en tu agenda.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
            Resolvemos las dudas más comunes sobre reservas online, lista de espera automática y
            configuración diaria.
          </p>
        </div>

        <div className="space-y-3">
          {LANDING_FAQS.map((item) => (
            <details
              key={item.question}
              className="group cf-card rounded-[18px] border border-[var(--cf-border)] transition open:border-[var(--cf-border-strong)] open:bg-[var(--cf-surface)]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-display text-base font-semibold tracking-[-0.015em] text-[var(--cf-ink)] marker:content-none sm:px-6 sm:py-5 [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <ChevronDown
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[var(--cf-ink-3)] transition-transform duration-200 group-open:rotate-180 group-open:text-[var(--cf-accent)]"
                />
              </summary>
              <div className="border-t border-dashed border-[var(--cf-border)] px-5 pt-4 pb-5 text-sm leading-relaxed text-[var(--cf-ink-2)] sm:px-6">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
