"use client";

/**
 * Peta — TAMPILAN SEKUNDER. Daftar adalah tampilan utama, dan peta tidak pernah
 * jadi satu-satunya cara mencapai sebuah lokasi: halaman yang memuat peta
 * selalu memuat tautan daftar yang setara (A4).
 *
 * Penanda sengaja tidak masuk urutan fokus. Memaksa pengguna papan ketik atau
 * screen reader menelusuri ratusan penanda satu per satu bukan aksesibilitas;
 * fungsi yang sama tersedia di daftar. Bentuk penanda mengikuti ikon penilaian
 * (segi delapan, segitiga, lingkaran), jadi tidak bergantung warna (A7).
 *
 * Ubin: tile.openstreetmap.org, dengan atribusi wajib. Kebijakan pemakaiannya
 * hanya untuk lalu lintas ringan — cukup untuk purwarupa, tidak untuk produksi.
 */

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Map as LeafletMap } from "leaflet";
import type { Verdict } from "./api/types";
import { kelompokkan } from "./kelompok-penanda";

export interface MapPlace {
  id: string;
  name: string;
  lat: number;
  lon: number;
  verdict: Verdict;
  verdictText: string;
  href: string;
  /** Contoh berisi data demonstrasi: disebut di popup, tidak menentukan batas awal. */
  demo: boolean;
}

// Warnanya kelas Tailwind dari token penilaian di globals.css. Tulis nama
// kelasnya utuh, supaya Tailwind menemukannya di berkas ini.
const SHAPE: Record<Verdict, { warna: string; path: string }> = {
  tidak_dapat_diakses: {
    warna: "fill-tidak-fill stroke-tidak-line",
    path: '<path d="M8.2 2.5h7.6l5.7 5.7v7.6l-5.7 5.7H8.2l-5.7-5.7V8.2z"/><path d="M7.5 12h9" stroke-width="3"/>',
  },
  dengan_catatan: {
    warna: "fill-catatan-fill stroke-catatan-line",
    path: '<path d="M12 2.5 22 20.5H2z"/><path d="M12 9.5v5"/><path d="M12 17.6v.1" stroke-width="3"/>',
  },
  dapat_diakses: {
    warna: "fill-dapat-fill stroke-dapat-line",
    path: '<circle cx="12" cy="12" r="9.5"/><path d="m7.5 12.5 3 3 6-6.5"/>',
  },
  belum_dapat_dipastikan: {
    warna: "fill-surface stroke-belum-line",
    path: '<circle cx="12" cy="12" r="9.5" stroke-dasharray="3 2.2"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .9-1 1.6v.5"/><path d="M12 17v.1" stroke-width="3"/>',
  },
};

function iconHtml(v: Verdict) {
  const s = SHAPE[v];
  return `<svg viewBox="0 0 24 24" width="36" height="36" class="${s.warna}" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${s.path}</svg>`;
}

/** Penanda 36px dan lingkaran kelompok 44px: di bawah jarak ini mereka bertumpuk. */
const JARAK_KELOMPOK = 48;
/** Mulai zoom ini semua penanda ditampilkan sendiri, supaya tempat yang nyaris
 *  sekoordinat tetap bisa dibuka satu per satu. */
const ZOOM_TANPA_KELOMPOK = 19;

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * Peta layar penuh di halaman /peta. Roda tetikus boleh memperbesar (tidak ada
 * isi halaman lain yang perlu digulir), dan batas tampilan diberi ruang untuk
 * kepala halaman di atas serta panel profil di bawah.
 */
