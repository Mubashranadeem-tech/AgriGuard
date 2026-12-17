"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, X, RefreshCw, Image as ImageIcon } from "lucide-react";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const ALLOWED_EXT_RE = /\.(jpe?g|png|webp)$/i;
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

interface ImageUploaderProps {
  file: File | null;
  previewUrl: string | null;
  onFileSelect: (file: File | null, previewUrl: string | null) => void;
  disabled?: boolean;
  label?: string;
}

export function ImageUploader({
  file,
  previewUrl,
  onFileSelect,
  disabled = false,
  label = "Upload Insect Image",
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = (candidate: File | null | undefined) => {
    if (!candidate) return;
    setError(null);
    const hasAllowedType = candidate.type
      ? ALLOWED_TYPES.includes(candidate.type.toLowerCase())
      : ALLOWED_EXT_RE.test(candidate.name);
    if (!hasAllowedType) {
      setError("Unsupported image format. Please upload JPG, PNG, or WEBP.");
      return;
    }
    if (candidate.size > MAX_SIZE_BYTES) {
      setError("Image is too large. Maximum allowed size is 10 MB.");
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(candidate);
    onFileSelect(candidate, nextUrl);
  };

  const handleRemove = () => {
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (inputRef.current) inputRef.current.value = "";
    onFileSelect(null, null);
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-[#1F2933]">{label}</label>
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="hidden"
      />

      {!previewUrl ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !disabled) {
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (!disabled) handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
            dragging
              ? "border-[#2D6A4F] bg-[#E6EFE0]/60"
              : "border-[#C7D3C0] bg-[#FBFBF6] hover:border-[#40916C] hover:bg-[#F1F5EC]"
          } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6EFE0] text-[#1B4332]">
            <UploadCloud className="h-6 w-6" />
          </span>
          <p className="mt-3 text-sm font-semibold text-[#1F2933]">
            Click to choose an image or drag and drop
          </p>
          <p className="mt-1 text-xs text-[#52606D]">
            JPG, PNG, or WEBP up to 10 MB. Clear close-ups give better predictions.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#E2E8DC] bg-white">
          <div className="relative flex max-h-72 items-center justify-center bg-[#F1F5EC] p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Selected insect preview"
              className="max-h-64 rounded-xl object-contain"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8DC] px-4 py-2.5 text-xs text-[#52606D]">
            <span className="inline-flex items-center gap-1.5 truncate font-medium text-[#1F2933]">
              <ImageIcon className="h-4 w-4 text-[#2D6A4F]" />
              {file?.name || "Uploaded image"}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={disabled}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-[#D5DDD0] bg-white px-2.5 py-1 font-medium text-[#1B4332] hover:bg-[#F1F5EC]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Replace
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={handleRemove}
                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 font-medium text-red-700 hover:bg-red-100"
              >
                <X className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
