export type DeviceType = "phone" | "tablet" | "computer";

export interface ScreenRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DeviceConfig {
  id: DeviceType;
  label: string;
  name: string;
  svgPath: string;
  imageWidth: number;
  imageHeight: number;
  screen: ScreenRegion;
}

export const DEVICES: Record<DeviceType, DeviceConfig> = {
  phone: {
    id: "phone",
    label: "Phone",
    name: "iPhone XR",
    svgPath: "/mockups/phone/apple_iphone_xr.svg",
    imageWidth: 1048,
    imageHeight: 2025,
    screen: { x: 110, y: 110, width: 828, height: 1792 },
  },
  tablet: {
    id: "tablet",
    label: "Tablet",
    name: "iPad Pro 13″",
    svgPath: "/mockups/tablet/apple_ipad_pro_13.svg",
    imageWidth: 2448,
    imageHeight: 3132,
    screen: { x: 200, y: 200, width: 2048, height: 2732 },
  },
  computer: {
    id: "computer",
    label: "Computer",
    name: "MacBook Air 13″",
    svgPath: "/mockups/computer/apple_macbook_air_13.svg",
    imageWidth: 3460,
    imageHeight: 2060,
    screen: { x: 450, y: 230, width: 2560, height: 1600 },
  },
};

export const ALL_DEVICE_TYPES: DeviceType[] = ["phone", "tablet", "computer"];
