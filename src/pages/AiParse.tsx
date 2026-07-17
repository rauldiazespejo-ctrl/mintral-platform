import { useState } from 'react';
import { toast } from 'sonner';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export default function AiParse() {
  const [content, setContent] = useState('');
  const [projectName, setProjectName] = useState('');
  const parse = trpc.ai.parseDocument.useMutation();
  const run = async () => {
    try {
      await parse.mutateAsync({ content, projectName: projectName || undefined });
      toast.success('Documento analizado por el proveedor configurado');
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Falló el análisis'); }
  };
  const result = parse.data?.data;
  return <div className="space-y-5">
    <div><h1 className="text-xl font-semibold">Análisis de pliegos con IA</h1><p className="text-xs text-muted-foreground">La operación falla explícitamente si el proveedor no está configurado; no se generan resultados simulados.</p></div>
    <input value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Nombre del proyecto (opcional)" className="w-full bg-background border rounded-md px-3 py-2 text-sm" />
    <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={12} placeholder="Pegue el contenido del pliego (mínimo 10 caracteres)" />
    <Button onClick={run} disabled={content.trim().length < 10 || parse.isPending}>{parse.isPending ? 'Analizando…' : 'Analizar con IA'}</Button>
    {parse.error && <div role="alert" className="border border-red-500/40 rounded-lg p-4 text-sm text-red-500">{parse.error.message}</div>}
    {result && <div className="space-y-4">
      <section className="border rounded-lg p-4"><h2 className="font-semibold mb-2">Resumen ejecutivo</h2><p className="text-sm whitespace-pre-wrap">{result.resumenEjecutivo}</p></section>
      <section className="border rounded-lg p-4"><h2 className="font-semibold mb-2">Requisitos técnicos</h2><ul className="list-disc pl-5 text-sm space-y-1">{result.requisitosTecnicos.map((item, index) => <li key={`${item.nombre}-${index}`}><strong>{item.nombre}:</strong> {item.descripcion}</li>)}</ul></section>
      <section className="border rounded-lg p-4"><h2 className="font-semibold mb-2">Riesgos</h2><ul className="list-disc pl-5 text-sm space-y-1">{result.riesgos.map((item, index) => <li key={`${item.descripcion}-${index}`}>{item.descripcion} — {item.mitigacion}</li>)}</ul></section>
      <Button variant="outline" onClick={() => { const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'analisis-pliego.json'; link.click(); URL.revokeObjectURL(url); }}>Exportar JSON</Button>
    </div>}
  </div>;
}
