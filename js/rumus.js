/* Rumus CV: splits one achievement line into five parts (verb, tools, task, impact, number).
   Pattern-based and offline. It only labels what is written; it never adds claims. */
'use strict';
(function () {
CV.UNSUR = [
  ['verb', 'Kata kerja', 'Kata pertama, menunjukkan apa yang Anda lakukan'],
  ['tool', 'Tools', 'Aplikasi, alat, atau dokumen yang dipakai'],
  ['task', 'Tugas', 'Apa yang dikerjakan'],
  ['impact', 'Dampak', 'Manfaatnya bagi perusahaan'],
  ['num', 'Angka', 'Hasil yang bisa diukur']
];
CV.VERBS = {
  id:['Memimpin','Mengelola','Menyusun','Merancang','Membangun','Mengembangkan','Menganalisis','Mengoordinasikan','Mengendalikan','Mengawasi','Menerapkan','Mengotomatiskan','Menegosiasikan','Meluncurkan','Melatih','Mengaudit','Menyederhanakan','Memperbaiki','Meningkatkan','Menurunkan','Mempercepat','Menghemat','Memenangkan','Melayani','Memasarkan','Menjual'],
  en:['Led','Managed','Built','Designed','Developed','Analyzed','Coordinated','Launched','Implemented','Automated','Negotiated','Trained','Streamlined','Improved','Increased','Reduced','Delivered','Resolved']
};

const NOT_VERB = new Set('meja media medis medan mesin metode merek merk menteri mentor member memo menu merah mekanik mekanikal mekanisme megah merchandise merchandiser berbagai bersama berkas berita beras berat bersih berlian bermacam berdasarkan'.split(' '));
const ROOT_VERB = new Set('kelola pimpin susun rancang bangun buat analisis awasi koordinasi lakukan terapkan kembangkan'.split(' '));
const EN_VERB = new Set('led built drove grew cut won wrote ran made oversaw sold taught set spearheaded brought kept spoke took held lead manage develop build design create analyze coordinate launch implement automate negotiate train improve increase reduce deliver resolve support maintain drive'.split(' '));
const EN_ING = /^(manag|lead|develop|creat|build|design|handl|coordinat|analyz|support|maintain|assist|work|prepar|organiz|conduct|perform)ing$/i;
/* opening phrases that hide the real work */
const WEAK = /^(bertanggung\s*jawab(?:\s+(?:atas|untuk|terhadap|dalam|pada))?|bertugas(?:\s+(?:untuk|dalam|sebagai))?|membantu|ikut(?:\s+serta)?|terlibat(?:\s+(?:dalam|pada))?|berpartisipasi(?:\s+(?:dalam|pada))?|menjadi|ditugaskan(?:\s+untuk)?|dipercaya(?:\s+(?:untuk|sebagai))?|responsible\s+for|helped(?:\s+(?:to|with))?|assisted(?:\s+(?:in|with))?|worked\s+on|involved\s+in|participated\s+in|tasked\s+with|in\s+charge\s+of)(?![\p{L}])/iu;
const FILLER = /^(berhasil|sukses|mampu|successfully)\s+([\p{L}-]+)/iu;

const OUT_ID = 'meningkatkan|menurunkan|menekan|mengurangi|memangkas|mempercepat|menghemat|menaikkan|memperpendek|mempersingkat|melampaui|mencegah|menghilangkan|memenangkan|menghasilkan|mendorong|menyelamatkan';
const OUT_PAST = 'increased|reduced|improved|cut|saved|boosted|grew|generated|raised|lowered|decreased|accelerated|shortened|eliminated|exceeded|won';
const OUT_ING = 'increasing|reducing|improving|cutting|saving|boosting|growing|generating|raising|lowering|decreasing|accelerating|shortening|eliminating|enabling|exceeding';
const OUT_BASE = 'increase|reduce|improve|cut|save|boost|grow|raise|lower|decrease|accelerate|shorten|eliminate';
const OUT_FIRST = new RegExp(`^(?:${OUT_ID}|${OUT_PAST}|${OUT_BASE})$`, 'i');
const IMPACT = new RegExp(`;|(?:^|[\\s,(])(?:(?:untuk |guna |dan |serta |yang )?(?:${OUT_ID})|${OUT_ING}|(?:to|and|which) (?:${OUT_BASE}|${OUT_PAST})|sehingga|hasilnya|berdampak|dengan hasil|agar|supaya|guna|hingga(?= \\p{L}{4,})(?! (?:rp|usd|idr))|so that|resulting in|leading to|yang kemudian|selesai(?= .*(?:lebih (?:awal|cepat)|tepat waktu|sesuai (?:anggaran|jadwal))))(?!\\p{L})`, 'iu');
const HOW = /(?:^|\s)(?:melalui|dengan|lewat|via|menggunakan|memakai|through|using|by(?= \p{L}+ing\b))(?!\p{L})/iu;

const TOOLS_CS = ['Microsoft (?:Excel|Word|Project|Access|Teams|Office|PowerPoint|Power BI)','MS (?:Project|Excel|Word|Office)','Google (?:Sheets|Docs|Analytics|Ads|Data Studio|Workspace|Earth)','Excel','PowerPoint','Power BI','Power Query','Tableau','Looker(?: Studio)?','MySQL','PostgreSQL','SQL','Python','JavaScript','TypeScript','React(?: Native)?','Node\\.js','PHP','Laravel','Flutter','Kotlin','AutoCAD','Civil 3D','Revit','SketchUp','SAP2000','ETABS','SAP','Oracle','Odoo','Accurate','Zahir','MYOB','QuickBooks','Xero','Primavera(?: P6)?','Jira','Trello','Asana','Notion','Slack','Confluence','Zendesk','Salesforce','HubSpot','Figma','Photoshop','Illustrator','Canva','CorelDRAW','Premiere Pro','WordPress','Shopify','GitHub','Git','Docker','Kubernetes','AWS','Azure','GCP','ERP','CRM','HRIS','POS','SPSS','MATLAB','ArcGIS','QGIS','PLAXIS','Plaxis','Tekla','Navisworks','BIM','RAB','BOQ','BoQ','SOP','KPI','FIDIC','Lean','Six Sigma','Scrum','Agile','Kanban','ISO \\d{4,5}','Meta Ads','TikTok Ads'];
const TOOLS_CI = ['as-built drawing','shop drawing','dashboard','kurva s','total station','theodolite?','waterpass','drone','financial statements?','laporan keuangan'];
/* a capitalised name right after "menggunakan" counts as a tool even if it is not in the list */
const AFTER = /(?:menggunakan|memakai|berbasis|using|via)\s+((?:[A-Z][\p{L}\p{N}.+#-]*)(?:(?:\s+|,\s*|\s+(?:dan|and|&)\s+)[A-Z][\p{L}\p{N}.+#-]*)*)/gu;
const UNIT = '%|persen|percent|ribu|rb|juta|jt|miliar|milyar|triliun|thousand|million|billion|k|m|x|kali|jam|menit|hari|minggu|bulan|tahun|hours?|days?|weeks?|months?|years?|orang|people|karyawan|unit|lantai|proyek|projects?|klien|clients?|pelanggan|customers?|ton|km|m2|m²|m3|m³|ha|poin|points?';
const NUM = new RegExp(`(?:(?:Rp\\.?|IDR|USD|US\\$|SGD|S\\$|\\$|€)\\s?)?\\d+(?:[.,]\\d+)*\\+?(?:\\s?(?:${UNIT})(?![\\p{L}\\p{N}]))*`, 'giu');
const LINK = /^(?:menggunakan|memakai|berbasis|melalui|dengan|lewat|dan|atau|untuk|pada|di|ke|dari|using|with|via|through|by|and|for|the|a|an|of|in|to)$/i;

const isL = c => !!c && /[\p{L}\p{N}]/u.test(c);
const rx = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* Tools the person listed under a software-like skill group are recognised as well. */
function ownTools(d) {
  return ((d && d.skill) || []).filter(g => /perangkat|lunak|tool|software|alat|aplikasi|teknologi|program|digital/i.test(g.kelompok || ''))
    .flatMap(g => (g.items || '').split(/[,;\n]/)).map(x => x.trim()).filter(x => x.length > 1);
}

CV.rumus = function (text, d) {
  const s = String(text || ''), n = s.length, tag = new Array(n).fill('');
  const has = {verb:false, tool:false, task:false, impact:false, num:false};
  const fill = (a, b, t) => { while (a < b && !isL(s[a]) && !/[$€]/.test(s[a])) a++; while (b > a && !isL(s[b - 1]) && !/[%)+²³]/.test(s[b - 1])) b--; for (let i = a; i < b; i++) tag[i] = t; return b > a; };
  let weak = '', r0 = 0, verb = '', m;

  if ((m = FILLER.exec(s))) { weak = 'filler'; verb = m[2]; r0 = m[0].length; }
  else if ((m = WEAK.exec(s))) { weak = 'lemah'; r0 = m[0].length; }
  else if ((m = /^[\p{L}-]+/u.exec(s))) {
    const w = m[0].toLowerCase();
    if (EN_ING.test(w)) { weak = 'ing'; verb = m[0]; r0 = w.length; }
    else if ((/^(me[mnlrwy]\p{L}{3,}|ber\p{L}{3,})$/u.test(w) && !NOT_VERB.has(w)) || ROOT_VERB.has(w) || EN_VERB.has(w) || /^[a-z]{3,}ed$/.test(w)) { verb = m[0]; r0 = w.length; has.verb = true; }
  }
  if (r0) fill(0, r0, weak ? 'weak' : 'verb');

  let a = r0, b = n;                     /* task region */
  const rest = s.slice(r0);
  if (verb && OUT_FIRST.test(verb)) {    /* result first: "Menurunkan X 10% melalui Y" */
    const h = HOW.exec(rest);
    const cut = h ? r0 + h.index : n;
    has.impact = fill(r0, cut, 'impact'); a = cut;
  } else if ((m = IMPACT.exec(rest)) && /\p{L}{3,}/u.test(rest.slice(m.index + m[0].length))) {
    b = r0 + m.index; has.impact = fill(b, n, 'impact');
  }
  fill(a, b, 'task');

  const mark = (i, len, t) => { if (i < r0) return; for (let k = i; k < i + len; k++) tag[k] = t; has[t] = true; };
  const tools = (list, flags) => { if (!list.length) return; const r = new RegExp(list.join('|'), flags); let x; while ((x = r.exec(s))) { if (!x[0]) { r.lastIndex++; continue; } if (!isL(s[x.index - 1]) && !isL(s[x.index + x[0].length])) mark(x.index, x[0].length, 'tool'); } };
  tools(TOOLS_CS, 'g'); tools(TOOLS_CI, 'gi');
  tools(ownTools(d).sort((x, y) => y.length - x.length).map(rx), 'gi');
  for (const x of s.matchAll(AFTER)) mark(x.index + x[0].length - x[1].length, x[1].replace(/[.,]+$/, '').length, 'tool');

  for (const x of s.matchAll(NUM)) {
    const v = x[0].trimEnd(), i = x.index, e = i + v.length;
    if (tag[i] === 'tool' || isL(s[i - 1]) || isL(s[e])) continue;        /* P6, 3D, SAP2000 */
    if (s[i - 1] === '-' && isL(s[i - 2])) continue;                      /* COVID-19 */
    if (/^(19|20)\d\d$/.test(v)) continue;                                /* a year is not a result */
    mark(i, v.length, 'num');
  }
  /* task counts when something remains besides numbers and "menggunakan <tool>" */
  let t = ''; for (let i = a; i < b; i++) t += tag[i] === 'num' ? ' ' : s[i];
  t = t.replace(AFTER, ' ').split(/[^\p{L}]+/u).filter(w => w && !LINK.test(w)).join(' ');
  has.task = /\p{L}{3,}/u.test(t);

  const seg = [];
  for (let i = 0; i < n; i++) { const l = seg[seg.length - 1]; if (l && l.t === tag[i]) l.s += s[i]; else seg.push({t:tag[i], s:s[i]}); }
  return {seg, has, weak, verb, n:CV.UNSUR.filter(u => has[u[0]]).length};
};

CV.rumusHtml = seg => seg.map(x => x.t ? `<span class="rm rm-${x.t}">${CV.esc(x.s)}</span>` : CV.esc(x.s)).join('');

/* One concrete next step, most valuable first. */
CV.rumusHint = function (r) {
  const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
  if (r.weak === 'lemah') return 'Pembuka ini lemah. Ganti dengan kata kerja langsung, misalnya Mengelola, Menyusun, atau Menganalisis.';
  if (r.weak === 'filler') return `Langsung mulai dengan “${cap(r.verb)}”.`;
  if (r.weak === 'ing') return 'Pakai bentuk lampau di awal, misalnya Managed, Led, atau Built.';
  if (!r.has.verb) return 'Awali dengan kata kerja, misalnya Memimpin, Menyusun, atau Merancang.';
  if (!r.has.num) return 'Tambahkan angka: persentase, nilai rupiah, jumlah, atau waktu.';
  if (!r.has.impact) return 'Tambahkan dampaknya, misalnya “sehingga …” atau “menurunkan …”.';
  if (!r.has.task) return 'Jelaskan caranya, misalnya “melalui …”.';
  if (!r.has.tool) return 'Sebutkan aplikasi, alat, atau dokumen yang dipakai bila relevan.';
  return '';
};

/* Builder: five inputs -> one sentence, parts already known. */
CV.rumusCompose = function (v) {
  const g = k => String(v[k] || '').trim().replace(/[.,;\s]+$/, ''), seg = [];
  const en = g('verb') && !/^(me|ber)/i.test(g('verb')) && (EN_VERB.has(g('verb').toLowerCase()) || /ed$/i.test(g('verb')));
  const put = (t, s, pre) => { if (!s) return; if (seg.length) seg.push({t:'', s:pre || ' '}); seg.push({t, s}); };
  const vb = g('verb'); put('verb', vb.charAt(0).toUpperCase() + vb.slice(1));
  put('task', g('task'));
  put('tool', g('tool'), seg.length ? (en ? ' using ' : ' menggunakan ') : '');
  put('impact', g('impact'), ', ');
  put('num', g('num'));
  if (seg.length) seg.push({t:'', s:'.'});
  return {seg, text:seg.map(x => x.s).join('')};
};
})();
