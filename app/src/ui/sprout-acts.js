/* Sprout's five acts (ui/sprout.js draws them): the moods of Figma's "Buddy 01 · Sprout" States, Happy, Very Happy, Hungry, Sad and
   Sleep, each a short scene that starts and ends at rest, so one can follow another.

   An act is timelines, as an animator keys a scene: key poses, with slow-in and slow-out between them. Each track is a channel of a
   bone, keys [ms, value, ease]; the ease is for the stretch from that key to the next, as in CSS: s (slow in and out, the default), io
   (stronger), o (losing speed: a rise), i (gathering it: a fall), bk (past the mark and back), l (even), h (held). Channels:
   root.x/y/r (the whole of it: y up is negative, r leans on its feet), torso.sx/sy (squash and stretch from the ground), head.x/y/r,
   face.x/y (the eyes and mouth across the hood, as it turns), mouth.sy, footL/footR.y/r, arms (both arms raised, degrees, up and out: past about 80 a hand goes behind the hood),
   armL/armR, leaves (both leaves drooped, degrees, tips down), stem.r. The leaves, the arms, the skirt and the head also follow through
   on springs (ui/sprout.js), so a timeline keys only the big moves.

   face: [ms, eyes, mouth], null keeping what was there. Eyes: open, look, worried, cry, sparkle, happy (^ ^), squint (> <), sleepy,
   drowsy, dizzy, shut, rest (asleep), sad, lid (half closed, a blink). Mouths: open, grin, o, pout, wail, wavy, line, cat.
   fx: the extras, on (1) or off (0) from a moment: spark (Very Happy's sparkles), bubble (Hungry's thought), zzz (Sleep's).

   The beats of each are in its comment. */

// a run of keys at a steady beat: from t, every step ms, the values in turn
const beat = (t, step, values, ease) => values.map((v, i) => [t + i * step, v, ease]);

