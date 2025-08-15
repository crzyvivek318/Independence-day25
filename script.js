// script.js - works for index.html and wish.html
const overlay = document.getElementById('overlay');
const person = document.getElementById('person');
const nameInput = document.getElementById('nameInput');
const bgMusic = document.getElementById('bgMusic');

document.body.classList.add('no-scroll');

// Slider (same in both pages)
let slides = [];
if (document.querySelectorAll('#slider img').length) {
  slides = document.querySelectorAll('#slider img');
  let idx = 0;
  setInterval(() => {
    slides.forEach((el, i) => el.classList.toggle('active', i === idx));
    idx = (idx + 1) % slides.length;
  }, 3000);
}

// Fireworks simple
(function() {
  const canvas = document.getElementById('fireworks');
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext('2d');
  let particles = [];
  function createFirework(){
    const x = Math.random()*canvas.width;
    const y = Math.random()*canvas.height/2;
    for(let i=0;i<25;i++){
      particles.push({
        x,y,
        dx:(Math.random()-0.5)*6,
        dy:(Math.random()-0.5)*6,
        r:Math.random()*3+1,
        c:`hsl(${Math.random()*360},100%,50%)`,
        life:Math.random()*30+30
      });
    }
  }
  function animate(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for(let i=particles.length-1;i>=0;i--){
      const p = particles[i];
      p.x += p.dx; p.y += p.dy; p.life--;
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fillStyle = p.c; ctx.fill();
      if (p.life<=0) particles.splice(i,1);
    }
    requestAnimationFrame(animate);
  }
  animate();
  setInterval(createFirework, 800);
})();

// Floating flowers (simple)
setInterval(() => {
  const f = document.createElement('div');
  f.innerText = '🌸';
  f.style.position = 'fixed';
  f.style.left = Math.random()*100 + 'vw';
  f.style.top = '-30px';
  f.style.fontSize = '20px';
  f.style.opacity = Math.random();
  f.style.transition = 'transform 5s linear';
  document.body.appendChild(f);
  setTimeout(()=> f.style.transform = 'translateY(110vh) rotate(360deg)', 50);
  setTimeout(()=> f.remove(), 5200);
}, 900);

// --- Helper: submit name to server ---
async function submitNameToServer(name) {
  try {
    const res = await fetch('/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ name })
    });
    // server redirects in browser if normal form; but here we asked for json
    if (res.ok) {
      const data = await res.json();
      // data.url contains /Wish/you/<code>/
      return data.url;
    } else {
      // fallback: if server redirected, location may be in res.url
      return null;
    }
  } catch (err) {
    console.error('submitName error', err);
    return null;
  }
}

// --- INDEX page: Start button ---
if (document.getElementById('startBtn')) {
  document.getElementById('startBtn').addEventListener('click', async () => {
    const name = nameInput.value.trim();
    if (!name) return alert('Kripya apna naam daalein!');
    // POST to server, get URL
    const url = await submitNameToServer(name);
    // Update UI immediately
    if (person) person.textContent = name;
    if (overlay) overlay.style.display = 'none';
    document.body.classList.remove('no-scroll');
    if (bgMusic) try { bgMusic.play(); } catch(e){}
    // if server returned url, navigate to it; else fall back to query param
    if (url) {
      window.location.href = url;
    } else {
      const shareUrl = window.location.origin + window.location.pathname + '?name=' + encodeURIComponent(name);
      window.history.replaceState(null, '', shareUrl);
      // show share buttons
      const sb = document.getElementById('shareBtn'); if (sb) sb.style.display = 'inline-block';
      const cb = document.getElementById('copyBtn'); if (cb) cb.style.display = 'inline-block';
    }
  });
}

// --- WISH page: on load fetch name by code ---
(function handleWishPage() {
  // if URL path contains /Wish/you/<code>/
  const parts = location.pathname.split('/').filter(Boolean);
  const wishIndex = parts.findIndex(p => p.toLowerCase() === 'wish');
  if (wishIndex !== -1 && parts[wishIndex+1] && parts[wishIndex+1].toLowerCase() === 'you' && parts[wishIndex+2]) {
    const code = parts[wishIndex+2];
    // fetch name from API
    fetch(`/api/wish/${code}`)
      .then(r => r.json())
      .then(data => {
        if (data && data.name) {
          if (person) person.textContent = data.name;
          // show share/copy buttons
          const sb = document.getElementById('shareBtn'); if (sb) sb.style.display = 'inline-block';
          const cb = document.getElementById('copyBtn'); if (cb) cb.style.display = 'inline-block';
          document.body.classList.remove('no-scroll');
          try { bgMusic && bgMusic.play(); } catch(e){}
        } else {
          // if not found, leave default
          console.warn('Wish not found');
        }
      })
      .catch(err => console.error('fetch wish err', err));
  }
})();

// --- Buttons: share, copy, change ---
const shareBtn = document.getElementById('shareBtn');
if (shareBtn) shareBtn.addEventListener('click', () => {
  const link = location.href;
  if (navigator.share) {
    navigator.share({ title: document.title, text: `Happy Independence Day!`, url: link })
      .catch(e => console.log('share failed', e));
  } else {
    // fallback: copy
    navigator.clipboard.writeText(link).then(()=> alert('Link copied!')).catch(()=> prompt('Copy this link', link));
  }
});
const copyBtn = document.getElementById('copyBtn');
if (copyBtn) copyBtn.addEventListener('click', () => {
  const link = location.href;
  navigator.clipboard.writeText(link).then(()=> alert('Link copied!')).catch(()=> prompt('Copy this link', link));
});
const changeBtn = document.getElementById('changeBtn');
if (changeBtn) changeBtn.addEventListener('click', () => {
  if (overlay) { overlay.style.display = 'flex'; document.body.classList.add('no-scroll'); }
});
