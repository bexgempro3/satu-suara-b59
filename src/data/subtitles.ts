export interface SubtitleCue {
  startSec: number;
  endSec: number;
  text: string;
}

/**
 * Exact cues synced 1:1 from public/audio/narration/subtitles.vtt
 */
export const SUBTITLE_CUES: SubtitleCue[] = [
  { startSec: 1.5, endSec: 3.5, text: "Dua puluh tujuh Oktober," },
  { startSec: 3.5, endSec: 6.42, text: "seribu sembilan ratus enam puluh dua." },
  { startSec: 6.42, endSec: 8.76, text: "Di bawah Laut Sargasso," },
  { startSec: 8.76, endSec: 12.38, text: "kapal selam Soviet B-59 terputus dari" },
  { startSec: 12.38, endSec: 12.9, text: "Moskow." },
  { startSec: 12.9, endSec: 15.84, text: "Tercekik panas lima puluh derajat." },
  { startSec: 16.98, endSec: 19.36, text: "Ledakan kapal perang Amerika mengguncang" },
  { startSec: 19.36, endSec: 20.02, text: "lambung baja." },
  { startSec: 21.18, endSec: 23.28, text: "Tanpa berita dari daratan," },
  { startSec: 23.28, endSec: 26.02, text: "Kapten Savitsky yakin perang dunia ketiga" },
  { startSec: 26.02, endSec: 26.92, text: "telah pecah." },
  { startSec: 27.98, endSec: 30.18, text: "Dua kunci peluncur torpedo nuklir telah" },
  { startSec: 30.18, endSec: 30.6, text: "diputar." },
  { startSec: 31.0, endSec: 32.82, text: "Satu perintah lagi," },
  { startSec: 32.82, endSec: 34.86, text: "dan dunia terbakar." },
  { startSec: 34.86, endSec: 38.24, text: "Semua mata tertuju pada satu orang..." },
  { startSec: 38.24, endSec: 40.56, text: "Vasili Arkhipov." },
  { startSec: 42.44, endSec: 44.5, text: "Dengan tenang, ia menolak." },
  { startSec: 44.5, endSec: 47.56, text: "Satu suara menghentikan kiamat." },
  { startSec: 47.56, endSec: 52.52, text: "Malam itu, B-59 muncul ke permukaan." },
  { startSec: 52.52, endSec: 54.26, text: "Sejarah selamat..." },
  { startSec: 54.26, endSec: 56.14, text: "karena satu kata..." },
  { startSec: 56.14, endSec: 57.31, text: "tidak." },
];
