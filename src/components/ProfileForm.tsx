import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DomicilioFields from "@/components/DomicilioFields";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { Loader2, AlertTriangle, CheckCircle, Download, Sparkles, ShieldCheck } from "lucide-react";
import { generatePDF } from "@/lib/pdf-generator";
import DocumentUpload from "@/components/DocumentUpload";
import { verifyPilotIdentityWithAI } from "@/lib/ai-identity-verification";

const DOC_TYPES = ["DNI", "Pasaporte", "Cédula", "Otro"];

const PROVINCIAS_AR = [
  "Buenos Aires", "CABA", "Catamarca", "Chaco", "Chubut", "Córdoba",
  "Corrientes", "Entre Ríos", "Formosa", "Jujuy", "La Pampa", "La Rioja",
  "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan",
  "San Luis", "Santa Cruz", "Santa Fe", "Santiago del Estero",
  "Tierra del Fuego", "Tucumán",
];

interface Category {
  id: string;
  name: string;
}

function calcularEdad(fechaNacimiento: string): number {
  const hoy = new Date();
  const nacimiento = new Date(fechaNacimiento);
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const m = hoy.getMonth() - nacimiento.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) edad--;
  return edad;
}

interface ProfileFormProps {
  isDeclaracionJurada?: boolean;
  onComplete?: () => void;
}

