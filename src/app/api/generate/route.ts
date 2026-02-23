import { type NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DEVICES, ALL_DEVICE_TYPES, type DeviceType } from "@/lib/devices";

async function captureScreenshot(
  url: string,
  deviceType: DeviceType,
): Promise<Buffer> {
  const device = DEVICES[deviceType];
  const browser = await chromium.launch({
    headless: true,
    channel: "chrome",
    args: [
      "--disable-blink-features=AutomationControlled",
      "--no-sandbox",
      "--enable-webgl",
    ],
  });

  try {
    const context = await browser.newContext({
      viewport: device.viewport,
      deviceScaleFactor: 2,
      userAgent:
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    });
    const page = await context.newPage();

    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
    await page.waitForTimeout(2000);

    const buffer = await page.screenshot({ fullPage: true, type: "png" });
    await context.close();
    return Buffer.from(buffer);
  } finally {
    await browser.close();
  }
}

async function generateMockup(
  screenshotBuffer: Buffer,
  deviceType: DeviceType,
): Promise<Buffer> {
  const device = DEVICES[deviceType];
  const svgPath = join(process.cwd(), "public", device.svgPath);
  const frameSvg = readFileSync(svgPath);

  const frameImage = await sharp(frameSvg, { density: 72 }).png().toBuffer();

  const resizedScreenshot = await sharp(screenshotBuffer)
    .resize(device.screen.width, device.screen.height, {
      fit: "cover",
      position: "top",
    })
    .png()
    .toBuffer();

  const result = await sharp({
    create: {
      width: device.imageWidth,
      height: device.imageHeight,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .png()
    .composite([
      {
        input: resizedScreenshot,
        top: device.screen.y,
        left: device.screen.x,
      },
      {
        input: frameImage,
        top: 0,
        left: 0,
      },
    ])
    .png({ quality: 90 })
    .toBuffer();

  return result;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url, devices: devicesParam } = body as {
      url?: string;
      devices?: string;
    };

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "No URL provided" },
        { status: 400 },
      );
    }

    if (!/^https?:\/\/.+/i.test(url)) {
      return NextResponse.json(
        { error: "Invalid URL. Must start with http:// or https://" },
        { status: 400 },
      );
    }

    let deviceTypes: DeviceType[];
    if (!devicesParam || devicesParam === "all") {
      deviceTypes = [...ALL_DEVICE_TYPES];
    } else {
      deviceTypes = devicesParam
        .split(",")
        .filter((d): d is DeviceType => d in DEVICES);
    }

    if (deviceTypes.length === 0) {
      return NextResponse.json(
        { error: "No valid devices selected" },
        { status: 400 },
      );
    }

    const results: Record<string, string> = {};

    for (const deviceType of deviceTypes) {
      const screenshotBuffer = await captureScreenshot(url, deviceType);
      const mockupBuffer = await generateMockup(screenshotBuffer, deviceType);
      const base64 = mockupBuffer.toString("base64");
      results[deviceType] = `data:image/png;base64,${base64}`;
    }

    return NextResponse.json({ mockups: results });
  } catch (error) {
    console.error("Mockup generation error:", error);
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";

    if (message.includes("net::ERR_NAME_NOT_RESOLVED")) {
      return NextResponse.json(
        { error: "Could not reach the website. Check the URL and try again." },
        { status: 400 },
      );
    }
    if (message.includes("Timeout")) {
      return NextResponse.json(
        { error: "The website took too long to load. Try again later." },
        { status: 504 },
      );
    }

    return NextResponse.json(
      { error: "Failed to generate mockup. Please try again." },
      { status: 500 },
    );
  }
}
