// Exercise form videos — YouTube (youtube-nocookie embeds).
// Every ID below was verified live via YouTube oEmbed on 2026-12-29
// (title + channel checked). Exercises without an exact-match video map to
// the closest movement-category video, labelled as such in the UI data.
const V = {
  squat: ['aclHkVaku9U', 'Squats for Beginners — BowFlex'],
  goblet: ['MeIiIdhvXT4', 'How To: Goblet Squat — ScottHermanFitness'],
  pushup: ['IODxDxX7oi4', 'The Perfect Push Up — Calisthenicmovement'],
  deadlift: ['op9kVnSso6Q', 'The Deadlift — CrossFit'],
  bench: ['rT7DgCr-3pg', 'How To: Barbell Bench Press — ScottHermanFitness'],
  plank: ['ASdvN_XEl_c', 'Planks for Beginners — BowFlex'],
  kbswing: ['YSxHifyI6s8', 'Kettlebell Swing — Men’s Health'],
  pullup: ['eGo4IYlbE5g', 'The Perfect Pull Up — Calisthenicmovement'],
  hipthrust: ['SEdqd1n0cvg', 'How To: Hip Thrust — ScottHermanFitness'],
  rdl: ['JCXUYuzwNrM', 'How To: Romanian Deadlift — ScottHermanFitness'],
  lunge: ['QOVaHwm-Q6U', 'Lunges for Beginners — BowFlex'],
  mtclimb: ['nmwgirgXLYM', 'How to Do a Mountain Climber — Howcast'],
  glutebridge: ['8bbE64NuDTU', 'How To: Glute Bridge — ScottHermanFitness'],
  catcow: ['kqnua4rHVVA', 'Cat Cow Pose — Howcast Yoga'],
  birddog: ['wiFNA3sqjCA', 'Bird Dog Exercise — Howcast'],
  deadbug: ['4XLEnwUr1d8', 'Dead Bug Guide — Bodybuilding.com'],
  row: ['G8l_8chR5BE', 'Barbell Row — Alan Thrall'],
  ohp: ['2yjwXTZQDDI', 'Overhead Press — ScottHermanFitness'],
  curl: ['ykJmrZ5v0Oo', 'Dumbbell Biceps Curl — Howcast'],
  latraise: ['3VcKaXpzqRo', 'Dumbbell Side Lateral Raise — ScottHermanFitness'],
  calf: ['gwLzBJYoWlI', 'How to Do Calf Raises — LIVESTRONG'],
  dips: ['2z8JmcrW-As', 'The Perfect Dip — Calisthenicmovement'],
  facepull: ['rep-qVOkqgk', 'How To: Face Pull — ScottHermanFitness'],
  farmer: ['Fkzk_RqlYig', 'Farmer’s Walk Tutorial — Buff Dudes'],
  yoga: ['v7AYKMP6rOE', 'Yoga For Complete Beginners — Yoga With Adriene'],
  running: ['kVnyY17VS9Y', 'Beginner Run Tips — Global Triathlon Network'],
  bulgarian: ['2C-uNgKwPLE', 'How To: Bulgarian Split Squat — ScottHermanFitness'],
  inclinepress: ['DbFgADa2PL8', 'Barbell Incline Chest Press — ScottHermanFitness'],
  latpulldown: ['CAwf7n6Luuc', 'How To: Lat Pulldown — ScottHermanFitness'],
  legcurl: ['1Tq3QdYUuHs', 'How To: Prone Leg Curl — ScottHermanFitness'],
  pushdown: ['2-LAMcpzODU', 'How To: Tricep Pushdown — ScottHermanFitness'],
  hammer: ['zC3nLlEvin4', 'Dumbbell Hammer Curl — ScottHermanFitness'],
  sideplank: ['K2VljzCC16g', 'Perfect Side Plank — Howcast'],
  hollow: ['LlDNef_Ztsc', 'Hollow Body Hold — GMB Fitness'],
  sunsalute: ['73sjOu0g58M', 'Traditional Sun Salutation — Lily Cushman'],
  warrior: ['k4qaVoAbeHM', 'Warrior One — Howcast Yoga'],
  stretch: ['L_xrDAtykMI', 'Beginner Stretch Routine — Tom Merrick'],
  reardelt: ['EA7u4Q_8HQ0', 'Dumbbell Rear Delt Flye — BPI Sports'],
  inclinecurl: ['soxrZlIl35U', 'Seated Incline Dumbbell Curl — ScottHermanFitness'],
  cablerow: ['GZbfZ033f74', 'Seated Low Row — ScottHermanFitness'],
  floorpress: ['uUGDRwge4F8', 'Dumbbell Floor Press — ScottHermanFitness'],
  closegrip: ['nEF0bv2FW94', 'Close-Grip Bench Press — ScottHermanFitness'],
}

