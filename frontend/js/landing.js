const BODY_PARTS = [
  { id: 'chest', name: 'Chest', emoji: '💪', desc: 'Bench press, flyes, push-ups and more' },
  { id: 'back', name: 'Back', emoji: '🏗️', desc: 'Deadlifts, pull-ups, rows' },
  { id: 'legs', name: 'Legs', emoji: '🦵', desc: 'Squats, RDL, leg press, calves' },
  { id: 'shoulders', name: 'Shoulders', emoji: '🙌', desc: 'Overhead press, lateral raises, face pulls' },
  { id: 'arms', name: 'Arms', emoji: '💪', desc: 'Curls, skull crushers, pushdowns' },
  { id: 'core', name: 'Core', emoji: '🧱', desc: 'Plank, cable crunches, leg raises' },
  { id: 'glutes', name: 'Glutes', emoji: '🍑', desc: 'Hip thrust, Bulgarian split squat' },
  { id: 'calves', name: 'Calves', emoji: '🦶', desc: 'Seated raises, jump rope' },
  { id: 'warmup', name: 'Warm-up', emoji: '⭐', desc: 'Dynamic stretches and activation drills' },
];

async function loadInjuries() {
  const grid = document.getElementById('injuryGrid');
  try {
    const res = await fetch('/api/injuries');
    const injuries = await res.json();
    grid.innerHTML = injuries.map(inj => `
      <a class="card" href="/app.html?mode=rehab&injury=${inj.id}">
        <span class="card-emoji">${inj.emoji}</span>
        <div class="card-title">${inj.name}</div>
        <div class="card-meta">${inj.duration}</div>
        <div class="card-desc">${inj.description}</div>
      </a>
    `).join('');
  } catch {
    grid.innerHTML = [
      { id: 'acl', emoji: '🦵', name: 'ACL Tear', duration: '4–6 month program', description: 'Complete anterior cruciate ligament tear recovery program' },
      { id: 'knee', emoji: '🦴', name: 'Knee Replacement', duration: '3–4 month program', description: 'Total or partial knee replacement post-surgical recovery' },
      { id: 'shoulder', emoji: '🙋', name: 'Shoulder Surgery', duration: '3–5 month program', description: 'Rotator cuff repair or shoulder reconstruction recovery' },
      { id: 'spine', emoji: '🧠', name: 'Spinal Surgery', duration: '2–4 month program', description: 'Lumbar or cervical spinal surgery rehabilitation' },
      { id: 'ankle', emoji: '🦶', name: 'Ankle Sprain', duration: '4–8 week program', description: 'Grade I, II, or III ankle sprain recovery protocol' },
      { id: 'rotator', emoji: '💫', name: 'Rotator Cuff', duration: '3–6 month program', description: 'Rotator cuff tear or repair rehabilitation program' },
    ].map(inj => `
      <a class="card" href="/app.html?mode=rehab&injury=${inj.id}">
        <span class="card-emoji">${inj.emoji}</span>
        <div class="card-title">${inj.name}</div>
        <div class="card-meta">${inj.duration}</div>
        <div class="card-desc">${inj.description}</div>
      </a>
    `).join('');
  }
}

async function loadTrainerGrid() {
  const grid = document.getElementById('trainerGrid');
  let counts = {};
  try {
    const res = await fetch('/api/exercises');
    const data = await res.json();
    for (const [part, exs] of Object.entries(data)) counts[part] = exs.length;
  } catch {}

  grid.innerHTML = BODY_PARTS.map(bp => `
    <a class="bp-card" href="/app.html?mode=trainer&bodypart=${bp.id}">
      <div class="bp-emoji">${bp.emoji}</div>
      <div class="bp-name">${bp.name}</div>
      <div class="bp-count">${counts[bp.id] ? counts[bp.id] + ' exercises' : bp.desc}</div>
    </a>
  `).join('');
}

async function handleContact(e) {
  e.preventDefault();
  const form = e.target;
  const btn = form.querySelector('.btn-submit');
  const msg = form.querySelector('.form-msg');
  const name = form.name.value.trim();
  const email = form.email.value.trim();
  const subject = form.subject.value.trim();
  const message = form.message.value.trim();

  msg.className = 'form-msg';
  msg.textContent = '';

  if (!name || !email || !subject || !message) {
    msg.className = 'form-msg error';
    msg.textContent = 'Please fill in all fields.';
    return;
  }
  if (!email.includes('@')) {
    msg.className = 'form-msg error';
    msg.textContent = 'Please enter a valid email address.';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Sending...';

  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, subject, message })
    });
    const data = await res.json();
    if (data.success) {
      msg.className = 'form-msg success';
      msg.textContent = 'Message sent! We\'ll get back to you within 24 hours.';
      form.reset();
    } else {
      throw new Error(data.error || 'Server error');
    }
  } catch {
    msg.className = 'form-msg error';
    msg.textContent = 'Something went wrong. Please try again.';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Send Message';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadInjuries();
  loadTrainerGrid();
  const form = document.getElementById('contactForm');
  if (form) form.addEventListener('submit', handleContact);
});
