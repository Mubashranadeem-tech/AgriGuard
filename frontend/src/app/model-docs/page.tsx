import { Cpu, Layers, ShieldAlert, Sliders } from "lucide-react";
import { ModelDocsHeader } from "@/components/ModelDocsHeader";

export const revalidate = 3600;

interface PublicModelSummary {
  loaded: boolean;
  architecture: string;
  framework: string;
  input_size: string;
  normalization: {
    mean: number[];
    std: number[];
  };
  num_classes: number;
  confidence_threshold: number;
}

const DEFAULT_SUMMARY: PublicModelSummary = {
  loaded: false,
  architecture: "ResNet-50",
  framework: "PyTorch",
  input_size: "224x224 RGB (Resize 256 + CenterCrop 224)",
  normalization: {
    mean: [0.485, 0.456, 0.406],
    std: [0.229, 0.224, 0.225],
  },
  num_classes: 102,
  confidence_threshold: 0.45,
};

async function fetchModelSummary(): Promise<{
  summary: PublicModelSummary;
  liveFromApi: boolean;
}> {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  try {
    const res = await fetch(`${apiBase}/api/model/summary`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) {
      return { summary: DEFAULT_SUMMARY, liveFromApi: false };
    }
    const data = (await res.json()) as PublicModelSummary;
    return { summary: data, liveFromApi: true };
  } catch {
    return { summary: DEFAULT_SUMMARY, liveFromApi: false };
  }
}

export default async function ModelDocsPage() {
  const { summary, liveFromApi } = await fetchModelSummary();

  return (
    <div className="min-h-screen bg-[#F7F9F5] text-[#18222F]">
      <ModelDocsHeader />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-[#DDE6DC] bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="rounded-full bg-[#E2F0E6] px-3 py-1 text-xs font-semibold text-[#143628]">
              Model Documentation (ISR, Revalidated Hourly)
            </span>
            <span className="text-xs text-[#52606D]">
              {liveFromApi ? "Synced with backend model service" : "Reference specification"}
            </span>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-[#18222F] sm:text-3xl">
            IP102 ResNet-50 Insect Classification Pipeline
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#52606D]">
            AgriGuard uses a fine-tuned {summary.architecture} convolutional neural network
            loaded once at FastAPI startup to classify field insect photographs across{" "}
            {summary.num_classes} IP102 agricultural pest categories.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#DDE6DC] bg-white p-5">
            <Cpu className="h-5 w-5 text-[#1B4332]" />
            <p className="mt-3 text-xs font-semibold uppercase text-[#52606D]">
              Architecture
            </p>
            <p className="mt-1 text-lg font-bold text-[#18222F]">
              {summary.architecture}
            </p>
            <p className="mt-1 text-xs text-[#52606D]">{summary.framework}</p>
          </div>

          <div className="rounded-2xl border border-[#DDE6DC] bg-white p-5">
            <Layers className="h-5 w-5 text-[#1B4332]" />
            <p className="mt-3 text-xs font-semibold uppercase text-[#52606D]">
              Target Classes
            </p>
            <p className="mt-1 text-lg font-bold text-[#18222F]">
              {summary.num_classes} IP102 Pests
            </p>
            <p className="mt-1 text-xs text-[#52606D]">
              Rice, wheat, corn, cotton, citrus, mango
            </p>
          </div>

          <div className="rounded-2xl border border-[#DDE6DC] bg-white p-5">
            <Sliders className="h-5 w-5 text-[#1B4332]" />
            <p className="mt-3 text-xs font-semibold uppercase text-[#52606D]">
              Input Preprocessing
            </p>
            <p className="mt-1 text-sm font-bold text-[#18222F]">
              {summary.input_size}
            </p>
            <p className="mt-1 text-xs text-[#52606D]">ImageNet mean/std normalization</p>
          </div>

          <div className="rounded-2xl border border-[#DDE6DC] bg-white p-5">
            <ShieldAlert className="h-5 w-5 text-amber-600" />
            <p className="mt-3 text-xs font-semibold uppercase text-[#52606D]">
              Uncertainty Threshold
            </p>
            <p className="mt-1 text-lg font-bold text-[#18222F]">
              {(summary.confidence_threshold * 100).toFixed(0)}%
            </p>
            <p className="mt-1 text-xs text-[#52606D]">
              Flags low-confidence predictions for review
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#DDE6DC] bg-white p-6">
          <h2 className="text-base font-bold text-[#143628]">
            Inference &amp; Preprocessing Details
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#3E4C59]">
            <li>
              Uploaded images (JPG, PNG, WEBP) are validated for file format and size,
              then converted to RGB and transformed using Resize(256), CenterCrop(224),
              ToTensor, and ImageNet normalization (mean: [{summary.normalization.mean.join(", ")}],
              std: [{summary.normalization.std.join(", ")}]).
            </li>
            <li>
              Logits are passed through Softmax to produce ranked top-5 class probabilities.
              Predictions below {(summary.confidence_threshold * 100).toFixed(0)}% confidence
              display a caution banner recommending a clearer close-up photo.
            </li>
            <li>
              Every authenticated scan is persisted to MongoDB with timestamp, image path,
              top-5 probabilities, and linked pest prevention records.
            </li>
          </ul>
        </div>
      </main>
    </div>
  );
}