export const ACTS = {
  /* Happy, "Hello!": a blink as it notices you, a crouch, a hop with its eyes shut in a smile, a squash as it lands, then it waves
     (the arm swinging from the shoulder, the body leaning with it, the head tilting the other way just after), giggles, and the arm
     drops back past its place and settles. */
  happy: {
    name: "Happy", ms: 3200,
    tracks: {
      "torso.sy": [[0, 1], [60, 1], [200, .95, "o"], [300, 1.07], [420, 1], [560, 1, "o"], [620, .9], [780, 1.03], [900, 1],
        [2240, 1], ...beat(2300, 90, [.965, 1.01, .965, 1.01, .975]), [2780, 1]],
      "torso.sx": [[0, 1], [60, 1], [200, 1.035, "o"], [300, .955], [420, 1], [560, 1, "o"], [620, 1.07], [780, .985], [900, 1],
        [2240, 1], ...beat(2300, 90, [1.02, .995, 1.02, .995, 1.012]), [2780, 1]],
      "root.y": [[0, 0], [200, 0, "o"], [400, -16, "i"], [560, 0]],
      "head.y": [[0, 0], [60, 0], [200, 1.5, "o"], [320, -1], [560, 0, "o"], [660, 1.2], [860, 0],
        [2280, 0], ...beat(2340, 90, [.8, -.3, .8, -.3, .4]), [2820, 0]],
      arms: [[0, 0], [60, 0], [200, -5, "o"], [340, 30], [560, 30], [800, 0]],
      armR: [[0, 0], [560, 0, "bk"], [820, 78], ...beat(1050, 230, [52, 78, 52, 78, 56]), [2200, 74, "io"], [2500, -10], [2680, 4], [2850, 0]],
      "root.r": [[0, 0], [820, 0], ...beat(1050, 230, [-1.6, 1.6, -1.6, 1.6, -1]), [2200, 0]],
      "head.r": [[0, 0], [900, 0], ...beat(1130, 230, [2.4, -2.4, 2.4, -2.4, 1.4]), [2300, 0]],
      "face.x": [[0, 0], [900, 0], ...beat(1130, 230, [-.8, .8, -.8, .8, 0])],
      leaves: [[0, 0], [200, 4], [400, -6], [700, 0]],
    },
    face: [[0, "open", "open"], [70, "lid"], [110, "shut"], [170, "lid"], [210, "open"], [300, "happy", "grin"], [700, "open", "open"],
      [1250, null, "grin"], [1700, null, "open"], [2200, "happy", "grin"], [2850, "open", "open"]],
  },

  /* Very Happy, "Yay!": eyes screwed up (> <) in a deep crouch, a launch that stretches it long, arms flung up and feet tucked, star
     eyes at the top of a big jump as the sparkles burst out each side, a heavy squash on landing and a bounce back, a second, smaller
     hop, then a cheer: arms pumping, little hops, the head wiggling, the sparkles pulsing; then it comes down to rest. */
  veryhappy: {
    name: "Very Happy", ms: 3400,
    tracks: {
      "torso.sy": [[0, 1], [40, 1, "io"], [260, .8, "o"], [330, 1.16], [480, 1], [640, 1], [820, 1.04, "o"], [880, .78], [1040, 1.06], [1180, .98],
        [1280, 1], [1360, .93, "o"], [1420, 1.08], [1560, 1], [1700, 1.02, "o"], [1760, .9], [1880, 1.02], [1980, 1],
        ...beat(2080, 100, [.97, 1.01, .97, 1.01, .97, 1.01, .98]), [2800, 1]],
      "torso.sx": [[0, 1], [40, 1, "io"], [260, 1.13, "o"], [330, .88], [480, 1], [640, 1], [820, .98, "o"], [880, 1.16], [1040, .96], [1180, 1.01],
        [1280, 1], [1360, 1.05, "o"], [1420, .94], [1560, 1], [1700, 1, "o"], [1760, 1.07], [1880, .99], [1980, 1],
        ...beat(2080, 100, [1.02, .995, 1.02, .995, 1.02, .995, 1.01]), [2800, 1]],
      "root.y": [[0, 0], [260, 0, "o"], [560, -72, "i"], [820, 0], [1360, 0, "o"], [1530, -26, "i"], [1700, 0], [2080, 0, "o"], [2180, -4.5, "i"],
        [2280, 0, "o"], [2380, -4.5, "i"], [2480, 0, "o"], [2580, -3, "i"], [2680, 0]],
      arms: [[0, 0], [40, 0, "io"], [260, -16, "o"], [380, 72], [820, 72, "o"], [920, 46], [1100, 54], [1360, 54, "o"], [1460, 72], [1700, 72, "o"],
        [1800, 60], ...beat(1980, 100, [72, 50, 74, 50, 74, 50, 70]), [2800, 70, "io"], [3150, -6], [3300, 2], [3400, 0]],
      "footL.y": [[0, 0], [330, 0], [450, -5], [700, -5], [820, 0], [1420, 0], [1480, -3], [1640, -3], [1700, 0]],
      "footR.y": [[0, 0], [330, 0], [450, -5], [700, -5], [820, 0], [1420, 0], [1480, -3], [1640, -3], [1700, 0]],
      "footL.r": [[0, 0], [330, 0], [450, -14], [700, -14], [820, 0]],
      "footR.r": [[0, 0], [330, 0], [450, 14], [700, 14], [820, 0]],
      "head.y": [[0, 0], [40, 0, "io"], [260, 3, "o"], [380, -2], [560, 0], [820, 0, "o"], [900, 3], [1100, 0]],
      "head.r": [[0, 0], [1980, 0], ...beat(2130, 200, [3, -3, 3, -2]), [2900, 0]],
      "face.x": [[0, 0], [1980, 0], ...beat(2130, 200, [-1, 1, -1, .6]), [2900, 0]],
      leaves: [[0, 0], [40, 0], [260, 10, "o"], [380, -12], [560, 0]],
    },
    face: [[0, "open", "open"], [50, "squint", "grin"], [330, "sparkle", "grin"], [820, "happy", "grin"], [1980, "happy", "grin"],
      [2180, null, "open"], [2380, null, "grin"], [2580, null, "open"], [2780, null, "grin"], [3000, "open", "open"]],
    fx: { spark: [[0, 0], [420, 1], [2900, 0]] },
  },

  /* Hungry, "Grumble…": the tummy rumbles (a quick shiver of the body), "oh!", then worried eyes and a wavy mouth; the hands go to the
     tummy and it looks down at it, then up and aside at the thought that pops up (the little dot, the bigger one, the cloud), and
     sways, wishing; it rumbles again, then a long sigh (breathing in, rising, then out, slumping, the leaves going limp) as the thought
     fades, and it perks up again. */
  hungry: {
    name: "Hungry", ms: 4600,
    tracks: {
      "torso.sy": [[0, 1], [120, 1, "l"], ...beat(165, 45, [.98, 1.01, .982, 1.008, .986, 1.005], "l"), [480, 1], [520, 1], [950, .97], [1450, .99],
        [2300, .99, "l"], ...beat(2345, 45, [.97, 1, .972, .998, .976], "l"), [2600, .99], [2900, .99, "io"], [3250, 1.05], [3750, .95], [4200, .99], [4600, 1]],
      "torso.sx": [[0, 1], [120, 1, "l"], ...beat(165, 45, [1.03, .985, 1.028, .988, 1.022, .992], "l"), [480, 1], [950, 1.015], [1450, 1.005],
        [2300, 1.005, "l"], ...beat(2345, 45, [1.025, 1, 1.022, 1.002, 1.018], "l"), [2600, 1.005], [2900, 1.005, "io"], [3250, .975], [3750, 1.03], [4200, 1.005], [4600, 1]],
      "root.x": [[0, 0], [120, 0, "l"], ...beat(165, 45, [.7, -.7, .6, -.5, .3], "l"), [400, 0], [2300, 0, "l"], ...beat(2345, 45, [.5, -.5, .4, -.3], "l"), [2550, 0]],
      "root.y": [[0, 0], [2900, 0, "io"], [3250, -2], [3750, 0]],
      "root.r": [[0, 0], [1500, 0], [1900, -1], [2300, .6], [2700, -.8], [3100, 0]],
      arms: [[0, 0], [480, 0, "io"], [950, -36], [1500, -34], [2300, -34, "o"], [2400, -42], [2700, -36], [2900, -36, "io"], [3250, -28], [3750, -12], [4300, 0]],
      "head.y": [[0, 0], [480, 0, "io"], [900, 2.5], [1000, 2.5, "o"], [1450, -1], [2900, -1, "io"], [3250, -3], [3750, 3], [4300, 0]],
      "head.r": [[0, 0], [1000, 0, "o"], [1450, 4], [2900, 4, "io"], [3250, 3], [3750, 0]],
      "face.x": [[0, 0], [1000, 0, "o"], [1450, 2.6], [3250, 2.6], [3750, 0]],
      "face.y": [[0, 0], [480, 0, "io"], [900, 2], [1000, 2, "o"], [1450, -2], [3250, -2], [3750, 1], [4300, 0]],
      leaves: [[0, 0], [480, 0], [1000, 8], [2000, 14], [3250, 10], [3750, 26], [4150, -5], [4450, 0]],
    },
    face: [[0, "open", "open"], [160, "look", "o"], [620, "worried", "wavy"], [2000, "shut"], [2110, "worried"], [2300, null, "o"],
      [2650, null, "wavy"], [3300, "sleepy", "line"], [3950, "open", "open"]],
    fx: { bubble: [[0, 0], [1100, 1], [3200, 0]] },
  },

  /* Sad, "Aww…": worried eyes and a pout, the leaves drooping slowly over the hood, the head sinking and tilting, then tears; three
     sobs (a catch of the breath that lifts it, a shudder, a wail), a sniff with its eyes shut tight, then the leaves come back up (past
     their place, and back) and it lifts its head, a little hopeful. */
  sad: {
    name: "Sad", ms: 4800,
    tracks: {
      leaves: [[0, 0], [100, 0, "io"], [700, 30], [1400, 58], [3800, 58, "io"], [4400, -8], [4700, 0]],
      "head.y": [[0, 0], [100, 0], [500, 1.5], [1100, 4.5], [1250, 4.5, "o"], [1350, 2.5], [1650, 4.5], [1900, 4.5, "o"], [2000, 2.5], [2300, 4.5],
        [2550, 4.5, "o"], [2650, 2.5], [2950, 4.5], [3300, 4.5, "o"], [3380, 3], [3600, 4], [3800, 4, "io"], [4400, -1.5], [4800, 0]],
      "head.r": [[0, 0], [500, 0], [1100, -3], [1250, -3, "o"], [1350, -4], [1650, -3], [1900, -3, "o"], [2000, -4.2], [2300, -3],
        [2550, -3, "o"], [2650, -4], [2950, -3], [3800, -3, "io"], [4400, 0]],
      "torso.sy": [[0, 1], [100, 1], [500, .98], [1100, .95], [1250, .95, "o"], [1350, .99], [1650, .95], [1900, .95, "o"], [2000, .99], [2300, .95],
        [2550, .95, "o"], [2650, .99], [2950, .95], [3300, .95, "o"], [3380, 1.03], [3600, .97], [3800, .97, "io"], [4400, 1.015], [4800, 1]],
      "torso.sx": [[0, 1], [500, 1.01], [1100, 1.025], [1250, 1.025, "o"], [1350, 1], [1650, 1.025], [1900, 1.025, "o"], [2000, 1], [2300, 1.025],
        [2550, 1.025, "o"], [2650, 1], [2950, 1.025], [3300, 1.025, "o"], [3380, .985], [3600, 1.015], [3800, 1.015, "io"], [4400, .995], [4800, 1]],
      "root.x": [[0, 0], [1350, 0, "l"], ...beat(1400, 50, [.5, -.5, .3], "l"), [1560, 0], [2000, 0, "l"], ...beat(2050, 50, [.5, -.5, .3], "l"),
        [2210, 0], [2650, 0, "l"], ...beat(2700, 50, [.5, -.5, .3], "l"), [2860, 0]],
      "root.y": [[0, 0], [4200, 0, "o"], [4450, -2.5], [4750, 0]],
      arms: [[0, 0], [300, 0], [1100, -8], [1250, -8, "o"], [1350, -4], [1650, -8], [1900, -8, "o"], [2000, -4], [2300, -8], [2550, -8, "o"],
        [2650, -4], [2950, -8], [3800, -8, "io"], [4400, 3], [4800, 0]],
      "face.y": [[0, 0], [500, 0], [1100, 1.5], [3800, 1.5], [4400, 0]],
    },
    face: [[0, "open", "open"], [90, "worried", "pout"], [900, "cry"], [1250, null, "wail"], [1600, null, "pout"], [1900, null, "wail"],
      [2250, null, "pout"], [2550, null, "wail"], [2900, null, "pout"], [3450, "sad"], [3720, "worried"], [4300, "open", "open"]],
  },

  /* Sleep, "Zzz": a big yawn (stretching up, arms out, eyes shut, mouth wide), a smack of the lips, heavy lids; the head nods down,
     jerks back up wide-eyed, nods again, and it is asleep: eyes closed, breathing slow and deep, the head rising and falling with it,
     the leaves hanging and swaying, the Zzz floating up one after another. Then it wakes: blinks, lifts its head, stretches, the
     leaves spring up. */
  sleep: {
    name: "Sleep", ms: 7000,
    tracks: {
      "torso.sy": [[0, 1], [100, 1, "io"], [650, 1.09], [900, 1.09, "io"], [1300, .99], [1450, 1], [2300, .97, "o"], [2420, 1.01], [2700, 1],
        [3500, .965], [4600, 1], [5700, .965], [6200, .975, "o"], [6500, 1.04], [6800, 1]],
      "torso.sx": [[0, 1], [100, 1, "io"], [650, .96], [900, .96, "io"], [1300, 1.005], [1450, 1], [2300, 1.012, "o"], [2420, .995], [2700, 1],
        [3500, 1.015], [4600, 1], [5700, 1.015], [6200, 1.01, "o"], [6500, .98], [6800, 1]],
      arms: [[0, 0], [100, 0, "io"], [650, 58], [900, 58, "io"], [1300, -4], [1500, 0], [2700, 0], [3500, -6], [6200, -6, "o"], [6450, 10], [6800, 0]],
      "head.y": [[0, 0], [100, 0, "io"], [650, -3], [900, -3, "io"], [1300, 0], [1450, 0, "io"], [2250, 4], [2300, 4, "o"], [2420, -1.5], [2700, 0, "io"],
        [3500, 5], [4600, 3.6], [5700, 5], [6200, 5, "bk"], [6600, 0]],
      "head.r": [[0, 0], [100, 0, "io"], [650, -3], [900, -3, "io"], [1300, 0], [1450, 0, "io"], [2250, 6], [2300, 6, "o"], [2420, -1], [2700, 0, "io"],
        [3500, 7], [6200, 7, "bk"], [6600, 0]],
      "face.y": [[0, 0], [1450, 0, "io"], [2250, 1.5], [2300, 1.5, "o"], [2420, 0], [2700, 0, "io"], [3500, 2], [6200, 2, "bk"], [6600, 0]],
      "mouth.sy": [[0, 1], [350, 1, "io"], [650, 1.2], [900, 1.2, "io"], [1050, 1]],
      leaves: [[0, 0], [100, 0, "io"], [650, -10], [900, -10, "io"], [1300, 0], [1450, 0, "io"], [2300, 22, "o"], [2420, 6], [2700, 6, "io"],
        [3500, 26], [4600, 24], [5700, 27], [6200, 27, "o"], [6550, -7], [6850, 0]],
      "stem.r": [[0, 0], [3500, 0], [4800, 2], [6000, -1], [6600, 0]],
    },
    face: [[0, "open", "open"], [150, "shut", "o"], [350, null, "wail"], [1050, "drowsy", "line"], [1150, null, "cat"], [1300, null, "line"],
      [1750, "sleepy"], [2050, "shut"], [2320, "open", "o"], [2700, "drowsy", "line"], [2950, "sleepy"], [3300, "rest"], [4500, null, "o"],
      [5200, null, "line"], [6200, "shut"], [6420, "lid"], [6480, "open", "open"], [6700, "lid"], [6740, "shut"], [6800, "lid"], [6840, "open"]],
    fx: { zzz: [[0, 0], [3400, 1], [6150, 0]] },
  },
};

/* each mood held still, as the frame's States draw it: what reduced motion shows while an act would play */
export const STILL = {
  idle: { eyes: "open", mouth: "open" },
  happy: { eyes: "open", mouth: "open" },
  veryhappy: { eyes: "happy", mouth: "grin", tracks: { arms: [[0, 66]] }, fx: { spark: [[0, 1]] } },
  hungry: { eyes: "worried", mouth: "pout", tracks: { arms: [[0, -36]], "head.r": [[0, 4]], "face.x": [[0, 2.6]], "face.y": [[0, -2]], leaves: [[0, 10]] }, fx: { bubble: [[0, 1]] } },
  sad: { eyes: "cry", mouth: "pout", tracks: { leaves: [[0, 58]], "head.y": [[0, 4.5]], "head.r": [[0, -3]], arms: [[0, -8]], "torso.sy": [[0, .96]] } },
  sleep: { eyes: "rest", mouth: "line", tracks: { leaves: [[0, 26]], "head.y": [[0, 5]], "head.r": [[0, 7]], "face.y": [[0, 2]], arms: [[0, -6]] }, fx: { zzz: [[0, 1]] } },
};
