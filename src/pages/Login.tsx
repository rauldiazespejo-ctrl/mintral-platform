import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";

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
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle>Acceso a Mintral</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {methods?.local && (
            <form className="space-y-4" onSubmit={submitLocalLogin}>
              <div className="space-y-2">
                <Label htmlFor="email">Correo administrador</Label>
                <Input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <Input id="password" type="password" autoComplete="current-password" minLength={12} value={password} onChange={(event) => setPassword(event.target.value)} required />
              </div>
              <Button className="w-full" size="lg" type="submit" disabled={submitting || isLoading}>
                {submitting ? "Ingresando…" : "Ingresar como administrador"}
              </Button>
            </form>
          )}

          {methods?.local && methods.oauth && <div className="text-center text-xs text-muted-foreground">o</div>}
          {methods?.oauth && (
            <Button className="w-full" size="lg" variant={methods.local ? "outline" : "default"} disabled={isLoading} onClick={() => { window.location.href = "/api/oauth/start"; }}>
              {isLoading ? "Validando sesión…" : "Ingresar con Kimi"}
            </Button>
          )}

          {methods && !methods.local && !methods.oauth && <p className="text-center text-sm text-destructive">No existe un método de acceso configurado.</p>}
          {(error || params.get("error") === "access_denied") && <p className="text-center text-sm text-destructive">{error || "El acceso fue cancelado."}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
