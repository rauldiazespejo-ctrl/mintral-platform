import { useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/hooks/useAuth';
import { parseHistoricalPriceCsv } from '@/lib/historicalPriceCsv';
import { ItemizedImporter } from '@/components/ItemizedImporter';

export default function PreciosHistoricos() {
  const { organization } = useAuth();
  const canDelete = organization?.role === 'owner' || organization?.role === 'admin';
  const canReview = canDelete || organization?.role === 'reviewer';
  const [query, setQuery] = useState('');
  const prices = trpc.historicalPrices.list.useQuery({ query: query || undefined, limit: 500, offset: 0 });
  const create = trpc.historicalPrices.create.useMutation();
  const importPrices = trpc.historicalPrices.import.useMutation();
  const reviewPrice = trpc.historicalPrices.review.useMutation();
  const remove = trpc.historicalPrices.delete.useMutation();
  const utils = trpc.useUtils();
  const [resourceName, setResourceName] = useState(''); const [category, setCategory] = useState('material'); const [unit, setUnit] = useState('un');
  const [price, setPrice] = useState(''); const [currency, setCurrency] = useState('CLP'); const [region, setRegion] = useState(''); const [source, setSource] = useState(''); const [observedAt, setObservedAt] = useState(new Date().toISOString().slice(0, 10));
  const refresh = () => utils.historicalPrices.list.invalidate();
  return <div className="space-y-5">
    <div><h1 className="text-xl font-semibold">Precios históricos</h1><p className="text-xs text-muted-foreground">Catálogo verificable de la organización. Cada registro exige fecha y fuente.</p></div>
    <ItemizedImporter />
    <form onSubmit={async (event) => { event.preventDefault(); try { await create.mutateAsync({ resourceName, category, unit, price, currency, region: region || undefined, source, observedAt }); await refresh(); setResourceName(''); setPrice(''); setSource(''); toast.success('Precio histórico guardado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible guardar'); } }} className="grid md:grid-cols-4 gap-3 border rounded-lg p-4">
      <Input required value={resourceName} onChange={(event) => setResourceName(event.target.value)} placeholder="Recurso" />
      <Input required value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Categoría" />
      <Input required value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="Unidad" />
      <Input required type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="Precio" />
      <Input required minLength={3} maxLength={3} value={currency} onChange={(event) => setCurrency(event.target.value.toUpperCase())} placeholder="CLP" />
      <Input value={region} onChange={(event) => setRegion(event.target.value)} placeholder="Región (opcional)" />
      <Input required type="date" value={observedAt} onChange={(event) => setObservedAt(event.target.value)} />
      <Input required value={source} onChange={(event) => setSource(event.target.value)} placeholder="Fuente / documento / proveedor" />
      <Button className="md:col-span-4" disabled={create.isPending}>{create.isPending ? 'Guardando…' : 'Agregar precio para revisión'}</Button>
    </form>
    <div className="flex flex-col sm:flex-row gap-3"><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar recurso o fuente" /><label className="inline-flex items-center justify-center px-4 h-9 rounded-md border cursor-pointer text-sm"><input type="file" accept=".csv,text/csv" className="hidden" disabled={importPrices.isPending} onChange={async (event) => { const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; try { const rows = parseHistoricalPriceCsv(await file.text()); const result = await importPrices.mutateAsync({ rows }); await refresh(); toast.success(`${result.count} precios importados`); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible importar'); } finally { input.value = ''; } }} />{importPrices.isPending ? 'Importando…' : 'Importar CSV'}</label></div>
    {prices.error && <p role="alert" className="text-sm text-red-500">{prices.error.message}</p>}
    <div className="overflow-x-auto border rounded-lg"><table className="w-full text-sm"><thead><tr className="border-b text-left text-muted-foreground"><th className="p-3">Fecha</th><th>Recurso</th><th>Categoría</th><th>Región</th><th>Fuente</th><th>Estado</th><th className="text-right">Precio</th>{(canReview || canDelete) && <th />}</tr></thead><tbody>{(prices.data ?? []).map((item) => <tr key={item.id} className="border-b"><td className="p-3 whitespace-nowrap">{new Date(item.observedAt).toLocaleDateString('es-CL', { timeZone: 'UTC' })}</td><td className="font-medium">{item.resourceName}</td><td>{item.category}</td><td>{item.region ?? '—'}</td><td>{item.source}</td><td className="text-xs uppercase">{item.validationStatus}</td><td className="text-right whitespace-nowrap">{item.currency} {Number(item.price).toLocaleString('es-CL')} / {item.unit}</td>{(canReview || canDelete) && <td className="p-2"><div className="flex gap-1 justify-end">{canReview && item.validationStatus === 'pendiente_revision' && <><Button size="sm" disabled={reviewPrice.isPending} onClick={async () => { try { await reviewPrice.mutateAsync({ id: item.id, status: 'aprobado' }); await refresh(); toast.success('Precio aprobado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible aprobar'); } }}>Aprobar</Button><Button size="sm" variant="outline" disabled={reviewPrice.isPending} onClick={async () => { try { await reviewPrice.mutateAsync({ id: item.id, status: 'rechazado' }); await refresh(); toast.success('Precio rechazado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible rechazar'); } }}>Rechazar</Button></>}{canDelete && <Button size="sm" variant="destructive" disabled={remove.isPending} onClick={async () => { if (!window.confirm('¿Eliminar este precio histórico?')) return; try { await remove.mutateAsync({ id: item.id }); await refresh(); toast.success('Precio eliminado'); } catch (error) { toast.error(error instanceof Error ? error.message : 'No fue posible eliminar'); } }}>Eliminar</Button>}</div></td>}</tr>)}</tbody></table></div>
    {!prices.isLoading && !prices.data?.length && <p className="text-sm text-muted-foreground">No hay precios históricos que coincidan con la búsqueda.</p>}
  </div>;
}
