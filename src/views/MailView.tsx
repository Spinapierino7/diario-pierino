import React from 'react';
import { ExternalLink, Mail, ShieldCheck } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Badge, SectionHeader } from '../components/ui';

export const MailView: React.FC = () => {
  const { setActiveSection } = useApp();

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Integración planificada · Solo lectura"
        title="Correo electrónico"
        subtitle="Preparado para conectar Gmail y Outlook con permisos seguros de solo lectura. No se envía, borra ni modifica ningún correo."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card-paper p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-2xl font-semibold text-ink flex items-center gap-2">
              <Mail className="w-5 h-5 text-accent" /> Outlook / Microsoft 365
            </h3>
            <Badge>OAuth pendiente</Badge>
          </div>
          <p className="text-sm text-muted">
            Requiere registrar una app en Azure AD con permiso de solo lectura <code className="font-mono text-xs">Mail.Read</code> y un backend seguro para renovar tokens.
          </p>
          <a
            href="https://outlook.live.com/mail/"
            target="_blank"
            rel="noreferrer"
            className="btn-ghost inline-flex items-center gap-1.5 text-xs"
          >
            Abrir Outlook web <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="card-paper p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-2xl font-semibold text-ink flex items-center gap-2">
              <Mail className="w-5 h-5 text-sage" /> Gmail
            </h3>
            <Badge>OAuth pendiente</Badge>
          </div>
          <p className="text-sm text-muted">
            Requiere Google Cloud OAuth con scope <code className="font-mono text-xs">gmail.readonly</code> para consultar mensajes y armar resúmenes sin modificar la casilla.
          </p>
          <a
            href="https://mail.google.com/"
            target="_blank"
            rel="noreferrer"
            className="btn-ghost inline-flex items-center gap-1.5 text-xs"
          >
            Abrir Gmail <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className="card-paper p-5 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-sage shrink-0 mt-0.5" />
        <div className="space-y-2 text-sm">
          <h4 className="font-medium text-ink">Transparencia de seguridad</h4>
          <p className="text-muted text-xs leading-relaxed">
            No simulamos bandejas de entrada falsas. Mientras configurás un backend con Supabase Edge Functions + OAuth, podés registrar manualmente correos que necesiten seguimiento en la pestaña{' '}
            <button onClick={() => setActiveSection('work')} className="text-sage hover:underline font-medium">
              Corralón y Web → Seguimiento correos
            </button>
            .
          </p>
        </div>
      </div>
    </div>
  );
};
