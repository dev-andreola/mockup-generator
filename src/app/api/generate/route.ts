import { type NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DEVICES, ALL_DEVICE_TYPES, type DeviceType } from "@/lib/devices";

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

async function generateMockup(
  screenshotBuffer: Buffer,
  deviceType: DeviceType,
): Promise<Buffer> {
  const device = DEVICES[deviceType];
  const svgPath = join(process.cwd(), "public", device.svgPath);
  const frameSvg = readFileSync(svgPath);

  const frameImage = await sharp(frameSvg, { density: 72 })
    .png()
    .toBuffer();

  const resizedScreenshot = await sharp(screenshotBuffer)
    .resize(device.screen.width, device.screen.height, { fit: "cover", position: "top" })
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
    const formData = await request.formData();
    const file = formData.get("screenshot") as File | null;
    const devicesParam = formData.get("devices") as string | null;

    if (!file) {
      return NextResponse.json(
        { error: "No screenshot file provided" },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 20MB." },
        { status: 400 },
      );
    }

    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Use PNG, JPEG, or WebP." },
        { status: 400 },
      );
    }

    let deviceTypes: DeviceType[];
    if (!devicesParam || devicesParam === "all") {
      deviceTypes = [...ALL_DEVICE_TYPES];
    } else {
      deviceTypes = devicesParam.split(",").filter(
        (d): d is DeviceType => d in DEVICES,
      );
    }

    if (deviceTypes.length === 0) {
      return NextResponse.json(
        { error: "No valid devices selected" },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const screenshotBuffer = Buffer.from(arrayBuffer);

    const results: Record<string, string> = {};

    for (const deviceType of deviceTypes) {
      const mockupBuffer = await generateMockup(screenshotBuffer, deviceType);
      const base64 = mockupBuffer.toString("base64");
      results[deviceType] = `data:image/png;base64,${base64}`;
    }

    return NextResponse.json({ mockups: results });
  } catch (error) {
    console.error("Mockup generation error:", error);
    return NextResponse.json(
      { error: "Failed to generate mockup. Please try again." },
      { status: 500 },
    );
  }
}
