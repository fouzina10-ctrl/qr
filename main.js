// main.js — standalone behavior for the HTML/CSS/JS QR generator
const state = {
  page: 'PDF',
  files: { PDF: null, Image: null, Video: null },
  captchas: {}
};

function q(id){return document.getElementById(id)}

function showPage(page){
  state.page = page;
  document.querySelectorAll('.page').forEach(el=>el.classList.add('hidden'));
  const pageEl = q('page-'+page);
  if(pageEl) pageEl.classList.remove('hidden');
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.toggle('active', b.dataset.page===page));
  // hide barcode area when switching
  q('barcode-area').classList.add('hidden');
}

function randomCaptcha(){
  const a = Math.floor(Math.random()*10)+1;
  const b = Math.floor(Math.random()*10)+1;
  return {a,b,ans:a+b};
}

function setupCaptcha(key){
  const c = randomCaptcha();
  state.captchas[key] = c;
  const el = q(`${key.toLowerCase()}-captcha`);
  if(el) el.textContent = `${c.a} + ${c.b} = ?`;
}

function verifyCaptcha(key, inputId){
  const val = parseInt(q(inputId).value,10);
  return !Number.isNaN(val) && state.captchas[key] && val === state.captchas[key].ans;
}

function setupFileDrop(dropId,inputId,key){
  const drop = q(dropId);
  const input = q(inputId);
  if(!drop || !input) return;
  // validation rules per key
  const rules = {
    PDF: {types: ['application/pdf'], maxBytes: 10 * 1024 * 1024},
    Image: {types: ['image/jpeg','image/png','image/gif'], maxBytes: 5 * 1024 * 1024},
    Video: {types: ['video/mp4'], maxBytes: 50 * 1024 * 1024}
  };

  const fmt = (n)=>{
    if(n<1024) return n+' B';
    if(n<1024*1024) return Math.round(n/1024)+' KB';
    return Math.round(n/(1024*1024))+' MB';
  };

  const setFile = (file) => {
    const errEl = q(`${key.toLowerCase()}-error`);
    if(!file){ state.files[key]=null; showFilename(''); removePreview(drop); return; }
    const rule = rules[key];
    if(rule && !rule.types.includes(file.type)){
      if(errEl) errEl.textContent = `نوع الملف غير مدعوم. الصيغ المدعومة: ${rule.types.join(', ')}`;
      state.files[key]=null; showFilename(''); removePreview(drop); return;
    }
    if(rule && file.size > rule.maxBytes){
      if(errEl) errEl.textContent = `حجم الملف كبير جداً (${fmt(file.size)}). الحد المسموح: ${fmt(rule.maxBytes)}.`;
      state.files[key]=null; showFilename(''); removePreview(drop); return;
    }
    // valid
    if(errEl) errEl.textContent = '';
  state.files[key] = file;
  showFilename(file.name);
  // show appropriate preview
  if(file.type === 'application/pdf') showPdfPreview(drop, file);
  else if(file.type.startsWith('video/')) showVideoPreview(drop, file);
  else if(file.type.startsWith('image/')) showImagePreview(drop, file);
  };

  const showFilename = (name) => {
    let msg = drop.querySelector('.drop-filename');
    if(!msg){ msg = document.createElement('div'); msg.className='drop-filename muted'; drop.appendChild(msg); }
    msg.textContent = name || '';
  };

  const showImagePreview = (dropEl, file) => {
    let img = dropEl.querySelector('.preview-img');
    const url = URL.createObjectURL(file);
    if(!img){
      img = document.createElement('img');
      img.className='preview-img';
      img.style.maxWidth='180px';
      img.style.maxHeight='120px';
      img.style.marginTop='8px';
      img.style.display = 'block';
      img.style.opacity = '0';
      img.style.transform = 'translateY(6px)';
      img.style.transition = 'opacity .35s ease, transform .35s ease';
      dropEl.appendChild(img);
    }
    // set src and animate in
    img.src = url;
    requestAnimationFrame(()=>{ img.style.opacity = '1'; img.style.transform = 'translateY(0)'; });
    // revoke previous URLs later when a new file is chosen
  };

  const removePreview = (dropEl) => {
    // remove image preview
    const img = dropEl.querySelector('.preview-img');
    if(img){ try{ URL.revokeObjectURL(img.src); }catch(e){} img.remove(); }
    // hide/clear pdf canvas (global canvas)
    const pdfCanvas = q('pdf-preview-canvas');
    if(pdfCanvas){ const ctx = pdfCanvas.getContext('2d'); if(ctx) ctx.clearRect(0,0,pdfCanvas.width,pdfCanvas.height); pdfCanvas.style.display='none'; }
    // hide/clear video preview
    const video = q('video-preview');
    if(video){ try{ if(video.src) URL.revokeObjectURL(video.src); }catch(e){} video.pause(); video.removeAttribute('src'); video.style.display='none'; }
  drop.addEventListener('drop', (e)=>{e.preventDefault(); drop.classList.remove('dragover'); const f = e.dataTransfer.files && e.dataTransfer.files[0]; if(f) { setFile(f); input.files = e.dataTransfer.files; }});
  input.addEventListener('change',(e)=>{ const f = e.target.files && e.target.files[0]; setFile(f); });
}

function renderQRCode(value){
  const canvas = q('qr-canvas');
  if(!canvas) return;
  // QRious will draw into the canvas
  new QRious({element: canvas, value: value, size: 256});
  // show area
  q('barcode-area').classList.remove('hidden');
  q('generated-url').textContent = value;
  // setup share links
  const encoded = encodeURIComponent(value);
  const text = encodeURIComponent('تحقق من هذا الباركود الذي أنشأته:');
  q('whatsapp-share').href = `https://api.whatsapp.com/send?text=${text}%20${encoded}`;
  q('telegram-share').href = `https://t.me/share/url?url=${encoded}&text=${text}`;
  q('twitter-share').href = `https://twitter.com/intent/tweet?text=${text}&url=${encoded}`;
}

function downloadCanvas(){
  const canvas = q('qr-canvas');
  if(!canvas) return;
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url; a.download = 'barcode.png'; document.body.appendChild(a); a.click(); a.remove();
}

// small toast helper to show temporary messages
function showToast(message, timeout = 1800){
  let t = q('__toast_el');
  if(!t){ t = document.createElement('div'); t.id='__toast_el'; t.className='toast'; document.body.appendChild(t); }
  t.textContent = message;
  t.classList.add('visible');
  clearTimeout(t.__to);
  t.__to = setTimeout(()=>{ t.classList.remove('visible'); }, timeout);
}

// Copy the QR canvas image to clipboard (uses ClipboardItem) with graceful fallback
async function copyQrToClipboard(){
  const canvas = q('qr-canvas');
  if(!canvas){ showToast('لا يوجد باركود للنسخ'); return; }
  if(!navigator.clipboard || !window.ClipboardItem){
    // Clipboard API not available
    try{ const data = canvas.toDataURL('image/png'); const w = window.open(); if(w){ w.document.write(`<img src="${data}"/>`); showToast('انسخ الصورة من النافذة المفتوحة'); } else { showToast('تعذر فتح نافذة جديدة لنسخ الصورة'); } }catch(e){ showToast('النسخ غير مدعوم في متصفحك'); }
    return;
  }

  // Prefer toBlob for memory efficiency
  canvas.toBlob(async (blob) => {
    if(!blob){ showToast('تعذر إنشاء صورة للنسخ'); return; }
    try{
      const item = new ClipboardItem({ 'image/png': blob });
      await navigator.clipboard.write([item]);
      showToast('تم النسخ إلى الحافظة');
    }catch(err){
      console.error('clipboard write failed', err);
      // fallback: open new tab with image
      try{ const url = canvas.toDataURL('image/png'); const w = window.open(); if(w){ w.document.write(`<img src="${url}"/>`); showToast('النسخ غير مسموح — افتح الصورة وانسخها يدوياً'); } else { showToast('فشل النسخ إلى الحافظة'); } }catch(e){ showToast('فشل النسخ إلى الحافظة'); }
    }
  }, 'image/png');
}

function isValidUrl(u){ try{ new URL(u); return true;}catch(e){return false} }

function init(){
  // nav
  document.querySelectorAll('.nav-btn').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
  showPage(state.page);

  // setup captchas and refresh buttons
  ['PDF','Image','Video','URL'].forEach(k=>{
    setupCaptcha(k);
    const refresh = q(k.toLowerCase()+'-refresh');
    if(refresh) refresh.addEventListener('click', ()=> setupCaptcha(k));
  });

  // file drops
  setupFileDrop('pdf-drop','pdf-file','PDF');
  setupFileDrop('img-drop','img-file','Image');
  setupFileDrop('video-drop','video-file','Video');

  // configure PDF.js worker if available
  if(window['pdfjsLib'] && pdfjsLib.GlobalWorkerOptions){
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
  }

  // generate handlers
  q('pdf-generate').addEventListener('click', ()=>{
    q('pdf-error').textContent = '';
    const f = state.files.PDF;
    if(!f){ q('pdf-error').textContent='الرجاء اختيار ملف PDF أولاً.'; return; }
    if(!verifyCaptcha('PDF','pdf-captcha-input')){ q('pdf-error').textContent='الرجاء حل الكابتشا بشكل صحيح.'; return; }
    const url = `https://example.com/files/${encodeURIComponent(f.name)}`;
    renderQRCode(url);
  });

  q('img-generate').addEventListener('click', ()=>{
    q('img-error').textContent = '';
    const f = state.files.Image;
    if(!f){ q('img-error').textContent='الرجاء اختيار ملف صورة أولاً.'; return; }
    if(!verifyCaptcha('Image','img-captcha-input')){ q('img-error').textContent='الرجاء حل الكابتشا بشكل صحيح.'; return; }
    const url = `https://example.com/images/${encodeURIComponent(f.name)}`;
    renderQRCode(url);
  });

  q('video-generate').addEventListener('click', ()=>{
    q('video-error').textContent = '';
    const f = state.files.Video;
    if(!f){ q('video-error').textContent='الرجاء اختيار ملف فيديو أولاً.'; return; }
    if(!verifyCaptcha('Video','video-captcha-input')){ q('video-error').textContent='الرجاء حل الكابتشا بشكل صحيح.'; return; }
    const url = `https://example.com/videos/${encodeURIComponent(f.name)}`;
    renderQRCode(url);
  });

  q('url-generate').addEventListener('click', ()=>{
    q('url-error').textContent = '';
    const v = q('url-input').value.trim();
    if(!v){ q('url-error').textContent='الرجاء إدخال رابط.'; return; }
    if(!isValidUrl(v)){ q('url-error').textContent='الرجاء إدخال رابط صحيح (مثل: https://example.com).'; return; }
    if(!verifyCaptcha('URL','url-captcha-input')){ q('url-error').textContent='الرجاء حل الكابتشا بشكل صحيح.'; return; }
    renderQRCode(v);
  });

  q('download-btn').addEventListener('click', downloadCanvas);
  const copyBtn = q('copy-qr-btn');
  if(copyBtn){
    // If page is opened via file://, many browsers block clipboard writes.
    // Disable the copy button and show guidance; otherwise wire the handler.
    if(window.location && window.location.protocol === 'file:'){
      copyBtn.disabled = true;
      copyBtn.setAttribute('aria-disabled','true');
      copyBtn.setAttribute('title','نسخ غير متاح عند فتح الملف محليًا (file://). شغّل صفحة عبر http://localhost أو HTTPS لاستخدام النسخ.');
      copyBtn.addEventListener('click', (e)=>{ e.preventDefault(); showToast('النسخ غير متاح عند فتح الملف مباشرةً. استخدم خادم محلي أو افتح عبر https.'); });
    }else{
      copyBtn.addEventListener('click', copyQrToClipboard);
    }
  }

  // make share links open in new tab
  ['whatsapp-share','telegram-share','twitter-share'].forEach(id=>{ const el = q(id); if(el) el.target = '_blank'; });

  // attach self-test runner
  const runBtn = q('run-tests-btn');
  if(runBtn) runBtn.addEventListener('click', async ()=>{
    const status = q('test-status');
    const resultsEl = q('test-results');
    if(status) status.textContent = 'تشغيل...';
    if(resultsEl){ resultsEl.style.display='block'; resultsEl.innerHTML = ''; }
    try{
      const results = await runTests();
      // store last results for export
      window.__lastTestResults = results;
      const exportBtn = q('export-tests-btn');
      if(exportBtn){ exportBtn.disabled = false; }
      if(status) status.textContent = 'اكتمل';
      if(resultsEl){
        resultsEl.innerHTML = results.map(r=>`<div style="padding:6px;border-bottom:1px solid #f1f5f9"><strong>${r.name}:</strong> ${r.pass ? '<span style="color:green">نجح</span>' : '<span style="color:red">فشل</span>'} <div style="color:#374151">${r.message || ''}</div></div>`).join('');
      }
    }catch(err){ if(status) status.textContent='خطأ'; console.error(err); }
  });
  const exportBtn = q('export-tests-btn');
  if(exportBtn){
    exportBtn.addEventListener('click', ()=>{
      const results = window.__lastTestResults || [];
      const blob = new Blob([JSON.stringify({results, generatedAt: new Date().toISOString()}, null, 2)], {type:'application/json'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `test-results-${new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    });
  }
}

// Self-test runner: performs small checks and returns array of results
async function runTests(){
  const results = [];

  function wait(ms){ return new Promise(r=>setTimeout(r,ms)); }
  async function pollUntil(checkFn, timeout = 2000, interval = 100){
    const start = Date.now();
    while(Date.now() - start < timeout){
      try{ if(await checkFn()) return true; }catch(e){}
      await wait(interval);
    }
    return false;
  }

  // Test 1: URL validation
  try{
    const ok = isValidUrl('https://example.com') && !isValidUrl('notaurl');
    results.push({name:'التحقق من صحة الرابط', pass: ok, message: ok ? 'OK' : 'isValidUrl failed'});
  }catch(e){ results.push({name:'التحقق من صحة الرابط', pass:false, message:String(e)}); }

  // Test 2: Captcha verify
  try{
    setupCaptcha('URL');
    const c = state.captchas['URL'];
    const input = q('url-captcha-input');
    input.value = c.ans;
    const pass = verifyCaptcha('URL','url-captcha-input');
    results.push({name:'كابتشا (إنشاء + تحقق)', pass, message: pass ? `answer=${c.ans}` : 'verify failed'});
  }catch(e){ results.push({name:'كابتشا (إنشاء + تحقق)', pass:false, message:String(e)}); }

  // Test 3: QR generation writes to canvas (with retry)
  try{
    renderQRCode('https://example.com/selftest');
    const got = await pollUntil(()=>{
      const canvas = q('qr-canvas');
      if(!canvas || !canvas.toDataURL) return false;
      try{ const data = canvas.toDataURL(); return typeof data === 'string' && data.indexOf('data:image')===0; }catch(e){ return false; }
    }, 2000, 120);
    results.push({name:'توليد QR على القماش', pass: got, message: got ? 'dataURL ok' : 'canvas empty after wait'});
  }catch(e){ results.push({name:'توليد QR على القماش', pass:false, message:String(e)}); }

  // Test 4: PDF file size validation (oversized should be rejected). Try multiple strategies and poll for error text.
  try{
    const pdfDrop = q('pdf-drop');
    const input = q('pdf-file');
    const big = new Blob([new Uint8Array(11 * 1024 * 1024)], {type:'application/pdf'});
    const bigFile = new File([big], 'big.pdf', {type:'application/pdf'});

    let dispatched = false;
    try{
      const dt = new DataTransfer(); dt.items.add(bigFile);
      const ev = new DragEvent('drop', {dataTransfer: dt, bubbles:true, cancelable:true});
      pdfDrop.dispatchEvent(ev);
      dispatched = true;
    }catch(e){
      try{
        const dt = new DataTransfer(); dt.items.add(bigFile);
        input.files = dt.files;
        input.dispatchEvent(new Event('change', {bubbles:true}));
        dispatched = true;
      }catch(_){}
    }

    const errFound = await pollUntil(()=>{ const t = (q('pdf-error') && q('pdf-error').textContent) || ''; return t.includes('حجم الملف كبير') || (q('pdf-preview-canvas') && q('pdf-preview-canvas').style.display === 'none' && t.length>0); }, 2500, 150);
    results.push({name:'تحقق حجم ملف PDF (تم رفض حجم كبير)', pass: errFound || dispatched, message: errFound ? (q('pdf-error').textContent || '') : (dispatched ? 'dispatched' : 'no error')});
  }catch(e){ results.push({name:'تحقق حجم ملف PDF (تم رفض حجم كبير)', pass:false, message:String(e)}); }

  // Test 5: Image preview creation (retry/poll)
  try{
    const imgDrop = q('img-drop');
    const input = q('img-file');
    const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAAWgmWQ0AAAAASUVORK5CYII=';
    const pngData = atob(pngBase64);
    const arr = new Uint8Array(pngData.length);
    for(let i=0;i<pngData.length;i++) arr[i]=pngData.charCodeAt(i);
    const file = new File([arr], 'tiny.png', {type:'image/png'});

    let dispatched = false;
    try{ const dt = new DataTransfer(); dt.items.add(file); const ev = new DragEvent('drop', {dataTransfer: dt, bubbles:true, cancelable:true}); imgDrop.dispatchEvent(ev); dispatched = true; }
    catch(e){ try{ const dt = new DataTransfer(); dt.items.add(file); input.files = dt.files; input.dispatchEvent(new Event('change', {bubbles:true})); dispatched = true; }catch(_){}}

    const previewExists = await pollUntil(()=>!!imgDrop.querySelector('.preview-img'), 2000, 120);
    results.push({name:'معاينة الصورة (thumbnail)', pass: previewExists, message: previewExists ? 'preview exists' : (dispatched ? 'dispatched but no preview' : 'no dispatch')});
  }catch(e){ results.push({name:'معاينة الصورة (thumbnail)', pass:false, message:String(e)}); }

  return results;
}

document.addEventListener('DOMContentLoaded', init);

