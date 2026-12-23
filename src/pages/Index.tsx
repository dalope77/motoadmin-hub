import { useState } from "react";
import { Link } from "react-router-dom";
import { jsPDF } from "jspdf";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Database,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Globe,
  QrCode,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";

interface AccesoItem {
  label: string;
  to?: string;
  onClick?: () => void;
  icon: React.ComponentType<{ className?: string }>;
}

interface AssetFile {
  label: string;
  src: string;
  isPdf?: boolean;
}

interface LogoQrModalState {
  especialidad: "CAV" | "MXA" | "ENDURO";
  title: string;
  logos: AssetFile[];
  qrs: AssetFile[];
}

const MXA_CAT_LOGOS: AssetFile[] = [
  { label: "MX1", src: "/logos/mxa-cat/MX1.jpg" },
  { label: "MX2", src: "/logos/mxa-cat/MX2.jpg" },
  { label: "MX3", src: "/logos/mxa-cat/MX3.jpg" },
  { label: "WMX", src: "/logos/mxa-cat/WMX.jpg" },
  { label: "125cc", src: "/logos/mxa-cat/125cc.jpg" },
  { label: "85cc", src: "/logos/mxa-cat/85cc.jpg" },
  { label: "MNX", src: "/logos/mxa-cat/MNX.jpg" },
];

const MXA_QRS: AssetFile[] = [
  { label: "QR MX 1", src: "/qr/mxa/QR MX 1.jpg" },
  { label: "QR MX 2", src: "/qr/mxa/QR MX 2.jpg" },
  { label: "QR MX 3", src: "/qr/mxa/QR MX 3.jpg" },
  { label: "QR WMX", src: "/qr/mxa/QR WMX.jpg" },
  { label: "QR 125cc", src: "/qr/mxa/QR 125cc.jpeg" },
  { label: "QR 85cc", src: "/qr/mxa/QR 85cc.jpg" },
  { label: "QR MNX 50cc", src: "/qr/mxa/QR MNX 50cc.jpg" },
  { label: "QR MNX 65cc", src: "/qr/mxa/QR MNX 65cc.jpg" },
  { label: "QR Prensa MXA", src: "/qr/mxa/QR PRENSA MXA.jpeg" },
];

const CAV_QRS: AssetFile[] = [
  { label: "QR CAV - Grupos", src: "/qr/cav/QR CAV - GRUPOS.pdf", isPdf: true },
  { label: "QR GP3", src: "/qr/cav/QR GP3.pdf", isPdf: true },
  { label: "QR SBK", src: "/qr/cav/QR SBK.pdf", isPdf: true },
  { label: "QR SportBike - SBK AMA - SS600", src: "/qr/cav/QR SportBike - SBK AMA - SS600.pdf", isPdf: true },
];

function downloadImageAsPdf(src: string, title: string) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || 500;
    c.height = img.naturalHeight || 500;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
    }
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(title, 105, 22, { align: "center" });
    doc.addImage(c.toDataURL("image/png"), "PNG", 45, 35, 120, 120);
    doc.save(`${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`);
  };
  img.src = src;
}

