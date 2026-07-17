import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";

export default function Login() {
 const { isAuthenticated, isLoading } = useAuth();
 const navigate = useNavigate();
 const [params] = useSearchParams();
 useEffect(() => { if (isAuthenticated) navigate("/", { replace: true }); }, [isAuthenticated, navigate]);
 return (
 <div className="min-h-screen flex items-center justify-center">
 <Card className="w-full max-w-sm">
 <CardHeader className="text-center">
 <CardTitle>Acceso a Mintral</CardTitle>
 </CardHeader>
 <CardContent>
 <Button
 className="w-full"
 size="lg"
 disabled={isLoading}
 onClick={() => {
 window.location.href = "/api/oauth/start";
 }}
 >
 {isLoading ? "Validando sesión…" : "Ingresar con Kimi"}
 </Button>
 {params.get("error") === "access_denied" && <p className="mt-3 text-center text-sm text-destructive">El acceso fue cancelado.</p>}
 </CardContent>
 </Card>
 </div>
 );
}
