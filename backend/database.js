const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, '..', 'recoverx.db'));

db.exec(`PRAGMA journal_mode = WAL`);
db.exec(`PRAGMA foreign_keys = ON`);

db.exec(`
CREATE TABLE IF NOT EXISTS injuries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  emoji TEXT,
  duration TEXT,
  description TEXT
);

CREATE TABLE IF NOT EXISTS rehab_phases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  injury_id TEXT NOT NULL,
  phase_number INTEGER NOT NULL,
  label TEXT NOT NULL,
  week_range TEXT NOT NULL,
  FOREIGN KEY (injury_id) REFERENCES injuries(id)
);

CREATE TABLE IF NOT EXISTS rehab_exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phase_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  emoji TEXT,
  sets TEXT,
  muscle TEXT,
  description TEXT,
  steps TEXT,
  video_url TEXT,
  FOREIGN KEY (phase_id) REFERENCES rehab_phases(id)
);

CREATE TABLE IF NOT EXISTS trainer_exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  body_part TEXT NOT NULL,
  name TEXT NOT NULL,
  emoji TEXT,
  sets TEXT,
  muscle TEXT,
  difficulty TEXT DEFAULT 'intermediate',
  description TEXT,
  steps TEXT,
  video_url TEXT
);

CREATE TABLE IF NOT EXISTS progress_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_type TEXT NOT NULL,
  injury_id TEXT,
  body_parts TEXT,
  exercises_completed INTEGER DEFAULT 0,
  pain_score INTEGER,
  notes TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contact_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
`);

const countRow = db.prepare('SELECT COUNT(*) as c FROM injuries').get();
if (countRow.c === 0) {
  seedData();
}

function run(sql, params = []) {
  return db.prepare(sql).run(...params);
}

