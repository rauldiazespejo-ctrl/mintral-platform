import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Settings, User, Bell, Palette, Plug, Shield, Save, Camera
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────

interface ToggleSetting {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
}

// ── Component ──────────────────────────────────────────────

export default function Configuracion() {
  const [profile, setProfile] = useState({
    nombre: 'Jose Rodriguez',
    email: 'jose.rodriguez@mintral.cl',
    rol: 'Ingeniero de Costos',
    empresa: 'Mintral Ingenieria',
  });

  const [notifications, setNotifications] = useState<ToggleSetting[]>([
    { id: 'email-alerts', label: 'Alertas por Email', description: 'Recibe notificaciones de alertas de precios y plazos', enabled: true },
    { id: 'push-notifications', label: 'Notificaciones Push', description: 'Notificaciones en tiempo real en el navegador', enabled: true },
    { id: 'weekly-reports', label: 'Reportes Semanales', description: 'Resumen semanal de actividad enviado por email', enabled: false },
  ]);

  const [preferences, setPreferences] = useState<ToggleSetting[]>([
    { id: 'dark-mode', label: 'Modo Oscuro', description: 'Tema oscuro de la interfaz', enabled: true },
    { id: 'compact-view', label: 'Vista Compacta', description: 'Reduce el espaciado en tablas y listas', enabled: false },
    { id: 'auto-save', label: 'Autoguardado', description: 'Guarda cambios automaticamente cada 30 segundos', enabled: true },
  ]);

  const [integrations] = useState([
    { name: 'ERP SAP', status: 'Conectado', connected: true },
    { name: 'API CChC', status: 'Conectado', connected: true },
    { name: 'Google Drive', status: 'Desconectado', connected: false },
    { name: 'Microsoft Teams', status: 'Desconectado', connected: false },
  ]);

  const toggleNotification = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, enabled: !n.enabled } : n))
    );
  };

  const togglePreference = (id: string) => {
    setPreferences((prev) =>
      prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  };

  const ToggleSwitch = ({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) => (
    <button
      onClick={onToggle}
      className={`w-9 h-5 rounded-full transition-colors shrink-0 relative ${
        enabled ? 'bg-emerald-500' : 'bg-[#333]'
      }`}
    >
      <span
        className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
          enabled ? 'left-4.5' : 'left-0.5'
        }`}
      />
    </button>
  );

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-[#ededed]">Configuracion</h1>
          <p className="text-xs text-[#666666] mt-0.5">
            Administra tu perfil, notificaciones, preferencias e integraciones
          </p>
        </div>
        <Button
          size="sm"
          className="text-xs bg-[#d4a373] hover:bg-[#c49365] text-white"
        >
          <Save className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
          Guardar Cambios
        </Button>
      </div>

      {/* Settings Sections */}
      <div className="flex-1 overflow-y-auto space-y-4">

        {/* Perfil de Usuario */}
        <Card className="border-[#1f1f1f] bg-[#111111]">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-[#d4a373]/15 flex items-center justify-center">
                <User className="w-4 h-4 text-[#d4a373]" strokeWidth={1.5} />
              </div>
              <h2 className="text-sm font-semibold text-[#ededed]">Perfil de Usuario</h2>
            </div>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 rounded-full bg-[#0a0a0a] border border-[#1f1f1f] flex items-center justify-center">
                <span className="text-xl font-semibold text-[#d4a373]">JR</span>
              </div>
              <Button variant="outline" size="sm" className="text-xs border-[#1f1f1f] bg-[#0a0a0a] text-[#a1a1a1] hover:text-[#ededed] hover:bg-[#171717]">
                <Camera className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.5} />
                Cambiar Foto
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-[#666666] uppercase tracking-wider mb-1 block">Nombre</label>
                <Input
                  value={profile.nombre}
                  onChange={(e) => setProfile({ ...profile, nombre: e.target.value })}
                  className="bg-[#0a0a0a] border-[#1f1f1f] text-xs text-[#ededed] focus:border-[#d4a373]"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#666666] uppercase tracking-wider mb-1 block">Email</label>
                <Input
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className="bg-[#0a0a0a] border-[#1f1f1f] text-xs text-[#ededed] focus:border-[#d4a373]"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#666666] uppercase tracking-wider mb-1 block">Rol</label>
                <Input
                  value={profile.rol}
                  onChange={(e) => setProfile({ ...profile, rol: e.target.value })}
                  className="bg-[#0a0a0a] border-[#1f1f1f] text-xs text-[#ededed] focus:border-[#d4a373]"
                />
              </div>
              <div>
                <label className="text-[10px] text-[#666666] uppercase tracking-wider mb-1 block">Empresa</label>
                <Input
                  value={profile.empresa}
                  onChange={(e) => setProfile({ ...profile, empresa: e.target.value })}
                  className="bg-[#0a0a0a] border-[#1f1f1f] text-xs text-[#ededed] focus:border-[#d4a373]"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notificaciones */}
        <Card className="border-[#1f1f1f] bg-[#111111]">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
                <Bell className="w-4 h-4 text-blue-400" strokeWidth={1.5} />
              </div>
              <h2 className="text-sm font-semibold text-[#ededed]">Notificaciones</h2>
            </div>
            <div className="space-y-3">
              {notifications.map((n) => (
                <div key={n.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[#ededed]">{n.label}</p>
                    <p className="text-[10px] text-[#666666] mt-0.5">{n.description}</p>
                  </div>
                  <ToggleSwitch enabled={n.enabled} onToggle={() => toggleNotification(n.id)} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Preferencias */}
        <Card className="border-[#1f1f1f] bg-[#111111]">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center">
                <Palette className="w-4 h-4 text-emerald-400" strokeWidth={1.5} />
              </div>
              <h2 className="text-sm font-semibold text-[#ededed]">Preferencias</h2>
            </div>
            <div className="space-y-3">
              {preferences.map((p) => (
                <div key={p.id} className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[#ededed]">{p.label}</p>
                    <p className="text-[10px] text-[#666666] mt-0.5">{p.description}</p>
                  </div>
                  <ToggleSwitch enabled={p.enabled} onToggle={() => togglePreference(p.id)} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Integraciones */}
        <Card className="border-[#1f1f1f] bg-[#111111]">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-purple-500/15 flex items-center justify-center">
                <Plug className="w-4 h-4 text-purple-400" strokeWidth={1.5} />
              </div>
              <h2 className="text-sm font-semibold text-[#ededed]">Integraciones</h2>
            </div>
            <div className="space-y-2">
              {integrations.map((int) => (
                <div key={int.name} className="flex items-center justify-between py-2 px-3 bg-[#0a0a0a] rounded-lg border border-[#1f1f1f]">
                  <span className="text-xs text-[#ededed]">{int.name}</span>
                  <Badge
                    variant="outline"
                    className={`text-[9px] ${
                      int.connected
                        ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                        : 'text-[#666666] border-[#444] bg-[#333]/50'
                    }`}
                  >
                    {int.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Seguridad */}
        <Card className="border-[#1f1f1f] bg-[#111111]">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-yellow-500/15 flex items-center justify-center">
                <Shield className="w-4 h-4 text-yellow-400" strokeWidth={1.5} />
              </div>
              <h2 className="text-sm font-semibold text-[#ededed]">Seguridad</h2>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-[#666666] uppercase tracking-wider mb-1 block">Contrasena Actual</label>
                <Input type="password" placeholder="********" className="bg-[#0a0a0a] border-[#1f1f1f] text-xs text-[#ededed] focus:border-[#d4a373]" />
              </div>
              <Separator className="bg-[#1f1f1f]" />
              <div>
                <label className="text-[10px] text-[#666666] uppercase tracking-wider mb-1 block">Nueva Contrasena</label>
                <Input type="password" placeholder="Minimo 8 caracteres" className="bg-[#0a0a0a] border-[#1f1f1f] text-xs text-[#ededed] focus:border-[#d4a373]" />
              </div>
              <Button
                variant="outline"
                size="sm"
                className="text-xs border-[#1f1f1f] bg-[#0a0a0a] text-[#a1a1a1] hover:text-[#ededed] hover:bg-[#171717]"
              >
                Cambiar Contrasena
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
