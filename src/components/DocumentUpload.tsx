import { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2, Upload, ImageIcon, X } from "lucide-react";
import { toast } from "sonner";
import { useSignedUrl } from "@/hooks/use-signed-url";

interface DocumentUploadProps {
  bucket: "documentos" | "comprobantes";
  userId: string;
  /** Path within the bucket (relative). null/empty if not yet uploaded. */
  value: string | null;
  /** Logical name used as filename prefix, e.g. "dni-anverso", "comprobante-licencia". */
  fileNamePrefix: string;
  label: string;
  helper?: string;
  onUploaded: (path: string) => void;
  onRemoved?: () => void;
  accept?: string;
}

export default function DocumentUpload({
  bucket,
  userId,
  value,
  fileNamePrefix,
  label,
  helper,
  onUploaded,
  onRemoved,
  accept = "image/*",
}: DocumentUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const previewUrl = useSignedUrl(bucket, value);

  const handleFile = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      toast.error("La imagen debe pesar menos de 10 MB.");
      return;
    }
    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${userId}/${fileNamePrefix}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from(bucket)
      .upload(path, file, { upsert: true, contentType: file.type });
    setUploading(false);
    if (error) {
      toast.error("Error al subir: " + error.message);
      return;
    }
    onUploaded(path);
    toast.success("Imagen subida");
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {previewUrl ? (
        <div className="relative">
          <img
            src={previewUrl}
            alt={label}
            className="h-40 w-full rounded-md border border-border object-cover"
          />
          <div className="mt-2 flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="font-display text-xs"
            >
              {uploading ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Upload className="mr-1 h-3 w-3" />}
              Reemplazar
            </Button>
            {onRemoved && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onRemoved}
                className="font-display text-xs"
              >
                <X className="mr-1 h-3 w-3" /> Quitar
              </Button>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border bg-muted/30 text-muted-foreground transition hover:bg-muted/50"
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <>
              <ImageIcon className="h-6 w-6" />
              <span className="text-xs font-medium">Subir foto</span>
            </>
          )}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
      {helper && <p className="text-xs text-muted-foreground">{helper}</p>}
    </div>
  );
}
