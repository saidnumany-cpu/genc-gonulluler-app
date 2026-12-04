import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { claimMinutes, formatNumber } from './impact';
import { formatDuration, formatHours } from './dates';
import type { Claim, Task } from './types';
import { brandMarkSvg } from '@/components/BrandMark';

export interface CertificateData {
  name: string;
  claims: Claim[];
  tasks: Task[];
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const dateTR = (d: Date) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Belgenin doğrulama kodu: kişi ve onaylı görevlerden türetilen kısa, sabit bir kod. */
export function verificationCode(uid: string, claims: Claim[]) {
  const src = uid + claims.map((c) => c.id + (c.impact ?? 0)).join('|');
  let h = 2166136261;
  for (const ch of src) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return `GG-${h.toString(36).toUpperCase().padStart(7, '0').slice(0, 7)}`;
}

export function certificateRows({ claims, tasks }: Pick<CertificateData, 'claims' | 'tasks'>) {
  return claims
    .filter((c) => c.status === 'approved')
    .sort((a, b) => (a.approvedAt?.toMillis?.() ?? 0) - (b.approvedAt?.toMillis?.() ?? 0))
    .map((c) => ({
      id: c.id,
      date: c.approvedAt?.toDate?.() ? c.approvedAt.toDate().toLocaleDateString('tr-TR') : '—',
      org: c.org,
      task: c.taskTitle,
      minutes: claimMinutes(c, tasks),
      impact: c.impact ?? 0,
    }));
}

export function certificateHtml({ name, claims, tasks, code }: CertificateData & { code: string }) {
  const rows = certificateRows({ claims, tasks });
  const minutes = rows.reduce((s, r) => s + r.minutes, 0);
  const people = rows.reduce((s, r) => s + r.impact, 0);
  const orgs = [...new Set(rows.map((r) => r.org))];
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8" />
<title>Gönüllülük Belgesi - ${esc(name)}</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #16161A; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { width: 210mm; min-height: 297mm; padding: 18mm 18mm 16mm; position: relative; }
  .frame { position: absolute; inset: 9mm; border: 1.5px solid #D7192B; border-radius: 6mm; pointer-events: none; }
  .head { display: flex; align-items: center; justify-content: space-between; }
  .logo { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 15px; line-height: 1.1; }
  .mark { width: 40px; height: 40px; border-radius: 11px; background: #D7192B; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 800; }
  .code { font-size: 11px; color: #5F6068; text-align: right; }
  h1 { font-size: 13px; letter-spacing: 3px; color: #D7192B; margin: 18mm 0 4mm; font-weight: 800; }
  .name { font-size: 40px; font-weight: 800; letter-spacing: -1px; margin: 0; }
  .lead { font-size: 15px; line-height: 1.6; color: #2A2B30; max-width: 150mm; margin: 5mm 0 8mm; }
  .stats { display: flex; gap: 4mm; margin-bottom: 9mm; }
  .stat { flex: 1; border: 1px solid #ECEAE8; border-radius: 4mm; padding: 4mm 5mm; }
  .stat b { display: block; font-size: 26px; letter-spacing: -0.5px; }
  .stat span { font-size: 11px; color: #5F6068; }
  table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  th { text-align: left; color: #5F6068; font-weight: 700; padding: 2.5mm 2mm; border-bottom: 1.5px solid #16161A; }
  td { padding: 2.6mm 2mm; border-bottom: 1px solid #ECEAE8; vertical-align: top; }
  td.n, th.n { text-align: right; white-space: nowrap; }
  .foot { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 12mm; font-size: 11px; color: #5F6068; }
  .sign { border-top: 1px solid #16161A; padding-top: 2mm; width: 60mm; color: #16161A; font-weight: 700; }
  .note { margin-top: 6mm; font-size: 10px; color: #8A8A90; line-height: 1.5; }
</style></head><body><div class="page"><div class="frame"></div>
  <div class="head">
    <div class="logo"><div class="mark">${brandMarkSvg(22)}</div>Genç<br/>Gönüllüler</div>
    <div class="code">Doğrulama kodu<br/><b style="color:#16161A;font-size:13px">${code}</b><br/>${dateTR(new Date())}</div>
  </div>
  <h1>GÖNÜLLÜLÜK BELGESİ</h1>
  <p class="name">${esc(name)}</p>
  <p class="lead">Genç Gönüllüler platformu üzerinden ${orgs.length} kuruma destek vererek ${rows.length} gönüllülük görevini tamamlamış,
  toplam ${formatHours(minutes)} saat emek vermiş ve kurumların onayladığı verilere göre ${formatNumber(people)} kişinin hayatına dokunmuştur.</p>
  <div class="stats">
    <div class="stat"><b>${formatHours(minutes)}</b><span>gönüllülük saati</span></div>
    <div class="stat"><b>${rows.length}</b><span>tamamlanan görev</span></div>
    <div class="stat"><b>${formatNumber(people)}</b><span>dokunulan hayat</span></div>
    <div class="stat"><b>${orgs.length}</b><span>desteklenen kurum</span></div>
  </div>
  <table><thead><tr><th>Tarih</th><th>Kurum</th><th>Görev</th><th class="n">Süre</th><th class="n">Etki</th></tr></thead><tbody>
  ${rows
    .map(
      (r) =>
        `<tr><td>${r.date}</td><td>${esc(r.org)}</td><td>${esc(r.task)}</td><td class="n">${r.minutes ? formatDuration(r.minutes) : '—'}</td><td class="n">${formatNumber(r.impact)} kişi</td></tr>`,
    )
    .join('')}
  </tbody></table>
  <div class="foot"><div>Bu belge, kurumların onayladığı görev kayıtlarından otomatik olarak oluşturulmuştur.</div><div class="sign">Genç Gönüllüler</div></div>
  <p class="note">Görev süreleri, kurumun görev ilanında belirttiği tahmini sürelerdir. Doğrulama için kodu ve adı platform yöneticisine iletebilirsiniz.</p>
</div></body></html>`;
}

/** Belgeyi PDF olarak paylaşır (iPhone/Android) ya da yazdırma penceresini açar (web: "PDF olarak kaydet"). */
export async function exportCertificate(html: string, fileName: string) {
  if (Platform.OS === 'web') {
    const w = window.open('', '_blank');
    if (!w) throw new Error('popup');
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 300);
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: fileName });
  } else {
    await Print.printAsync({ uri });
  }
}
