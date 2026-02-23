"use client";

import { useState } from "react";
import { DEVICES, type DeviceType } from "@/lib/devices";

type SelectionMode = DeviceType | "all";

interface MockupResults {
  [key: string]: string;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [selectedMode, setSelectedMode] = useState<SelectionMode>("all");
  const [mockups, setMockups] = useState<MockupResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    const trimmed = url.trim();
    if (!trimmed) return;

    let finalUrl = trimmed;
    if (!/^https?:\/\//i.test(finalUrl)) {
      finalUrl = `https://${finalUrl}`;
      setUrl(finalUrl);
    }

    setLoading(true);
    setError(null);
    setMockups(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: finalUrl,
          devices: selectedMode === "all" ? "all" : selectedMode,
        }),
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

  const handleDownloadAll = () => {
    if (!mockups) return;
    for (const [deviceType, dataUrl] of Object.entries(mockups)) {
      setTimeout(() => handleDownload(deviceType, dataUrl), 100);
    }
  };

  const deviceOptions: { value: SelectionMode; label: string; desc: string }[] =
    [
      { value: "all", label: "All Devices", desc: "Phone, Tablet & Computer" },
      { value: "phone", label: "Phone", desc: DEVICES.phone.name },
      { value: "tablet", label: "Tablet", desc: DEVICES.tablet.name },
      { value: "computer", label: "Computer", desc: DEVICES.computer.name },
    ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <header className="mb-16 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Mockup Generator
          </h1>
          <p className="mt-4 text-lg text-zinc-400">
            Enter a website URL and generate beautiful device mockups instantly.
          </p>
        </header>

        <div className="space-y-10">
          {/* URL Input */}
          <section>
            <label
              htmlFor="url-input"
              className="mb-3 block text-sm font-medium text-zinc-300"
            >
              Website URL
            </label>
            <input
              id="url-input"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && url.trim() && !loading) handleGenerate();
              }}
              placeholder="https://example.com"
              className="w-full rounded-xl border-2 border-zinc-700 bg-zinc-900 px-4 py-3 text-base text-white placeholder-zinc-500 outline-none transition-colors focus:border-blue-500"
            />
          </section>

          {/* Device Selection */}
          <section>
            <p className="mb-3 text-sm font-medium text-zinc-300">Device</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
              disabled={!url.trim() || loading}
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
                  Capturing & generating…
                </span>
              ) : (
                "Generate Mockups"
              )}
            </button>

            {error && <p className="text-sm text-red-400">{error}</p>}
          </section>

          {/* Results */}
          {mockups && (
            <section>
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-white">
                  Your Mockups
                </h2>
                {Object.keys(mockups).length > 1 && (
                  <button
                    type="button"
                    onClick={handleDownloadAll}
                    className="rounded-lg bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:bg-zinc-700"
                  >
                    Download All
                  </button>
                )}
              </div>
              <div
                className={`grid gap-6 ${
                  Object.keys(mockups).length === 1
                    ? "grid-cols-1"
                    : Object.keys(mockups).length === 2
                      ? "grid-cols-1 sm:grid-cols-2"
                      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                }`}
              >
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