export function MapView({
  places,
  label,
}: {
  places: MapPlace[];
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: LeafletMap | undefined;
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;

      map = L.map(ref.current, {
        scrollWheelZoom: true,
        zoomControl: false,
      });
      // Kanan bawah: paling mudah dijangkau ibu jari. Ukurannya 48px (globals.css).
      L.control
        .zoom({ position: "bottomright", zoomInTitle: "Perbesar peta", zoomOutTitle: "Perkecil peta" })
        .addTo(map);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">kontributor OpenStreetMap</a>',
      }).addTo(map);

      const markers = places.map((p) =>
        L.marker([p.lat, p.lon], {
          keyboard: false,
          title: p.demo ? `${p.name} (data demonstrasi)` : p.name,
          icon: L.divIcon({ html: iconHtml(p.verdict), className: "", iconSize: [36, 36], iconAnchor: [18, 18] }),
        }),
      );
      markers.forEach((m, i) =>
        m.bindPopup(
          `<strong>${escapeHtml(places[i].name)}</strong><br>${escapeHtml(places[i].verdictText)}${places[i].demo ? "<br>Data demonstrasi, bukan tempat asli" : ""}<br><a href="${escapeHtml(places[i].href)}">Buka laporan tempat</a>`,
        ),
      );

      // Penanda yang bertumpuk diganti satu lingkaran berisi jumlahnya, dihitung
      // ulang tiap kali zoom berubah. Ketuk untuk memperbesar ke anggotanya.
      const lapisan = L.layerGroup().addTo(map);
      const susun = () => {
        const zoom = map!.getZoom();
        const titik = places.map((p) => {
          const { x, y } = map!.project([p.lat, p.lon], zoom);
          return { x, y, golongan: p.demo ? "contoh" : "asli" };
        });
        const kelompok = kelompokkan(titik, zoom >= ZOOM_TANPA_KELOMPOK ? 0 : JARAK_KELOMPOK);
        const lama = new Set(lapisan.getLayers());
        for (const anggota of kelompok) {
          if (anggota.length === 1) {
            // Penanda yang tetap tampil tidak dipasang ulang, supaya popup-nya
            // tidak tertutup saat peta diperbesar.
            if (!lama.delete(markers[anggota[0]])) lapisan.addLayer(markers[anggota[0]]);
            continue;
          }
          const batas = L.latLngBounds(anggota.map((i) => markers[i].getLatLng()));
          const jenis = places[anggota[0]].demo ? "contoh berisi data demonstrasi" : "tempat";
          L.marker(batas.getCenter(), {
            keyboard: false,
            title: `${anggota.length} ${jenis} berdekatan. Ketuk untuk memperbesar.`,
            icon: L.divIcon({
              html: String(anggota.length),
              className: "penanda-kelompok",
              iconSize: [44, 44],
              iconAnchor: [22, 22],
            }),
          })
            .on("click", () => {
              const tujuan = Math.max(map!.getBoundsZoom(batas.pad(0.2)), zoom + 1);
              map!.setView(batas.getCenter(), Math.min(tujuan, ZOOM_TANPA_KELOMPOK));
            })
            .addTo(lapisan);
        }
        lama.forEach((l) => lapisan.removeLayer(l));
      };
      map.on("zoomend", susun);

      // Ruang bawah sampai atas tombol zoom, supaya tidak ada penanda di baliknya.
      // Di layar pendek dikurangi, daripada petanya terpaksa menjauh.
      const bawah = Math.max(200, Math.min(330, map.getSize().y - 370));
      const ruang = { paddingTopLeft: [20, 130] as [number, number], paddingBottomRight: [20, bawah] as [number, number] };
      // Batas awal mengikuti tempat asli saja. Contoh terletak jauh dari koridor
      // dan akan membuat penanda koridor bertumpuk.
      const penandaAsli = markers.filter((_, i) => !places[i].demo);
      const acuan = penandaAsli.length > 0 ? penandaAsli : markers;
      if (acuan.length > 1) map.fitBounds(L.featureGroup(acuan).getBounds(), ruang);
      else if (acuan.length === 1) map.setView(acuan[0].getLatLng(), 17);
      else map.setView([-6.8915, 107.616], 15);
      susun();
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [places]);

  return <div ref={ref} role="region" aria-label={label} className="peta-penuh h-full w-full" />;
}
