import type { FunnelLanguage } from "../types";

type TemplateStep = {
  title: string;
  body: string;
  button_label: string;
};

export type FunnelTemplate = {
  id: string;
  brand: string;
  game: string;
  color: string;
  cover: string;
  logo: string | null;
  steps: Record<FunnelLanguage, readonly [TemplateStep, TemplateStep, TemplateStep]>;
};

export const funnelTemplates = [
  {
    id: "nex11-tower-crash",
    brand: "Nex11",
    game: "Tower Crash",
    color: "#3569eb",
    cover: "/funnel-templates/nex11/cover.webp",
    logo: "/funnel-templates/nex11/logo.png",
    steps: {
      en: [
        { title: "Meet Tower Crash", body: "One tower, one block at a time. Get to know Nex11’s stacking game before your first round.", button_label: "See how it works" },
        { title: "Stack, settle, or stop", body: "Watch the moving block, then tap to place it. The tower grows with each successful placement. Read the in-game rules to see when a round ends and when you can stop.", button_label: "Get help getting started" },
        { title: "Talk Tower Crash with Nex11", body: "Ask the Nex11 team where to find Tower Crash, how the controls work, or where to read the full rules.", button_label: "Chat with Nex11 on WhatsApp" },
      ],
      ur: [
        { title: "ٹاور کریش سے تعارف", body: "ایک ٹاور، ایک وقت میں ایک بلاک۔ پہلا راؤنڈ شروع کرنے سے پہلے Nex11 کے اس گیم کو جانیں۔", button_label: "طریقہ دیکھیں" },
        { title: "بلاک رکھیں اور ٹاور بنائیں", body: "حرکت کرتے بلاک کو دیکھیں اور اسے رکھنے کے لیے ٹیپ کریں۔ ہر کامیاب کوشش سے ٹاور بلند ہوتا ہے۔ راؤنڈ ختم ہونے اور رکنے کے اصول گیم میں پڑھیں۔", button_label: "شروع کرنے میں مدد لیں" },
        { title: "ٹاور کریش کے بارے میں پوچھیں", body: "Nex11 کی ٹیم سے پوچھیں کہ گیم کہاں ملے گا، کنٹرول کیسے کام کرتے ہیں اور مکمل اصول کہاں دیکھ سکتے ہیں۔", button_label: "واٹس ایپ پر Nex11 سے بات کریں" },
      ],
    },
  },
  {
    id: "pulse999-dragon-tiger",
    brand: "Pulse999",
    game: "Dragon Tiger",
    color: "#2477e8",
    cover: "/funnel-templates/pulse999/cover.webp",
    logo: "/funnel-templates/pulse999/logo.png",
    steps: {
      en: [
        { title: "Dragon Tiger, card by card", body: "Two sides and a two-card reveal. Get a quick look at Dragon Tiger on Pulse999.", button_label: "See the card reveal" },
        { title: "Compare the two cards", body: "Dragon and Tiger each receive one card. The higher rank determines the winning side. Equal ranks are a tie. Check the table rules for how ranks and ties are handled.", button_label: "Ask about the table" },
        { title: "Find Dragon Tiger on Pulse999", body: "The Pulse999 team can help you find the game or explain the table options and rules.", button_label: "Chat with Pulse999 on WhatsApp" },
      ],
      ur: [
        { title: "ڈریگن ٹائیگر سے تعارف", body: "دو طرفیں اور دو کارڈ۔ Pulse999 پر ڈریگن ٹائیگر کے کھیلنے کا طریقہ جانیں۔", button_label: "کارڈز کا طریقہ دیکھیں" },
        { title: "دونوں کارڈ کا موازنہ کریں", body: "ڈریگن اور ٹائیگر کو ایک ایک کارڈ ملتا ہے۔ اونچے درجے والا کارڈ جیتتا ہے۔ برابر درجے کے کارڈ پر ٹائی ہوتا ہے۔ تفصیل کے لیے ٹیبل کے اصول دیکھیں۔", button_label: "ٹیبل کے بارے میں پوچھیں" },
        { title: "Pulse999 پر ڈریگن ٹائیگر تلاش کریں", body: "Pulse999 کی ٹیم گیم ڈھونڈنے اور ٹیبل کے اختیارات یا اصول سمجھنے میں مدد دے سکتی ہے۔", button_label: "واٹس ایپ پر Pulse999 سے بات کریں" },
      ],
    },
  },
  {
    id: "pulsenow-teen-patti",
    brand: "PulseNow",
    game: "Teen Patti",
    color: "#e9a322",
    cover: "/funnel-templates/pulsenow/cover.webp",
    logo: "/funnel-templates/pulsenow/logo.png",
    steps: {
      en: [
        { title: "Take a seat at Teen Patti", body: "Three cards, a familiar table, and a hand ranking worth knowing. Start with the basics on PulseNow.", button_label: "Learn the hand rankings" },
        { title: "Know your three cards", body: "A trail is three cards of the same rank. A sequence is three consecutive ranks. Open the table rules for the full hand order and how hands are compared.", button_label: "Get help with the rules" },
        { title: "Ask PulseNow about Teen Patti", body: "Want help finding the table or reading the hand guide? Message the PulseNow team.", button_label: "Chat with PulseNow on WhatsApp" },
      ],
      ur: [
        { title: "تین پتی کی میز پر خوش آمدید", body: "تین کارڈ اور ان کی ترتیب۔ PulseNow پر پہلے بنیادی اصول جانیں۔", button_label: "کارڈز کی ترتیب جانیں" },
        { title: "اپنے تین کارڈ سمجھیں", body: "ایک ہی درجے کے تین کارڈ ٹریل ہیں۔ لگاتار درجوں کے تین کارڈ سیکوئنس ہیں۔ تمام ترتیب اور ان کا موازنہ ٹیبل کے اصولوں میں دیکھیں۔", button_label: "اصول سمجھنے میں مدد لیں" },
        { title: "تین پتی کے بارے میں پوچھیں", body: "ٹیبل تلاش کرنے یا کارڈز کی ترتیب سمجھنے کے لیے PulseNow کی ٹیم کو پیغام بھیجیں۔", button_label: "واٹس ایپ پر PulseNow سے بات کریں" },
      ],
    },
  },
  {
    id: "supp12-aviator",
    brand: "SUPP12",
    game: "Aviator",
    color: "#d82c3c",
    cover: "/funnel-templates/supp12/aviator.webp",
    logo: "/funnel-templates/supp12/logo.svg",
    steps: {
      en: [
        { title: "Meet Aviator on SUPP12", body: "Follow the red plane as it takes off. See what the live multiplier and round controls mean before you start.", button_label: "See how a round works" },
        { title: "One flight, one round", body: "The multiplier changes as the plane flies. The flight can end at any time. Open the game rules to see how the round and cash-out controls work.", button_label: "Get help with Aviator" },
        { title: "Ask SUPP12 about Aviator", body: "Message the SUPP12 team for help finding Aviator or understanding the game rules and controls.", button_label: "Chat with SUPP12 on WhatsApp" },
      ],
      ur: [
        { title: "SUPP12 پر ایوی ایٹر کا تعارف", body: "سرخ جہاز کی اڑان دیکھیں۔ شروع کرنے سے پہلے ملٹی پلائر اور راؤنڈ کے کنٹرول سمجھیں۔", button_label: "راؤنڈ کا طریقہ دیکھیں" },
        { title: "ایک اڑان، ایک راؤنڈ", body: "جہاز کی اڑان کے دوران ملٹی پلائر بدلتا ہے اور اڑان کسی بھی وقت ختم ہو سکتی ہے۔ راؤنڈ اور کیش آؤٹ کے کنٹرول گیم کے اصولوں میں دیکھیں۔", button_label: "ایوی ایٹر کے لیے مدد لیں" },
        { title: "ایوی ایٹر کے بارے میں SUPP12 سے پوچھیں", body: "ایوی ایٹر ڈھونڈنے یا اس کے اصول اور کنٹرول سمجھنے کے لیے SUPP12 کی ٹیم کو پیغام بھیجیں۔", button_label: "واٹس ایپ پر SUPP12 سے بات کریں" },
      ],
    },
  },
  {
    id: "x111-skyrise",
    brand: "X111",
    game: "SkyRise",
    color: "#1677eb",
    cover: "/funnel-templates/x111/cover.webp",
    logo: "/funnel-templates/x111/logo.webp",
    steps: {
      en: [
        { title: "A first look at Sky Rise", body: "Watch a round take off and follow the live multiplier. See what the Sky Rise controls mean on X111.", button_label: "See the flight controls" },
        { title: "Follow the flight", body: "The multiplier rises during the flight and the round can end at any time. Review the game rules so you know how the stop and cash-out controls work.", button_label: "Ask about a round" },
        { title: "Talk Sky Rise with X111", body: "Ask the X111 team how to find Sky Rise or where to review the game rules and round settings.", button_label: "Chat with X111 on WhatsApp" },
      ],
      ur: [
        { title: "اسکائی رائز سے تعارف", body: "راؤنڈ کو اڑان بھرتے اور ملٹی پلائر کو بڑھتے دیکھیں۔ X111 پر اسکائی رائز کے کنٹرول سمجھیں۔", button_label: "اڑان کے کنٹرول دیکھیں" },
        { title: "اڑان پر نظر رکھیں", body: "اڑان کے دوران ملٹی پلائر بڑھتا ہے اور راؤنڈ کسی بھی وقت ختم ہو سکتا ہے۔ رکنے اور کیش آؤٹ کے کنٹرول سمجھنے کے لیے گیم کے اصول پڑھیں۔", button_label: "راؤنڈ کے بارے میں پوچھیں" },
        { title: "اسکائی رائز کے بارے میں X111 سے پوچھیں", body: "X111 کی ٹیم سے اسکائی رائز کا راستہ، مکمل اصول اور راؤنڈ کی سیٹنگز پوچھیں۔", button_label: "واٹس ایپ پر X111 سے بات کریں" },
      ],
    },
  },
] as const satisfies readonly FunnelTemplate[];

