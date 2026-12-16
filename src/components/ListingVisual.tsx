import Image from "next/image";

type ListingVisualProps = {
  asset: string | { kind: string; url: string };
  name: string;
  showPhotoCredit?: boolean;
};

export function ListingVisual({ asset, name, showPhotoCredit }: ListingVisualProps) {
  if (typeof asset !== "string" && asset.kind === "logo") {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900 p-3 text-white">
        <div className="relative min-h-0 w-full max-w-36 flex-1">
          <Image src={asset.url} alt={`${name} logo`} fill unoptimized className="object-contain" />
        </div>
        <span className="shrink-0 text-xs font-medium">Operator logo</span>
      </div>
    );
  }

  return (
    <>
      <Image src={typeof asset === "string" ? asset : asset.url} alt="" fill unoptimized className="object-cover" />
      {showPhotoCredit && (
        <figcaption className="absolute right-3 bottom-3 rounded-md bg-ink/85 px-2.5 py-1.5 text-xs text-white">
          {typeof asset !== "string" && asset.kind === "operator_photo" ? "Photo supplied by operator" : "Image from facility website"}
        </figcaption>
      )}
    </>
  );
}
