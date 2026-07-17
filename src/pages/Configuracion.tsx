import { Link } from 'react-router';
import { useAuth } from '@/hooks/useAuth';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';

export default function Configuracion() {
  const { user, organization } = useAuth();
  const ai = trpc.ai.getStats.useQuery();
  return <div className="space-y-5">
    <div><h1 className="text-xl font-semibold">Configuración</h1><p className="text-xs text-muted-foreground">Estado real de cuenta, organización e integraciones.</p></div>
    <section className="border rounded-lg p-5 space-y-2"><h2 className="font-semibold">Cuenta autenticada</h2><dl className="grid sm:grid-cols-2 gap-3 text-sm"><div><dt className="text-muted-foreground">Nombre</dt><dd>{user?.name ?? 'Sin nombre'}</dd></div><div><dt className="text-muted-foreground">Correo</dt><dd>{user?.email ?? 'No informado por el proveedor'}</dd></div><div><dt className="text-muted-foreground">Rol global</dt><dd>{user?.role ?? '—'}</dd></div><div><dt className="text-muted-foreground">Rol en organización</dt><dd>{organization?.role ?? '—'}</dd></div><div><dt className="text-muted-foreground">ID de organización</dt><dd>{organization?.id ?? '—'}</dd></div></dl></section>
    <section className="border rounded-lg p-5 space-y-3"><h2 className="font-semibold">Integraciones</h2><div className="flex items-center justify-between text-sm"><span>Proveedor de inteligencia artificial</span><span className={ai.data?.providerConfigured ? 'text-emerald-500' : 'text-amber-500'}>{ai.isLoading ? 'Verificando…' : ai.data?.providerConfigured ? 'Configurado' : 'No configurado'}</span></div><p className="text-xs text-muted-foreground">Los secretos solo se administran mediante variables del entorno productivo y nunca se muestran en el navegador.</p></section>
    <section className="border rounded-lg p-5 space-y-3"><h2 className="font-semibold">Parámetros de organización</h2><p className="text-sm text-muted-foreground">Administre moneda, impuestos, unidades y factores persistentes.</p><Button asChild><Link to="/parametros">Abrir parámetros</Link></Button></section>
  </div>;
}
