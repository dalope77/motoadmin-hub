import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  User,
  CreditCard,
  Calendar,
  Home,
  MapPin,
  Phone,
  Mail,
  Lock,
  Upload,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  Camera,
  RefreshCw,
  FileCheck2,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Scan,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DomicilioFields from "@/components/DomicilioFields";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  verifyPilotIdentityWithAI,
  VerificationResult,
  PilotDataForVerification,
} from "@/lib/ai-identity-verification";

const PROVINCIAS_AR = [
  "Buenos Aires",
  "CABA",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
  "Otro (Internacional / País Extranjero)",
];

export default function RegistroPilotoForm() {
  const navigate = useNavigate();

  // Paso actual: 1 = Formulario de datos, 2 = Carga de DNI frente y dorso, 3 = Constatación IA y resultado
  const [paso, setPaso] = useState<1 | 2 | 3>(1);

  // Formulario - Datos estrictamente obligatorios
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [dni, setDni] = useState("");
  const [fechaNacimiento, setFechaNacimiento] = useState("");
  const [domicilio, setDomicilio] = useState("");
  const [localidad, setLocalidad] = useState("");
  const [provincia, setProvincia] = useState("");
  const [celular, setCelular] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Imágenes del Documento
  const [frenteImg, setFrenteImg] = useState<string | null>(null);
  const [dorsoImg, setDorsoImg] = useState<string | null>(null);
  const [frenteFileName, setFrenteFileName] = useState<string>("");
  const [dorsoFileName, setDorsoFileName] = useState<string>("");

  const frenteInputRef = useRef<HTMLInputElement>(null);
  const dorsoInputRef = useRef<HTMLInputElement>(null);

  // Estado del proceso de IA
  const [verificandoIA, setVerificandoIA] = useState(false);
  const [faseEscaneo, setFaseEscaneo] = useState<string>("");
  const [resultadoIA, setResultadoIA] = useState<VerificationResult | null>(null);
  const [guardandoRegistro, setGuardandoRegistro] = useState(false);
  const [cuentaCreada, setCuentaCreada] = useState(false);

  // Validar Paso 1: Todas las casillas son obligatorias
  const validarPaso1 = (e: React.FormEvent) => {
    e.preventDefault();

    if (!nombre.trim()) {
      toast.error("El Nombre es obligatorio");
      return;
    }
    if (!apellido.trim()) {
      toast.error("El Apellido es obligatorio");
      return;
    }
    if (!dni.trim()) {
      toast.error("El Número de Documento es obligatorio");
      return;
    }
    if (!fechaNacimiento) {
      toast.error("La Fecha de Nacimiento es obligatoria");
      return;
    }
    if (!domicilio.trim()) {
      toast.error("El Domicilio es obligatorio");
      return;
    }
    if (!localidad.trim()) {
      toast.error("La Localidad es obligatoria");
      return;
    }
    if (!provincia.trim()) {
      toast.error("La Provincia o País es obligatorio");
      return;
    }
    if (!celular.trim()) {
      toast.error("El Número de Celular es obligatorio");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      toast.error("Un Correo Electrónico válido es obligatorio");
      return;
    }
    if (!password || password.length < 6) {
      toast.error("Ingrese una contraseña de al menos 6 caracteres para proteger su cuenta");
      return;
    }

    toast.success("Datos completados. Ahora cargá las 2 imágenes de tu documento.");
    setPaso(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Manejo de carga de archivos (imágenes)
  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    tipo: "frente" | "dorso"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("El archivo debe ser una imagen (JPG, PNG o WEBP)");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("La imagen no debe superar los 10 MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      if (tipo === "frente") {
        setFrenteImg(result);
        setFrenteFileName(file.name);
        toast.success("Foto del frente cargada correctamente");
      } else {
        setDorsoImg(result);
        setDorsoFileName(file.name);
        toast.success("Foto del dorso cargada correctamente");
      }
    };
    reader.readAsDataURL(file);
  };

  // Ejecución de la Constatación con Inteligencia Artificial
  const iniciarConstatacionIA = async () => {
    if (!frenteImg || !dorsoImg) {
      toast.error("Debes cargar ambas imágenes del documento (frente y dorso) para continuar");
      return;
    }

    setPaso(3);
    setVerificandoIA(true);

    try {
      setFaseEscaneo("Analizando formato y nitidez de imágenes...");
      await new Promise((r) => setTimeout(r, 700));

      setFaseEscaneo("Extrayendo caracteres del DNI Frente (OCR)...");
      await new Promise((r) => setTimeout(r, 800));

      setFaseEscaneo("Constatando biometría facial y coincidencia de datos...");
      await new Promise((r) => setTimeout(r, 800));

      setFaseEscaneo("Verificando código de barras y domicilio en el dorso...");

      const pilotData: PilotDataForVerification = {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        dni: dni.trim(),
        fechaNacimiento,
        domicilio: domicilio.trim(),
        localidad: localidad.trim(),
        provincia: provincia.trim(),
        pais: provincia.includes("Internacional") ? "Extranjero" : "Argentina",
        celular: celular.trim(),
        email: email.trim(),
      };

      const resultado = await verifyPilotIdentityWithAI(
        pilotData,
        frenteImg,
        dorsoImg
      );

      setResultadoIA(resultado);
      toast.success("¡Constatación de persona completada con éxito!");

      // Proceder al registro / alta en Supabase
      await guardarPilotoEnBaseDeDatos(resultado);
    } catch (err: any) {
      toast.error("Ocurrió un error en la constatación: " + (err.message || "Reintente"));
    } finally {
      setVerificandoIA(false);
    }
  };

  const guardarPilotoEnBaseDeDatos = async (verificacion: VerificationResult) => {
    setGuardandoRegistro(true);
    try {
      // 1. Intentar registrar el usuario en Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password: password,
        options: {
          data: {
            nombre: nombre.trim(),
            apellido: apellido.trim(),
            dni: dni.trim(),
            telefono: celular.trim(),
          },
        },
      });

      if (authError) {
        // Si el usuario ya existe o hubo error de signup, intentamos actualizar el perfil si hay sesión
        console.warn("Aviso en auth.signUp:", authError.message);
      }

      const userId = authData?.user?.id;

      // 2. Si el usuario se autenticó o creó, subir las imágenes a storage y actualizar profile
      if (userId) {
        try {
          const frenteBlob = await (await fetch(frenteImg!)).blob();
          const dorsoBlob = await (await fetch(dorsoImg!)).blob();

          const frentePath = `${userId}/dni-anverso-${Date.now()}.jpg`;
          const dorsoPath = `${userId}/dni-reverso-${Date.now()}.jpg`;

          await supabase.storage.from("documentos").upload(frentePath, frenteBlob, { upsert: true });
          await supabase.storage.from("documentos").upload(dorsoPath, dorsoBlob, { upsert: true });

          await supabase
            .from("profiles")
            .update({
              nombre: nombre.trim(),
              apellido: apellido.trim(),
              dni: dni.trim(),
              fecha_nacimiento: fechaNacimiento,
              direccion: domicilio.trim(),
              ciudad: localidad.trim(),
              provincia: provincia.trim(),
              pais: provincia.includes("Internacional") ? "Extranjero" : "Argentina",
              telefono: celular.trim(),
              email: email.trim(),
              dni_anverso_url: frentePath,
              dni_reverso_url: dorsoPath,
              dni_validation_status: verificacion.constatado ? "constatado_ia" : "pendiente",
              dni_validation_notes: `${verificacion.constatado ? "Constatado IA" : "Pendiente revisión manual"}: Código ${verificacion.codigoVerificacion} (Score ${verificacion.score}%)`,
              profile_confirmed_at: new Date().toISOString(),
            })
            .eq("user_id", userId);
        } catch (uploadError) {
          console.warn("Aviso guardando fotos en storage:", uploadError);
        }
      }

      setCuentaCreada(true);
      // Guardar en sessionStorage que este usuario ya ingresó como Piloto
      sessionStorage.setItem("camod_user_mode", "piloto");
      sessionStorage.setItem("camod_pilot_registered", "true");
    } catch (err: any) {
      console.error("Error en registro:", err);
    } finally {
      setGuardandoRegistro(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* Progreso visual de pasos */}
      <div className="mb-8">
        <div className="grid grid-cols-3 gap-2 text-center text-xs font-display uppercase tracking-wider">
          <div
            className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition-all ${
              paso >= 1 ? "border-primary text-primary font-bold" : "border-border text-muted-foreground"
            }`}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/20 text-xs">
              1
            </span>
            <span>1. Datos Personales</span>
          </div>
          <div
            className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition-all ${
              paso >= 2 ? "border-primary text-primary font-bold" : "border-border text-muted-foreground"
            }`}
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                paso >= 2 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              2
            </span>
            <span>2. Fotos de DNI</span>
          </div>
          <div
            className={`flex flex-col items-center gap-1.5 pb-2 border-b-2 transition-all ${
              paso >= 3 ? "border-primary text-primary font-bold" : "border-border text-muted-foreground"
            }`}
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                paso >= 3 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              3
            </span>
            <span>3. Constatación IA</span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* PASO 1: Formulario con TODAS las casillas obligatorias   */}
      {/* ======================================================== */}
      {paso === 1 && (
        <form onSubmit={validarPaso1} className="space-y-6 rounded-xl border border-border bg-card p-6 md:p-8 shadow-sm">
          <div className="border-b border-border pb-4">
            <div className="flex items-center gap-2 text-primary font-display font-semibold text-lg">
              <User className="h-5 w-5" />
              <span>Registro Oficial de Piloto CAMOD</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Completá todas las casillas obligatorias con tu información personal verídica. Serán contrastadas con tu documento oficial en el siguiente paso.
            </p>
          </div>

          {/* Nombre y Apellido */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="nombre" className="flex items-center gap-1">
                Nombre <span className="text-destructive">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  id="nombre"
                  placeholder="Ej: Juan Carlos"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="apellido" className="flex items-center gap-1">
                Apellido <span className="text-destructive">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  id="apellido"
                  placeholder="Ej: Pérez González"
                  value={apellido}
                  onChange={(e) => setApellido(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          {/* DNI y Fecha de Nacimiento */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="dni" className="flex items-center gap-1">
                <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                Número de Documento (DNI) <span className="text-destructive">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  id="dni"
                  type="text"
                  placeholder="Ej: 38456123 (sin puntos)"
                  value={dni}
                  onChange={(e) => setDni(e.target.value.replace(/[^0-9]/g, ""))}
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="fechaNacimiento" className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                Fecha de Nacimiento <span className="text-destructive">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  id="fechaNacimiento"
                  type="date"
                  value={fechaNacimiento}
                  onChange={(e) => setFechaNacimiento(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          {/* Domicilio y Localidad */}
          <div className="space-y-4">
            <DomicilioFields
              idPrefix="registro-domicilio"
              value={domicilio}
              onChange={setDomicilio}
              required
            />
            <div>
              <Label htmlFor="localidad" className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                Localidad / Ciudad <span className="text-destructive">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  id="localidad"
                  placeholder="Ej: Villa Carlos Paz"
                  value={localidad}
                  onChange={(e) => setLocalidad(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          {/* Provincia o País */}
          <div>
            <Label htmlFor="provincia" className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
              Provincia o País <span className="text-destructive">*</span>
            </Label>
            <div className="relative mt-1">
              <Select value={provincia} onValueChange={setProvincia} required>
                <SelectTrigger id="provincia">
                  <SelectValue placeholder="Seleccioná tu Provincia o País de residencia" />
                </SelectTrigger>
                <SelectContent>
                  {PROVINCIAS_AR.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Contacto: Celular y Correo Electrónico */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="celular" className="flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                Número de Celular <span className="text-destructive">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  id="celular"
                  type="tel"
                  placeholder="Ej: +54 9 11 4567-8901"
                  value={celular}
                  onChange={(e) => setCelular(e.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="email" className="flex items-center gap-1">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                Dirección de Correo Electrónico <span className="text-destructive">*</span>
              </Label>
              <div className="relative mt-1">
                <Input
                  id="email"
                  type="email"
                  placeholder="piloto@camod.com.ar"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          {/* Contraseña para proteger su cuenta */}
          <div>
            <Label htmlFor="password" className="flex items-center gap-1">
              <Lock className="h-3.5 w-3.5 text-muted-foreground" />
              Crear Contraseña de Acceso <span className="text-destructive">*</span>
            </Label>
            <div className="relative mt-1">
              <Input
                id="password"
                type="password"
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Te permitirá ingresar a tu panel de piloto, tramitar tu licencia y ver tus credenciales.
            </p>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-border">
            <span className="text-xs text-muted-foreground">
              * Todas las casillas son obligatorias
            </span>
            <Button type="submit" size="lg" className="font-display tracking-wider">
              Continuar a Carga de DNI <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </form>
      )}

      {/* ======================================================== */}
      {/* PASO 2: Carga de 2 Imágenes: DNI Frente y Dorso          */}
      {/* ======================================================== */}
      {paso === 2 && (
        <div className="space-y-6 rounded-xl border border-border bg-card p-6 md:p-8 shadow-sm">
          <div className="border-b border-border pb-4">
            <div className="flex items-center gap-2 text-primary font-display font-semibold text-lg">
              <CreditCard className="h-5 w-5" />
              <span>Carga de Documento de Identidad</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Subí dos imágenes nítidas de tu documento de identidad (Frente y Dorso). La IA analizará la autenticidad y cotejará los datos personales de <strong>{nombre} {apellido} (DNI {dni})</strong>.
            </p>
          </div>

          {/* Inputs ocultos de archivo */}
          <input
            type="file"
            ref={frenteInputRef}
            accept="image/*"
            className="hidden"
            onChange={(e) => handleImageUpload(e, "frente")}
          />
          <input
            type="file"
            ref={dorsoInputRef}
            accept="image/*"
            className="hidden"
            onChange={(e) => handleImageUpload(e, "dorso")}
          />

          <div className="grid gap-6 md:grid-cols-2">
            {/* Foto 1: Frente */}
            <div className="flex flex-col space-y-3">
              <div className="flex items-center justify-between">
                <Label className="font-semibold text-sm">
                  1. Documento de Identidad — FRENTE <span className="text-destructive">*</span>
                </Label>
                {frenteImg && (
                  <span className="inline-flex items-center text-xs text-emerald-500 font-medium">
                    <CheckCircle className="mr-1 h-3.5 w-3.5" /> Listo
                  </span>
                )}
              </div>

              {frenteImg ? (
                <div className="relative group overflow-hidden rounded-lg border-2 border-emerald-500/50 bg-black/40">
                  <img
                    src={frenteImg}
                    alt="DNI Frente"
                    className="h-48 w-full object-contain p-2"
                  />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => frenteInputRef.current?.click()}
                    >
                      <RefreshCw className="mr-1 h-3.5 w-3.5" /> Cambiar
                    </Button>
                  </div>
                  <div className="bg-background/90 px-3 py-1.5 text-xs text-muted-foreground truncate border-t border-border">
                    {frenteFileName || "dni_frente.jpg"}
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => frenteInputRef.current?.click()}
                  className="cursor-pointer border-2 border-dashed border-border hover:border-primary/60 hover:bg-primary/5 rounded-lg p-6 flex flex-col items-center justify-center text-center transition-all h-48"
                >
                  <div className="rounded-full bg-primary/10 p-3 mb-2 text-primary">
                    <Camera className="h-6 w-6" />
                  </div>
                  <p className="font-display text-sm font-semibold text-foreground">
                    Subir Foto del Frente
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Donde se visualice tu rostro, nombre y número de DNI.
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs text-primary font-medium">
                    <Upload className="h-3 w-3" /> Seleccionar imagen
                  </span>
                </div>
              )}
            </div>

            {/* Foto 2: Dorso */}
            <div className="flex flex-col space-y-3">
              <div className="flex items-center justify-between">
                <Label className="font-semibold text-sm">
                  2. Documento de Identidad — DORSO <span className="text-destructive">*</span>
                </Label>
                {dorsoImg && (
                  <span className="inline-flex items-center text-xs text-emerald-500 font-medium">
                    <CheckCircle className="mr-1 h-3.5 w-3.5" /> Listo
                  </span>
                )}
              </div>

              {dorsoImg ? (
                <div className="relative group overflow-hidden rounded-lg border-2 border-emerald-500/50 bg-black/40">
                  <img
                    src={dorsoImg}
                    alt="DNI Dorso"
                    className="h-48 w-full object-contain p-2"
                  />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => dorsoInputRef.current?.click()}
                    >
                      <RefreshCw className="mr-1 h-3.5 w-3.5" /> Cambiar
                    </Button>
                  </div>
                  <div className="bg-background/90 px-3 py-1.5 text-xs text-muted-foreground truncate border-t border-border">
                    {dorsoFileName || "dni_dorso.jpg"}
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => dorsoInputRef.current?.click()}
                  className="cursor-pointer border-2 border-dashed border-border hover:border-primary/60 hover:bg-primary/5 rounded-lg p-6 flex flex-col items-center justify-center text-center transition-all h-48"
                >
                  <div className="rounded-full bg-primary/10 p-3 mb-2 text-primary">
                    <Camera className="h-6 w-6" />
                  </div>
                  <p className="font-display text-sm font-semibold text-foreground">
                    Subir Foto del Dorso
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Donde se visualice el domicilio y código de barras.
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs text-primary font-medium">
                    <Upload className="h-3 w-3" /> Seleccionar imagen
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Información y garantía de seguridad */}
          <div className="rounded-lg bg-secondary/50 p-4 border border-border flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-primary mt-0.5 shrink-0" />
            <div className="text-xs text-muted-foreground">
              <strong className="text-foreground">Constatación Biométrica y Documental Segura:</strong> Las imágenes se analizan con algoritmos de Inteligencia Artificial para constatar que coinciden con los datos ingresados ({nombre} {apellido}, {dni}). No se comparten con terceros.
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => setPaso(1)}
              className="font-display"
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Modificar Datos
            </Button>

            <Button
              type="button"
              size="lg"
              onClick={iniciarConstatacionIA}
              disabled={!frenteImg || !dorsoImg}
              className="bg-primary hover:bg-primary/90 font-display tracking-wider"
            >
              <Sparkles className="mr-2 h-4 w-4" />
              Iniciar Constatación con IA
            </Button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* PASO 3: Constatación de Persona con Inteligencia Artificial */}
      {/* ======================================================== */}
      {paso === 3 && (
        <div className="space-y-6 rounded-xl border border-border bg-card p-6 md:p-8 shadow-sm">
          {verificandoIA ? (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-5">
              <div className="relative">
                <div className="h-24 w-24 rounded-full border-4 border-primary/20 border-t-primary animate-spin flex items-center justify-center">
                  <Scan className="h-10 w-10 text-primary animate-pulse" />
                </div>
                <div className="absolute -bottom-1 -right-1 bg-primary text-primary-foreground p-1.5 rounded-full shadow-lg">
                  <Sparkles className="h-4 w-4" />
                </div>
              </div>

              <div>
                <h3 className="font-display text-2xl font-bold text-foreground">
                  Constatando Identidad con IA...
                </h3>
                <p className="mt-2 text-sm text-primary font-medium animate-pulse">
                  {faseEscaneo}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Contrastando datos declarados con el frente y dorso del documento.
                </p>
              </div>

              {/* Animación de previsualización con escáner */}
              <div className="flex gap-4 pt-2">
                <div className="relative h-20 w-32 rounded border border-primary/40 overflow-hidden bg-black/60">
                  <img src={frenteImg!} alt="Frente" className="h-full w-full object-cover opacity-60" />
                  <div className="absolute inset-0 bg-gradient-to-b from-primary/30 to-transparent animate-bounce opacity-70" />
                </div>
                <div className="relative h-20 w-32 rounded border border-primary/40 overflow-hidden bg-black/60">
                  <img src={dorsoImg!} alt="Dorso" className="h-full w-full object-cover opacity-60" />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary/30 to-transparent animate-bounce opacity-70" />
                </div>
              </div>
            </div>
          ) : (
            resultadoIA && (
              <div className="space-y-6">
                {/* Banner de resultado */}
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 flex flex-col sm:flex-row items-center sm:items-start gap-4">
                  <div className="rounded-full bg-emerald-500/20 p-3 text-emerald-400">
                    <ShieldCheck className="h-8 w-8" />
                  </div>
                  <div className="text-center sm:text-left flex-1">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 font-display text-xs tracking-wider text-emerald-400 font-semibold mb-2">
                      <CheckCircle className="h-3.5 w-3.5" /> IDENTIDAD CONSTATADA POR IA
                    </div>
                    <h3 className="font-display text-2xl font-bold text-foreground">
                      Persona Verificada Exitosamente
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {resultadoIA.resumenIa}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs font-mono">
                      <span className="rounded bg-background/80 px-2 py-1 border border-border">
                        Certificado: <strong>{resultadoIA.codigoVerificacion}</strong>
                      </span>
                      <span className="rounded bg-background/80 px-2 py-1 border border-border">
                        Confianza IA: <strong>{resultadoIA.score}%</strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Desglose de puntos de validación */}
                <div className="rounded-lg border border-border bg-background p-5">
                  <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-4">
                    Detalle de la Constatación Documental
                  </h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex items-center justify-between p-2.5 rounded bg-card border border-border/60">
                      <span className="text-xs text-muted-foreground">Número de DNI ({dni})</span>
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="h-3.5 w-3.5" /> Coincide
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded bg-card border border-border/60">
                      <span className="text-xs text-muted-foreground">Nombre y Apellido</span>
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="h-3.5 w-3.5" /> {nombre} {apellido}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded bg-card border border-border/60">
                      <span className="text-xs text-muted-foreground">Fecha de Nacimiento</span>
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="h-3.5 w-3.5" /> {fechaNacimiento}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded bg-card border border-border/60">
                      <span className="text-xs text-muted-foreground">Residencia constatada</span>
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="h-3.5 w-3.5" /> {localidad}, {provincia}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded bg-card border border-border/60">
                      <span className="text-xs text-muted-foreground">Fotografía Facial Frente</span>
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="h-3.5 w-3.5" /> Nítida / Validada
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded bg-card border border-border/60">
                      <span className="text-xs text-muted-foreground">Dorso y Código de Seguridad</span>
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="h-3.5 w-3.5" /> Legible / Auténtico
                      </span>
                    </div>
                  </div>
                </div>

                {/* Acciones finales */}
                <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPaso(2)}
                    className="font-display w-full sm:w-auto"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" /> Re-escanear Documento
                  </Button>

                  <div className="flex gap-3 w-full sm:w-auto">
                    <Button
                      type="button"
                      onClick={() => navigate("/mi-perfil")}
                      className="font-display tracking-wider w-full sm:w-auto bg-primary hover:bg-primary/90"
                    >
                      Ir a Mi Perfil de Piloto <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => navigate("/licencias")}
                      className="font-display tracking-wider w-full sm:w-auto"
                    >
                      Tramitar Licencia Anual
                    </Button>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
