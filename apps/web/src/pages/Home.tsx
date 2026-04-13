import { BotMessageSquare, Boxes, ClipboardList, MessageSquareDot, ShieldAlert, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const summaryCards = [
  {
    title: "Conversaciones activas",
    value: "Bandeja al dia",
    detail: "Segui las charlas en curso y detecta rapido donde conviene intervenir.",
    icon: MessageSquareDot,
  },
  {
    title: "Catalogo disponible",
    value: "Consulta rapida",
    detail: "Revisa productos, categorias y stock en una vista simple y clara.",
    icon: Boxes,
  },
  {
    title: "Oportunidades para seguir",
    value: "Prioridad comercial",
    detail: "Identifica las conversaciones mas avanzadas para no dejar pasar ventas.",
    icon: ShieldCheck,
  },
];

const quickAccessCards = [
  {
    title: "Conversaciones",
    description: "Mira la bandeja, filtra por estado y segui cada charla desde una vista familiar.",
    href: "/user/simulator",
    label: "Ir a conversaciones",
    icon: BotMessageSquare,
  },
  {
    title: "Productos",
    description: "Consulta el catalogo disponible y valida la informacion clave en pocos segundos.",
    href: "/user/products",
    label: "Ver productos",
    icon: Boxes,
  },
  {
    title: "Pedidos",
    description: "Revisa las ventas creadas pero todavia no confirmadas, incluyendo las nuevas del simulador.",
    href: "/user/orders",
    label: "Ver pedidos",
    icon: ClipboardList,
  },
  {
    title: "Reclamos",
    description: "Entra directo a la cola de postventa para revisar los casos que requieren atencion humana.",
    href: "/user/claims",
    label: "Ver reclamos",
    icon: ShieldAlert,
  },
];

export default function Home() {
  return (
    <AppLayout
      title="Resumen general"
      description="Una vista rapida para entrar a la demo de agentes IA, entender el panorama y moverte entre conversaciones y productos."
    >
      <div className="space-y-6">
        <div className="rounded-[2rem] border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/80">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-600 dark:text-cyan-300">
                AI Phones Demo
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                Una vista compacta para controlar el flujo de la demo
              </h2>
              <p className="max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                Revisa el estado de conversaciones, productos y pedidos sin perder contexto entre pantallas.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-700 dark:text-cyan-300">
                Conversaciones activas
              </span>
              <span className="rounded-full bg-slate-500/10 px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                Catalogo en linea
              </span>
              <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                Seguimiento listo
              </span>
            </div>
          </div>
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          {summaryCards.map(({ title, value, detail, icon: Icon }) => (
            <Card
              key={title}
              className="overflow-hidden border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0"
            >
              <CardContent className="flex items-start justify-between gap-4 p-6">
                <div className="space-y-2">
                  <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
                  <p className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{value}</p>
                  <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">{detail}</p>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-50 text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-300">
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)]">
          <Card className="border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
            <CardHeader className="pb-4">
              <CardTitle className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                Accesos principales
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
                {quickAccessCards.map(({ title, description, href, label, icon: Icon }) => (
                  <div
                    key={title}
                    className="flex h-full min-h-[230px] flex-col rounded-[1.5rem] border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-800/60 dark:from-slate-900 dark:to-slate-800"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-2">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
                        <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>
                      </div>
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-slate-500 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>

                    <div className="mt-auto pt-5">
                      <Button
                        asChild
                        className="h-11 w-full justify-between rounded-2xl bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
                      >
                        <Link to={href}>
                          <span>{label}</span>
                          <Icon className="h-4 w-4" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-slate-200 bg-white/90 shadow-sm shadow-slate-200/60 ring-1 ring-white/60 dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-none dark:ring-0">
            <CardHeader className="pb-4">
              <CardTitle className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
                Recorrido sugerido
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">1. Arranca por conversaciones</p>
                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Entra a la bandeja para ver como se ordenan los contactos y cuales piden atencion primero.
                </p>
              </div>

              <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">2. Valida la informacion del catalogo</p>
                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  Revisa productos, categorias y stock para entender con que contexto responde la demo.
                </p>
              </div>

              <div className="rounded-[1.5rem] border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/60">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">3. Mira el flujo completo</p>
                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
                  La idea es que puedas recorrer todo desde una sola interfaz, sin encontrarte con pantallas tecnicas.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
