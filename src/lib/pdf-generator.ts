import { jsPDF } from "jspdf";

export interface PDFData {
  title: string;
  user: {
    nombre: string;
    apellido: string;
    dni: string;
    email?: string;
    telefono?: string;
  };
  data: Record<string, any>;
}

export const generatePDF = (content: PDFData) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header
  doc.setFontSize(22);
  doc.setTextColor(20, 20, 20);
  doc.text("CAMOD", 20, 20);
  doc.setFontSize(10);
  doc.text("Confederación Argentina de Motociclismo Deportivo", 20, 27);
  
  doc.setDrawColor(200, 200, 200);
  doc.line(20, 32, pageWidth - 20, 32);

  // Title
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(content.title.toUpperCase(), pageWidth / 2, 45, { align: "center" });

  // User info
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("DATOS DEL SOLICITANTE", 20, 60);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Nombre: ${content.user.nombre} ${content.user.apellido}`, 20, 68);
  doc.text(`Documento: ${content.user.dni}`, 20, 74);
  doc.text(`Email: ${content.user.email || "-"}`, 20, 80);
  doc.text(`Teléfono: ${content.user.telefono || "-"}`, 20, 86);

  // Content Data
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("DETALLE DE LA DECLARACIÓN", 20, 100);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  let y = 108;
  Object.entries(content.data).forEach(([key, value]) => {
    if (typeof value === 'object' && value !== null) {
      doc.setFont("helvetica", "bold");
      doc.text(key.replace(/_/g, ' ').toUpperCase(), 20, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      Object.entries(value).forEach(([subKey, subValue]) => {
        const valText = typeof subValue === 'boolean' ? (subValue ? "SÍ" : "NO") : String(subValue);
        doc.text(`- ${subKey.replace(/_/g, ' ')}: ${valText}`, 25, y);
        y += 6;
        if (y > pageHeight - 40) { doc.addPage(); y = 20; }
      });
      y += 4;
    } else {
      const valText = typeof value === 'boolean' ? (value ? "SÍ" : "NO") : String(value);
      doc.text(`${key.replace(/_/g, ' ').toUpperCase()}: ${valText}`, 20, y);
      y += 8;
    }
    if (y > pageHeight - 40) { doc.addPage(); y = 20; }
  });

  // Disclaimer
  y = Math.max(y + 10, 240);
  doc.setFontSize(9);
  doc.setFont("helvetica", "italic");
  const disclaimer = "La presente tiene carácter de Declaración Jurada. El firmante declara que los datos consignados son exactos y verdaderos, y que no ha omitido ni falseado dato alguno que deba contener, siendo fiel expresión de la verdad.";
  const splitDisclaimer = doc.splitTextToSize(disclaimer, pageWidth - 40);
  doc.text(splitDisclaimer, 20, y);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text(`Fecha de emisión: ${new Date().toLocaleString("es-AR")}`, 20, y + 20);

  // Watermark
  doc.setTextColor(200, 200, 200);
  doc.setFontSize(40);
  doc.setFont("helvetica", "bold");
  doc.saveGraphicsState();
  doc.setGState(new (doc as any).GState({ opacity: 0.1 }));
  doc.text("CARGADO EN PORTAL DE CAMOD", pageWidth / 2, pageHeight / 2, {
    align: "center",
    angle: 45
  });
  doc.restoreGraphicsState();

  // Save
  doc.save(`${content.title.toLowerCase().replace(/ /g, '-')}-${content.user.dni}.pdf`);
};