function seedData() {
  const injuries = [
    ['acl', 'ACL Tear', '🦵', '4–6 month program', 'Complete anterior cruciate ligament tear recovery program'],
    ['knee', 'Knee Replacement', '🦴', '3–4 month program', 'Total or partial knee replacement post-surgical recovery'],
    ['shoulder', 'Shoulder Surgery', '🙋', '3–5 month program', 'Rotator cuff repair or shoulder reconstruction recovery'],
    ['spine', 'Spinal Surgery', '🧠', '2–4 month program', 'Lumbar or cervical spinal surgery rehabilitation'],
    ['ankle', 'Ankle Sprain', '🦶', '4–8 week program', 'Grade I, II, or III ankle sprain recovery protocol'],
    ['rotator', 'Rotator Cuff', '💫', '3–6 month program', 'Rotator cuff tear or repair rehabilitation program'],
  ];

  for (const inj of injuries) {
    run('INSERT INTO injuries (id, name, emoji, duration, description) VALUES (?, ?, ?, ?, ?)', inj);
  }

  function phase(injury_id, phase_number, label, week_range) {
    return run(
      'INSERT INTO rehab_phases (injury_id, phase_number, label, week_range) VALUES (?, ?, ?, ?)',
      [injury_id, phase_number, label, week_range]
    ).lastInsertRowid;
  }

  function rex(phase_id, name, emoji, sets, muscle, description, steps) {
    run(
      'INSERT INTO rehab_exercises (phase_id, name, emoji, sets, muscle, description, steps, video_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [phase_id, name, emoji, sets, muscle, description, JSON.stringify(steps), null]
    );
  }

  function tex(body_part, name, emoji, sets, muscle, difficulty, description, steps) {
    run(
      'INSERT INTO trainer_exercises (body_part, name, emoji, sets, muscle, difficulty, description, steps, video_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [body_part, name, emoji, sets, muscle, difficulty, description, JSON.stringify(steps), null]
    );
  }

  // ACL
  const acl1 = phase('acl', 1, 'Acute Phase', 'Weeks 1–2');
  rex(acl1, 'Straight Leg Raises', '🦵', '3 × 15 reps', 'Quadriceps', 'Strengthens the quad without bending the knee — safe immediately post-op.', ['Lie flat on your back, one knee bent with foot flat.', 'Tighten the quad of the straight leg.', 'Slowly raise the straight leg to ~45°.', 'Hold 2 seconds, lower slowly. Repeat.']);
  rex(acl1, 'Ankle Pumps', '👟', '3 × 20 reps', 'Calves / Circulation', 'Promotes blood flow and reduces swelling in the lower leg after surgery.', ['Sit or lie with leg extended.', 'Flex foot up toward your shin as far as comfortable.', 'Point foot down away from you.', 'Repeat in a slow rhythmic pump.']);
  rex(acl1, 'Heel Slides', '🛌', '3 × 15 reps', 'Hamstrings / Range of Motion', 'Gently restores knee flexion range of motion in the early post-op phase.', ['Lie on your back, legs straight.', 'Slowly bend the operated knee, sliding heel toward your glutes.', 'Go as far as comfortable without pain.', 'Slide back out and repeat.']);

  const acl2 = phase('acl', 2, 'Strengthening Phase', 'Weeks 3–6');
  rex(acl2, 'Mini Squats', '🏋️', '3 × 12 reps', 'Quadriceps / Glutes', 'Builds lower limb strength with a safe, limited range of motion.', ['Stand with feet shoulder-width apart, hands on a chair for balance.', 'Slowly bend knees to about 45°.', 'Keep chest upright and knees over toes.', 'Press through heels to return to standing.']);
  rex(acl2, 'Step-Ups', '🪜', '3 × 10 each leg', 'Quadriceps / Glutes', 'Builds single-leg strength and balance critical for ACL recovery.', ['Stand in front of a step or low platform.', 'Step up with the operated leg, pressing through the heel.', 'Bring the other foot up to meet it.', 'Step down with control. Alternate lead leg each set.']);
  rex(acl2, 'Stationary Bike', '🚴', '15–20 min', 'Quads / Hamstrings / Cardio', 'Low-impact cardio that restores knee range of motion and rebuilds endurance.', ['Adjust seat height so the knee has a slight bend at the bottom of the pedal stroke.', 'Start at very low resistance.', 'Pedal smoothly at a comfortable pace.', 'Gradually increase time and resistance over weeks.']);

  const acl3 = phase('acl', 3, 'Functional Phase', 'Weeks 7–16');
  rex(acl3, 'Leg Press', '🏋️', '4 × 12 reps', 'Quadriceps / Hamstrings / Glutes', 'Heavy loaded knee extension in a safe, controlled environment.', ['Set the seat so knees are at ~90° when the platform is loaded.', 'Press the platform away by extending both legs.', 'Lower slowly through a controlled range.', 'Do not lock knees at the top.']);
  rex(acl3, 'Walking Lunges', '🚶', '3 × 10 each leg', 'Quads / Glutes / Balance', 'Develops single-leg strength and dynamic balance in preparation for sport.', ['Stand tall with feet together.', 'Step forward with one leg and lower the back knee toward the floor.', 'Keep front knee over ankle — not caving inward.', 'Push through the front heel to step forward into the next lunge.']);

  const acl4 = phase('acl', 4, 'Return to Sport', 'Weeks 17+');
  rex(acl4, 'Lateral Shuffles', '↔️', '3 × 30 sec', 'Quads / Glutes / Agility', 'Reintroduces lateral movement patterns required for sport-specific activities.', ['Stand in an athletic stance, knees slightly bent.', 'Shuffle laterally to the right for 5 meters.', 'Reverse direction and shuffle left.', 'Stay low and keep hips stable throughout.']);
  rex(acl4, 'Jogging Progression', '🏃', '2 × 5 min', 'Full Lower Body / Cardio', 'Gradual reintroduction of running to test joint stability and confidence.', ['Start with a brisk walk for 2 minutes to warm up.', 'Transition to a light jog on a flat surface.', 'Focus on even footstrike and relaxed stride.', 'Stop if pain or swelling occurs; walk back to base.']);

  // Knee Replacement
  const kn1 = phase('knee', 1, 'Acute Recovery', 'Weeks 1–2');
  rex(kn1, 'Ankle Pumps', '👟', '3 × 20 reps', 'Calves / Circulation', 'Prevents blood clots and reduces swelling — essential after joint replacement.', ['Lie in bed or sit with legs extended.', 'Flex both feet up toward shins.', 'Point feet away from you.', 'Perform in a slow, rhythmic motion every hour when awake.']);
  rex(kn1, 'Quad Sets', '💪', '3 × 15 reps', 'Quadriceps', 'Activates the quad muscle without moving the joint — first functional exercise post-op.', ['Lie flat with operated leg straight.', 'Place a small towel roll under the knee.', 'Tighten the quad by pushing the back of the knee into the towel.', 'Hold 5 seconds, release. Repeat.']);

  const kn2 = phase('knee', 2, 'Early Mobility', 'Weeks 3–6');
  rex(kn2, 'Assisted Walking', '🚶', '10–15 min 3×/day', 'Full Lower Body', 'Reestablishes normal gait pattern with the new joint under therapist or walker assistance.', ['Use a walker or crutches as directed by your surgeon.', 'Stand tall, look forward — not at your feet.', 'Step forward with operated leg, then bring the other leg through.', 'Increase distance daily as tolerated.']);

  const kn3 = phase('knee', 3, 'Strengthening', 'Weeks 7–12');
  rex(kn3, 'Leg Press', '🏋️', '3 × 15 reps', 'Quadriceps / Glutes', 'Safely builds strength in the replaced joint under controlled load.', ['Set seat so operated knee is at 90° with platform loaded.', 'Press through both heels to extend legs.', 'Keep motion smooth — do not lock knees.', 'Lower slowly and repeat.']);

  const kn4 = phase('knee', 4, 'Return to Activity', 'Weeks 13+');
  rex(kn4, 'Cycling', '🚴', '20–30 min', 'Quads / Hamstrings / Cardio', 'Low-impact activity that maintains joint mobility and cardiovascular fitness long-term.', ['Adjust bike seat so knee is almost fully extended at the bottom.', 'Pedal at low resistance, focusing on smooth circular motion.', 'Gradually increase resistance and duration each week.', 'Stop if you experience clicking, pain, or significant swelling.']);

  // Shoulder Surgery
  const sh1 = phase('shoulder', 1, 'Immobilization Phase', 'Weeks 1–2');
  rex(sh1, 'Pendulum Swings', '🔄', '3 × 1 min', 'Shoulder / Passive ROM', 'Uses gravity and gentle momentum to prevent stiffness without stressing the repair.', ['Lean forward, supporting yourself with the non-operated arm on a table.', 'Let the operated arm hang freely.', 'Gently swing it in small clockwise circles for 30 seconds.', 'Reverse direction. Never force range of motion.']);

  const sh2 = phase('shoulder', 2, 'Passive ROM Phase', 'Weeks 3–8');
  rex(sh2, 'Assisted Flexion', '🤝', '3 × 15 reps', 'Shoulder Flexion', 'Uses the good arm or a pulley to passively move the operated shoulder through its range.', ['Hold a cane or wand with both hands, shoulder-width apart.', 'Use the good arm to push the operated arm upward.', 'Guide to a comfortable angle — no forcing.', 'Slowly lower and repeat.']);

  const sh3 = phase('shoulder', 3, 'Strengthening Phase', 'Weeks 9–16');
  rex(sh3, 'Resistance Band Rows', '🏹', '3 × 15 reps', 'Rotator Cuff / Rhomboids / Rear Delt', 'Rebuilds the posterior shoulder muscles essential for rotator cuff stability.', ['Anchor a band at elbow height in front of you.', 'Hold with operated arm, elbow at 90°, palm facing in.', 'Pull elbow straight back, squeezing shoulder blades.', 'Slowly return and repeat. Keep wrist neutral.']);

  const sh4 = phase('shoulder', 4, 'Return to Sport', 'Weeks 17+');
  rex(sh4, 'Sport-Specific Drills', '🎯', '3 × 10 reps', 'Full Shoulder Complex', 'Gradually reloads the shoulder through sport-specific patterns under controlled conditions.', ['Perform light overhead movements relevant to your sport (throw, swing, press).', 'Start with very low load or no implement.', 'Focus on mechanics and pain-free movement.', 'Progress load and intensity over 4–6 weeks with therapist guidance.']);

  // Spinal Surgery
  const sp1 = phase('spine', 1, 'Acute Phase', 'Weeks 1–4');
  rex(sp1, 'Short Walks', '🚶', '5–10 min 4×/day', 'Core / Circulation', 'Gentle walking is the primary activity immediately after spinal surgery to prevent deconditioning.', ['Start with short walks of 5 minutes around the house.', 'Walk tall with shoulders back — do not hunch.', 'Increase duration by 2–3 minutes each day as tolerated.', 'Stop if leg pain, numbness, or sharp back pain occurs.']);

  const sp2 = phase('spine', 2, 'Mobility Phase', 'Weeks 5–8');
  rex(sp2, 'Gentle Knee-to-Chest', '🧘', '3 × 10 reps each leg', 'Lumbar / Hip Flexors', 'Gently mobilizes the lower spine and stretches lumbar muscles without load.', ['Lie on your back, knees bent, feet flat on the floor.', 'Slowly bring one knee toward your chest using both hands.', 'Hold 10–15 seconds, feeling a gentle stretch in the lower back.', 'Lower and switch legs. Keep the lower back relaxed throughout.']);

  const sp3 = phase('spine', 3, 'Core Stabilization', 'Weeks 9–16');
  rex(sp3, 'Bird-Dog', '🐦', '3 × 10 each side', 'Core / Lumbar Stabilizers', 'Foundational spinal stabilization exercise — trains the back without compression or load.', ['Start on hands and knees, wrists under shoulders, knees under hips.', 'Brace the core gently (do not hold breath).', 'Extend right arm and left leg simultaneously, keeping spine neutral.', 'Hold 3 seconds. Return slowly and switch sides.']);

  const sp4 = phase('spine', 4, 'Return to Activity', 'Weeks 17+');
  rex(sp4, 'Swimming / Aqua Therapy', '🏊', '20–30 min', 'Full Body / Decompression', 'Water reduces compressive load on the spine while providing resistance for full-body conditioning.', ['Enter the pool using the steps — do not dive.', 'Start with walking laps in chest-deep water.', 'Progress to breaststroke or freestyle, avoiding butterfly stroke.', 'Aim for 20–30 minutes 3 times per week.']);

  // Ankle Sprain
  const an1 = phase('ankle', 1, 'RICE Protocol', 'Days 1–7');
  rex(an1, 'RICE Protocol', '🧊', 'Every 2–3 hours', 'Ankle / Inflammation Control', 'Rest, Ice, Compression, Elevation — the gold-standard acute ankle sprain treatment protocol.', ['REST: Avoid weight bearing on the ankle for the first 24–48 hours.', 'ICE: Apply an ice pack wrapped in cloth for 15–20 minutes every 2–3 hours.', 'COMPRESS: Wrap ankle firmly (not tightly) with a compression bandage.', 'ELEVATE: Keep ankle raised above heart level when sitting or lying down.']);

  const an2 = phase('ankle', 2, 'Mobility Restoration', 'Weeks 2–3');
  rex(an2, 'Alphabet Circles', '🔤', '3 × 1 set each ankle', 'Ankle / Range of Motion', 'Restores full ankle mobility by tracing letters — engages all movement planes.', ['Sit in a chair with the ankle elevated slightly off the floor.', 'Using your big toe as a "pen", trace each letter of the alphabet.', 'Move only the ankle and foot — not the whole leg.', 'Perform slowly and deliberately through the full range of motion.']);

  const an3 = phase('ankle', 3, 'Strengthening & Balance', 'Weeks 4–6');
  rex(an3, 'Single Leg Balance', '🧍', '3 × 30 sec each leg', 'Ankle / Proprioception', 'Restores the proprioceptive neuromuscular control lost after ligament sprain.', ['Stand near a wall for safety.', 'Shift weight onto the injured ankle, lifting the other foot.', 'Hold balance for 30 seconds with eyes open.', 'Progress to eyes closed or a wobble board when comfortable.']);

  const an4 = phase('ankle', 4, 'Return to Sport', 'Weeks 7+');
  rex(an4, 'Agility Ladder', '🪜', '3 × 3 passes', 'Ankle / Agility / Coordination', 'Reintroduces rapid directional changes and ankle loading at sport-specific speed.', ['Lay an agility ladder flat on the ground.', 'Start with two-foot in-and-out pattern at a controlled pace.', 'Progress to single-leg hops and lateral shuffles through the ladder.', 'Increase speed only when previous patterns feel solid and pain-free.']);

  // Rotator Cuff
  const rc1 = phase('rotator', 1, 'Passive ROM Phase', 'Weeks 1–6');
  rex(rc1, 'Passive Range of Motion', '🔄', '3 × 15 reps', 'Shoulder / Passive Mobility', 'Therapist-assisted or self-assisted movement to prevent scar tissue and stiffness.', ['Lie on your back, operated arm at your side.', 'Use the opposite hand or a pulley to slowly lift the arm.', 'Guide to comfortable range — typically 90° forward flexion to start.', 'Lower slowly. Never force. Stop at any sharp pain.']);

  const rc2 = phase('rotator', 2, 'Active-Assisted Phase', 'Weeks 7–12');
  rex(rc2, 'External Rotation', '↩️', '3 × 15 reps', 'Infraspinatus / Teres Minor', 'Targets the external rotators of the rotator cuff — most commonly torn group.', ['Hold a light resistance band, elbow bent at 90°, at your side.', 'Keeping elbow tucked, rotate the forearm outward away from your body.', 'Go to comfortable range — typically 45° to start.', 'Slowly return to start. Never let elbow flare away from the ribs.']);

  const rc3 = phase('rotator', 3, 'Strengthening Phase', 'Weeks 13–20');
  rex(rc3, 'Full Can Exercise', '🥫', '3 × 15 reps', 'Supraspinatus', 'Directly loads the supraspinatus — the most commonly repaired rotator cuff muscle.', ['Stand with a light dumbbell in the operated hand.', 'Rotate arm so thumb points upward (like holding a full can).', 'Raise arm to 30° forward of your body (scapular plane) to shoulder height.', 'Lower slowly in 3 seconds. Stop if pain is felt at front of shoulder.']);

  const rc4 = phase('rotator', 4, 'Return to Sport', 'Weeks 21+');
  rex(rc4, 'Throwing Progression', '⚾', '3 × 10 throws', 'Full Rotator Cuff / Shoulder', 'Graduated return-to-throwing program for athletes post rotator cuff repair.', ['Start with short-distance toss (10 meters) at low effort (50%).', 'Use full throwing mechanics — wind-up, stride, follow-through.', 'Increase distance by 5 meters per session only when pain-free.', 'Communicate any anterior shoulder pain to your therapist immediately.']);

  // TRAINER EXERCISES
  // Chest
  tex('chest', 'Barbell Bench Press', '🏋️', '4 × 8 reps', 'Pectoralis Major', 'advanced', 'The foundational chest compound movement for building raw pushing strength and mass.', ['Lie on the bench, feet flat on floor. Grip bar slightly wider than shoulder-width.', 'Unrack the bar and lower it to mid-chest in a controlled arc.', 'Touch the chest lightly — do not bounce.', 'Press explosively back to lockout, keeping shoulder blades retracted.']);
  tex('chest', 'Incline Dumbbell Press', '📐', '3 × 10 reps', 'Upper Pectoralis / Anterior Delt', 'intermediate', 'Targets the upper chest and gives each arm independent range of motion.', ['Set bench to 30–45°. Hold dumbbells at chest level, palms forward.', 'Press both dumbbells upward and slightly inward at the top.', 'Lower slowly until elbows are at 90° and you feel a chest stretch.', 'Press back up without letting wrists bend backward.']);
  tex('chest', 'Cable Flyes', '🔁', '3 × 12 reps', 'Pectoralis Major / Inner Chest', 'intermediate', 'Isolates the chest through a wide arc with constant cable tension throughout.', ['Set cables to shoulder height. Stand in the middle, slight forward lean.', 'Hold handles with slight elbow bend — keep this angle throughout.', 'Bring hands together in a wide arc, squeezing chest at the center.', 'Slowly reverse the arc back to start — feel the full stretch.']);
  tex('chest', 'Push-Ups', '💪', '3 × 15 reps', 'Pectoralis / Triceps / Core', 'beginner', 'The foundational bodyweight chest exercise — builds real pressing strength anywhere.', ['Start in a high plank: hands slightly wider than shoulders, body straight.', 'Lower chest toward the floor, keeping elbows at 45° from body.', 'Touch chest to floor or get as close as possible.', 'Push explosively back up, fully extending arms at the top.']);

  // Back
  tex('back', 'Deadlift', '🏋️', '4 × 5 reps', 'Erector Spinae / Glutes / Hamstrings / Lats', 'advanced', 'The king of posterior chain exercises — builds full-body strength from the floor.', ['Stand with bar over mid-foot, shoulder-width stance.', 'Hinge at hips, grip bar just outside legs. Flatten the back, chest up.', 'Drive through the floor. Bar travels straight up against the shins/thighs.', 'Lock out hips and knees simultaneously at the top. Lower with control.']);
  tex('back', 'Pull-Ups', '🔼', '4 × 8 reps', 'Latissimus Dorsi / Biceps / Rear Delt', 'intermediate', 'The best bodyweight lat exercise — builds width and grip strength simultaneously.', ['Hang from a bar with an overhand grip, slightly wider than shoulders.', 'Retract shoulder blades and depress shoulders before pulling.', 'Pull elbows down and back until chin clears the bar.', 'Lower slowly in a 3-second negative. Fully extend arms at the bottom.']);
  tex('back', 'Seated Cable Row', '🎣', '4 × 10 reps', 'Middle Trapezius / Rhomboids / Lats', 'beginner', 'Builds mid-back thickness with excellent muscle tension throughout the movement.', ['Sit upright, feet on footplate, slight knee bend. Grab the handle.', 'Start with arms extended and back straight — slight forward lean.', 'Pull handle to lower sternum, driving elbows back past the torso.', 'Squeeze shoulder blades at end range. Return slowly with arms fully extended.']);

  // Legs
  tex('legs', 'Barbell Back Squat', '🏋️', '4 × 6 reps', 'Quadriceps / Glutes / Hamstrings', 'advanced', 'The foundational lower body compound lift for building leg mass and strength.', ['Bar on upper traps, feet shoulder-width with toes slightly out.', 'Break at hips and knees simultaneously, sitting back and down.', 'Descend until thighs are parallel to floor or below — keep chest tall.', 'Drive through the whole foot back to standing. Keep knees tracking over toes.']);
  tex('legs', 'Romanian Deadlift', '🏗️', '3 × 10 reps', 'Hamstrings / Glutes / Erectors', 'intermediate', 'Isolates the hamstrings through a full hip-hinge with a massive stretch.', ['Stand with bar at hip level, soft knee bend, double overhand grip.', 'Push hips back and hinge forward, bar slides down thighs.', 'Lower until a strong hamstring stretch is felt — typically mid-shin level.', 'Drive hips forward to return. Squeeze glutes at the top.']);
  tex('legs', 'Leg Press', '🦵', '4 × 12 reps', 'Quadriceps / Glutes', 'beginner', 'High-volume quad builder in a safe, supported position — great for hypertrophy.', ['Set seat so knees are at 90° with platform loaded.', 'Feet shoulder-width on platform at mid-height.', 'Push platform away by extending legs — do not lock knees at top.', 'Lower slowly until knees are at 90°. Do not let lower back round off the seat.']);
  tex('legs', 'Standing Calf Raises', '🦶', '4 × 15 reps', 'Gastrocnemius / Soleus', 'beginner', 'The primary calf isolation exercise — builds ankle stability and lower leg size.', ['Stand on the edge of a step with heels hanging off.', 'Start in a full calf stretch, heels dropped below step level.', 'Rise onto tiptoes as high as possible, squeezing calves at the top.', 'Lower slowly in a 3-second negative back to the stretched position.']);

  // Shoulders
  tex('shoulders', 'Overhead Press', '🏋️', '4 × 6 reps', 'Anterior Delt / Triceps / Upper Traps', 'advanced', 'The foundational shoulder compound — builds pressing strength and shoulder mass.', ['Hold bar at shoulder height, just outside shoulder-width grip.', 'Brace core, squeeze glutes. Press bar straight up, slightly back to clear face.', 'Lock arms out at top — bar directly over mid-foot when viewed from side.', 'Lower with control to collar bone. Elbows stay forward, not flared wide.']);
  tex('shoulders', 'Lateral Raises', '↔️', '3 × 15 reps', 'Medial Deltoid', 'beginner', 'Isolates the medial delt to build shoulder width — the key to a wider physique.', ['Hold light dumbbells at sides, slight bend in elbows.', 'Raise arms out to the sides in a wide arc to shoulder height.', 'Lead with elbows, not wrists — imagine pouring water from a jug.', 'Lower slowly in 3 seconds. Never swing or use momentum.']);
  tex('shoulders', 'Face Pulls', '🧲', '3 × 15 reps', 'Rear Delt / External Rotators / Rhomboids', 'beginner', 'Critical for shoulder health — targets the rear delt and external rotators often neglected in pressing-heavy programs.', ['Set cable at face height with a rope attachment.', 'Grip rope with thumbs pointing back, pull toward your face.', 'Separate the rope as you pull, bringing hands to either side of your head.', 'Squeeze rear delts hard at peak contraction. Control the return.']);

  // Arms
  tex('arms', 'Barbell Curl', '💪', '4 × 10 reps', 'Biceps Brachii', 'intermediate', 'The classic bicep mass builder — allows the most loading of any bicep exercise.', ['Hold bar with underhand grip, shoulder-width. Stand tall, elbows at sides.', 'Curl the bar up in a smooth arc, keeping upper arms stationary.', 'Squeeze hard at the top — biceps fully contracted.', 'Lower slowly in 3 seconds back to full extension.']);
  tex('arms', 'Hammer Curl', '🔨', '3 × 12 reps', 'Brachialis / Brachioradialis / Biceps', 'beginner', 'Neutral grip hits the brachialis and forearm — builds arm thickness and grip.', ['Hold dumbbells at sides with a neutral grip (palms facing in).', 'Keep elbows pinned to sides throughout the movement.', 'Curl the dumbbell up keeping the wrist neutral the whole way.', 'Lower slowly. Do not rotate the wrist at any point.']);
  tex('arms', 'Skull Crushers', '💀', '3 × 10 reps', 'Triceps (Long Head)', 'intermediate', 'The best long-head tricep isolation — builds the bulk of the upper arm.', ['Lie on bench, hold EZ-bar with narrow grip, arms extended overhead.', 'Lower bar by bending only at the elbows — upper arms stay vertical.', 'Bar comes to forehead level or just behind the head.', 'Extend arms back to start. Keep the upper arms absolutely stationary.']);
  tex('arms', 'Tricep Pushdown', '⬇️', '4 × 12 reps', 'Triceps (All Three Heads)', 'beginner', 'Isolates all three tricep heads with constant tension from the cable.', ['Set cable high with a straight bar or rope attachment.', 'Grip bar, elbows at sides at 90°. Hinge very slightly forward.', 'Push bar down by extending elbows — upper arms stay stationary.', 'Lock out at the bottom, squeeze triceps. Return to 90° with control.']);

  // Core
  tex('core', 'Plank', '🧱', '3 × 45 sec', 'Transverse Abdominis / Obliques / Erectors', 'beginner', 'The foundational core stability exercise — builds anti-extension strength throughout the trunk.', ['Start in a forearm plank: elbows under shoulders, body in a straight line.', 'Brace core as if about to take a punch — do not hold breath.', 'Keep hips level — do not let them sag or pike up.', 'Hold for the duration. Breathe steadily throughout.']);
  tex('core', 'Cable Crunches', '🔩', '3 × 15 reps', 'Rectus Abdominis', 'intermediate', 'Allows progressive overload on the abs unlike bodyweight crunches.', ['Kneel in front of a high pulley with a rope attachment.', 'Hold rope at sides of head, elbows tucked in.', 'Crunch down by flexing the spine — pull the rib cage toward the pelvis.', 'Fully contract abs at the bottom. Return slowly — do not just sit up.']);
  tex('core', 'Hanging Leg Raises', '🪝', '3 × 12 reps', 'Lower Abs / Hip Flexors', 'advanced', 'Targets the lower abs and hip flexors with a demanding hanging position.', ['Hang from a pull-up bar with a shoulder-width overhand grip.', 'Start with legs straight and hanging.', 'Raise legs by flexing hips, keeping legs as straight as possible.', 'Raise to 90° or beyond if able. Lower with control — no swinging.']);

  // Glutes
  tex('glutes', 'Hip Thrust', '🍑', '4 × 10 reps', 'Gluteus Maximus', 'intermediate', 'The most effective glute isolation exercise — produces the highest EMG activation of any glute movement.', ['Sit on the floor with upper back against a bench, barbell across hips.', 'Feet flat, hip-width apart. Drive through heels to lift the hips.', 'Push hips to the ceiling until thighs are parallel to floor.', 'Squeeze glutes hard at the top for 1–2 seconds. Lower with control.']);
  tex('glutes', 'Bulgarian Split Squat', '🦵', '3 × 8 each leg', 'Glutes / Quads / Balance', 'advanced', 'The king of single-leg glute and quad development — brutal but effective.', ['Stand 2 feet in front of a bench. Place rear foot on bench behind you.', 'Front foot forward enough that front shin stays vertical when descending.', 'Lower until rear knee nearly touches the floor.', 'Drive through front heel to return. Lean slightly forward to bias glutes.']);

  // Calves
  tex('calves', 'Seated Calf Raise', '💺', '4 × 15 reps', 'Soleus', 'beginner', 'Targets the soleus (deep calf) that the standing version misses — essential for full calf development.', ['Sit on a calf raise machine with pads resting on lower thighs.', 'Balls of feet on the footplate, heels hanging free.', 'Drop heels to full stretch, then rise to maximum plantar flexion.', 'Pause at the top for 1 second. Lower in 3 seconds.']);
  tex('calves', 'Jump Rope', '🪢', '3 × 2 min', 'Gastrocnemius / Soleus / Coordination', 'beginner', 'Builds calf endurance, coordination, and cardiovascular fitness simultaneously.', ['Hold handles at hip height, rope behind you.', 'Swing rope over your head and jump with both feet just as it reaches the floor.', 'Land softly on the balls of your feet — minimal jump height needed.', 'Build up to consistent rhythm. Rest 30 seconds between 2-minute rounds.']);

  // Warmup
  tex('warmup', 'Dynamic Leg Swings', '🦵', '2 × 15 each leg', 'Hip Flexors / Glutes / Hamstrings', 'beginner', 'Activates the hip muscles and increases range of motion for leg-dominant workouts.', ['Stand next to a wall, one hand on it for balance.', 'Swing the outside leg forward and back in a controlled arc.', 'Gradually increase the range of motion with each swing.', 'Switch sides. Then swing laterally across the body and out.']);
  tex('warmup', 'Arm Circles', '🔄', '2 × 20 reps', 'Shoulders / Rotator Cuff', 'beginner', 'Lubricates the shoulder joint and activates the rotator cuff before upper body work.', ['Stand with arms extended out to sides at shoulder height.', 'Make small circles forward for 10 reps.', 'Gradually increase circle size.', 'Reverse direction. Then do 10 large backward circles.']);
  tex('warmup', 'Cat-Cow Stretch', '🐱', '2 × 10 reps', 'Spine / Core / Hip Flexors', 'beginner', 'Mobilizes the entire spine and activates the deep core — essential before any workout.', ['Start on hands and knees, wrists under shoulders, knees under hips.', 'CAT: Exhale and round the spine up toward the ceiling, tucking pelvis and chin.', 'COW: Inhale and drop the belly toward the floor, lifting chest and tailbone.', 'Flow between positions smoothly, breathing with each movement.']);
  tex('warmup', 'Jumping Jacks', '⭐', '2 × 30 reps', 'Full Body / Cardio', 'beginner', 'A classic full-body warm-up that raises heart rate, body temperature, and coordination.', ['Stand with feet together, arms at sides.', 'Jump feet out to slightly wider than shoulder-width.', 'Simultaneously raise arms overhead — hands nearly touch at the top.', 'Jump feet back together and lower arms. Maintain a consistent rhythm.']);

  console.log('Database seeded with all injuries, phases, exercises, and trainer data.');
}

module.exports = db;
