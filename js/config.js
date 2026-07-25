/* ============================================================
   config.js — Constants, questions, and game data
   (Global namespace pattern — no import/export)
   ============================================================ */

window.QOF = window.QOF || {};

QOF.TIMING = {
  loaderMinMs: 3200,        // minimum loader display
  blackScreenMs: 1000,      // black before opening
  openingTotalMs: 10000,    // whole opening scene target
  noteLingerMs: 4000,       // each intro note stays
  bandageWaitWarnMs: 3000,  // heart nudge if bandage unused
  finalMsgMs: 10000,        // sad final message display
};

// Intro notes (Scene 2 instructions) — appear sequentially, each lingers then fades
QOF.INTRO_NOTES = [
  { text: "ملكة الزهور حزينة…", sub: "يجب إصلاح قلبها المكسور لإسعادها.", countdown: 4 },
  { text: "اسألي أصدقاءها الورود…", sub: "وأجيبي بشكل صحيح لتحصلي على ضمادات تساعد على شفاء القلب.", countdown: 0, button: "فهمت" },
];

// Questions — index is order. last is the final "chance" question.
QOF.QUESTIONS = [
  {
    id: "q1",
    text: "هل تضنين أن ياسين شخصاً خائناً؟",
    answers: [
      { text: "نعم", correct: false },
      { text: "لا", correct: true },
    ],
    correctMsg: "أحسنتِ 🌹 لقد حصلتِ على ضمادة جديدة.",
    wrongMsg: "الوردة تهتز بحزن… حاولي مرة أخرى.",
  },
  {
    id: "q2",
    text: "هل ياسين يغار عليك؟",
    answers: [
      { text: "لا", correct: false },
      { text: "قليلاً", correct: false },
      { text: "كثيراً لكنه يخفي ذلك كي لا تغضبي من رد فعله", correct: true },
    ],
    correctMsg: "أحسنتِ 🌹 لقد حصلتِ على ضمادة جديدة.",
    wrongMsg: "الوردة تهتز بحزن… حاولي مرة أخرى.",
  },
  {
    id: "q3",
    text: "هل حقاً ياسين يحبك؟",
    answers: [
      { text: "لا", correct: false },
      { text: "أظن ذلك", correct: false },
      { text: "أكثر مما تتخيلين", correct: true },
    ],
    correctMsg: "أحسنتِ 🌹 لقد حصلتِ على ضمادة جديدة.",
    wrongMsg: "الوردة تهتز بحزن… حاولي مرة أخرى.",
  },
  {
    id: "q4_final",
    text: "هل تظنين أنه يستحق فرصة أخيرة؟\nيقول إنه يعدك بأنه سيتغيّر ويصبح أفضل.",
    answers: [
      { text: "أبداً", correct: false, terminal: "sad" },
      { text: "ممكن", correct: true, terminal: "happy_path" },
    ],
    correctMsg: "شكراً لأنك منحتِني فرصة أخرى…\nأعدك أن أبذل كل ما أستطيع حتى أجعلك أسعد ملكة زهور في هذا العالم.",
    wrongMsg: "",
    isFinal: true,
  },
];

// Number of bandages needed to fully heal the heart = number of correct answers (4)
QOF.HEAL_STEPS = 4;

// Sad ending message lines (shown when "أبداً" chosen)
QOF.SAD_ENDING_LINES = [
  "أنا آسف جدًا…",
  "لم أرد أبدًا أن أراك هكذا.",
  "كنت أريد أن أراك سعيدة، لأنك تستحقين كل الخير.",
  "آمل أن أراك ناجحة وسعيدة في المستقبل وقد حققتِ أحلامك.",
  "أتمنى لك كل الخير.",
  "إلى اللقاء.",
  "أحبك..",
];

// Happy ending message (after heart fully healed)
QOF.HAPPY_ENDING_LINES = [
  "أحسنتِ صنعاً…",
  "لقد نجحتِ في إسعاد ملكة الزهور.",
  "وأتمنى من كل قلبي…",
  "أن تكون ملكة الزهور الحقيقية سعيدة أيضاً. 🥰",
];

// "ممكن" intermediate message before final bandage
QOF.MAYBE_INTERMEDIATE = [
  "شكراً لأنك منحتِني فرصة أخرى…",
  "أعدك أن أبذل كل ما أستطيع حتى أجعلك أسعد ملكة زهور في هذا العالم.",
];

// Opening phrase — typed word by word
QOF.OPENING_PHRASE = "يقال إن للزهور ملكة… لكنني أظن أن الزهور تتعلم الجمال منكِ";

QOF.FREEZE_LINE = "مهلاً لحظة… يبدو أن ملكة الزهور ليست سعيدة…";

/* ============================================================
   🎵 إعدادات الموسيقى — عدّل الأسماء فقط
   ضع ملفات أغانيك في مجلد music/ بنفس الأسماء التالية
   ============================================================ */
QOF.MUSIC = {
  scene1: "music/scene1.mp3",        // موسيقى المشهد الافتتاحي (البيانو)
  scene2_first: "music/scene2-first.mp3",   // الأغنية الأولى (لعبة القلب)
  scene2_second: "music/scene2-second.mp3", // الأغنية الثانية (النهاية السعيدة)
  volume: 0.5,                        // مستوى الصوت (0.0 إلى 1.0)
};