export default function ProfileForm({ isDeclaracionJurada = false, onComplete }: ProfileFormProps) {
  const { user, profile, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);

  // Form state
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [docTipo, setDocTipo] = useState("DNI");
  const [dni, setDni] = useState("");
  const [fechaNacimiento, setFechaNacimiento] = useState("");
  const [direccion, setDireccion] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [provincia, setProvincia] = useState("");
  const [pais, setPais] = useState("Argentina");
  const [categoriaId, setCategoriaId] = useState("");
  const [numeroMoto, setNumeroMoto] = useState("");
  const [marca, setMarca] = useState("");
  const [equipo, setEquipo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [email, setEmail] = useState("");
  const [dniAnverso, setDniAnverso] = useState<string | null>(null);
  const [dniReverso, setDniReverso] = useState<string | null>(null);
  const [dniValidationStatus, setDniValidationStatus] = useState<string>("pendiente");
  const [dniValidationNotes, setDniValidationNotes] = useState<string>("");
  const [verificandoIA, setVerificandoIA] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (profile) {
      setNombre(profile.nombre || "");
      setApellido(profile.apellido || "");
      setDni(profile.dni || "");
      setDireccion(profile.direccion || "");
      setCiudad(profile.ciudad || "");
      setProvincia(profile.provincia || "");
      setTelefono(profile.telefono || "");
      setEmail(profile.email || "");
      setMarca(profile.marca || "");
      // Extended fields from DB
      loadExtendedProfile();
    }
  }, [profile]);

  const loadExtendedProfile = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from("profiles")
      .select("doc_tipo, fecha_nacimiento, pais, categoria_id, numero_moto, equipo, dni_anverso_url, dni_reverso_url, dni_validation_status, dni_validation_notes")
      .eq("id", profile.id)
      .single();
    if (data) {
      setDocTipo(data.doc_tipo || "DNI");
      setFechaNacimiento(data.fecha_nacimiento || "");
      setPais(data.pais || "Argentina");
      setCategoriaId(data.categoria_id || "");
      setNumeroMoto(data.numero_moto || "");
      setEquipo(data.equipo || "");
      setDniAnverso(data.dni_anverso_url || null);
      setDniReverso(data.dni_reverso_url || null);
      setDniValidationStatus(data.dni_validation_status || "pendiente");
      setDniValidationNotes(data.dni_validation_notes || "");
    }
  };

  const handleConstatarIA = async () => {
    if (!dniAnverso || !dniReverso) {
      toast.error("Debes subir ambas fotos del DNI (frente y dorso) para constatar con IA");
      return;
    }
    setVerificandoIA(true);
    try {
      const res = await verifyPilotIdentityWithAI(
        {
          nombre: nombre.trim(),
          apellido: apellido.trim(),
          dni: dni.trim(),
          fechaNacimiento,
          domicilio: direccion.trim(),
          localidad: ciudad.trim(),
          provincia: provincia.trim(),
          pais: pais.trim(),
          celular: telefono.trim(),
          email: email.trim(),
        },
        dniAnverso,
        dniReverso
      );

      const status = "constatado_ia";
      const notes = `Constatado IA: Código ${res.codigoVerificacion} (Score ${res.score}%)`;

      await supabase
        .from("profiles")
        .update({
          dni_validation_status: status,
          dni_validation_notes: notes,
        })
        .eq("id", profile!.id);

      setDniValidationStatus(status);
      setDniValidationNotes(notes);
      toast.success("¡Constatación con IA completada exitosamente!");
    } catch (err: any) {
      toast.error("Error al constatar: " + (err.message || "Reintente"));
    } finally {
      setVerificandoIA(false);
    }
  };

  const fetchCategories = async () => {
    const { data } = await supabase.from("categories").select("*").eq("active", true).order("name");
    if (data) setCategories(data);
  };

  const edad = fechaNacimiento ? calcularEdad(fechaNacimiento) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;

    // Validations
    if (!nombre.trim() || !apellido.trim()) {
      toast.error("Nombre y apellido son obligatorios");
      return;
    }
    if (!dni.trim()) {
      toast.error("El número de documento es obligatorio");
      return;
    }
    if (!fechaNacimiento) {
      toast.error("La fecha de nacimiento es obligatoria");
      return;
    }
    if (!direccion.trim() || !ciudad.trim() || !provincia.trim()) {
      toast.error("Domicilio, localidad y provincia son obligatorios");
      return;
    }

    setLoading(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        doc_tipo: docTipo,
        dni: dni.trim(),
        fecha_nacimiento: fechaNacimiento,
        direccion: direccion.trim(),
        ciudad: ciudad.trim(),
        provincia: provincia.trim(),
        pais: pais.trim(),
        categoria_id: categoriaId || null,
        numero_moto: numeroMoto.trim(),
        marca: marca.trim(),
        equipo: equipo.trim(),
        telefono: telefono.trim(),
        email: email.trim(),
        dni_anverso_url: dniAnverso,
        dni_reverso_url: dniReverso,
        profile_confirmed_at: new Date().toISOString(),
      })
      .eq("id", profile.id);

    setLoading(false);
    if (error) {
      toast.error("Error al guardar: " + error.message);
    } else {
      if (isDeclaracionJurada) {
        try {
          generatePDF({
            title: "Declaración Jurada de Datos",
            user: {
              nombre: nombre.trim(),
              apellido: apellido.trim(),
              dni: dni.trim(),
              email: email.trim() || undefined,
              telefono: telefono.trim() || undefined
            },
            data: {
              domicilio: {
                direccion: direccion.trim(),
                localidad: ciudad.trim(),
                provincia: provincia.trim(),
                pais: pais.trim()
              },
              deportivo: {
                categoria: categories.find(c => c.id === categoriaId)?.name || "No especificada",
                numero: numeroMoto.trim() || "No especificado",
                marca: marca.trim() || "No especificada",
                equipo: equipo.trim() || "No especificado"
              },
              fecha_confirmacion: new Date().toLocaleString("es-AR")
            }
          });
          toast.info("Descargando copia de Declaración Jurada...");
        } catch (pdfError) {
          console.error("Error generating PDF:", pdfError);
        }
      }

      await refreshProfile();
      toast.success(
        isDeclaracionJurada
          ? "Declaración jurada confirmada y comprobante generado"
          : "Perfil actualizado correctamente"
      );
      onComplete?.();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {isDeclaracionJurada && (
        <div className="flex items-start gap-3 rounded-lg border border-accent/30 bg-accent/5 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
          <div>
            <p className="font-display text-sm font-semibold text-foreground">
              Declaración Jurada — Actualización de Datos
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Revisá y confirmá tus datos. Esta actualización tiene carácter de declaración jurada 
              y es obligatoria cada 3 meses para poder realizar trámites.
            </p>
          </div>
        </div>
      )}

      {/* Datos personales */}
      <div>
        <h3 className="mb-3 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Datos Personales
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="nombre">Nombre *</Label>
            <Input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="apellido">Apellido *</Label>
            <Input id="apellido" value={apellido} onChange={(e) => setApellido(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="docTipo">Tipo de Documento *</Label>
            <Select value={docTipo} onValueChange={setDocTipo}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {DOC_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="dni">Número de Documento *</Label>
            <Input id="dni" value={dni} onChange={(e) => setDni(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="fechaNacimiento">Fecha de Nacimiento *</Label>
            <Input
              id="fechaNacimiento"
              type="date"
              value={fechaNacimiento}
              onChange={(e) => setFechaNacimiento(e.target.value)}
              required
            />
            {edad !== null && (
              <p className="mt-1 text-xs text-muted-foreground">Edad: {edad} años</p>
            )}
          </div>
          <div>
            <Label htmlFor="telefono">Teléfono</Label>
            <Input id="telefono" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Domicilio */}
      <div>
        <h3 className="mb-3 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Domicilio
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <DomicilioFields
              idPrefix="profile-domicilio"
              value={direccion}
              onChange={setDireccion}
              required
            />
          </div>
          <div>
            <Label htmlFor="ciudad">Localidad *</Label>
            <Input id="ciudad" value={ciudad} onChange={(e) => setCiudad(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="provincia">Provincia *</Label>
            <Select value={provincia} onValueChange={setProvincia}>
              <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
              <SelectContent>
                {PROVINCIAS_AR.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="pais">País *</Label>
            <Input id="pais" value={pais} onChange={(e) => setPais(e.target.value)} required />
          </div>
        </div>
      </div>

      {/* Datos deportivos */}
      <div>
        <h3 className="mb-3 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Datos Deportivos
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="categoria">Categoría</Label>
            <Select value={categoriaId} onValueChange={setCategoriaId}>
              <SelectTrigger><SelectValue placeholder="Seleccionar categoría" /></SelectTrigger>
              <SelectContent>
                {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {edad !== null && edad < 18 && (
              <p className="mt-1 text-xs text-accent">
                Algunas categorías pueden no estar habilitadas según tu edad.
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="numeroMoto">Número de Moto</Label>
            <Input id="numeroMoto" value={numeroMoto} onChange={(e) => setNumeroMoto(e.target.value)} placeholder="Opcional" />
            <p className="mt-1 text-xs text-muted-foreground">Opcional si aún no hiciste la solicitud</p>
          </div>
          <div>
            <Label htmlFor="marca">Marca de Moto</Label>
            <Input id="marca" value={marca} onChange={(e) => setMarca(e.target.value)} placeholder="Ej: Honda CRF 250" />
            <p className="mt-1 text-xs text-muted-foreground">Opcional al inscribirte, obligatorio para la carrera</p>
          </div>
          <div>
            <Label htmlFor="equipo">Equipo</Label>
            <Input id="equipo" value={equipo} onChange={(e) => setEquipo(e.target.value)} placeholder="Opcional" />
            <p className="mt-1 text-xs text-muted-foreground">Opcional al inscribirte, obligatorio para la carrera</p>
          </div>
        </div>
      </div>

      {/* Documento de identidad */}
      {user && (
        <div>
          <h3 className="mb-3 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Documento de Identidad
          </h3>
          <p className="mb-3 text-xs text-muted-foreground">
            Subí ambas caras de tu DNI. Se guardan en tu perfil y se usan para validar tu identidad en cada trámite.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <DocumentUpload
              bucket="documentos"
              userId={user.id}
              value={dniAnverso}
              fileNamePrefix="dni-anverso"
              label="DNI — Anverso (frente)"
              onUploaded={setDniAnverso}
              onRemoved={() => setDniAnverso(null)}
            />
            <DocumentUpload
              bucket="documentos"
              userId={user.id}
              value={dniReverso}
              fileNamePrefix="dni-reverso"
              label="DNI — Reverso (dorso)"
              onUploaded={setDniReverso}
              onRemoved={() => setDniReverso(null)}
            />
          </div>

          {/* Estado de Constatación con IA */}
          <div className="mt-4 rounded-lg border border-border bg-card p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block">
                    Estado de Constatación de Persona (IA)
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    {dniValidationStatus === "constatado_ia" ? (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="h-4 w-4" /> Validado por Inteligencia Artificial
                      </span>
                    ) : (
                      <span className="text-amber-400">Pendiente de constatación</span>
                    )}
                  </span>
                  {dniValidationNotes && (
                    <p className="text-xs text-muted-foreground mt-0.5">{dniValidationNotes}</p>
                  )}
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleConstatarIA}
                disabled={verificandoIA || !dniAnverso || !dniReverso}
                className="font-display text-xs tracking-wider border-primary/40 hover:bg-primary/10"
              >
                {verificandoIA ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> Constatando...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-1.5 h-3.5 w-3.5 text-amber-400" />
                    {dniValidationStatus === "constatado_ia" ? "Re-constatar con IA" : "Constatar con IA"}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      <Button type="submit" className="w-full font-display" disabled={loading}>
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isDeclaracionJurada ? (
          <>
            <CheckCircle className="mr-2 h-4 w-4" />
            Confirmar Declaración Jurada
          </>
        ) : (
          "Guardar Perfil"
        )}
      </Button>
    </form>
  );
}
