import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { trpc } from '@/lib/trpc';

export default function Parametros() {
  const parameters = trpc.parameters.list.useQuery();
  const upsert = trpc.parameters.upsert.useMutation();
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
    <form onSubmit={submit} className="grid md:grid-cols-4 gap-3 border rounded-lg p-4">
      <Input required value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Categoría" />
      <Input required value={key} onChange={(e) => setKey(e.target.value)} placeholder="Clave única" />
      <Input required value={value} onChange={(e) => setValue(e.target.value)} placeholder="Valor" />
      <Button disabled={upsert.isPending}>{upsert.isPending ? 'Guardando…' : 'Guardar parámetro'}</Button>
    </form>
    {parameters.error && <p className="text-sm text-red-500">{parameters.error.message}</p>}
    <div className="border rounded-lg divide-y">{(parameters.data ?? []).map((parameter) => <div key={parameter.id} className="grid md:grid-cols-3 gap-2 p-4 text-sm"><span className="text-muted-foreground">{parameter.category}</span><strong>{parameter.key}</strong><span>{parameter.value}</span></div>)}</div>
    {!parameters.isLoading && !parameters.data?.length && <p className="text-sm text-muted-foreground">No existen parámetros configurados.</p>}
  </div>;
}
