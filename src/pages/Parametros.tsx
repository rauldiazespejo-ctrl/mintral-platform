import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/hooks/useAuth';

export default function Parametros() {
  const parameters = trpc.parameters.list.useQuery();
  const { organization } = useAuth();
  const canManage = organization?.role === 'owner' || organization?.role === 'admin';
  const upsert = trpc.parameters.upsert.useMutation();
  const remove = trpc.parameters.delete.useMutation();
  const utils = trpc.useUtils();
  const [category, setCategory] = useState('general');
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await upsert.mutateAsync({ category, key, value });
      await utils.parameters.list.invalidate();
      setKey(''); setValue('');
      toast.success('Parámetro guardado');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible guardar'); }
  };
  return <div className="space-y-5">
    <div><h1 className="text-xl font-semibold">Parámetros</h1><p className="text-xs text-muted-foreground">Configuración persistente de la organización</p></div>
    {canManage && <form onSubmit={submit} className="grid md:grid-cols-4 gap-3 border rounded-lg p-4">
      <Input required value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Categoría" />
      <Input required value={key} onChange={(e) => setKey(e.target.value)} placeholder="Clave única" />
      <Input required value={value} onChange={(e) => setValue(e.target.value)} placeholder="Valor" />
      <Button disabled={upsert.isPending}>{upsert.isPending ? 'Guardando…' : 'Guardar parámetro'}</Button>
    </form>}
    {!canManage && <p className="border rounded-lg p-4 text-sm text-muted-foreground">Sólo propietarios y administradores pueden modificar parámetros.</p>}
    {parameters.error && <p className="text-sm text-red-500">{parameters.error.message}</p>}
    <div className="border rounded-lg divide-y">{(parameters.data ?? []).map((parameter) => <div key={parameter.id} className="grid md:grid-cols-4 gap-2 p-4 text-sm items-center"><span className="text-muted-foreground">{parameter.category}</span><strong>{parameter.key}</strong><span>{parameter.value}</span>{canManage && <Button variant="destructive" size="sm" disabled={remove.isPending} onClick={async () => { if (!window.confirm(`¿Eliminar el parámetro "${parameter.key}"?`)) return; try { await remove.mutateAsync({ id: parameter.id }); await utils.parameters.list.invalidate(); toast.success('Parámetro eliminado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible eliminar'); } }}>Eliminar</Button>}</div>)}</div>
    {!parameters.isLoading && !parameters.data?.length && <p className="text-sm text-muted-foreground">No existen parámetros configurados.</p>}
  </div>;
}
