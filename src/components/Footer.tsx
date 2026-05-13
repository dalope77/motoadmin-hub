import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="border-t border-border bg-card py-12">
    <div className="container grid gap-8 md:grid-cols-3">
      <div>
        <div className="mb-3 font-display text-lg font-bold text-foreground">CAMOD</div>
        <p className="text-sm text-muted-foreground">
          Confederación Argentina de Motociclismo Deportivo. Organizamos, regulamos y promovemos el motociclismo competitivo en Argentina.
        </p>
      </div>
      <div>
        <h4 className="mb-3 font-display text-sm font-semibold text-foreground">Enlaces</h4>
        <div className="flex flex-col gap-2 text-sm text-muted-foreground">
          <Link to="/reglamentos" className="hover:text-primary transition-colors">Reglamentos</Link>
          <Link to="/calendario" className="hover:text-primary transition-colors">Calendario</Link>
          <Link to="/licencias" className="hover:text-primary transition-colors">Licencias</Link>
          <Link to="/tramites" className="hover:text-primary transition-colors">Trámites</Link>
        </div>
      </div>
      <div>
        <h4 className="mb-3 font-display text-sm font-semibold text-foreground">Contacto</h4>
        <div className="flex flex-col gap-2 text-sm text-muted-foreground">
          <span>info@camod.org.ar</span>
          <span>Buenos Aires, Argentina</span>
        </div>
      </div>
    </div>
    <div className="container mt-8 border-t border-border pt-6 text-center text-xs text-muted-foreground">
      © {new Date().getFullYear()} CAMOD — Todos los derechos reservados
    </div>
  </footer>
);

export default Footer;
