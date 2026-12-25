import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Dimensions,
  I18nManager,
  Animated,
  StatusBar,
  Modal,
  Vibration,
  Image,
  ImageBackground,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

let AudioModule = null;
try {
  AudioModule = require('expo-av').Audio;
} catch (_) {}

try {
  I18nManager.allowRTL(true);
} catch (e) {}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const STORAGE_KEY = '@abqari_progress_v4';
const MUSIC_MUTED_KEY = '@abqari_music_muted_v1';
const QUESTIONS_PER_STAGE = 25;
const INITIAL_TIMER_SECONDS = 60;
const BONUS_TIMER_SECONDS = 30;
const PENALTY_POINTS = 5;

const ASSETS_IMAGES = {
  home: require('./assets/home.jpg'),
  map: require('./assets/map.jpg'),
  game: require('./assets/game.jpg'),
};

const AUDIO_SOURCES = {
  click: require('./assets/click.wav'),
  win: require('./assets/winner-clapin.wav'),
  wrong: require('./assets/wrong.wav'),
  bgm: require('./assets/khalfiya.mp3'),
};

const RAW_150_QUESTIONS = [
  // المرحلة 1: مبتدئ (1 - 25)
  { q: 'ما عاصمة المملكة المغربية؟', a: 'الرباط', note: 'ثقافة عامة' },
  { q: 'ما اللغة الرسمية الثانية في المغرب إلى جانب العربية؟', a: 'الأمازيغية', note: 'ثقافة عامة' },
  { q: 'ما اسم المحيط الذي يقع غرب المغرب؟', a: 'المحيط الأطلسي', note: 'جغرافيا' },
  { q: 'كم عدد أيام السنة العادية؟', a: '365 يوما', note: 'ثقافة عامة' },
  { q: 'ما أكبر كوكب في المجموعة الشمسية؟', a: 'المشتري', note: 'علوم' },
  { q: 'ما الكوكب المعروف بالكوكب الأحمر؟', a: 'المريخ', note: 'علوم' },
  { q: 'ما اسم أقرب نجم إلى الأرض؟', a: 'الشمس', note: 'علوم' },
  { q: 'ما أكبر محيط في العالم؟', a: 'المحيط الهادئ', note: 'جغرافيا' },
  { q: 'ما اسم أكبر صحراء حارة في العالم؟', a: 'الصحراء الكبرى', note: 'جغرافيا' },
  { q: 'ما عاصمة مصر؟', a: 'القاهرة', note: 'جغرافيا' },
  { q: 'ما عاصمة أستراليا؟', a: 'كانبيرا', note: 'جغرافيا' },
  { q: 'ما عاصمة البرتغال؟', a: 'لشبونة', note: 'جغرافيا' },
  { q: 'ما عاصمة الأردن؟', a: 'عمان', note: 'جغرافيا' },
  { q: 'ما عاصمة اليابان؟', a: 'طوكيو', note: 'جغرافيا' },
  { q: 'ما عاصمة إيطاليا؟', a: 'روما', note: 'جغرافيا' },
  { q: 'ما عاصمة كندا؟', a: 'أوتاوا', note: 'جغرافيا' },
  { q: 'ما اسم الفصل الذي يأتي بعد الصيف؟', a: 'الخريف', note: 'ثقافة عامة' },
  { q: 'كم عدد ألوان قوس قزح؟', a: '7', note: 'علوم' },
  { q: 'كم عدد أضلاع الشكل السداسي؟', a: '6 أضلاع', note: 'هندسة' },
  { q: 'ما العنصر الكيميائي الذي رمزه Au؟', a: 'الذهب', note: 'كيمياء' },
  { q: 'ما العنصر الكيميائي الذي رمزه O؟', a: 'الأكسجين', note: 'كيمياء' },
  { q: 'ما أسرع حيوان بري؟', a: 'الفهد', note: 'علوم' },
  { q: 'ما الحيوان الذي يُلقب بسفينة الصحراء؟', a: 'الجمل', note: 'ثقافة عامة' },
  { q: 'ما أكبر عضو في جسم الإنسان؟', a: 'الجلد', note: 'علوم' },
  { q: 'ما العضو الذي يضخ الدم إلى أنحاء الجسم؟', a: 'القلب', note: 'علوم' },

  // المرحلة 2: مستكشف (26 - 50)
  { q: 'كم عدد عظام الإنسان البالغ تقريباً؟', a: '206', note: 'علوم' },
  { q: 'ما اسم أصغر عظمة في جسم الإنسان؟', a: 'الركاب', note: 'علوم' },
  { q: 'ما الغاز الذي تمتصه النباتات أثناء البناء الضوئي؟', a: 'ثاني أكسيد الكربون', note: 'علوم' },
  { q: 'ما اسم العملية التي يتحول فيها الماء السائل إلى بخار؟', a: 'التبخر', note: 'علوم' },
  { q: 'ما اسم الجهاز الذي يقيس درجة الحرارة؟', a: 'الترمومتر', note: 'علوم' },
  { q: 'ما اسم العلم الذي يدرس الزلازل؟', a: 'علم الزلازل', note: 'علوم' },
  { q: 'ما اسم أطول نهر في المغرب؟', a: 'أم الربيع', note: 'من أطول الأنهار المغربية.' },
  { q: 'ما اسم المضيق الذي يفصل المغرب عن إسبانيا؟', a: 'جبل طارق', note: 'يصل الأطلسي بالمتوسط.' },
  { q: 'من هو القائد القرطاجي الذي عبر جبال الألب بالفيلة؟', a: 'حنبعل', note: 'تاريخ' },
  { q: 'ما اسم أول دولة استخدمت الورق النقدي على نطاق واسع تاريخياً؟', a: 'الصين', note: 'تاريخ' },
  { q: 'من هو مؤلف كتاب «الأمير»؟', a: 'مكيافيلي', note: 'تاريخ' },
  { q: 'ما اسم المدينة التي دمرها بركان فيزوف سنة 79م؟', a: 'بومبي', note: 'تاريخ' },
  { q: 'من هو العالم الذي وضع قوانين الحركة الثلاثة؟', a: 'نيوتن', note: 'علوم' },
  { q: 'ما اسم المعاهدة التي أنهت الحرب العالمية الأولى رسمياً مع ألمانيا؟', a: 'فرساي', note: 'تاريخ' },
  { q: 'من هو مؤسس علم الجبر الذي اشتق منه اسمه؟', a: 'الخوارزمي', note: 'تاريخ العلوم' },
  { q: 'ما اسم الكتابة التي تستخدم نقاطاً بارزة لمساعدة المكفوفين على القراءة؟', a: 'برايل', note: 'ثقافة عامة' },
  { q: 'ما اسم اللغة التي تعتمد على حركات اليدين وتعبيرات الوجه للتواصل؟', a: 'لغة الإشارة', note: 'ثقافة عامة' },
  { q: 'ما اسم الفن الذي يجمع بين التمثيل والغناء والرقص على المسرح؟', a: 'المسرح الموسيقي', note: 'فنون' },
  { q: 'ما اسم الشخص الذي يكتب السيناريو للأفلام؟', a: 'كاتب السيناريو', note: 'فنون' },
  { q: 'شنو هو اللي عندو سنان وما كيعضّش؟', a: 'المشط', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي عندو عين وما كيشوفش؟', a: 'الإبرة', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي كلما حيدتي منو كيكبر؟', a: 'الحفرة', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي كيمشي معاك فالنهار وكيختافي فالليل؟', a: 'الظل', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي عندو رقبة وما عندوش راس؟', a: 'القنينة', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي كيدخل للماء وما كيتبلش؟', a: 'الضوء', note: 'حجاية مغربية' },

  // المرحلة 3: محترف (51 - 75)
  { q: 'شنو هو اللي كيتكسر إلا هضرتي عليه؟', a: 'الصمت', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي عندو أوراق وماشي شجرة؟', a: 'الكتاب', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي كيسمع بلا ودنين وكيجاوب بلا لسان؟', a: 'الصدى', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي كيدور وما كيتحركش من بلاصتو؟', a: 'عقرب الساعة', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي عندو مفاتيح وما كيفتح حتى باب؟', a: 'البيانو', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي كيمشي بلا رجلين وكيبكي بلا عينين؟', a: 'السحاب', note: 'يمشي في السماء وينزل المطر.' },
  { q: 'شنو هو اللي كيزيد وينقص وما كيتحركش من بلاصتو؟', a: 'العمر', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي كيبان فالليل وما كيبانش فالنهار، وكيضوي بلا نار؟', a: 'النجوم', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي كيتزاد فالماء وما كيغرقش؟', a: 'الثلج', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي عندو رجلين وما كيمشيش؟', a: 'السروال', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي كيسافر الدنيا كاملة وباقي فبلاصتو؟', a: 'الطابع البريدي', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي عندو لسان وما كيهضرش؟', a: 'الحذاء', note: 'حجاية مغربية' },
  { q: 'شنو هو اللي كتشريه كحل، كتستعمله حمر، ومنين كترميه كيولي رماد؟', a: 'الفحم', note: 'حجاية مغربية' },
  { q: 'ما الشيء الذي له مدن بلا بيوت وأنهار بلا ماء؟', a: 'الخريطة', note: 'لغز كلامي' },
  { q: 'ما الشيء الذي يكتب ولا يقرأ؟', a: 'القلم', note: 'لغز كلامي' },
  { q: 'ما الشيء الذي له وجه وعقارب ولا يتكلم؟', a: 'الساعة', note: 'لغز كلامي' },
  { q: 'ما الشيء الذي إذا أطعمته عاش وإذا سقيته مات؟', a: 'النار', note: 'لغز كلامي' },
  { q: 'ما الشيء الذي يملأ الغرفة ولا يشغل حيزاً؟', a: 'الضوء', note: 'لغز كلامي' },
  { q: 'ما الشيء الذي تملكه أنت ويستعمله الآخرون أكثر منك؟', a: 'اسمك', note: 'لغز كلامي' },
  { q: 'ما الشيء الذي يكون أمامك دائماً ولا تستطيع رؤيته؟', a: 'المستقبل', note: 'لغز كلامي' },
  { q: 'ما الشيء الذي له أربع أرجل ولا يمشي؟', a: 'الطاولة', note: 'لغز كلامي' },
  { q: 'أنا شيء كلما اقتربت مني ابتعدت عنك، فمن أنا؟', a: 'الأفق', note: 'لغز كلامي' },
  { q: 'كم زاوية قائمة في المستطيل؟', a: '4', note: 'تركيز' },
  { q: 'أي عدد أكبر: 0.7 أم 0.65؟', a: '0.7', note: '0.70 أكبر من 0.65.' },
  { q: 'في كلمة «مدرسة»، ما الحرف الذي يتكرر؟', a: 'لا يوجد', note: 'تركيز' },

  // المرحلة 4: خبير (76 - 100)
  { q: 'ما مجموع حروف «المغرب جميل» بدون المسافة؟', a: '10', note: 'المغرب وجميل.' },
  { q: 'كم مرة يظهر الرقم 2 في الأعداد من 1 إلى 20؟', a: '3', note: 'في 2 و12 و20.' },
  { q: 'كم مرة يظهر الرقم 1 عند كتابة الأعداد من 1 إلى 20؟', a: '12', note: 'من 1 إلى 19.' },
  { q: 'أي كلمة مختلفة: تفاح، موز، جزر، عنب؟', a: 'جزر', note: 'تصنيف' },
  { q: 'أي عدد لا ينتمي للمجموعة: 3، 6، 9، 11، 12؟', a: '11', note: 'تركيز' },
  { q: 'أي كلمة يمكن قراءتها من اليمين واليسار بالشكل نفسه: باب، قلم، كتاب؟', a: 'باب', note: 'تركيز' },
  { q: 'إذا عكسنا ترتيب الحروف في كلمة «باب»، ماذا تصبح؟', a: 'باب', note: 'متناظرة' },
  { q: 'إذا كان A=1 وB=2 وC=3، فما معنى الرمز 3-1-20؟', a: 'CAT', note: 'شفرة سرية' },
  { q: 'إذا كان A=1 وB=2 وC=3، فما قيمة الرمز CAB؟', a: '312', note: 'شفرة سرية' },
  { q: 'حوّل الأرقام إلى حروف حسب A=1 وB=2...: 13-1-16.', a: 'MAP', note: 'شفرة سرية' },
  { q: 'باستعمال A=1 إلى Z=26، فك الرمز 2-5-14.', a: 'BEN', note: 'شفرة سرية' },
  { q: 'إذا كان كل حرف يتقدم حرفاً واحداً في الأبجدية اللاتينية، تصبح CAT هي DBU. ما تشفير DOG؟', a: 'EPH', note: 'شفرة سرية' },
  { q: 'شفرة: 1=أ، 2=ب، 3=ت، 4=ث. ما الحروف التي تمثلها 3-1-4؟', a: 'تأث', note: 'شفرة سرية' },
  { q: 'إذا كانت كل إشارة تمثل رقماً: ●=1، ▲=2، ■=3، فما قيمة ▲●■؟', a: '213', note: 'شفرة سرية' },
  { q: 'رجل خرج تحت المطر بلا مظلة ولا قبعة، ولم تبتل شعرة من رأسه. لماذا؟', a: 'أصلع', note: 'منطق' },
  { q: 'عندك 5 شموع مشتعلة وأطفأت اثنتين. كم شمعة بقيت موجودة؟', a: '5', note: 'منطق' },
  { q: 'في سباق، كان أحمد قبل يوسف، ويوسف قبل كريم، وكريم قبل سعيد. من الأول؟', a: 'أحمد', note: 'منطق' },
  { q: 'في سباق، تجاوزتَ المتسابق الذي في المركز الثاني. في أي مركز أصبحت؟', a: 'الثاني', note: 'منطق' },
  { q: 'عندك 3 تفاحات وخديتي منهم جوج. شحال عندك؟', a: 'جوج', note: 'منطق' },
  { q: 'كنبان فالليل، كنختافي فالنهار، وكنضوي بلا ما نحرق. شكون أنا؟', a: 'القمر', note: 'شكون أنا' },
  { q: 'نكون أبيض في الحقل، أصفر في السوق، وبني في الكأس. شكون أنا؟', a: 'القهوة', note: 'شكون أنا' },
  { q: 'كمّل المثل المغربي: اللي دار راسو فالنخالة...', a: 'ينقبو الدجاج', note: 'مثل مغربي' },
  { q: 'كمّل المثل المغربي: اللي فاتك بليلة...', a: 'فاتك بحيلة', note: 'مثل مغربي' },
  { q: 'كمّل المثل العربي: لكل جواد...', a: 'كبوة', note: 'مثل عربي' },
  { q: 'كمّل المثل العربي: درهم وقاية...', a: 'خير من قنطار علاج', note: 'مثل عربي' },

  // المرحلة 5: أسطورة (101 - 125)
  { q: 'كمّل المثل المغربي: اللي ما عندو قديم...', a: 'ما عندو جديد', note: 'مثل مغربي' },
  { q: 'كمّل المثل المغربي: اللي بغا الزين...', a: 'يصبر للعذاب', note: 'مثل مغربي' },
  { q: 'كمّل المثل المغربي: اللي حفر شي حفرة...', a: 'يطيح فيها', note: 'مثل مغربي' },
  { q: 'كمّل المثل المغربي: اللي بغا العسل...', a: 'يصبر لقريص النحل', note: 'مثل مغربي' },
  { q: 'كمّل المثل العربي: رب أخ لك...', a: 'لم تلده أمك', note: 'مثل عربي' },
  { q: 'أم عمرها 40 سنة وابنها 10 سنوات. بعد كم سنة يصبح عمر الأم ضعف عمر الابن؟', a: '20', note: 'منطق' },
  { q: 'إذا كان 3 قطط تصطاد 3 فئران في 3 دقائق، فكم تحتاج 100 قطة لاصطياد 100 فأر بالمعدل نفسه؟', a: '3', note: 'منطق' },
  { q: 'وجد المحقق آثار أقدام مبللة تقود إلى الباب، لكن لا توجد آثار عائدة. ما الاحتمال الأقرب؟', a: 'خرج من المكان', note: 'استنتاج' },
  { q: 'دخلت غرفة فيها مصباح مطفأ وبجانبك مفتاح واحد. ماذا تفعل أولاً لتضيء الغرفة؟', a: 'أضغط المفتاح', note: 'متاهة عقلية' },
  { q: 'أب وابنه تعرضا لحادث. نُقل الابن إلى المستشفى وقال الجرّاح: «هذا ابني». كيف ذلك؟', a: 'أمه', note: 'المحقق الذكي' },
  { q: 'أمامك كوب ماء نصفه ممتلئ. كيف تجعله يبدو ممتلئاً تماماً دون إضافة ماء؟', a: 'الهواء', note: 'المحقق الذكي' },
  { q: 'لدى مريم 4 بنات، ولكل بنت أخ واحد. كم عدد أبناء مريم؟', a: '5', note: 'منطق' },
  { q: 'دخل شخص إلى مطعم وطلب كأس ماء. وجّه النادل إليه مسدساً، فقال الشخص شكراً وغادر. لماذا؟', a: 'الفواق', note: 'المحقق الذكي' },
  { q: 'إذا كان ثمن سلعة 240 درهماً وخُفّض بنسبة 25%، فما ثمنها الجديد؟', a: '180', note: 'حساب' },
  { q: 'إذا كان ثمن 2 كغ من التفاح 18 درهماً، فكم ثمن 5 كغ بالسعر نفسه؟', a: '45', note: 'حساب' },
  { q: 'إذا قطعت سيارة 150 كلم في 3 ساعات بسرعة ثابتة، فما سرعتها؟', a: '50', note: 'حساب' },
  { q: 'إذا كان الرمز 🔑 يعني + و⭐ يعني ×، احسب: 3 ⭐ 4 🔑 2 مع أسبقية الضرب.', a: '14', note: 'شفرة سرية' },
  { q: 'احسب: (120 ÷ 5) + (7 × 3).', a: '45', note: 'حساب' },
  { q: 'احسب: 15 × 6 − 20.', a: '70', note: 'حساب' },
  { q: 'إذا كان 5x = 45، فما قيمة x؟', a: '9', note: 'جبر' },
  { q: 'ما ناتج 25% من 200؟', a: '50', note: 'نسبة مئوية' },
  { q: 'ما العدد الذي إذا أخذت ثلثه ثم أضفت 6 أصبح 18؟', a: '36', note: 'ذكاء رياضي' },
  { q: 'عدد إذا ضربته في 3 ثم طرحت 6 كان الناتج 21. ما العدد؟', a: '9', note: 'الصندوق الغامض' },
  { q: 'عدد إذا أضفت إليه 8 ثم قسمت الناتج على 2 تحصل على 10. ما العدد؟', a: '12', note: 'الصندوق الغامض' },
  { q: 'أنا عدد بين 20 و30، يقبل القسمة على 3 و5 معاً. من أكون؟', a: '30', note: 'الصندوق الغامض' },

  // المرحلة 6: القمة (126 - 150)
  { q: 'أنا عدد من رقمين. مجموع رقميّ 11، وإذا عكست رقميّ نقص العدد 27. ما أنا؟', a: '74', note: 'الصندوق الغامض' },
  { q: 'رقم من خانتين: رقم العشرات أكبر من الآحاد بـ2، ومجموعهما 10. ما العدد؟', a: '64', note: 'الصندوق الغامض' },
  { q: 'رقم سري من رقمين: مجموع رقميه 9، والفرق بينهما 3، والرقم الأكبر أولاً. ما الرمز؟', a: '63', note: 'الصندوق الغامض' },
  { q: 'ثلاثة أعداد متتالية مجموعها 72. ما العدد الأوسط؟', a: '24', note: 'الصندوق الغامض' },
  { q: 'قفل رقمي: العدد الأول نصف 8، والثاني ضعف 3، والثالث أصغر عدد أولي. ما الرمز؟', a: '462', note: 'الصندوق الغامض' },
  { q: 'قفل من 3 أرقام: الأول نصف 10، الثاني عدد أضلاع المثلث، والثالث عدد أيام الأسبوع. ما الرمز؟', a: '537', note: 'الصندوق الغامض' },
  { q: 'ما العدد التالي في التسلسل: 1، 1، 2، 3، 5، 8، ...؟', a: '13', note: 'تسلسل' },
  { q: 'ما العدد التالي في التسلسل: 4، 9، 19، 39، ...؟', a: '79', note: 'متتالية' },
  { q: 'ما العدد التالي في التسلسل: 2، 5، 10، 17، 26، ...؟', a: '37', note: 'متتالية' },
  { q: 'ما العدد التالي في التسلسل: 81، 27، 9، 3، ...؟', a: '1', note: 'متتالية' },
  { q: 'ما العدد التالي في التسلسل: 100، 81، 64، 49، 36، ...؟', a: '25', note: 'متتالية' },
  { q: 'ما العدد التالي في التسلسل: 1، 4، 9، 16، 25، ...؟', a: '36', note: 'متتالية' },
  { q: 'ما العدد التالي في التسلسل: 7، 14، 28، 56، ...؟', a: '112', note: 'متتالية' },
  { q: 'ما العدد التالي في التسلسل: 3، 6، 12، 24، ...؟', a: '48', note: 'متتالية' },
  { q: 'ما العدد التالي في التسلسل: 2، 4، 8، 16، ...؟', a: '32', note: 'متتالية' },
  { q: 'ما العدد التالي في التسلسل: 100، 90، 80، 70، ...؟', a: '60', note: 'متتالية' },
  { q: 'ثلاثة صناديق والملصقات خاطئة؛ إذا سحبت ثمرة واحدة من «خليط»، ماذا تعرف؟', a: 'نوع واحد', note: 'منطق' },
  { q: 'رسالة تقول «لست في الأحمر ولا الأزرق»؛ أين يمكن أن تكون؟', a: 'الأخضر', note: 'منطق' },
  { q: 'ثلاثة مفاتيح ومصباح واحد بدخول واحد؛ كيف تعرف المفتاح؟', a: 'الحرارة', note: 'المحقق الذكي' },
  { q: 'لكل ولد إخوة يساوي الأخوات، ولكل بنت الإخوة ضعف الأخوات؛ كم العدد؟', a: '7', note: 'منطق' },
  { q: 'حبلان يحترق كل منهما في 60 دقيقة؛ كيف تقيس 45 دقيقة؟', a: 'طرفان', note: 'منطق' },
  { q: 'بابان وحارسان؛ ما السؤال الواحد لمعرفة باب النجاة؟', a: 'الآخر', note: 'المتاهة العقلية' },
  { q: 'والد الشخص ابن أبي؛ من في الصورة؟', a: 'ابنه', note: 'منطق' },
  { q: 'إناء 5 لترات و3 لترات؛ كيف تحصل على 4 لترات؟', a: 'صب', note: 'منطق' },
  { q: '8 كرات متشابهة؛ ما أقل عدد من الوزنات؟', a: 'وزنتان', note: 'منطق' },
];

const STAGES = [
  { id: 1, title: 'مبتدئ', color: '#22C55E', badge: '01' },
  { id: 2, title: 'مستكشف', color: '#06B6D4', badge: '02' },
  { id: 3, title: 'محترف', color: '#3B82F6', badge: '03' },
  { id: 4, title: 'خبير', color: '#8B5CF6', badge: '04' },
  { id: 5, title: 'أسطورة', color: '#F59E0B', badge: '05' },
  { id: 6, title: 'القمة', color: '#EF4444', badge: '06' },
];

const ARABIC_EXTRA_CHARS = [
  'ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ',
  'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
];

function normalizeChar(ch = '') {
  return ch.replace(/[أإآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();
}

function normalizeAnswer(str = '') {
  return str
    .toLowerCase()
    .replace(/[أإآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0600-\u06FFa-z0-9]/g, '')
    .trim();
}

function formatTimer(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function buildKeyboardChars(answer, seed) {
  const answerChars = answer.replace(/\s+/g, '').split('');
  const chars = [...answerChars];
  const presentNorms = new Set(answerChars.map(normalizeChar));

  let idx = seed % ARABIC_EXTRA_CHARS.length;
  const targetSize = Math.max(12, answerChars.length + 6);
  while (chars.length < targetSize) {
    const candidate = ARABIC_EXTRA_CHARS[idx % ARABIC_EXTRA_CHARS.length];
    const norm = normalizeChar(candidate);
    if (!presentNorms.has(norm)) {
      presentNorms.add(norm);
      chars.push(candidate);
    }
    idx += 3;
  }

  return chars.sort((a, b) => {
    const ha = (a.charCodeAt(0) * 17 + seed) % 97;
    const hb = (b.charCodeAt(0) * 17 + seed) % 97;
    return ha - hb;
  });
}

export default function App() {
  const [solvedIds, setSolvedIds] = useState([]);
  const [points, setPoints] = useState(100);
  const [chestsOpened, setChestsOpened] = useState(0);
  const [screen, setScreen] = useState('map');
  const [activeStage, setActiveStage] = useState(1);
  const [currentIndexInStage, setCurrentIndexInStage] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const [slots, setSlots] = useState([]);
  const [activeSlotIndex, setActiveSlotIndex] = useState(0);
  const [revealedIndices, setRevealedIndices] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [showAnswer, setShowAnswer] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState(INITIAL_TIMER_SECONDS);
  const [adModal, setAdModal] = useState(null);
  const [vipModalText, setVipModalText] = useState(null);

  const cloudAnim = useRef(new Animated.Value(0)).current;
  const alarmAnim = useRef(new Animated.Value(0)).current;
  const soundCacheRef = useRef({ click: null, win: null, wrong: null, bgm: null });
  const audioReadyRef = useRef(false);
  const mutedRef = useRef(false);

  const ensureAudio = async () => {
    if (!AudioModule || audioReadyRef.current) return;
    try {
      await AudioModule.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    } catch (_) {}

    for (const key of Object.keys(AUDIO_SOURCES)) {
      try {
        const { sound } = await AudioModule.Sound.createAsync(AUDIO_SOURCES[key], {
          shouldPlay: false,
          isLooping: key === 'bgm',
          volume: key === 'bgm' ? 0.35 : 1.0,
        });
        soundCacheRef.current[key] = sound;
      } catch (_) {
        soundCacheRef.current[key] = null;
      }
    }
    audioReadyRef.current = true;
  };

  const applyBgm = async (muteValue) => {
    const bgm = soundCacheRef.current.bgm;
    if (!bgm) return;
    try {
      const st = await bgm.getStatusAsync();
      if (!st.isLoaded) return;
      if (muteValue) {
        await bgm.setIsMutedAsync(true);
        if (st.isPlaying) await bgm.pauseAsync();
      } else {
        await bgm.setIsMutedAsync(false);
        if (!st.isPlaying) await bgm.playAsync();
      }
    } catch (_) {}
  };

  const playSfx = async (key) => {
    if (key === 'bgm' || mutedRef.current) return;
    await ensureAudio();
    const snd = soundCacheRef.current[key];
    if (!snd) return;
    try {
      await snd.replayAsync();
    } catch (_) {}
  };

  const handleToggleSound = async () => {
    const nextMuted = !mutedRef.current;
    mutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    try {
      await AsyncStorage.setItem(MUSIC_MUTED_KEY, nextMuted ? 'true' : 'false');
    } catch (_) {}
    await ensureAudio();
    await applyBgm(nextMuted);
  };

  useEffect(() => {
    (async () => {
      let initialMuted = false;
      try {
        const savedMute = await AsyncStorage.getItem(MUSIC_MUTED_KEY);
        initialMuted = savedMute === 'true';
      } catch (_) {}
      mutedRef.current = initialMuted;
      setIsMuted(initialMuted);

      await ensureAudio();
      await applyBgm(initialMuted);

      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setSolvedIds(Array.isArray(parsed.solvedIds) ? parsed.solvedIds : []);
          setPoints(typeof parsed.points === 'number' ? parsed.points : 100);
          setChestsOpened(typeof parsed.chestsOpened === 'number' ? parsed.chestsOpened : 0);
        }
      } catch (_) {}
    })();

    return () => {
      Object.values(soundCacheRef.current).forEach((snd) => {
        if (snd && typeof snd.unloadAsync === 'function') {
          snd.unloadAsync().catch(() => {});
        }
      });
    };
  }, []);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(cloudAnim, { toValue: 1, duration: 2400, useNativeDriver: true }),
        Animated.timing(cloudAnim, { toValue: 0, duration: 2400, useNativeDriver: true }),
      ])
    ).start();
  }, [cloudAnim]);

  const saveProgress = async (nextSolved, nextPoints, nextChests) => {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ solvedIds: nextSolved, points: nextPoints, chestsOpened: nextChests })
      );
    } catch (_) {}
  };

  const stagesWithQuestions = useMemo(() => {
    return STAGES.map((stage, idx) => {
      const start = idx * QUESTIONS_PER_STAGE;
      const items = RAW_150_QUESTIONS.slice(start, start + QUESTIONS_PER_STAGE).map((item, i) => ({
        id: start + i + 1,
        stageId: stage.id,
        numberInStage: i + 1,
        ...item,
      }));
      const solvedCount = items.filter((q) => solvedIds.includes(q.id)).length;
      return { ...stage, items, solvedCount };
    });
  }, [solvedIds]);

  const isStageUnlocked = (stageId) => {
    if (stageId === 1) return true;
    const prevStage = stagesWithQuestions[stageId - 2];
    if (!prevStage) return false;
    return (
      prevStage.solvedCount >= Math.ceil(QUESTIONS_PER_STAGE * 0.6) ||
      prevStage.solvedCount === QUESTIONS_PER_STAGE
    );
  };

  const currentStageObj = stagesWithQuestions[activeStage - 1] || stagesWithQuestions[0];
  const currentQuestion = currentStageObj.items[currentIndexInStage] || currentStageObj.items[0];
  const answerChars = useMemo(() => currentQuestion.a.replace(/\s+/g, '').split(''), [currentQuestion]);
  const keyboardChars = useMemo(() => buildKeyboardChars(currentQuestion.a, currentQuestion.id), [currentQuestion]);

  const initQuestionState = (question) => {
    const len = question.a.replace(/\s+/g, '').length;
    setSlots(Array(len).fill(''));
    setActiveSlotIndex(0);
    setRevealedIndices([]);
    setFeedback(null);
    setShowAnswer(false);
    setSecondsLeft(INITIAL_TIMER_SECONDS);
  };

  const openStage = (stageId) => {
    playSfx('click');
    if (!isStageUnlocked(stageId)) {
      playSfx('wrong');
      setFeedback({ ok: false, message: 'هذه المرحلة محمية بالغمام؛ أكمل المرحلة السابقة لفتحها.' });
      return;
    }
    setActiveStage(stageId);
    const stageData = stagesWithQuestions[stageId - 1];
    const firstUnsolved = stageData.items.findIndex((q) => !solvedIds.includes(q.id));
    const targetIdx = firstUnsolved >= 0 ? firstUnsolved : 0;
    setCurrentIndexInStage(targetIdx);
    initQuestionState(stageData.items[targetIdx]);
    setScreen('play');
  };

  useEffect(() => {
    if (screen !== 'play' || adModal) return;
    if (secondsLeft <= 0) {
      setAdModal({ type: 'timer', countdown: 3, failed: false });
      return;
    }
    const t = setTimeout(() => setSecondsLeft((prev) => prev - 1), 1000);
    return () => clearTimeout(t);
  }, [screen, secondsLeft, adModal]);

  useEffect(() => {
    if (!adModal || adModal.failed) return;
    if (adModal.countdown <= 0) {
      if (adModal.type === 'timer') {
        setSecondsLeft((prev) => prev + BONUS_TIMER_SECONDS);
        playSfx('win');
        setFeedback({ ok: true, message: 'ربحت +30 ثانية إضافية للتفكير!' });
      } else if (adModal.type === 'reveal') {
        const unrevealed = answerChars.map((_, idx) => idx).filter((idx) => !revealedIndices.includes(idx));
        if (unrevealed.length > 0) {
          const chosenIdx = unrevealed[0];
          const nextSlots = [...slots];
          nextSlots[chosenIdx] = answerChars[chosenIdx];
          setSlots(nextSlots);
          setRevealedIndices((prev) => [...prev, chosenIdx]);
          const nextEmpty = nextSlots.findIndex((ch) => !ch);
          setActiveSlotIndex(nextEmpty >= 0 ? nextEmpty : 0);
          playSfx('click');
          setFeedback({ ok: true, message: `تم كشف الحرف «${answerChars[chosenIdx]}» وتثبيته.` });
          if (nextSlots.every(Boolean)) {
            evaluateCompletedWord(nextSlots);
          }
        }
      }
      setAdModal(null);
      return;
    }
    const t = setTimeout(() => {
      setAdModal((prev) => (prev ? { ...prev, countdown: prev.countdown - 1 } : null));
    }, 1000);
    return () => clearTimeout(t);
  }, [adModal, answerChars, revealedIndices, slots]);

  const triggerAlarm = () => {
    playSfx('wrong');
    Vibration.vibrate(220);
    alarmAnim.setValue(0);
    Animated.sequence([
      Animated.timing(alarmAnim, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.timing(alarmAnim, { toValue: -1, duration: 90, useNativeDriver: true }),
      Animated.timing(alarmAnim, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.timing(alarmAnim, { toValue: 0, duration: 90, useNativeDriver: true }),
    ]).start();
  };

  const evaluateCompletedWord = (candidateSlots) => {
    const guess = normalizeAnswer(candidateSlots.join(''));
    const target = normalizeAnswer(currentQuestion.a);

    if (guess === target) {
      playSfx('win');
      const alreadySolved = solvedIds.includes(currentQuestion.id);
      const nextSolved = alreadySolved ? solvedIds : [...solvedIds, currentQuestion.id];
      const nextPoints = alreadySolved ? points : points + 10;
      const earnedChest = !alreadySolved && nextSolved.length % 25 === 0;
      const nextChests = earnedChest ? chestsOpened + 1 : chestsOpened;

      setSolvedIds(nextSolved);
      setPoints(nextPoints);
      setChestsOpened(nextChests);
      saveProgress(nextSolved, nextPoints, nextChests);

      setFeedback({
        ok: true,
        message: earnedChest ? 'جواب صحيح! +10 نقط وفتحت صندوقاً جديداً.' : 'أحسنت! جواب صحيح (+10 نقط).',
      });
    } else {
      triggerAlarm();
      const nextPoints = Math.max(0, points - PENALTY_POINTS);
      setPoints(nextPoints);
      saveProgress(solvedIds, nextPoints, chestsOpened);
      setFeedback({ ok: false, message: `تنبيه: الكلمة خاطئة! تم خصم ${PENALTY_POINTS} نقط.` });
    }
  };

  const handlePickChar = (ch) => {
    if (slots.length === 0) return;
    playSfx('click');
    const isCurrentProtected = revealedIndices.includes(activeSlotIndex);
    const targetIdx =
      !isCurrentProtected && slots[activeSlotIndex] === ''
        ? activeSlotIndex
        : slots.findIndex((s, i) => s === '' && !revealedIndices.includes(i));
    if (targetIdx === -1) return;

    const nextSlots = [...slots];
    nextSlots[targetIdx] = ch;
    setSlots(nextSlots);
    setFeedback(null);

    const nextEmpty = nextSlots.findIndex((s, i) => i > targetIdx && s === '' && !revealedIndices.includes(i));
    if (nextEmpty !== -1) {
      setActiveSlotIndex(nextEmpty);
    } else {
      const anyEmpty = nextSlots.findIndex((s, i) => s === '' && !revealedIndices.includes(i));
      setActiveSlotIndex(anyEmpty !== -1 ? anyEmpty : targetIdx);
    }

    if (nextSlots.every((s) => s !== '')) {
      evaluateCompletedWord(nextSlots);
    }
  };

  const handleClearSlot = () => {
    if (slots.length === 0) return;
    playSfx('click');
    const idxToClear =
      slots[activeSlotIndex] !== '' && !revealedIndices.includes(activeSlotIndex)
        ? activeSlotIndex
        : [...Array(slots.length).keys()].reverse().find((i) => slots[i] !== '' && !revealedIndices.includes(i));
    if (idxToClear === undefined) return;
    const nextSlots = [...slots];
    nextSlots[idxToClear] = '';
    setSlots(nextSlots);
    setActiveSlotIndex(idxToClear);
    setFeedback(null);
  };

  const handleNext = () => {
    playSfx('click');
    const nextIdx = currentIndexInStage + 1;
    if (nextIdx < currentStageObj.items.length) {
      setCurrentIndexInStage(nextIdx);
      initQuestionState(currentStageObj.items[nextIdx]);
    } else if (activeStage < STAGES.length && isStageUnlocked(activeStage + 1)) {
      openStage(activeStage + 1);
    } else {
      setScreen('map');
    }
  };

  const cloudTranslate = cloudAnim.interpolate({ inputRange: [0, 1], outputRange: [-2, 2] });
  const alarmTranslate = alarmAnim.interpolate({ inputRange: [-1, 0, 1], outputRange: [-7, 0, 7] });

  const totalSolved = solvedIds.length;
  const progressPercent = Math.min(100, Math.round((totalSolved / RAW_150_QUESTIONS.length) * 100));
  const orderedStages = useMemo(() => [...stagesWithQuestions].reverse(), [stagesWithQuestions]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0B132B" />

      <View style={styles.topBar}>
        <View style={styles.metricBadge}>
          <Text style={styles.starIcon}>★</Text>
          <Text style={styles.metricValue}>{points}</Text>
        </View>

        <View style={styles.greenBarTrack}>
          <View style={[styles.greenBarFill, { width: `${progressPercent}%` }]} />
          <Text style={styles.greenBarLabel} numberOfLines={1}>
            {totalSolved} / {RAW_150_QUESTIONS.length}
          </Text>
        </View>

        <TouchableOpacity style={styles.soundBtn} onPress={handleToggleSound}>
          <Text style={styles.soundBtnText}>{isMuted ? '🔇' : '🔊'}</Text>
        </TouchableOpacity>

        <View style={styles.metricBadge}>
          <Text style={styles.metricValue}>{chestsOpened}</Text>
          <Text style={styles.chestIcon}>▣</Text>
        </View>
      </View>

      {screen === 'map' ? (
        <ImageBackground source={ASSETS_IMAGES.map} style={styles.mapBg} imageStyle={styles.mapBgImage}>
          <ScrollView contentContainerStyle={styles.mapContainer} showsVerticalScrollIndicator={false}>
            <View style={styles.headerCard}>
              <Image source={ASSETS_IMAGES.home} style={styles.heroThumb} />
              <View style={styles.headerTextWrap}>
                <Text style={styles.appTitle}>رحلة العباقرة — المملكة المغربية</Text>
                <Text style={styles.appSubtitle}>6 مراحل • 150 تحدياً</Text>
              </View>
            </View>

            <View style={styles.vipRow}>
              {['VIP 1', 'VIP 2', 'VIP 3'].map((vip) => (
                <TouchableOpacity
                  key={vip}
                  style={styles.vipChip}
                  onPress={() => {
                    playSfx('click');
                    setVipModalText(`${vip} قيد التجهيز وسيُفتح في التحديث القادم.`);
                  }}
                >
                  <Text style={styles.vipChipText}>🔒 {vip}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.trailWrapper}>
              {orderedStages.map((stage, revIdx) => {
                const unlocked = isStageUnlocked(stage.id);
                const isLeft = revIdx % 2 === 0;

                return (
                  <View key={stage.id} style={styles.nodeRow}>
                    {revIdx > 0 && <View style={styles.connectorLine} />}

                    <View style={[styles.nodeBlock, isLeft ? styles.alignStart : styles.alignEnd]}>
                      <TouchableOpacity activeOpacity={0.85} onPress={() => openStage(stage.id)} style={styles.nodeTouchArea}>
                        <View
                          style={[
                            styles.nodeCircle,
                            { borderColor: stage.color, backgroundColor: unlocked ? '#162447' : '#10182C' },
                          ]}
                        >
                          <Text style={[styles.nodeNumber, { color: stage.color }]}>{stage.badge}</Text>
                          <Text style={styles.nodeCount}>
                            {stage.solvedCount}/{stage.items.length}
                          </Text>

                          {!unlocked && (
                            <Animated.View
                              pointerEvents="none"
                              style={[styles.cloudOverlay, { transform: [{ translateX: cloudTranslate }] }]}
                            >
                              <View style={styles.cloudPuff} />
                              <Text style={styles.lockGlyph}>🔒</Text>
                            </Animated.View>
                          )}
                        </View>
                      </TouchableOpacity>

                      <View style={styles.stageLabelBox}>
                        <Text style={[styles.stageTitle, { color: unlocked ? '#F8FAFC' : '#CBD5E1' }]}>{stage.title}</Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </ImageBackground>
      ) : (
        <ImageBackground source={ASSETS_IMAGES.game} style={styles.mapBg} imageStyle={styles.gameBgImage}>
          <ScrollView contentContainerStyle={styles.playContainer} showsVerticalScrollIndicator={false}>
            <View style={styles.playHeader}>
              <TouchableOpacity
                onPress={() => {
                  playSfx('click');
                  setScreen('map');
                }}
                style={styles.backBtn}
              >
                <Text style={styles.backBtnText}>← الخريطة</Text>
              </TouchableOpacity>

              <View style={styles.timerPill}>
                <Text style={styles.timerText}>⏱ {formatTimer(secondsLeft)}</Text>
              </View>

              <View style={[styles.stageTag, { borderColor: currentStageObj.color }]}>
                <Text style={[styles.stageTagText, { color: currentStageObj.color }]}>
                  {currentIndexInStage + 1}/{currentStageObj.items.length}
                </Text>
              </View>
            </View>

            <Animated.View
              style={[
                styles.questionCard,
                feedback && !feedback.ok && styles.alarmBorder,
                { transform: [{ translateX: alarmTranslate }] },
              ]}
            >
              <Text style={styles.noteText}>
                {currentStageObj.title} • {currentQuestion.note}
              </Text>
              <Text style={styles.questionText}>{currentQuestion.q}</Text>

              <View style={styles.slotsRow}>
                {slots.map((ch, idx) => {
                  const isActive = idx === activeSlotIndex;
                  const isRevealed = revealedIndices.includes(idx);
                  return (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => setActiveSlotIndex(idx)}
                      style={[
                        styles.slotBox,
                        isActive && styles.slotBoxActive,
                        isRevealed && styles.slotBoxRevealed,
                      ]}
                    >
                      <Text style={styles.slotText}>{ch}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.keyboardGrid}>
                {keyboardChars.map((ch, idx) => (
                  <TouchableOpacity key={`${ch}-${idx}`} style={styles.keyBtn} onPress={() => handlePickChar(ch)}>
                    <Text style={styles.keyText}>{ch}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {feedback && (
                <View style={[styles.feedbackBox, feedback.ok ? styles.feedbackOk : styles.feedbackErr]}>
                  <Text style={styles.feedbackText}>{feedback.message}</Text>
                </View>
              )}

              {showAnswer && (
                <View style={styles.answerRevealBox}>
                  <Text style={styles.answerRevealValue}>{currentQuestion.a}</Text>
                </View>
              )}

              <View style={styles.bottomActionsRow}>
                <TouchableOpacity style={styles.actionChip} onPress={handleClearSlot}>
                  <Text style={styles.actionChipText}>مسح</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionChip}
                  onPress={() => {
                    playSfx('click');
                    setShowAnswer((prev) => !prev);
                  }}
                >
                  <Text style={styles.actionChipText}>{showAnswer ? 'إخفاء' : 'تلميح'}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionChip, styles.revealAdChip]}
                  onPress={() => {
                    playSfx('click');
                    setAdModal({ type: 'reveal', countdown: 3, failed: false });
                  }}
                >
                  <Text style={styles.revealAdText}>كشف الحرف</Text>
                </TouchableOpacity>

                <TouchableOpacity style={[styles.actionChip, styles.nextChip]} onPress={handleNext}>
                  <Text style={styles.nextChipText}>التالي →</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </ScrollView>
        </ImageBackground>
      )}

      <Modal visible={!!adModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {adModal?.type === 'timer' ? 'انتهى الوقت! شاهد الفيديو لربح +30 ثانية' : 'إعلان فيديو مكافئ لكشف حرف'}
            </Text>
            <Text style={styles.modalSub}>
              {adModal?.failed ? 'تعذر تحميل الإعلان حالياً، جرّب إعادة المحاولة.' : `جاري عرض الفيديو... ${adModal?.countdown ?? 0} ث`}
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalRetryBtn}
                onPress={() => setAdModal((prev) => (prev ? { ...prev, countdown: 3, failed: false } : null))}
              >
                <Text style={styles.modalCloseText}>إعادة المحاولة</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setAdModal(null)}>
                <Text style={styles.modalCloseText}>إلغاء</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!vipModalText} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>سلسلة VIP</Text>
            <Text style={styles.modalSub}>{vipModalText}</Text>
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setVipModalText(null)}>
              <Text style={styles.modalCloseText}>حسناً</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0B132B' },
  mapBg: { flex: 1, backgroundColor: '#0B132B' },
  mapBgImage: { opacity: 0.25, resizeMode: 'cover' },
  gameBgImage: { opacity: 0.16, resizeMode: 'cover' },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8, backgroundColor: '#111C3A', gap: 6 },
  metricBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1C2541', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 12, gap: 4 },
  soundBtn: { backgroundColor: '#1C2541', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 12 },
  soundBtnText: { fontSize: 13 },
  starIcon: { color: '#FBBF24', fontSize: 13, fontWeight: '800' },
  chestIcon: { color: '#F59E0B', fontSize: 13, fontWeight: '800' },
  metricValue: { color: '#F8FAFC', fontSize: 12.5, fontWeight: '700' },
  greenBarTrack: { flex: 1, height: 22, borderRadius: 11, backgroundColor: '#1E293B', overflow: 'hidden', justifyContent: 'center', borderWidth: 1, borderColor: '#22C55E55' },
  greenBarFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#22C55E' },
  greenBarLabel: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', textAlign: 'center' },
  mapContainer: { padding: 12, paddingBottom: 28 },
  headerCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(22,36,71,0.92)', borderRadius: 16, padding: 10, marginBottom: 8, gap: 10 },
  heroThumb: { width: 48, height: 48, borderRadius: 12, borderWidth: 1.5, borderColor: '#38BDF8' },
  headerTextWrap: { flex: 1 },
  appTitle: { color: '#F8FAFC', fontSize: 16, fontWeight: '800', textAlign: 'right' },
  appSubtitle: { color: '#94A3B8', fontSize: 11.5, textAlign: 'right', marginTop: 2 },
  vipRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 10 },
  vipChip: { flex: 1, backgroundColor: 'rgba(28,37,65,0.92)', borderRadius: 10, paddingVertical: 6, alignItems: 'center', borderWidth: 1, borderColor: '#D9770666' },
  vipChipText: { color: '#FDE68A', fontSize: 11.5, fontWeight: '700' },
  trailWrapper: { alignItems: 'center' },
  nodeRow: { width: '100%', alignItems: 'center' },
  connectorLine: { width: 3, height: 14, backgroundColor: 'rgba(148,163,184,0.45)' },
  nodeBlock: { width: '100%', paddingHorizontal: Math.max(12, SCREEN_WIDTH * 0.08) },
  alignStart: { alignItems: 'flex-start' },
  alignEnd: { alignItems: 'flex-end' },
  nodeTouchArea: { alignItems: 'center' },
  nodeCircle: { width: 76, height: 76, borderRadius: 38, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  nodeNumber: { fontSize: 18, fontWeight: '900' },
  nodeCount: { color: '#CBD5E1', fontSize: 10.5, fontWeight: '700' },
  cloudOverlay: { position: 'absolute', top: -10, width: 66, height: 28, borderRadius: 14, backgroundColor: 'rgba(241,245,249,0.92)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', zIndex: 5 },
  cloudPuff: { position: 'absolute', width: 26, height: 26, borderRadius: 13, left: 6 },
  lockGlyph: { fontSize: 12.5 },
  stageLabelBox: { marginTop: 4, paddingHorizontal: 11, paddingVertical: 2.5, borderRadius: 10, backgroundColor: 'rgba(17,28,58,0.92)' },
  stageTitle: { fontSize: 12.5, fontWeight: '800' },
  playContainer: { padding: 14, paddingBottom: 32 },
  playHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, gap: 8 },
  backBtn: { backgroundColor: '#1C2541', paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10 },
  backBtnText: { color: '#E2E8F0', fontSize: 12.5, fontWeight: '700' },
  timerPill: { backgroundColor: '#0F172A', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: '#38BDF866' },
  timerText: { color: '#38BDF8', fontSize: 13, fontWeight: '800' },
  stageTag: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1, backgroundColor: '#0B132B' },
  stageTagText: { fontSize: 12, fontWeight: '800' },
  questionCard: { backgroundColor: 'rgba(22,36,71,0.94)', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  alarmBorder: { borderColor: '#EF4444', borderWidth: 2 },
  noteText: { color: '#94A3B8', fontSize: 11.5, textAlign: 'right', marginBottom: 6 },
  questionText: { color: '#F8FAFC', fontSize: 16.5, lineHeight: 27, fontWeight: '700', textAlign: 'right', marginBottom: 14 },
  slotsRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', gap: 7, marginBottom: 14 },
  slotBox: { width: 38, height: 44, borderRadius: 10, backgroundColor: '#0B132B', borderWidth: 1.5, borderColor: '#334155', alignItems: 'center', justifyContent: 'center' },
  slotBoxActive: { borderColor: '#F59E0B', backgroundColor: '#1E293B' },
  slotBoxRevealed: { borderColor: '#22C55E' },
  slotText: { color: '#F8FAFC', fontSize: 18, fontWeight: '800' },
  keyboardGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', gap: 7, marginBottom: 12 },
  keyBtn: { width: 44, height: 40, borderRadius: 9, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center' },
  keyText: { color: '#0F172A', fontSize: 16, fontWeight: '800' },
  feedbackBox: { padding: 10, borderRadius: 10, marginBottom: 10 },
  feedbackOk: { backgroundColor: 'rgba(34,197,94,0.2)', borderWidth: 1, borderColor: '#22C55E' },
  feedbackErr: { backgroundColor: 'rgba(239,68,68,0.2)', borderWidth: 1, borderColor: '#EF4444' },
  feedbackText: { color: '#F8FAFC', fontSize: 13, fontWeight: '700', textAlign: 'right' },
  answerRevealBox: { backgroundColor: '#0B132B', borderRadius: 10, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: '#FBBF2466' },
  answerRevealValue: { color: '#FDE68A', fontSize: 14.5, fontWeight: '800', textAlign: 'right' },
  bottomActionsRow: { flexDirection: 'row', gap: 6 },
  actionChip: { flex: 1, backgroundColor: '#1E293B', paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  revealAdChip: { backgroundColor: '#15803D' },
  nextChip: { backgroundColor: '#2563EB' },
  actionChipText: { color: '#F8FAFC', fontSize: 11.5, fontWeight: '800' },
  revealAdText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  nextChipText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', padding: 24 },
  modalCard: { backgroundColor: '#162447', borderRadius: 18, padding: 20, gap: 12 },
  modalTitle: { color: '#F8FAFC', fontSize: 16, fontWeight: '800', textAlign: 'center' },
  modalSub: { color: '#CBD5E1', fontSize: 13.5, textAlign: 'center' },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalRetryBtn: { flex: 1, backgroundColor: '#2563EB', paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  modalCloseBtn: { flex: 1, backgroundColor: '#334155', paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  modalCloseText: { color: '#F8FAFC', fontWeight: '700' },
});