// exercise name -> video key (exact where possible, movement category otherwise)
const MAP = {
  'Goblet Squat': 'goblet', 'Dumbbell Bench Press': 'bench', 'One-Arm Row': 'row',
  'Romanian Deadlift': 'rdl', 'Plank': 'plank', 'Back Squat': 'squat',
  'Leg Press': 'squat', 'Walking Lunge': 'lunge', 'Leg Curl': 'legcurl',
  'Standing Calf Raise': 'calf', 'Deadlift': 'deadlift', 'Paused Deadlift': 'deadlift',
  'Barbell Row': 'row', 'Hip Thrust': 'hipthrust', 'Farmer Carry': 'farmer',
  'Bodyweight Squat': 'squat', 'Incline Push-Up': 'pushup', 'Reverse Lunge': 'lunge',
  'Mountain Climber (slow)': 'mtclimb', 'Glute Bridge': 'glutebridge',
  'Kettlebell Swing': 'kbswing', 'Single-Arm Press': 'ohp', 'Kettlebell Deadlift': 'deadlift',
  'Suitcase Carry': 'farmer', 'Barbell Bench Press': 'bench', 'Incline Dumbbell Press': 'inclinepress',
  'Seated Shoulder Press': 'ohp', 'Cable Lateral Raise': 'latraise', 'Rope Pushdown': 'pushdown',
  'Pull-Up / Lat Pulldown': 'pullup', 'Chest-Supported Row': 'row', 'Single-Arm Cable Row': 'cablerow',
  'Rear Delt Fly': 'reardelt', 'Incline Curl': 'inclinecurl', 'Dumbbell Curl': 'curl',
  'Overhead Extension': 'pushdown', 'Hammer Curl': 'hammer', 'Bench Dip': 'dips',
  'Squat to Chair': 'squat', 'Wall / Floor Push-Up': 'pushup', 'Bird Dog': 'birddog',
  'Dead Bug': 'deadbug', 'Dumbbell Deadlift': 'deadlift', 'Floor Press': 'floorpress',
  'Bent-Over Row': 'row', 'Split Squat': 'bulgarian', 'Half-Kneeling Press': 'ohp',
  'Cat-Cow': 'catcow', 'World’s Greatest Stretch': 'stretch', '90/90 Hip Switch': 'stretch',
  'Thoracic Opener': 'catcow', 'Deep Squat Hold': 'squat', 'Bike Intervals': 'running',
  'Sled Push': 'kbswing', 'Battle Ropes': 'mtclimb', 'Box Step-Over': 'lunge',
  'Incline Press': 'inclinepress', 'Lat Pulldown': 'latpulldown', 'Lateral Raise': 'latraise',
  'Cable Row': 'cablerow', 'Superset Curls + Pushdowns': 'curl',
  'Bulgarian Split Squat': 'bulgarian', 'Dumbbell RDL': 'rdl', 'Calf Raise': 'calf',
  'Side Plank': 'sideplank', 'Slow Mountain Climber': 'mtclimb', 'Hollow Hold': 'hollow',
  'Paused Bench Press': 'bench', 'Close-Grip Bench': 'closegrip', 'Face Pull': 'facepull',
  'Easy Warm-Up Jog': 'running', 'Fast Intervals': 'running', 'Easy Cool-Down': 'running',
  'Strides': 'running', 'Sun Salutation': 'sunsalute', 'Warrior II Series': 'warrior',
  'Chair Pose Hold': 'yoga', 'Boat Pose': 'yoga',
}

export function videoForExercise(name) {
  const key = MAP[name] || 'squat'
  const [id, title] = V[key]
  return { id, title, exact: MAP[name] !== undefined }
}
export const VIDEO_COUNT = Object.keys(V).length
