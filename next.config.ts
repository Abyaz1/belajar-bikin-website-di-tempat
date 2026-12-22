import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

// 'unsafe-inline' pada script-src disengaja: nonce memaksa semua halaman
// dirender per permintaan lewat proxy. React butuh eval hanya di next dev.
// Ubin peta adalah satu-satunya sumber luar yang dimuat peramban.
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://tile.openstreetmap.org",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const HEADER_KEAMANAN = [
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // Bukan no-referrer: server ubin OpenStreetMap menolak permintaan tanpa Referer.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Kamera dan lokasi hanya untuk alur kontribusi di origin ini sendiri.
  { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=(), payment=(), usb=()" },
  // Diabaikan peramban lewat http, jadi aman untuk pengembangan lokal.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  // Build menghasilkan .next/standalone/server.js untuk image Cloud Run.
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: HEADER_KEAMANAN }];
  },
  // SDK Google dimuat langsung dari node_modules, tidak di-bundle. pg dan sharp
  // sudah termasuk daftar bawaan Next.js.
  serverExternalPackages: [
    "@google-cloud/cloud-sql-connector",
    "@google-cloud/storage",
    "@google/genai",
  ],
  // Sementara untuk uji kamera lewat tunnel cloudflared; hanya berlaku di next dev.
  allowedDevOrigins: ["*.trycloudflare.com"],
};

export default nextConfig;
