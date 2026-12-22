import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalDocument, LegalSection } from '@/components/legal/legal-document';
import { SITE_DOMAIN, SUPPORT_EMAIL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Términos de Servicio — CupoFlow',
  description:
    'Condiciones de uso de CupoFlow en etapa de acceso anticipado (beta pública).',
};

export default function TermsPage() {
  return (
    <LegalDocument
      active="terminos"
      kicker="Términos y condiciones"
      title="Términos de Servicio"
      summary="Estas condiciones regulan el acceso y uso de la plataforma CupoFlow alojada en cupoflow.tech por parte de negocios, su equipo de trabajo y los clientes finales que reservan citas."
    >
      <LegalSection number="01" title="Objeto y etapa de Acceso Anticipado (Beta Pública)">
        <p>
          CupoFlow es una plataforma de agenda en línea, coordinación de especialistas y lista de
          espera automática para la recuperación de turnos cancelados. Actualmente se ofrece en
          etapa de <strong className="text-[var(--cf-ink)]">Beta Pública / Acceso Anticipado</strong>{' '}
          con carácter &ldquo;tal cual&rdquo; (<em>as-is</em>) y según disponibilidad.
        </p>
        <p>
          Durante esta etapa no garantizamos disponibilidad ininterrumpida del 100%, ausencia total
          de defectos ni un volumen específico de citas o ingresos recuperados.
        </p>
      </LegalSection>

      <LegalSection number="02" title="Cuentas de negocio y responsabilidades">
        <p>
          Al registrar un negocio en CupoFlow declaras contar con autorización para administrarlo,
          proporcionar datos veraces y mantener confidenciales las credenciales de tu equipo.
        </p>
        <p>
          Cada negocio es responsable de las políticas de cancelación, precios, horarios y
          comunicaciones que configure hacia sus propios clientes finales.
        </p>
      </LegalSection>

      <LegalSection number="03" title="Uso aceptable y entorno demo">
        <p>
          Queda prohibido utilizar CupoFlow para enviar spam, suplantar identidades, almacenar
          contenido ilícito o intentar eludir los límites de seguridad, aislamiento entre negocios o
          cuotas de uso del sistema.
        </p>
        <p>
          El espacio de demostración público (<strong className="text-[var(--cf-ink)]">Clínica Aura</strong>)
          se reinicia automáticamente cada 24 horas y tiene bloqueado el envío de correos, mensajes
          de Telegram y la modificación de credenciales. No ingreses datos personales reales en el
          demo.
        </p>
      </LegalSection>

      <LegalSection number="04" title="Exclusión de historia clínica y datos médicos sensibles">
        <p>
          CupoFlow <strong className="text-[var(--cf-ink)]">no es un sistema de historia clínica electrónica (EHR)</strong>{' '}
          ni cumple estándares clínicos especializados como HIPAA. Los negocios no deben registrar
          diagnósticos, resultados de laboratorio, recetas ni datos sensibles de salud en el campo
          de notas de las citas.
        </p>
      </LegalSection>

      <LegalSection number="05" title="Evolución del servicio, planes y preaviso">
        <p>
          Nos reservamos el derecho de modificar funcionalidades, introducir planes pagos o límites
          de uso razonables, o suspender cuentas inactivas. En caso de introducir tarifas obligatorias
          o discontinuar el servicio alojado en {SITE_DOMAIN}, notificaremos a los titulares activos
          con al menos <strong className="text-[var(--cf-ink)]">30 días calendario de preaviso</strong>{' '}
          y ofreceremos una vía para solicitar la exportación de sus datos.
        </p>
      </LegalSection>

      <LegalSection number="06" title="Limitación de responsabilidad">
        <p>
          En la máxima medida permitida por la ley aplicable, CupoFlow no será responsable por citas
          perdidas, inasistencias de clientes, fallos o retrasos de servicios de terceros (hosting,
          proveedores de correo electrónico o Telegram) ni por daños indirectos o lucro cesante
          derivados del uso o imposibilidad de uso de la plataforma.
        </p>
      </LegalSection>

      <LegalSection number="07" title="Código abierto y propiedad de los datos">
        <p>
          El código fuente de CupoFlow se distribuye bajo la licencia{' '}
          <strong className="text-[var(--cf-ink)]">GNU Affero General Public License v3.0 (AGPL-3.0)</strong>.
          Sin embargo, cada negocio conserva la propiedad de sus datos operativos (servicios,
          horarios, lista de clientes y registros de citas).
        </p>
      </LegalSection>

      <LegalSection number="08" title="Contacto">
        <p>
          Para consultas sobre estos términos o solicitudes relacionadas con tu cuenta, escríbenos a{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-medium text-[var(--cf-accent)] hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
          . También puedes revisar nuestra{' '}
          <Link href="/privacidad" className="font-medium text-[var(--cf-accent)] hover:underline">
            Política de Privacidad
          </Link>
          .
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