export const signalTemplates = [
  {
    id: "nex11-aviator-signal",
    brand: "Nex11",
    game: "Aviator Signal",
    color: "#e0113a",
    cover: "/funnel-templates/nex11/aviator-signal.webp",
    logo: "/funnel-templates/nex11/logo.png",
    steps: {
      en: [
        { title: "Meet Nex11 Signal", body: "See the Aviator signal screen on your phone. Nex11 Signal shows the round number, local time, and connection status. For ages 18 and over.", button_label: "See what the screen shows" },
        { title: "Find the round number", body: "Look for Round index on the screen. It identifies the round you’re viewing. A signal cannot tell you when a flight will end.", button_label: "Get help with Nex11 Signal" },
        { title: "Get Nex11 Signal set up", body: "Message the Nex11 team for help opening the Android app or reading the signal screen.", button_label: "Chat with Nex11 on WhatsApp" },
      ],
      ur: [
        { title: "Nex11 سگنل سے تعارف", body: "اپنے فون پر ایوی ایٹر کی سگنل اسکرین دیکھیں۔ اس میں راؤنڈ نمبر، مقامی وقت اور کنکشن کی حالت دکھائی جاتی ہے۔ صرف 18 سال یا اس سے زیادہ عمر کے افراد کے لیے۔", button_label: "اسکرین کو سمجھیں" },
        { title: "راؤنڈ نمبر دیکھیں", body: "اسکرین پر Round index کے سامنے موجود نمبر بتاتا ہے کہ آپ کون سا راؤنڈ دیکھ رہے ہیں۔ سگنل سے معلوم نہیں ہو سکتا کہ اڑان کب ختم ہوگی۔", button_label: "Nex11 سگنل کے لیے مدد لیں" },
        { title: "Nex11 سگنل شروع کریں", body: "اینڈرائیڈ ایپ کھولنے یا سگنل اسکرین سمجھنے کے لیے Nex11 کی ٹیم کو پیغام بھیجیں۔", button_label: "واٹس ایپ پر Nex11 سے بات کریں" },
      ],
    },
  },
  {
    id: "pulse999-aviator-signal",
    brand: "Pulse999",
    game: "Aviator Signal",
    color: "#ffd768",
    cover: "/funnel-templates/pulse999/aviator-signal.webp",
    logo: "/funnel-templates/pulse999/logo.png",
    steps: {
      en: [
        { title: "Meet Signal 999", body: "Signal 999 opens the Pulse999 Aviator signal screen on Android. See the round and time in one place. For ages 18 and over.", button_label: "Learn to read the signal" },
        { title: "Check the round and status", body: "The Round tile tells you which round you’re viewing. The Status tile shows whether the signal feed is connected. Neither tells you what the next result will be.", button_label: "Get help with Signal 999" },
        { title: "Ask Pulse999 about Signal 999", body: "Need help opening Signal 999 or finding the round number? Message Pulse999 on WhatsApp.", button_label: "Chat with Pulse999 on WhatsApp" },
      ],
      ur: [
        { title: "سگنل 999 سے تعارف", body: "سگنل 999 اینڈرائیڈ پر Pulse999 کی ایوی ایٹر سگنل اسکرین کھولتا ہے۔ راؤنڈ اور وقت ایک جگہ دیکھیں۔ صرف 18 سال یا اس سے زیادہ عمر کے افراد کے لیے۔", button_label: "سگنل پڑھنا سیکھیں" },
        { title: "راؤنڈ اور کنکشن کی حالت دیکھیں", body: "Round سے موجودہ راؤنڈ کا نمبر اور Status سے کنکشن کی حالت معلوم ہوتی ہے۔ ان سے اگلے راؤنڈ کا نتیجہ معلوم نہیں ہو سکتا۔", button_label: "سگنل 999 کے لیے مدد لیں" },
        { title: "Pulse999 سے سگنل 999 کے بارے میں پوچھیں", body: "ایپ کھولنے یا راؤنڈ نمبر تلاش کرنے میں مدد کے لیے Pulse999 کو واٹس ایپ پر پیغام بھیجیں۔", button_label: "واٹس ایپ پر Pulse999 سے بات کریں" },
      ],
    },
  },
  {
    id: "pulsenow-aviator-signal",
    brand: "PulseNow",
    game: "Aviator Signal",
    color: "#35ffb0",
    cover: "/funnel-templates/pulsenow/aviator-signal.webp",
    logo: "/funnel-templates/pulsenow/logo.png",
    steps: {
      en: [
        { title: "Open Guess Game on Android", body: "Guess Game is the PulseNow app that opens the Aviator signal screen. It shows the round, time, and feed status. For ages 18 and over.", button_label: "See how to read it" },
        { title: "Know which round you’re viewing", body: "Check the round number and time together before reading the signal. Treat what you see as information about the screen. It cannot confirm a future outcome.", button_label: "Get help with Guess Game" },
        { title: "Ask PulseNow for app help", body: "Message PulseNow for help opening Guess Game or understanding the Aviator signal screen.", button_label: "Chat with PulseNow on WhatsApp" },
      ],
      ur: [
        { title: "اینڈرائیڈ پر Guess Game کھولیں", body: "Guess Game، PulseNow کی ایپ ہے جو ایوی ایٹر کی سگنل اسکرین کھولتی ہے۔ اس پر راؤنڈ، وقت اور کنکشن کی حالت دکھائی جاتی ہے۔ صرف 18 سال یا اس سے زیادہ عمر کے افراد کے لیے۔", button_label: "اسکرین پڑھنا سیکھیں" },
        { title: "دیکھیں کون سا راؤنڈ چل رہا ہے", body: "سگنل پڑھنے سے پہلے راؤنڈ نمبر اور وقت دیکھیں۔ اسکرین سے آئندہ راؤنڈ کا نتیجہ یقینی طور پر معلوم نہیں ہو سکتا۔", button_label: "Guess Game کے لیے مدد لیں" },
        { title: "ایپ کے لیے PulseNow سے مدد لیں", body: "Guess Game کھولنے یا ایوی ایٹر کی سگنل اسکرین سمجھنے کے لیے PulseNow کو پیغام بھیجیں۔", button_label: "واٹس ایپ پر PulseNow سے بات کریں" },
      ],
    },
  },
  {
    id: "supp12-aviator-signal",
    brand: "SUPP12",
    game: "Aviator Signal",
    color: "#ff2b9a",
    cover: "/funnel-templates/supp12/aviator.webp",
    logo: "/funnel-templates/supp12/logo.svg",
    steps: {
      en: [
        { title: "Meet SUPP12 Aviator Signal", body: "See what opens when you tap Run Signal in the SUPP12 Android app. For ages 18 and over.", button_label: "See what to check" },
        { title: "Read the signal screen", body: "Check Round to see which round is on screen. Look at Status if the feed stops updating. The signal cannot tell you when a flight will end.", button_label: "Get help with SUPP12 Signal" },
        { title: "Get help with the SUPP12 app", body: "If the app won’t open or the feed isn’t updating, contact the SUPP12 team for help.", button_label: "Chat with SUPP12 on WhatsApp" },
      ],
      ur: [
        { title: "SUPP12 ایوی ایٹر سگنل سے تعارف", body: "دیکھیں کہ SUPP12 کی اینڈرائیڈ ایپ میں Run Signal دبانے پر کیا کھلتا ہے۔ صرف 18 سال یا اس سے زیادہ عمر کے افراد کے لیے۔", button_label: "دیکھیں کیا چیک کرنا ہے" },
        { title: "سگنل اسکرین پڑھیں", body: "Round سے موجودہ راؤنڈ کا نمبر دیکھیں۔ اگر معلومات بدلنا بند ہو جائیں تو Status دیکھیں۔ سگنل سے معلوم نہیں ہو سکتا کہ اڑان کب ختم ہوگی۔", button_label: "SUPP12 سگنل کے لیے مدد لیں" },
        { title: "SUPP12 ایپ کے لیے مدد لیں", body: "اگر ایپ نہیں کھل رہی یا اسکرین پر معلومات بدل نہیں رہیں تو SUPP12 کی ٹیم سے مدد لیں۔", button_label: "واٹس ایپ پر SUPP12 سے بات کریں" },
      ],
    },
  },
] as const satisfies readonly FunnelTemplate[];
