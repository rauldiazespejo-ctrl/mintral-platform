import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const roles = ['owner', 'admin', 'estimator', 'reviewer', 'viewer'] as const;
type OrganizationRole = typeof roles[number];
const roleLabels: Record<OrganizationRole, string> = {
  owner: 'Propietario',
  admin: 'Administrador',
  estimator: 'Estimador',
  reviewer: 'Revisor',
  viewer: 'Lector',
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function Configuracion() {
  const { user, organization } = useAuth();
  const utils = trpc.useUtils();
  const ai = trpc.ai.getStats.useQuery();
  const memberships = trpc.organization.memberships.useQuery();
  const members = trpc.organization.members.useQuery();
  const rename = trpc.organization.rename.useMutation();
  const addMember = trpc.organization.addMember.useMutation();
  const updateMember = trpc.organization.updateMember.useMutation();
  const removeMember = trpc.organization.removeMember.useMutation();
  const switchOrganization = trpc.auth.switchOrganization.useMutation();
  const activeMembership = memberships.data?.find((item) => item.id === organization?.id);
  const isOwner = organization?.role === 'owner';
  const [organizationName, setOrganizationName] = useState<string | null>(null);
  const [unionId, setUnionId] = useState('');
  const [newRole, setNewRole] = useState<OrganizationRole>('viewer');

  const refreshOrganization = async () => {
    await Promise.all([
      utils.organization.members.invalidate(),
      utils.organization.memberships.invalidate(),
      utils.auth.me.invalidate(),
    ]);
  };

  return <div className="space-y-5">
    <div><h1 className="text-xl font-semibold">Configuración</h1><p className="text-xs text-muted-foreground">Cuenta, organización, permisos e integraciones activas.</p></div>

    <section className="border rounded-lg p-5 space-y-2">
      <h2 className="font-semibold">Cuenta autenticada</h2>
      <dl className="grid sm:grid-cols-2 gap-3 text-sm">
        <div><dt className="text-muted-foreground">Nombre</dt><dd>{user?.name ?? 'Sin nombre'}</dd></div>
        <div><dt className="text-muted-foreground">Correo</dt><dd>{user?.email ?? 'No informado por el proveedor'}</dd></div>
        <div><dt className="text-muted-foreground">ID de usuario Kimi</dt><dd className="break-all">{user?.unionId ?? '—'}</dd></div>
        <div><dt className="text-muted-foreground">Rol global</dt><dd>{user?.role ?? '—'}</dd></div>
        <div><dt className="text-muted-foreground">Rol en organización</dt><dd>{organization?.role ? roleLabels[organization.role] : '—'}</dd></div>
        <div><dt className="text-muted-foreground">ID de organización</dt><dd>{organization?.id ?? '—'}</dd></div>
      </dl>
    </section>

    <section className="border rounded-lg p-5 space-y-4">
      <div><h2 className="font-semibold">Organizaciones</h2><p className="text-xs text-muted-foreground">Cambiar de organización actualiza el aislamiento de todos los proyectos y datos.</p></div>
      {memberships.error && <p role="alert" className="text-sm text-red-500">{memberships.error.message}</p>}
      <div className="grid md:grid-cols-2 gap-3">
        {(memberships.data ?? []).map((item) => <div key={item.id} className="border rounded-md p-3 flex items-center justify-between gap-3 text-sm">
          <div><strong>{item.name}</strong><p className="text-xs text-muted-foreground">{roleLabels[item.role]} · ID {item.id}</p></div>
          {item.id === organization?.id
            ? <span className="text-xs text-emerald-500">Activa</span>
            : <Button size="sm" variant="outline" disabled={switchOrganization.isPending} onClick={async () => {
              try {
                await switchOrganization.mutateAsync({ organizationId: item.id });
                await utils.invalidate();
                window.location.assign('/');
              } catch (error) { toast.error(errorMessage(error, 'No fue posible cambiar de organización')); }
            }}>Cambiar</Button>}
        </div>)}
      </div>
      {isOwner && <form className="flex flex-col sm:flex-row gap-2" onSubmit={async (event) => {
        event.preventDefault();
        try {
          await rename.mutateAsync({ name: organizationName ?? activeMembership?.name ?? '' });
          await refreshOrganization();
          setOrganizationName(null);
          toast.success('Nombre de organización actualizado');
        } catch (error) { toast.error(errorMessage(error, 'No fue posible actualizar el nombre')); }
      }}>
        <Input required minLength={2} maxLength={255} value={organizationName ?? activeMembership?.name ?? ''} onChange={(event) => setOrganizationName(event.target.value)} aria-label="Nombre de organización" />
        <Button disabled={rename.isPending}>{rename.isPending ? 'Guardando…' : 'Guardar nombre'}</Button>
      </form>}
    </section>

    <section className="border rounded-lg p-5 space-y-4">
      <div><h2 className="font-semibold">Miembros y permisos</h2><p className="text-xs text-muted-foreground">Los usuarios deben iniciar sesión una vez para disponer de un ID que pueda agregarse.</p></div>
      {isOwner && <form className="grid md:grid-cols-[1fr_180px_auto] gap-2" onSubmit={async (event) => {
        event.preventDefault();
        try {
          await addMember.mutateAsync({ unionId, role: newRole });
          setUnionId('');
          await refreshOrganization();
          toast.success('Miembro agregado');
        } catch (error) { toast.error(errorMessage(error, 'No fue posible agregar el miembro')); }
      }}>
        <Input required maxLength={255} value={unionId} onChange={(event) => setUnionId(event.target.value)} placeholder="ID de usuario Kimi" aria-label="ID de usuario Kimi" />
        <select value={newRole} onChange={(event) => setNewRole(event.target.value as OrganizationRole)} className="h-9 rounded-md border bg-background px-3 text-sm" aria-label="Rol inicial">
          {roles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
        </select>
        <Button disabled={addMember.isPending}>{addMember.isPending ? 'Agregando…' : 'Agregar miembro'}</Button>
      </form>}
      {members.error && <p role="alert" className="text-sm text-red-500">{members.error.message}</p>}
      <div className="divide-y border rounded-md">
        {(members.data ?? []).map((member) => <div key={member.membershipId} className="grid md:grid-cols-[1fr_180px_auto] gap-3 p-3 items-center text-sm">
          <div><strong>{member.name ?? 'Usuario sin nombre'}</strong>{member.userId === user?.id && <span className="ml-2 text-xs text-emerald-500">Usted</span>}<p className="text-xs text-muted-foreground break-all">{member.email ?? member.unionId}</p></div>
          {isOwner ? <select value={member.role} disabled={updateMember.isPending} onChange={async (event) => {
            try {
              await updateMember.mutateAsync({ membershipId: member.membershipId, role: event.target.value as OrganizationRole });
              await refreshOrganization();
              toast.success('Rol actualizado');
            } catch (error) { toast.error(errorMessage(error, 'No fue posible actualizar el rol')); }
          }} className="h-9 rounded-md border bg-background px-3 text-sm" aria-label={`Rol de ${member.name ?? member.unionId}`}>
            {roles.map((role) => <option key={role} value={role}>{roleLabels[role]}</option>)}
          </select> : <span>{roleLabels[member.role]}</span>}
          {isOwner && member.userId !== user?.id && <Button variant="destructive" size="sm" disabled={removeMember.isPending} onClick={async () => {
            if (!window.confirm(`¿Eliminar a ${member.name ?? member.unionId} de la organización?`)) return;
            try {
              await removeMember.mutateAsync({ membershipId: member.membershipId });
              await refreshOrganization();
              toast.success('Miembro eliminado');
            } catch (error) { toast.error(errorMessage(error, 'No fue posible eliminar el miembro')); }
          }}>Eliminar</Button>}
        </div>)}
      </div>
      {!members.isLoading && !members.data?.length && <p className="text-sm text-muted-foreground">No hay miembros registrados.</p>}
      {!isOwner && <p className="text-xs text-muted-foreground">Sólo un propietario puede agregar, eliminar o cambiar roles.</p>}
    </section>

    <section className="border rounded-lg p-5 space-y-3"><h2 className="font-semibold">Integraciones</h2><div className="flex items-center justify-between text-sm"><span>Proveedor de inteligencia artificial</span><span className={ai.data?.providerConfigured ? 'text-emerald-500' : 'text-amber-500'}>{ai.isLoading ? 'Verificando…' : ai.data?.providerConfigured ? `Configurado · ${ai.data.provider?.toUpperCase() ?? 'IA'}` : 'No configurado'}</span></div>{ai.data?.fallbackProviders?.length ? <p className="text-xs text-muted-foreground">Respaldo automático: {ai.data.fallbackProviders.map((provider) => provider.toUpperCase()).join(', ')}</p> : null}<p className="text-xs text-muted-foreground">Los secretos sólo se administran mediante variables del entorno productivo y nunca se muestran en el navegador.</p></section>
    <section className="border rounded-lg p-5 space-y-3"><h2 className="font-semibold">Parámetros de organización</h2><p className="text-sm text-muted-foreground">Administre moneda, impuestos, unidades y factores persistentes.</p><Button asChild><Link to="/parametros">Abrir parámetros</Link></Button></section>
  </div>;
}
