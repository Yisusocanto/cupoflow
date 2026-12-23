import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalDocument, LegalSection } from '@/components/legal/legal-document';
import { PRIVACY_EMAIL, SITE_DOMAIN } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Política de Privacidad — CupoFlow',
  description:
    'Cómo CupoFlow protege los datos de negocios y clientes finales, cookies técnicas y derechos de privacidad.',
};

export default function PrivacyPage() {
  return (
    <LegalDocument
      active="privacidad"
      kicker="Privacidad y datos"
      title="Política de Privacidad"
      summary="Explicamos con claridad qué datos tratamos en cupoflow.tech, con qué propósito, qué proveedores intervienen y cómo ejercer tus derechos de acceso, exportación o eliminación."
    >
      <LegalSection number="01" title="Roles de tratamiento de datos">
        <p>
          Para las <strong className="text-[var(--cf-ink)]">cuentas de negocio y equipo</strong>{' '}
          (registro, inicio de sesión y configuración), CupoFlow actúa como Responsable del
          tratamiento.
        </p>
        <p>
          Para los <strong className="text-[var(--cf-ink)]">clientes finales que reservan citas</strong>{' '}
          o se anotan en la lista de espera de un negocio, <strong className="text-[var(--cf-ink)]">cada negocio es el Responsable del tratamiento</strong>{' '}
          y CupoFlow actúa únicamente como <strong className="text-[var(--cf-ink)]">Encargado del tratamiento</strong>,
          procesando esa información para operar la agenda y enviar avisos del turno.
        </p>
      </LegalSection>

      <LegalSection number="02" title="Datos que tratamos y finalidades">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong className="text-[var(--cf-ink)]">Cuentas de negocio:</strong> nombre, correo
            electrónico, rol, zona horaria y contraseña almacenada únicamente como hash seguro.
          </li>
          <li>
            <strong className="text-[var(--cf-ink)]">Clientes finales:</strong> nombre completo,
            número de teléfono normalizado, correo electrónico opcional, identificador de chat de
            Telegram (solo si el usuario decide vincularlo voluntariamente), historial de citas,
            estado en lista de espera y puntuación de confiabilidad.
          </li>
          <li>
            <strong className="text-[var(--cf-ink)]">Operación y seguridad:</strong> registros de
            notificaciones enviadas, tokens de recuperación y sesión hasheados con SHA-256, y
            controles de límite de tasa para prevenir abuso.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="03" title="No solicitamos ni almacenamos datos médicos sensibles">
        <p>
          CupoFlow está diseñado exclusivamente para coordinación de turnos. Te pedimos no ingresar
          diagnósticos, antecedentes clínicos, tratamientos ni información médica sensible en los
          campos de texto libre o notas de reserva.
        </p>
      </LegalSection>

      <LegalSection number="04" title="Subprocesadores y terceros">
        <p>
          No vendemos, alquilamos ni compartimos datos personales con fines publicitarios. Para
          operar el servicio alojado en {SITE_DOMAIN} utilizamos proveedores de infraestructura
          estrictamente necesarios:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong className="text-[var(--cf-ink)]">Hosting, base de datos y colas:</strong>{' '}
            servidores en la nube con PostgreSQL y Redis cifrados en tránsito para almacenar la
            agenda y ejecutar recordatorios.
          </li>
          <li>
            <strong className="text-[var(--cf-ink)]">Correo transaccional (Resend / SMTP):</strong>{' '}
            para enviar enlaces de recuperación de contraseña, confirmaciones y ofertas de turnos
            liberados.
          </li>
          <li>
            <strong className="text-[var(--cf-ink)]">Telegram Bot API (opcional):</strong> solo
            cuando el cliente abre voluntariamente el enlace de vinculación de su reserva.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="05" title="Cookies y almacenamiento local">
        <p>
          CupoFlow no utiliza cookies publicitarias ni rastreadores invasivos de terceros. Solo
          empleamos:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Una cookie técnica estrictamente necesaria (<code className="font-mono text-xs text-[var(--cf-ink)]">cupoflow_refresh_token</code>,{' '}
            <code className="font-mono text-xs text-[var(--cf-ink)]">HttpOnly</code> y{' '}
            <code className="font-mono text-xs text-[var(--cf-ink)]">SameSite=Lax</code>) para
            mantener tu sesión iniciada de forma segura.
          </li>
          <li>
            Almacenamiento local del navegador (<code className="font-mono text-xs text-[var(--cf-ink)]">localStorage</code>)
            para recordar tu preferencia de tema claro/oscuro y el progreso de la guía inicial.
          </li>
          <li>
            <strong className="text-[var(--cf-ink)]">Métricas agregadas (Vercel Web Analytics):</strong>{' '}
            medimos visitas y rendimiento de páginas de forma agregada y sin utilizar cookies ni
            identificar personalmente a los visitantes.
          </li>
        </ul>
      </LegalSection>

      <LegalSection number="06" title="Retención, seguridad y derechos">
        <p>
          Conservamos los datos mientras la cuenta del negocio permanezca activa o según sea
          necesario para cumplir obligaciones operativas. El entorno demo{' '}
          <strong className="text-[var(--cf-ink)]">Clínica Aura</strong> se reinicia y limpia cada
          24 horas.
        </p>
        <p>
          Si eres titular de una cuenta o un cliente final que desea solicitar acceso,
          rectificación, exportación o eliminación de tus datos, escríbenos a{' '}
          <a
            href={`mailto:${PRIVACY_EMAIL}`}
            className="font-medium text-[var(--cf-accent)] hover:underline"
          >
            {PRIVACY_EMAIL}
          </a>
          . Si eres cliente de un negocio específico, indícanos el nombre del negocio para
          coordinar la solicitud con su responsable. También puedes consultar nuestros{' '}
          <Link href="/terminos" className="font-medium text-[var(--cf-accent)] hover:underline">
            Términos de Servicio
          </Link>
          .
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
