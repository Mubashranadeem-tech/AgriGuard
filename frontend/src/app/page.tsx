import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CloudSun,
  Cpu,
  Layers,
  Leaf,
  MessageSquareText,
  ScanSearch,
  ShieldAlert,
  Sliders,
} from "lucide-react";

export const dynamic = "force-static";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F7F9F5] text-[#18222F]">
      <header className="border-b border-[#DDE6DC] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1B4332] text-white">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-base font-bold text-[#143628]">
                AgriGuard
              </span>
              <span className="hidden text-[11px] text-[#52606D] sm:block">
                Crop Pest Detection &amp; Field Log
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-[#143628] hover:bg-[#ECF4EE]"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
            >
              Create Account
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-12">
        <section className="grid items-center gap-8 rounded-3xl border border-[#DDE6DC] bg-white p-6 shadow-xs sm:p-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <h1 className="text-3xl font-bold leading-tight text-[#143628] sm:text-4xl">
              Identify crop insects quickly and keep your field records in one place.
            </h1>
            <p className="text-sm leading-relaxed text-[#52606D] sm:text-base">
              Upload a photo of a crop pest for 102-class ResNet-50 classification,
              check 7-day spray weather forecasts, maintain a seasonal crop journal,
              and get bilingual English and Urdu pest advice.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
              >
                Create Farmer Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-[#D4E4D7] bg-[#F7F9F5] px-5 py-3 text-sm font-semibold text-[#143628] hover:bg-[#ECF4EE]"
              >
                Sign In
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-[#DDE6DC]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/insect-ladybug.jpg"
                alt="Beetle on crop leaf"
                className="h-48 w-full object-cover sm:h-56"
              />
            </div>
            <div className="overflow-hidden rounded-2xl border border-[#DDE6DC]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/insect-grasshopper.jpg"
                alt="Grasshopper on green crop leaf"
                className="h-48 w-full object-cover sm:h-56"
              />
            </div>
          </div>
        </section>

        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: ScanSearch,
              title: "102-Class Pest Scanner",
              desc: "Fine-tuned PyTorch ResNet-50 trained on IP102 agricultural insect categories with top-5 confidence breakdown.",
            },
            {
              icon: MessageSquareText,
              title: "Bilingual Farm Advisor",
              desc: "Ask pest control and crop questions in English, Urdu, or Roman Urdu using your latest scan context.",
            },
            {
              icon: CloudSun,
              title: "7-Day Spray Weather",
              desc: "Live Open-Meteo temperature, wind, humidity, and rain notes for your city before applying treatments.",
            },
            {
              icon: BookOpen,
              title: "Pest Library & Journal",
              desc: "Verified FAO/CABI prevention guides and a personal crop journal linked to your saved insect scans.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[#DDE6DC] bg-white p-5 shadow-xs"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECF4EE] text-[#143628]">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-base font-bold text-[#18222F]">
                  {item.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52606D]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>

        <section className="mt-8 rounded-2xl border border-[#DDE6DC] bg-white p-6 sm:p-8">
          <h2 className="text-lg font-bold text-[#143628]">
            Model Specifications (IP102 ResNet-50)
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E2ECE4] bg-[#F7F9F5] p-4">
              <Cpu className="h-4 w-4 text-[#1B4332]" />
              <p className="mt-2 text-xs font-semibold uppercase text-[#52606D]">
                Architecture
              </p>
              <p className="mt-1 text-base font-bold text-[#18222F]">ResNet-50</p>
              <p className="mt-0.5 text-xs text-[#52606D]">PyTorch inference</p>
            </div>
            <div className="rounded-xl border border-[#E2ECE4] bg-[#F7F9F5] p-4">
              <Layers className="h-4 w-4 text-[#1B4332]" />
              <p className="mt-2 text-xs font-semibold uppercase text-[#52606D]">
                Classes
              </p>
              <p className="mt-1 text-base font-bold text-[#18222F]">
                102 IP102 Pests
              </p>
              <p className="mt-0.5 text-xs text-[#52606D]">
                Rice, wheat, corn, cotton, citrus, mango
              </p>
            </div>
            <div className="rounded-xl border border-[#E2ECE4] bg-[#F7F9F5] p-4">
              <Sliders className="h-4 w-4 text-[#1B4332]" />
              <p className="mt-2 text-xs font-semibold uppercase text-[#52606D]">
                Preprocessing
              </p>
              <p className="mt-1 text-sm font-bold text-[#18222F]">224x224 RGB</p>
              <p className="mt-0.5 text-xs text-[#52606D]">
                Resize(256), CenterCrop(224), Normalize
              </p>
            </div>
            <div className="rounded-xl border border-[#E2ECE4] bg-[#F7F9F5] p-4">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              <p className="mt-2 text-xs font-semibold uppercase text-[#52606D]">
                Confidence Threshold
              </p>
              <p className="mt-1 text-base font-bold text-[#18222F]">45%</p>
              <p className="mt-0.5 text-xs text-[#52606D]">
                Flags low-confidence scans for review
              </p>
            </div>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-[#DDE6DC] bg-white p-6 sm:p-8">
          <h2 className="text-lg font-bold text-[#143628]">How It Works</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {[
              {
                step: "1. Register & Set Location",
                text: "Create your account with your city or district so weather and spray notes match your local conditions.",
              },
              {
                step: "2. Upload Insect Photo",
                text: "Submit a clear close-up photo in the scanner. The backend runs ResNet-50 inference and saves the scan.",
              },
              {
                step: "3. Review Guidance & Logs",
                text: "Check symptoms, prevention methods, and history entries or ask the advisor for follow-up steps.",
              },
            ].map((s) => (
              <div
                key={s.step}
                className="rounded-xl border border-[#E2ECE4] bg-[#F7F9F5] p-4"
              >
                <h3 className="text-sm font-bold text-[#18222F]">{s.step}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#52606D]">
                  {s.text}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
