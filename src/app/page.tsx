"use client";

import { useState, useCallback, useRef } from "react";
import { DEVICES, type DeviceType } from "@/lib/devices";

type SelectionMode = DeviceType;

interface MockupResults {
  [key: string]: string;
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState<SelectionMode>("phone");
  const [mockups, setMockups] = useState<MockupResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((selectedFile: File) => {
    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(selectedFile.type)) {
      setError("Please upload a PNG, JPEG, or WebP image.");
      return;
    }
    if (selectedFile.size > 20 * 1024 * 1024) {
      setError("File is too large. Maximum size is 20MB.");
      return;
    }
    setError(null);
    setFile(selectedFile);
    setMockups(null);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(selectedFile);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFile(droppedFile);
    },
    [handleFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleGenerate = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setMockups(null);

    try {
      const formData = new FormData();
      formData.append("screenshot", file);
      formData.append("devices", selectedMode);

      const response = await fetch("/api/generate", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Generation failed");
      }

      const data = await response.json();
      setMockups(data.mockups);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (deviceType: string, dataUrl: string) => {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `mockup-${deviceType}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleReset = () => {
    setFile(null);
    setPreview(null);
    setMockups(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const deviceOptions: { value: SelectionMode; label: string; desc: string }[] =
    [
      {
        value: "phone",
        label: "Phone",
        desc: DEVICES.phone.name,
      },
      {
        value: "tablet",
        label: "Tablet",
        desc: DEVICES.tablet.name,
      },
      {
        value: "computer",
        label: "Computer",
        desc: DEVICES.computer.name,
      },
    ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <header className="mb-16 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Mockup Generator
          </h1>
          <p className="mt-4 text-lg text-zinc-400">
            Upload a screenshot and generate beautiful device mockups instantly.
          </p>
        </header>

        <div className="space-y-10">
          {/* Upload */}
          <section>
            <p className="mb-3 text-sm font-medium text-zinc-300">
              Screenshot
            </p>
            <button
              type="button"
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={() => fileInputRef.current?.click()}
              className={`group relative flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed transition-colors ${
                preview
                  ? "border-zinc-700 bg-zinc-900"
                  : "border-zinc-700 bg-zinc-900/50 hover:border-zinc-500 hover:bg-zinc-900"
              } p-8`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
              {preview ? (
                <div className="flex flex-col items-center gap-4">
                  <img
                    src={preview}
                    alt="Screenshot preview"
                    className="max-h-64 rounded-lg object-contain"
                  />
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-zinc-400">{file?.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleReset();
                      }}
                      className="rounded-lg px-3 py-1 text-sm text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <svg
                    className="mx-auto mb-4 h-12 w-12 text-zinc-600 transition-colors group-hover:text-zinc-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    role="img"
                    aria-label="Upload icon"
                  >
                    <title>Upload icon</title>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                    />
                  </svg>
                  <p className="text-sm text-zinc-400">
                    <span className="font-medium text-white">
                      Click to upload
                    </span>{" "}
                    or drag and drop
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    PNG, JPEG, or WebP up to 20MB
                  </p>
                </div>
              )}
            </button>
          </section>

          {/* Device Selection */}
          <section>
            <p className="mb-3 text-sm font-medium text-zinc-300">
              Device
            </p>
            <div className="grid grid-cols-3 gap-3">
              {deviceOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSelectedMode(opt.value)}
                  className={`rounded-xl border-2 px-4 py-3 text-left transition-all ${
                    selectedMode === opt.value
                      ? "border-blue-500 bg-blue-500/10 text-white"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                  }`}
                >
                  <div className="text-sm font-medium">{opt.label}</div>
                  <div className="mt-0.5 text-xs opacity-70">{opt.desc}</div>
                </button>
              ))}
            </div>
          </section>

          {/* Generate */}
          <section className="flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={!file || loading}
              className="w-full rounded-xl bg-blue-600 px-8 py-3.5 font-medium text-white transition-all hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg
                    className="h-4 w-4 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                    role="img"
                    aria-label="Loading"
                  >
                    <title>Loading</title>
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Generating…
                </span>
              ) : (
                "Generate Mockup"
              )}
            </button>

            {error && (
              <p className="text-sm text-red-400">{error}</p>
            )}
          </section>

          {/* Results */}
          {mockups && (
            <section>
              <h2 className="mb-6 text-xl font-semibold text-white">
                Your Mockup
              </h2>
              <div className="grid grid-cols-1 gap-6">
                {Object.entries(mockups).map(([deviceType, dataUrl]) => (
                  <div
                    key={deviceType}
                    className="group overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900"
                  >
                    <div className="flex items-center justify-center bg-zinc-900/50 p-6">
                      <img
                        src={dataUrl}
                        alt={`${DEVICES[deviceType as DeviceType].label} mockup`}
                        className="max-h-80 object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between border-t border-zinc-800 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-white">
                          {DEVICES[deviceType as DeviceType].label}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {DEVICES[deviceType as DeviceType].name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownload(deviceType, dataUrl)}
                        className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
                      >
                        Download
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
