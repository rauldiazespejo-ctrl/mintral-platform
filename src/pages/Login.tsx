import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { ArrowRight, Gauge, LockKeyhole, Pickaxe, ShieldCheck } from "lucide-react";

type AuthMethods = { local: boolean; oauth: boolean };

export default function Login() {
  const { isAuthenticated, isLoading, refresh } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [methods, setMethods] = useState<AuthMethods | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) navigate("/", { replace: true });
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    fetch("/api/auth/config")
      .then(async (response) => {
        if (!response.ok) throw new Error("No fue posible verificar los métodos de acceso");
        return response.json() as Promise<AuthMethods>;
      })
      .then(setMethods)
      .catch(() => setError("El servicio de acceso no está disponible."));
  }, []);

  async function submitLocalLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "No fue posible iniciar sesión");
      await refresh();
      navigate("/", { replace: true });
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "No fue posible iniciar sesión");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative grid min-h-screen overflow-hidden bg-[#090d0f] lg:grid-cols-[1.15fr_0.85fr]">
      <div className="pointer-events-none absolute -right-24 top-[18%] h-28 w-[65vw] -rotate-[24deg] bg-gradient-to-r from-transparent via-[#b8c2c7]/10 to-[#c8753d]/10 blur-[0.5px]" />
      <aside className="relative hidden flex-col justify-between border-r border-[#b8c2c7]/10 p-12 lg:flex xl:p-16">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-lg border border-[#c8753d]/40 bg-gradient-to-br from-[#c8753d]/20 to-[#3f8c87]/10 font-display text-2xl font-bold text-[#df9664]">M</div>
          <div><strong className="block font-display text-2xl uppercase leading-none tracking-[0.1em]">Mintral</strong><small className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#748188]">Control de estimaciones</small></div>
        </div>

        <div className="max-w-2xl">
          <p className="mb-5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#c8753d]"><Pickaxe className="size-4" /> Inteligencia para faena</p>
          <h1 className="font-display text-[clamp(4rem,7vw,7.5rem)] font-bold uppercase leading-[0.82] tracking-[-0.035em] text-[#edf1f2]">Cada tonelada empieza con una decisión bien estimada.</h1>
          <p className="mt-8 max-w-xl text-base leading-7 text-[#8d9aa0]">Presupuestos, cronogramas, precios y riesgo reunidos en una sola mesa de control.</p>
        </div>

        <div className="grid max-w-2xl grid-cols-3 gap-px overflow-hidden rounded-lg border border-[#b8c2c7]/10 bg-[#b8c2c7]/10">
          {['Presupuestos', 'Planificación', 'Riesgo'].map((label) => <div key={label} className="bg-[#11181b]/95 px-4 py-3 font-mono text-[9px] uppercase tracking-[0.12em] text-[#7f8c92]">{label}</div>)}
        </div>
      </aside>

      <main className="relative flex min-h-screen min-w-0 w-full items-center justify-center overflow-hidden px-4 py-10 sm:px-8 lg:px-12">
        <div className="min-w-0 w-[calc(100vw-2rem)] max-w-md sm:w-full">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="grid size-10 place-items-center rounded-lg border border-[#c8753d]/40 bg-[#c8753d]/10 font-display text-xl font-bold text-[#df9664]">M</div>
            <div><strong className="block font-display text-xl uppercase leading-none tracking-[0.1em]">Mintral</strong><small className="font-mono text-[8px] uppercase tracking-[0.18em] text-[#748188]">Control de estimaciones</small></div>
          </div>
          <Card className="min-w-0 w-full gap-0 py-0">
            <CardHeader className="border-b border-[#b8c2c7]/10 px-6 py-6 text-left sm:px-8">
              <div className="mb-4 flex size-10 items-center justify-center rounded-lg border border-[#3f8c87]/25 bg-[#3f8c87]/10 text-[#69aaa6]"><LockKeyhole className="size-5" /></div>
              <CardTitle className="font-display text-3xl uppercase tracking-[0.02em]">Acceso seguro</CardTitle>
              <p className="break-words text-sm leading-6 text-muted-foreground">Ingrese con las credenciales del propietario para continuar.</p>
            </CardHeader>
            <CardContent className="space-y-5 px-6 py-6 sm:px-8 sm:py-8">
          {methods?.local && (
            <form className="space-y-5" onSubmit={submitLocalLogin}>
              <div className="space-y-2">
                <Label htmlFor="email">Correo administrador</Label>
                <Input id="email" type="email" autoComplete="username" placeholder="nombre@empresa.cl" value={email} onChange={(event) => setEmail(event.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <Input id="password" type="password" autoComplete="current-password" minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} required />
              </div>
              <Button className="w-full justify-between" size="lg" type="submit" disabled={submitting || isLoading}>
                <span>{submitting ? "Validando credenciales…" : "Ingresar a Mintral"}</span><ArrowRight className="size-4" />
              </Button>
            </form>
          )}

          {methods?.local && methods.oauth && <div className="text-center text-xs text-muted-foreground">o</div>}
          {methods?.oauth && (
            <Button className="w-full" size="lg" variant={methods.local ? "outline" : "default"} disabled={isLoading} onClick={() => { window.location.href = "/api/oauth/start"; }}>
              {isLoading ? "Validando sesión…" : "Ingresar con Kimi"}
            </Button>
          )}

          {methods && !methods.local && !methods.oauth && <p className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">No existe un método de acceso configurado. Configure las credenciales del propietario en producción.</p>}
          {(error || params.get("error") === "access_denied") && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error || "El acceso fue cancelado."}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#b8c2c7]/10 pt-5 text-[10px] text-[#748188]"><span className="flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-[#3f8c87]" /> Sesión cifrada</span><span className="flex items-center gap-1.5"><Gauge className="size-3.5 text-[#4d91b3]" /> Producción</span></div>
            </CardContent>
          </Card>
          <p className="mt-5 text-center font-mono text-[9px] uppercase tracking-[0.13em] text-[#536066]">Acceso restringido · Actividad auditada</p>
        </div>
      </main>
    </div>
  );
}
