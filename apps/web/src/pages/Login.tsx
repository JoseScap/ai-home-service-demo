import { FormEvent, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Bot, LockKeyhole, MessageSquareText, ScanSearch, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/api-client";
import { isAuthenticated, setAccessToken, type LoginResponse } from "@/lib/auth";

type LoginLocationState = {
  from?: string;
};

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LoginLocationState | null;
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const highlights = [
    {
      title: "Atencion mas agil",
      description: "Mostramos como los agentes ayudan a responder consultas, ordenar conversaciones y dar soporte al equipo.",
      icon: MessageSquareText,
    },
    {
      title: "Informacion en contexto",
      description: "La experiencia conecta conversaciones, productos y datos clave para mostrar respuestas mas utiles.",
      icon: ScanSearch,
    },
    {
      title: "Caso de uso real",
      description: "Es una muestra concreta de como aplicamos IA para mejorar ventas, soporte y seguimiento comercial.",
      icon: Bot,
    },
  ];

  if (isAuthenticated()) {
    return <Navigate to="/user/dashboard" replace />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await apiRequest<LoginResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          user,
          password,
        }),
      });

      setAccessToken(response.accessToken);
      navigate(state?.from ?? "/user/dashboard", { replace: true });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo iniciar sesion");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#07111f] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.24),_transparent_28%),radial-gradient(circle_at_80%_20%,_rgba(249,115,22,0.14),_transparent_20%),radial-gradient(circle_at_bottom_right,_rgba(34,197,94,0.12),_transparent_22%),linear-gradient(135deg,_#07111f_0%,_#0f172a_50%,_#1f2937_100%)]" />
      <div className="absolute inset-0 opacity-[0.14] [background-image:linear-gradient(rgba(255,255,255,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.1)_1px,transparent_1px)] [background-size:56px_56px]" />
      <div className="absolute -left-20 top-16 h-72 w-72 rounded-full bg-cyan-400/12 blur-3xl" />
      <div className="absolute bottom-6 right-0 h-80 w-80 rounded-full bg-orange-400/10 blur-3xl" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl items-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_430px] xl:grid-cols-[minmax(0,1.15fr)_430px]">
          <div className="hidden flex-col justify-center lg:flex">
            <Badge className="w-fit rounded-full border border-cyan-300/20 bg-cyan-400/10 px-4 py-1 text-xs uppercase tracking-[0.28em] text-cyan-200 hover:bg-cyan-400/10">
              AI Phones Demo
            </Badge>

            <h1 className="mt-6 max-w-4xl text-3xl font-semibold leading-tight tracking-tight text-white md:text-5xl">
              Una experiencia guiada para ver como la IA puede ordenar conversaciones, soporte y ventas
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              AI Phones Demo recrea un entorno de trabajo donde los agentes colaboran con el equipo para atender
              consultas, detectar oportunidades y consultar informacion relevante en un solo lugar.
            </p>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {highlights.map(({ title, description, icon: Icon }) => (
                <div key={title} className="rounded-[1.75rem] border border-white/10 bg-white/6 p-5 backdrop-blur-sm">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
                    <Icon className="h-5 w-5 text-cyan-200" />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-white">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-300">{description}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 rounded-[2rem] border border-white/10 bg-black/20 p-6 backdrop-blur-sm">
              <p className="text-sm uppercase tracking-[0.28em] text-slate-400">Que vas a encontrar</p>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-xl font-semibold text-white">Vista general de la operacion</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    Un recorrido simple para entender el panorama y pasar de una tarea a otra sin friccion.
                  </p>
                </div>
                <div>
                  <p className="text-xl font-semibold text-white">Simulacion de conversaciones</p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    Un ejemplo practico de como la IA acompana conversaciones y sugiere proximos pasos.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <Card className="mx-auto w-full max-w-md self-center border-white/10 bg-white text-slate-900 shadow-2xl shadow-cyan-950/30">
            <CardHeader className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-3xl">Acceder a AI Phones Demo</CardTitle>
                  <CardDescription>
                    Inicia sesion para recorrer la experiencia completa.
                  </CardDescription>
                </div>
                <div className="rounded-2xl bg-slate-950 px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white">
                  Acceso privado
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="rounded-[1.25rem] border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-900">Demo de asistentes de IA</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Este espacio muestra una version funcional de la solucion, aplicada a un caso de negocio concreto.
                </p>
              </div>

              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <Label htmlFor="user">Usuario</Label>
                  <div className="relative">
                    <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="user"
                      value={user}
                      onChange={(event) => setUser(event.target.value)}
                      placeholder="Escribe tu usuario"
                      className="h-11 border-slate-300 bg-white pl-9 text-slate-950 placeholder:text-slate-400 focus-visible:ring-slate-900"
                      autoComplete="username"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Clave</Label>
                  <div className="relative">
                    <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Escribe tu clave"
                      className="h-11 border-slate-300 bg-white pl-9 text-slate-950 placeholder:text-slate-400 focus-visible:ring-slate-900"
                      autoComplete="current-password"
                    />
                  </div>
                </div>

                {error ? <p className="text-sm text-red-600">{error}</p> : null}

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-11 w-full bg-slate-950 text-white hover:bg-slate-800"
                >
                  {isSubmitting ? "Verificando acceso..." : "Entrar"}
                </Button>
              </form>

              <p className="text-xs leading-5 text-slate-500">
                Al entrar podras recorrer la demo, ver el panel principal y explorar el asistente conversacional.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