const Index = () => {
  const [logoQrModal, setLogoQrModal] = useState<LogoQrModalState | null>(null);
  const [promotoresOpen, setPromotoresOpen] = useState(false);

  const promotores = [
    {
      nombre: "GP3 CAV",
      descripcion: "Promotor del Campeonato Argentino de Velocidad (CAV)",
      logo: "/logos/gp3-cav.jpg",
      links: [
        { label: "Página Web", url: "https://gp3sports.lat/cav.html" },
        { label: "Instagram", url: "https://www.instagram.com/gp3.sports.latam/" },
      ],
    },
    {
      nombre: "MXARG",
      descripcion: "Campeonato Argentino de Motocross",
      logo: "/logos/mxarg.png",
      links: [
        { label: "Instagram", url: "https://www.instagram.com/mxargentino_ok/?hl=es" },
        { label: "Facebook", url: "https://www.facebook.com/motocrossargentino/?locale=es_LA" },
      ],
    },
    {
      nombre: "CONAE",
      descripcion: "Comisión Nacional de Enduro",
      logo: "/logos/conae-promotor.jpg",
      links: [
        { label: "Instagram", url: "https://www.instagram.com/conae_argentino_enduro/?hl=es" },
        { label: "Facebook", url: "https://www.facebook.com/argentinodeenduro/?locale=es_LA" },
      ],
    },
  ];

  const secciones: {
    id: string;
    titulo: string;
    subtitulo: string;
    logo: string;
    accesos: AccesoItem[];
  }[] = [
    {
      id: "camod",
      titulo: "CAMoD",
      subtitulo: "Confederación Argentina de Motociclismo Deportivo",
      logo: "/logos/camod.jpg",
      accesos: [
        { label: "Reglamentos", to: "/reglamentos", icon: BookOpen },
        { label: "Calendario de Eventos", to: "/eventos-especiales", icon: Calendar },
        { label: "Normativas", to: "/reglamentos?tipo=normativas", icon: ShieldCheck },
        { label: "Licencias Nacionales", to: "/tramite-licencia?modo=nacionales", icon: FileCheck2 },
        { label: "Promotores", icon: Users, onClick: () => setPromotoresOpen(true) },
        { label: "Federaciones y Comisiones", to: "/federaciones", icon: Globe },
        { label: "INGRESO ADMINISTRATIVO CAMOD", to: "/auth", icon: ShieldCheck },
      ],
    },
    {
      id: "cav",
      titulo: "CAV",
      subtitulo: "Campeonato Argentino de Velocidad",
      logo: "/logos/cav.jpg",
      accesos: [
        { label: "Reglamentos", to: "/reglamentos?cat=CAV", icon: BookOpen },
        { label: "Calendarios", to: "/calendario?cat=CAV", icon: Calendar },
        {
          label: "Logos y QR",
          icon: QrCode,
          onClick: () =>
            setLogoQrModal({
              especialidad: "CAV",
              title: "Logos y QR Oficiales — CAV",
              logos: [
                { label: "Logo CAV", src: "/logos/cav.jpg" },
                { label: "Logo GP3 CAV", src: "/logos/gp3-cav.jpg" },
              ],
              qrs: CAV_QRS,
            }),
        },
        { label: "Resultados", to: "/campeonatos?cat=CAV&tab=resultados", icon: Trophy },
        { label: "Pilotos en Base de Datos", to: "/pilotos?cat=CAV", icon: Database },
      ],
    },
    {
      id: "mxa",
      titulo: "MXA",
      subtitulo: "Campeonato Argentino de Motocross",
      logo: "/logos/mxa.png",
      accesos: [
        { label: "Reglamentos", to: "/reglamentos?cat=MXA", icon: BookOpen },
        { label: "Calendarios", to: "/calendario?cat=MXA", icon: Calendar },
        {
          label: "Logos y QR",
          icon: QrCode,
          onClick: () =>
            setLogoQrModal({
              especialidad: "MXA",
              title: "Logos por Categoría y QR — MXA",
              logos: MXA_CAT_LOGOS,
              qrs: MXA_QRS,
            }),
        },
        { label: "Resultados", to: "/campeonatos?cat=MXA&tab=resultados", icon: Trophy },
        { label: "Pilotos en Base de Datos", to: "/pilotos?cat=MXA", icon: Database },
      ],
    },
    {
      id: "enduro",
      titulo: "ENDURO",
      subtitulo: "Campeonato Argentino de Enduro",
      logo: "/logos/enduro.png",
      accesos: [
        { label: "Reglamentos", to: "/reglamentos?cat=ENDURO", icon: BookOpen },
        { label: "Calendarios", to: "/calendario?cat=ENDURO", icon: Calendar },
        {
          label: "Logos y QR",
          icon: QrCode,
          onClick: () =>
            setLogoQrModal({
              especialidad: "ENDURO",
              title: "Logos y QR — ENDURO",
              logos: [
                { label: "Logo ENDURO", src: "/logos/enduro.png" },
                { label: "Logo CONAE", src: "/logos/conae-promotor.jpg" },
              ],
              qrs: [],
            }),
        },
        { label: "Trámite de Licencia", to: "/tramite-licencia?cat=ENDURO", icon: FileCheck2 },
        { label: "Resultados", to: "/campeonatos?cat=ENDURO&tab=resultados", icon: Trophy },
        { label: "Pilotos en Base de Datos", to: "/pilotos?cat=ENDURO", icon: Database },
      ],
    },
  ];

  return (
    <Layout>
      <div
        className="relative min-h-[85vh] py-14 overflow-hidden"
        style={{
          background:
            "linear-gradient(to bottom, #74ACDF 0%, #74ACDF 33.33%, #FFFFFF 33.33%, #FFFFFF 66.66%, #74ACDF 66.66%, #74ACDF 100%)",
        }}
      >
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25">
          <svg viewBox="0 0 200 200" className="h-56 w-56 text-[#F6B40E]" fill="currentColor">
            <circle cx="100" cy="100" r="34" />
            {Array.from({ length: 16 }).map((_, i) => (
              <polygon
                key={i}
                points="96,12 104,12 100,56"
                transform={`rotate(${i * 22.5} 100 100)`}
              />
            ))}
          </svg>
        </div>

        <div className="container relative z-10 max-w-6xl">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {secciones.map((sec) => (
              <Card
                key={sec.id}
                className="flex flex-col border-2 border-white/90 bg-sky-400/95 shadow-xl backdrop-blur-sm transition-transform hover:-translate-y-0.5"
              >
                <CardHeader className="items-center text-center pb-4 border-b border-white/40">
                  <div className="mb-3 flex h-24 w-24 items-center justify-center rounded-xl border-2 border-white bg-white p-2 shadow overflow-hidden">
                    <img src={sec.logo} alt={sec.titulo} className="h-full w-full object-contain" />
                  </div>
                  <CardTitle className="font-display text-2xl font-extrabold tracking-wide text-blue-950">
                    {sec.titulo}
                  </CardTitle>
                  <p className="text-xs font-medium text-blue-950/90">{sec.subtitulo}</p>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col gap-2.5 pt-5">
                  {sec.accesos.map((item) => {
                    const Icon = item.icon;
                    const btnClass =
                      "w-full justify-between text-left h-auto py-2.5 px-3 bg-white hover:bg-blue-50 text-blue-900 border border-blue-200 shadow-sm font-semibold";
                    if (item.to) {
                      return (
                        <Button key={item.label} asChild variant="outline" className={btnClass}>
                          <Link to={item.to}>
                            <span className="flex items-center gap-2 text-xs font-bold text-blue-900">
                              <Icon className="h-4 w-4 text-blue-700 shrink-0" />
                              <span>{item.label}</span>
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                          </Link>
                        </Button>
                      );
                    }
                    return (
                      <Button key={item.label} type="button" variant="outline" onClick={item.onClick} className={btnClass}>
                        <span className="flex items-center gap-2 text-xs font-bold text-blue-900">
                          <Icon className="h-4 w-4 text-blue-700 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                      </Button>
                    );
                  })}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Modal de Promotores (GP3 CAV, MXARG, CONAE) */}
      <Dialog open={promotoresOpen} onOpenChange={setPromotoresOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">Promotores Oficiales</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {promotores.map((p) => (
              <div
                key={p.nombre}
                className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-border bg-white p-1">
                    <img src={p.logo} alt={p.nombre} className="h-full w-full object-contain" />
                  </div>
                  <div>
                    <h4 className="font-display text-base font-bold text-foreground">{p.nombre}</h4>
                    <p className="text-xs text-muted-foreground">{p.descripcion}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {p.links.map((l) => (
                    <Button key={l.url} asChild size="sm" variant="outline" className="h-8 text-xs">
                      <a href={l.url} target="_blank" rel="noopener noreferrer">
                        {l.label === "Página Web" ? (
                          <Globe className="mr-1.5 h-3.5 w-3.5" />
                        ) : (
                          <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        {l.label}
                      </a>
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal unificado de Logos por categoría y QR reales (Imagen y PDF) */}
      <Dialog open={!!logoQrModal} onOpenChange={(open) => !open && setLogoQrModal(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {logoQrModal && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display text-xl">{logoQrModal.title}</DialogTitle>
              </DialogHeader>

              <div className="space-y-6 pt-2">
                {/* Logos */}
                <div>
                  <h3 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
                    Logos por Categoría
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                    {logoQrModal.logos.map((item) => (
                      <div
                        key={item.src}
                        className="flex flex-col items-center justify-between rounded-lg border border-border bg-white p-3 text-center"
                      >
                        <p className="mb-2 font-display text-xs font-bold text-slate-800">{item.label}</p>
                        <img
                          src={item.src}
                          alt={item.label}
                          className="my-2 h-28 w-full object-contain"
                        />
                        <div className="mt-2 flex w-full gap-1.5">
                          <Button asChild size="sm" className="flex-1 h-7 text-[11px]">
                            <a href={item.src} download>
                              <Download className="mr-1 h-3 w-3" /> Imagen
                            </a>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 h-7 text-[11px]"
                            onClick={() => downloadImageAsPdf(item.src, `${logoQrModal.especialidad} - ${item.label}`)}
                          >
                            <FileText className="mr-1 h-3 w-3" /> PDF
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* QRs */}
                {logoQrModal.qrs.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
                      Códigos QR Oficiales ({logoQrModal.especialidad})
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                      {logoQrModal.qrs.map((qr) => (
                        <div
                          key={qr.src}
                          className="flex flex-col items-center justify-between rounded-lg border border-border bg-white p-3 text-center"
                        >
                          <p className="mb-2 font-display text-xs font-bold text-slate-800">{qr.label}</p>
                          {qr.isPdf ? (
                            <div className="my-4 flex h-24 w-full flex-col items-center justify-center rounded border border-dashed border-sky-200 bg-sky-50/50 text-sky-700">
                              <FileText className="h-8 w-8 mb-1" />
                              <span className="text-[11px] font-medium">Documento PDF</span>
                            </div>
                          ) : (
                            <img src={qr.src} alt={qr.label} className="my-2 h-32 w-full object-contain" />
                          )}
                          <div className="mt-2 flex w-full gap-1.5">
                            {qr.isPdf ? (
                              <Button asChild size="sm" className="w-full h-7 text-[11px]">
                                <a href={qr.src} target="_blank" rel="noopener noreferrer" download>
                                  <Download className="mr-1 h-3 w-3" /> Ver / Descargar PDF
                                </a>
                              </Button>
                            ) : (
                              <>
                                <Button asChild size="sm" className="flex-1 h-7 text-[11px]">
                                  <a href={qr.src} download>
                                    <Download className="mr-1 h-3 w-3" /> Imagen
                                  </a>
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="flex-1 h-7 text-[11px]"
                                  onClick={() => downloadImageAsPdf(qr.src, qr.label)}
                                >
                                  <FileText className="mr-1 h-3 w-3" /> PDF
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default Index;
