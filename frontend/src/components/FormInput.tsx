"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface FormInputProps {
  label: string;
  name: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  multiline?: boolean;
  rows?: number;
  disabled?: boolean;
  autoComplete?: string;
}

export function FormInput({
  label,
  name,
  type = "text",
  value,
  onChange,
  onBlur,
  placeholder,
  required = false,
  error,
  helperText,
  multiline = false,
  rows = 3,
  disabled = false,
  autoComplete,
}: FormInputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword ? (showPassword ? "text" : "password") : type;

  const inputClass = `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#18222F] placeholder:text-[#9AA5B1] focus:outline-none focus:ring-2 transition-colors ${
    isPassword ? "pr-10" : ""
  } ${
    error
      ? "border-red-400 focus:border-red-500 focus:ring-red-100"
      : "border-[#D5E0D4] focus:border-[#2D6A4F] focus:ring-[#E2F0E6]"
  } ${disabled ? "bg-gray-50 text-gray-500 cursor-not-allowed" : ""}`;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-[#18222F]"
      >
        {label}
        {required && <span className="ml-1 text-red-600">*</span>}
      </label>

      {multiline ? (
        <textarea
          id={name}
          name={name}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          className={inputClass}
        />
      ) : (
        <div className="relative">
          <input
            id={name}
            name={name}
            type={resolvedType}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            autoComplete={autoComplete}
            className={inputClass}
          />
          {isPassword && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52606D] hover:text-[#1B4332]"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      )}

      {error ? (
        <p className="text-xs font-medium text-red-600">{error}</p>
      ) : helperText ? (
        <p className="text-xs text-[#52606D]">{helperText}</p>
      ) : null}
    </div>
  );
}
