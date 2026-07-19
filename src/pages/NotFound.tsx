import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "react-router";

export default function NotFound() {
 return (
 <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090d0f] p-5">
 <div className="pointer-events-none absolute inset-x-[-20%] top-1/3 h-20 -rotate-12 bg-gradient-to-r from-transparent via-[#c8753d]/10 to-transparent" />
 <Card className="metal-panel w-full max-w-md text-center">
 <CardHeader className="items-center space-y-4 pt-9">
 <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#c8753d]/35 bg-[#c8753d]/10 text-[#df9664]">
 <Compass className="h-5 w-5" />
 </div>
 <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#748188]">Coordenada no registrada</p>
 <CardTitle className="font-display text-7xl font-bold leading-none tracking-tight text-[#f3f6f7]">404</CardTitle>
 </CardHeader>
 <CardContent className="space-y-6 pb-9">
 <p className="text-sm leading-6 text-muted-foreground">La ruta solicitada no existe o fue retirada del sistema de control.</p>
 <Button asChild className="w-full">
 <Link to="/"><ArrowLeft className="h-4 w-4" /> Volver al panel</Link>
 </Button>
 </CardContent>
 </Card>
 </div>
 );
}
