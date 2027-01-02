import { Button } from "@/components/ui/button";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { RecipeImageType } from "@/types/images";
import { useImageUpload } from "@/hooks/use-image-upload";

type ImageFormType = Pick<RecipeImageType, "url" | "isCover">;

const IMAGE_SIZES =
  "(min-width: 1024px) 16vw, (min-width: 768px) 25vw, (min-width: 640px) 33vw, 50vw";

// Photo actions show on hover or keyboard focus with a fine pointer, and are always
// visible with a coarse pointer and below 768px.
const REVEAL =
  "opacity-0 pointer-events-none transition-opacity duration-150 max-md:opacity-100 max-md:pointer-events-auto pointer-coarse:opacity-100 pointer-coarse:pointer-events-auto group-hover/photo:opacity-100 group-hover/photo:pointer-events-auto group-has-[:focus-visible]/photo:opacity-100 group-has-[:focus-visible]/photo:pointer-events-auto";

export function ImageUploader({
  value = [],
  onChange,
}: {
  value?: ImageFormType[];
  onChange: (images: ImageFormType[]) => void;
}) {

  const {
    handleFileSelect,
    removeImage,
    setCoverImage,
    uploadingIndexes,
    errors,
    fileInputRef,
    acceptType,
  } = useImageUpload(value, onChange);

  return (
    <div className="flex flex-col gap-item">
      <div className="flex gap-4 items-center">
        <Button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          variant="outline"
          disabled={uploadingIndexes.size > 0}
        >
          {uploadingIndexes.size > 0 ? "Uploading…" : "Upload images"}
        </Button>
      </div>

      <input
        type="file"
        accept={acceptType}
        multiple
        className="hidden"
        ref={fileInputRef}
        onChange={handleFileSelect}
        disabled={uploadingIndexes.size > 0}
      />

      {value.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-item">
          {value.map((image, index) => {
            const error = errors[index];

            return (
              <div
                key={index}
                className="group/photo relative aspect-square overflow-hidden rounded-lg border"
              >
                <Image
                  src={image.url}
                  alt={`Recipe image ${index + 1}`}
                  fill
                  sizes={IMAGE_SIZES}
                  className="object-cover"
                />

                <div className={`absolute top-2 right-2 ${REVEAL}`}>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-sm"
                    onClick={() => removeImage(index)}
                    aria-label={`Remove photo ${index + 1}`}
                    title="Remove photo"
                  >
                    <Trash2 />
                  </Button>
                </div>

                <div
                  className={`absolute bottom-2 left-2 ${image.isCover ? "" : REVEAL}`}
                >
                  <Button
                    type="button"
                    variant={image.isCover ? "default" : "secondary"}
                    size="sm"
                    aria-pressed={image.isCover}
                    onClick={() => {
                      if (!image.isCover) setCoverImage(index);
                    }}
                  >
                    {image.isCover ? "Cover" : "Set as cover"}
                  </Button>
                </div>

                {error && (
                  <div className="absolute inset-0 flex items-center justify-center bg-destructive/50">
                    <div className="px-2 text-center type-caption text-primary-foreground">
                      {error}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* NEW: Global error message */}
      {Object.keys(errors).length > 0 && (
        <p className="type-body text-destructive">
          Some images didn&apos;t upload. Try again.
        </p>
      )}
    </div>
  );
}
