import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
  Dimensions,
  I18nManager,
  Animated,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

try {
  I18nManager.allowRTL(true);
} catch (e) {}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const STORAGE_KEY = '@abqari_progress_v2';

// 150 سؤالاً حرفياً من abqari_filtered_questions-v3.docx موزعة على 6 مراحل (25 سؤالاً لكل مرحلة)
const RAW_150_QUESTIONS = [
  // المرحلة 1: مبتدئ (1 - 25)
  { q: 'ما عاصمة المملكة المغربية؟', a: 'الرباط', note: 'ثقافة عامة' },
  { q: 'ما اللغة الرسمية الثانية في المغرب إلى جانب العربية؟', a: 'الأمازيغية', note: 'ثقافة عامة' },
  { q: 'ما اسم المحيط الذي يقع غرب المغرب؟', a: 'المحيط الأطلسي', note: 'جغرافيا' },
  { q: 'كم عدد أيام السنة العادية؟', a: '365 يوماً', note: 'ثقافة عامة' },
  { q: 'ما أكبر كوكب في المجموعة الشمسية؟', a: 'المشتري', note: 'علوم' },
  { q: 'ما الكوكب المعروف بالكوكب الأحمر؟', a: 'المريخ', note: 'علوم' },
  { q: 'ما اسم أقرب نجم إلى الأرض؟', a: 'الشمس', note: 'علوم' },
  { q: 'ما أكبر محيط في العالم؟', a: 'المحيط الهادئ', note: 'جغرافيا' },
  { q: 'ما اسم أكبر صحراء حارة في العالم؟', a: 'الصحراء الكبرى', note: 'جغرافيا' },
  { q: 'ما عاصمة مصر؟', a: 'القاهرة', note: 'جغرافيا' },
  { q: 'ما عاصمة أستراليا؟', a: 'كانبيرا', note: 'جغرافيا' },
  { q: 'ما عاصمة البرتغال؟', a: 'لشبونة', note: 'جغرافيا' },
  { q: 'ما عاصمة الأردن؟', a: 'عمّان', note: 'جغرافيا' },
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
  { q: 'ما اسم أصغر عظمة في جسم الإنسان؟', a: 'عظمة الركاب في الأذن الوسطى', note: 'علوم' },
  { q: 'ما الغاز الذي تمتصه النباتات أثناء البناء الضوئي؟', a: 'ثاني أكسيد الكربون', note: 'علوم' },
  { q: 'ما اسم العملية التي يتحول فيها الماء السائل إلى بخار؟', a: 'التبخر', note: 'علوم' },
  { q: 'ما اسم الجهاز الذي يقيس درجة الحرارة؟', a: 'مقياس الحرارة (الترمومتر)', note: 'علوم' },
  { q: 'ما اسم العلم الذي يدرس الزلازل؟', a: 'علم الزلازل', note: 'علوم' },
  { q: 'ما اسم أطول نهر في المغرب؟', a: 'نهر أم الربيع', note: 'من أطول الأنهار المغربية، وتختلف الإجابة حسب معيار القياس.' },
  { q: 'ما اسم المضيق الذي يفصل المغرب عن إسبانيا؟', a: 'مضيق جبل طارق', note: 'يصل المحيط الأطلسي بالبحر المتوسط.' },
  { q: 'من هو القائد القرطاجي الذي عبر جبال الألب بالفيلة؟', a: 'حنبعل', note: 'تاريخ' },
  { q: 'ما اسم أول دولة استخدمت الورق النقدي على نطاق واسع تاريخياً؟', a: 'الصين', note: 'تاريخ' },
  { q: 'من هو مؤلف كتاب «الأمير»؟', a: 'نيكولو مكيافيلي', note: 'تاريخ' },
  { q: 'ما اسم المدينة التي دمرها بركان فيزوف سنة 79م؟', a: 'بومبي', note: 'تاريخ' },
  { q: 'من هو العالم الذي وضع قوانين الحركة الثلاثة؟', a: 'إسحاق نيوتن', note: 'علوم' },
  { q: 'ما اسم المعاهدة التي أنهت الحرب العالمية الأولى رسمياً مع ألمانيا؟', a: 'معاهدة فرساي', note: 'تاريخ' },
  { q: 'من هو مؤسس علم الجبر الذي اشتق منه اسمه؟', a: 'محمد بن موسى الخوارزمي', note: 'تاريخ العلوم' },
  { q: 'ما اسم الكتابة التي تستخدم نقاطاً بارزة لمساعدة المكفوفين على القراءة؟', a: 'طريقة برايل', note: 'ثقافة عامة' },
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
  { q: 'شنو هو اللي عندو مفاتيح وما كيفتح حتى باب؟', a: 'البيانو (أو لوحة المفاتيح)', note: 'حجاية مغربية' },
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
  { q: 'أي عدد أكبر: 0.7 أم 0.65؟', a: '0.7', note: 'لأن 0.70 أكبر من 0.65.' },
  { q: 'في كلمة «مدرسة»، ما الحرف الذي يتكرر؟', a: 'لا يوجد حرف متكرر', note: 'تركيز' },

  // المرحلة 4: خبير (76 - 100)
  { q: 'كم عدد الحروف في العبارة «المغرب جميل» دون احتساب المسافة؟', a: '10', note: 'المغرب 6، جميل 4.' },
  { q: 'كم مرة يظهر الرقم 2 في الأعداد من 1 إلى 20؟', a: '3 مرات', note: 'في 2 و12 و20.' },
  { q: 'كم مرة يظهر الرقم 1 عند كتابة الأعداد من 1 إلى 20؟', a: '12 مرة', note: '1، 10، 11 (مرتان)، 12، 13، 14، 15، 16، 17، 18، 19.' },
  { q: 'أي كلمة مختلفة: تفاح، موز، جزر، عنب؟', a: 'جزر', note: 'لأنه خضر وليس فاكهة في التصنيف المعتاد.' },
  { q: 'أي عدد لا ينتمي للمجموعة: 3، 6، 9، 11، 12؟', a: '11', note: 'باقي الأعداد من مضاعفات 3.' },
  { q: 'أي كلمة يمكن قراءتها من اليمين واليسار بالشكل نفسه: باب، قلم، كتاب؟', a: 'باب', note: 'تركيز' },
  { q: 'إذا عكسنا ترتيب الحروف في كلمة «باب»، ماذا تصبح؟', a: 'باب', note: 'الكلمة متناظرة.' },
  { q: 'إذا كان A=1 وB=2 وC=3، فما معنى الرمز 3-1-20؟', a: 'CAT', note: 'شفرة سرية' },
  { q: 'إذا كان A=1 وB=2 وC=3، فما قيمة الرمز CAB؟', a: '312', note: 'C=3 وA=1 وB=2.' },
  { q: 'حوّل الأرقام إلى حروف حسب A=1 وB=2...: 13-1-16.', a: 'MAP', note: 'M=13، A=1، P=16.' },
  { q: 'باستعمال A=1 إلى Z=26، فك الرمز 2-5-14.', a: 'BEN', note: 'B=2، E=5، N=14.' },
  { q: 'إذا كان كل حرف يتقدم حرفاً واحداً في الأبجدية اللاتينية، تصبح CAT هي DBU. ما تشفير DOG؟', a: 'EPH', note: 'شفرة سرية' },
  { q: 'شفرة: 1=أ، 2=ب، 3=ت، 4=ث. ما الحروف التي تمثلها 3-1-4؟', a: 'ت أ ث', note: 'شفرة سرية' },
  { q: 'إذا كانت كل إشارة تمثل رقماً: ●=1، ▲=2، ■=3، فما قيمة ▲●■؟', a: '213', note: 'شفرة سرية' },
  { q: 'رجل خرج تحت المطر بلا مظلة ولا قبعة، ولم تبتل شعرة من رأسه. لماذا؟', a: 'لأنه أصلع', note: 'منطق' },
  { q: 'عندك 5 شموع مشتعلة وأطفأت اثنتين. كم شمعة بقيت موجودة؟', a: '5 شموع', note: 'اثنتان مطفأتان وثلاث ما زالت مشتعلة.' },
  { q: 'في سباق، كان أحمد قبل يوسف، ويوسف قبل كريم، وكريم قبل سعيد. من الأول؟', a: 'أحمد', note: 'منطق' },
  { q: 'في سباق، تجاوزتَ المتسابق الذي في المركز الثاني. في أي مركز أصبحت؟', a: 'الثاني', note: 'لأنك أخذت مكان المتسابق الذي كان في المركز الثاني.' },
  { q: 'عندك 3 تفاحات وخديتي منهم جوج. شحال عندك؟', a: 'جوج', note: 'لأنك أخذت تفاحتين.' },
  { q: 'كنبان فالليل، كنختافي فالنهار، وكنضوي بلا ما نحرق. شكون أنا؟', a: 'القمر', note: 'شكون أنا' },
  { q: 'نكون أبيض في الحقل، أصفر في السوق، وبني في الكأس. شكون أنا؟', a: 'القهوة', note: 'من حبوب القهوة إلى التحميص ثم المشروب؛ الصياغة مجازية.' },
  { q: 'كمّل المثل المغربي: اللي دار راسو فالنخالة...', a: 'ينقبو الدجاج', note: 'مثل مغربي أصيل.' },
  { q: 'كمّل المثل المغربي: اللي فاتك بليلة...', a: 'فاتك بحيلة', note: 'مثل مغربي أصيل.' },
  { q: 'كمّل المثل العربي: لكل جواد...', a: 'كبوة', note: 'مثل عربي فصيح.' },
  { q: 'كمّل المثل العربي: درهم وقاية...', a: 'خير من قنطار علاج', note: 'مثل عربي فصيح.' },

  // المرحلة 5: أسطورة (101 - 125)
  { q: 'كمّل المثل المغربي: اللي ما عندو قديم...', a: 'ما عندو جديد', note: 'مثل مغربي أصيل.' },
  { q: 'كمّل المثل المغربي: اللي بغا الزين...', a: 'يصبر للعذاب', note: 'مثل مغربي أصيل.' },
  { q: 'كمّل المثل المغربي: اللي حفر شي حفرة...', a: 'يطيح فيها', note: 'مثل مغربي أصيل.' },
  { q: 'كمّل المثل المغربي: اللي بغا العسل...', a: 'يصبر لقريص النحل', note: 'مثل مغربي أصيل.' },
  { q: 'كمّل المثل العربي: رب أخ لك...', a: 'لم تلده أمك', note: 'مثل عربي فصيح.' },
  { q: 'أم عمرها 40 سنة وابنها 10 سنوات. بعد كم سنة يصبح عمر الأم ضعف عمر الابن؟', a: 'بعد 20 سنة', note: '60 و30.' },
  { q: 'إذا كان 3 قطط تصطاد 3 فئران في 3 دقائق، فكم تحتاج 100 قطة لاصطياد 100 فأر بالمعدل نفسه؟', a: '3 دقائق', note: 'منطق' },
  { q: 'وجد المحقق آثار أقدام مبللة تقود إلى الباب، لكن لا توجد آثار عائدة. ما الاحتمال الأقرب؟', a: 'الشخص خرج من المكان', note: 'لغز استنتاجي بسيط، وليس دليلاً قاطعاً.' },
  { q: 'دخلت غرفة فيها مصباح مطفأ وبجانبك مفتاح واحد. ماذا تفعل أولاً لتضيء الغرفة؟', a: 'أضغط المفتاح', note: 'متاهة عقلية' },
  { q: 'أب وابنه تعرضا لحادث. نُقل الابن إلى المستشفى وقال الجرّاح: «هذا ابني». كيف ذلك؟', a: 'الجرّاحة هي أمه', note: 'المحقق الذكي' },
  { q: 'أمامك كوب ماء نصفه ممتلئ. كيف تجعله يبدو ممتلئاً تماماً دون إضافة ماء أو تغيير الكوب؟', a: 'تملأ النصف الفارغ بالهواء', note: 'المحقق الذكي' },
  { q: 'لدى مريم 4 بنات، ولكل بنت أخ واحد. كم عدد أبناء مريم؟', a: '5', note: 'أربع بنات وأخ واحد مشترك بينهن.' },
  { q: 'دخل شخص إلى مطعم وطلب كأس ماء. وجّه النادل إليه مسدساً، فقال الشخص شكراً وغادر. لماذا؟', a: 'كان مصاباً بالفواق، فأفزعه النادل فتوقف', note: 'المحقق الذكي' },
  { q: 'إذا كان ثمن سلعة 240 درهماً وخُفّض بنسبة 25%، فما ثمنها الجديد؟', a: '180 درهماً', note: 'تطبيق حسابي — التخفيض 60 درهماً.' },
  { q: 'إذا كان ثمن 2 كغ من التفاح 18 درهماً، فكم ثمن 5 كغ بالسعر نفسه؟', a: '45 درهماً', note: 'تناسب طردي — ثمن الكيلو 9 دراهم.' },
  { q: 'إذا قطعت سيارة 150 كلم في 3 ساعات بسرعة ثابتة، فما سرعتها؟', a: '50 كلم/ساعة', note: 'مسألة فيزيائية حسابية.' },
  { q: 'إذا كان الرمز 🔑 يعني + و⭐ يعني ×، احسب: 3 ⭐ 4 🔑 2 مع أسبقية الضرب.', a: '14', note: 'شفرة سرية — 3 × 4 + 2 = 14.' },
  { q: 'احسب: (120 ÷ 5) + (7 × 3).', a: '45', note: 'أسبقية العمليات — 24 + 21 = 45.' },
  { q: 'احسب: 15 × 6 − 20.', a: '70', note: 'أسبقية العمليات.' },
  { q: 'إذا كان 5x = 45، فما قيمة x؟', a: '9', note: 'معادلة جبرية.' },
  { q: 'ما ناتج 25% من 200؟', a: '50', note: 'نسبة مئوية.' },
  { q: 'ما العدد الذي إذا أخذت ثلثه ثم أضفت 6 أصبح 18؟', a: '36', note: 'ذكاء رياضي — (36 ÷ 3) + 6 = 18.' },
  { q: 'عدد إذا ضربته في 3 ثم طرحت 6 كان الناتج 21. ما العدد؟', a: '9', note: 'الصندوق الغامض — 9 × 3 − 6 = 21.' },
  { q: 'عدد إذا أضفت إليه 8 ثم قسمت الناتج على 2 تحصل على 10. ما العدد؟', a: '12', note: 'الصندوق الغامض — (12 + 8) ÷ 2 = 10.' },
  { q: 'أنا عدد بين 20 و30، يقبل القسمة على 3 و5 معاً. من أكون؟', a: '30', note: 'الصندوق الغامض — المضاعف المشترك الأصغر لـ 3 و5 هو 15 ومضاعفه 30.' },

  // المرحلة 6: القمة (126 - 150)
  { q: 'أنا عدد من رقمين. مجموع رقميّ 11، وإذا عكست رقميّ نقص العدد 27. ما أنا؟', a: '74', note: 'الصندوق الغامض — 74 − 47 = 27 و7 + 4 = 11.' },
  { q: 'رقم من خانتين: رقم العشرات أكبر من الآحاد بـ2، ومجموعهما 10. ما العدد؟', a: '64', note: 'الصندوق الغامض — 6 + 4 = 10 والفرق 2.' },
  { q: 'رقم سري من رقمين: مجموع رقميه 9، والفرق بينهما 3، والرقم الأكبر أولاً. ما الرمز؟', a: '63', note: 'الصندوق الغامض — 6 + 3 = 9 والفرق 3.' },
  { q: 'ثلاثة أعداد متتالية مجموعها 72. ما العدد الأوسط؟', a: '24', note: 'الصندوق الغامض — 23 + 24 + 25 = 72.' },
  { q: 'قفل رقمي: العدد الأول نصف 8، والثاني ضعف 3، والثالث أصغر عدد أولي. ما الرمز؟', a: '462', note: 'الصندوق الغامض — 4، 6، 2.' },
  { q: 'قفل من 3 أرقام: الأول نصف 10، الثاني عدد أضلاع المثلث، والثالث عدد أيام الأسبوع. ما الرمز؟', a: '537', note: 'الصندوق الغامض — 5، 3، 7.' },
  { q: 'ما العدد التالي في التسلسل: 1، 1، 2، 3، 5، 8، ...؟', a: '13', note: 'تسلسل فيبوناتشي — كل عدد يساوي مجموع العددين السابقين.' },
  { q: 'ما العدد التالي في التسلسل: 4، 9، 19، 39، ...؟', a: '79', note: 'متتالية صعبة — نضرب في 2 ثم نضيف 1.' },
  { q: 'ما العدد التالي في التسلسل: 2، 5، 10، 17، 26، ...؟', a: '37', note: 'متتالية صعبة — الفروق 3، 5، 7، 9، ثم 11.' },
  { q: 'ما العدد التالي في التسلسل: 81، 27، 9، 3، ...؟', a: '1', note: 'متتالية هندسية — نقسم على 3 كل مرة.' },
  { q: 'ما العدد التالي في التسلسل: 100، 81، 64، 49، 36، ...؟', a: '25', note: 'متتالية المربعات — مربعات الأعداد من 10 نزولاً.' },
  { q: 'ما العدد التالي في التسلسل: 1، 4، 9، 16، 25، ...؟', a: '36', note: 'متتالية المربعات — مربعات الأعداد من 1 إلى 6.' },
  { q: 'ما العدد التالي في التسلسل: 7، 14، 28، 56، ...؟', a: '112', note: 'متتالية هندسية — نضاعف كل مرة.' },
  { q: 'ما العدد التالي في التسلسل: 3، 6، 12، 24، ...؟', a: '48', note: 'متتالية هندسية — نضاعف كل مرة.' },
  { q: 'ما العدد التالي في التسلسل: 2، 4، 8، 16، ...؟', a: '32', note: 'متتالية هندسية — كل عدد ضعف السابق.' },
  { q: 'ما العدد التالي في التسلسل: 100، 90، 80، 70، ...؟', a: '60', note: 'متتالية — نطرح 10 كل مرة.' },
  { q: 'ثلاثة صناديق: واحد فيه تفاح فقط، والثاني برتقال فقط، والثالث خليط. كل الملصقات خاطئة. إذا سحبت ثمرة واحدة من الصندوق المكتوب عليه «خليط»، ماذا تعرف؟', a: 'أنه يحتوي نوعاً واحداً فقط', note: 'لأن الملصق خاطئ، فلا يمكن أن يكون خليطاً؛ الثمرة المسحوبة تحدد نوعه ومنه تُستنتج البقية.' },
  { q: 'وجدت رسالة تقول: «أنا لست في الصندوق الأحمر ولا الأزرق». وهناك صندوق أحمر وأزرق وأخضر، والرسالة داخل أحدها. إذا كانت الرسالة صادقة، فأين يمكن أن تكون؟', a: 'الصندوق الأخضر', note: 'منطق' },
  { q: 'ثلاثة مفاتيح خارج غرفة، ومصباح واحد داخلها. يمكنك دخول الغرفة مرة واحدة فقط. كيف تعرف مفتاح المصباح؟', a: 'شغّل الأول دقائق ثم أطفئه، وشغّل الثاني وادخل: المضيء للثاني، الدافئ المطفأ للأول، والبارد المطفأ للثالث.', note: 'المحقق الذكي' },
  { q: 'في عائلة، لكل ولد عدد من الإخوة يساوي عدد الأخوات، ولكل بنت عدد الإخوة ضعف عدد الأخوات. كم عدد الأولاد والبنات؟', a: '4 أولاد و3 بنات', note: 'للولد 3 إخوة و3 أخوات، وللبنت 4 إخوة و2 أختان.' },
  { q: 'لديك حبلان، يحترق كل واحد منهما بالكامل في 60 دقيقة لكن بسرعة غير منتظمة. كيف تقيس 45 دقيقة؟', a: 'أشعل الحبل الأول من الطرفين والثاني من طرف واحد. عندما ينتهي الأول بعد 30 دقيقة، أشعل الطرف الآخر من الحبل الثاني؛ ينتهي بعد 15 دقيقة إضافية.', note: 'المجموع 45 دقيقة.' },
  { q: 'أمامك بابان: واحد للنجاة وآخر للخطر، وحارسان؛ أحدهما يصدق دائماً والآخر يكذب دائماً. ما السؤال الواحد الذي تسأله لأحدهما لتعرف باب النجاة؟', a: 'اسأله: «لو سألت الحارس الآخر عن باب النجاة، أي باب سيشير إليه؟» ثم اختر الباب الآخر.', note: 'المتاهة العقلية' },
  { q: 'رجل نظر إلى صورة وقال: «ليس لي إخوة ولا أخوات، لكن والد هذا الشخص هو ابن أبي». من في الصورة؟', a: 'ابنه', note: 'ابن أبي هو الرجل نفسه.' },
  { q: 'لديك إناء سعته 5 لترات وآخر سعته 3 لترات. كيف تحصل على 4 لترات بالضبط؟', a: 'املأ إناء 5 لترات، وصب منه في إناء 3 حتى يمتلئ؛ يبقى لتران في إناء 5. أفرغ إناء 3، وانقل إليه اللترين، ثم املأ إناء 5 وصب منه لتراً واحداً لإكمال إناء 3؛ يبقى 4 لترات في إناء 5.', note: 'منطق' },
  { q: 'لديك 8 كرات متشابهة، واحدة أخف (أو أثقل). ما أقل عدد من الوزنات بميزان الكفتين لمعرفة الكرة المختلفة؟', a: 'وزنتان', note: 'زن 3 مقابل 3؛ إذا تساوتا زن الكرتين المتبقيتين، وإذا اختلفتا زن كرتين من المجموعة المشتبه بها.' },
];

const STAGES = [
  { id: 1, title: 'مبتدئ', color: '#22C55E', badge: '01' },
  { id: 2, title: 'مستكشف', color: '#06B6D4', badge: '02' },
  { id: 3, title: 'محترف', color: '#3B82F6', badge: '03' },
  { id: 4, title: 'خبير', color: '#8B5CF6', badge: '04' },
  { id: 5, title: 'أسطورة', color: '#F59E0B', badge: '05' },
  { id: 6, title: 'القمة', color: '#EF4444', badge: '06' },
];

const QUESTIONS_PER_STAGE = 25;

function normalizeAnswer(str = '') {
  return str
    .toLowerCase()
    .replace(/[أإآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function App() {
  const [solvedIds, setSolvedIds] = useState([]);
  const [stars, setStars] = useState(0);
  const [chestsOpened, setChestsOpened] = useState(0);
  const [screen, setScreen] = useState('map'); // 'map' | 'play'
  const [activeStage, setActiveStage] = useState(1);
  const [currentIndexInStage, setCurrentIndexInStage] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [feedback, setFeedback] = useState(null); // null | { ok: boolean, message: string }
  const [showAnswer, setShowAnswer] = useState(false);

  const cloudAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          setSolvedIds(Array.isArray(parsed.solvedIds) ? parsed.solvedIds : []);
          setStars(typeof parsed.stars === 'number' ? parsed.stars : 0);
          setChestsOpened(typeof parsed.chestsOpened === 'number' ? parsed.chestsOpened : 0);
        }
      } catch (e) {}
    })();
  }, []);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(cloudAnim, { toValue: 1, duration: 2400, useNativeDriver: true }),
        Animated.timing(cloudAnim, { toValue: 0, duration: 2400, useNativeDriver: true }),
      ])
    ).start();
  }, [cloudAnim]);

  const saveProgress = async (nextSolved, nextStars, nextChests) => {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          solvedIds: nextSolved,
          stars: nextStars,
          chestsOpened: nextChests,
        })
      );
    } catch (e) {}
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
    return prevStage.solvedCount >= Math.ceil(QUESTIONS_PER_STAGE * 0.6) || prevStage.solvedCount === QUESTIONS_PER_STAGE;
  };

  const currentStageObj = stagesWithQuestions[activeStage - 1] || stagesWithQuestions[0];
  const currentQuestion = currentStageObj.items[currentIndexInStage] || currentStageObj.items[0];

  const openStage = (stageId) => {
    if (!isStageUnlocked(stageId)) {
      setFeedback({ ok: false, message: 'هذه المرحلة محمية بالغمام؛ أكمل المرحلة السابقة لفتحها.' });
      return;
    }
    setActiveStage(stageId);
    const stageData = stagesWithQuestions[stageId - 1];
    const firstUnsolved = stageData.items.findIndex((q) => !solvedIds.includes(q.id));
    setCurrentIndexInStage(firstUnsolved >= 0 ? firstUnsolved : 0);
    setUserAnswer('');
    setFeedback(null);
    setShowAnswer(false);
    setScreen('play');
  };

  const handleCheckAnswer = () => {
    const cleanInput = normalizeAnswer(userAnswer);
    const cleanTarget = normalizeAnswer(currentQuestion.a);
    if (!cleanInput) {
      setFeedback({ ok: false, message: 'اكتب جوابك أولاً قبل التحقق.' });
      return;
    }
    const isMatch =
      cleanInput === cleanTarget ||
      (cleanTarget.length >= 3 && cleanTarget.includes(cleanInput) && cleanInput.length >= Math.min(4, cleanTarget.length));

    if (isMatch) {
      const alreadySolved = solvedIds.includes(currentQuestion.id);
      const nextSolved = alreadySolved ? solvedIds : [...solvedIds, currentQuestion.id];
      const nextStars = alreadySolved ? stars : stars + 1;
      const earnedChest = !alreadySolved && nextSolved.length % 25 === 0;
      const nextChests = earnedChest ? chestsOpened + 1 : chestsOpened;

      setSolvedIds(nextSolved);
      setStars(nextStars);
      setChestsOpened(nextChests);
      saveProgress(nextSolved, nextStars, nextChests);

      setFeedback({
        ok: true,
        message: earnedChest
          ? 'جواب صحيح! فتحت صندوقاً جديداً في رحلة العباقرة.'
          : 'أحسنت! جواب صحيح ومضبوط.',
      });
    } else {
      setFeedback({ ok: false, message: 'ليس بعد؛ جرّب صياغة أخرى أو اكشف الجواب.' });
    }
  };

  const handleNext = () => {
    setFeedback(null);
    setShowAnswer(false);
    setUserAnswer('');
    if (currentIndexInStage + 1 < currentStageObj.items.length) {
      setCurrentIndexInStage(currentIndexInStage + 1);
    } else if (activeStage < STAGES.length && isStageUnlocked(activeStage + 1)) {
      openStage(activeStage + 1);
    } else {
      setScreen('map');
    }
  };

  const cloudTranslate = cloudAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-3, 3],
  });

  const totalSolved = solvedIds.length;
  const progressPercent = Math.min(100, Math.round((totalSolved / RAW_150_QUESTIONS.length) * 100));

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0B132B" />

      {/* الشريط العلوي المتمركز بدقة بين النجمة والصندوق */}
      <View style={styles.topBar}>
        <View style={styles.metricBadge}>
          <Text style={styles.metricIcon}>★</Text>
          <Text style={styles.metricValue}>{stars}</Text>
        </View>

        <View style={styles.centerSlot}>
          <View style={styles.centerPill}>
            <Text style={styles.centerPillText} numberOfLines={1}>
              {totalSolved} / {RAW_150_QUESTIONS.length} • {progressPercent}%
            </Text>
            <View style={styles.miniTrack}>
              <View style={[styles.miniFill, { width: `${progressPercent}%` }]} />
            </View>
          </View>
        </View>

        <View style={styles.metricBadge}>
          <Text style={styles.metricValue}>{chestsOpened}</Text>
          <Text style={styles.metricIcon}>▣</Text>
        </View>
      </View>

      {screen === 'map' ? (
        <ScrollView contentContainerStyle={styles.mapContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.headerCard}>
            <Text style={styles.appTitle}>رحلة العباقرة — المملكة المغربية</Text>
            <Text style={styles.appSubtitle}>6 مراحل • 25 تحدياً في كل مرحلة (150 سؤالاً)</Text>
          </View>

          <View style={styles.trailWrapper}>
            {[...stagesWithQuestions].reverse().map((stage, revIdx) => {
              const unlocked = isStageUnlocked(stage.id);
              const isLeft = revIdx % 2 === 0;

              return (
                <View key={stage.id} style={styles.nodeRow}>
                  {revIdx > 0 && <View style={styles.connectorLine} />}

                  <View style={[styles.nodeBlock, isLeft ? styles.alignStart : styles.alignEnd]}>
                    {/* عقدة المرحلة مع غمامة تغطي الدائرة المقفولة فقط دون حجب العنوان */}
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => openStage(stage.id)}
                      style={styles.nodeTouchArea}
                    >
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
                            style={[
                              styles.cloudOverlay,
                              { transform: [{ translateX: cloudTranslate }] },
                            ]}
                          >
                            <View style={styles.cloudPuffMain} />
                            <View style={styles.cloudPuffLeft} />
                            <View style={styles.cloudPuffRight} />
                            <Text style={styles.lockGlyph}>⚿</Text>
                          </Animated.View>
                        )}
                      </View>
                    </TouchableOpacity>

                    {/* اسم المرحلة يبقى واضحاً بالكامل أسفل العقدة */}
                    <View style={styles.stageLabelBox}>
                      <Text style={[styles.stageTitle, { color: unlocked ? '#F8FAFC' : '#94A3B8' }]}>
                        {stage.title}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.playContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.playHeader}>
            <TouchableOpacity onPress={() => setScreen('map')} style={styles.backBtn}>
              <Text style={styles.backBtnText}>← الخريطة</Text>
            </TouchableOpacity>
            <View style={[styles.stageTag, { backgroundColor: `${currentStageObj.color}22`, borderColor: currentStageObj.color }]}>
              <Text style={[styles.stageTagText, { color: currentStageObj.color }]}>
                {currentStageObj.title} • {currentIndexInStage + 1}/{currentStageObj.items.length}
              </Text>
            </View>
          </View>

          <View style={styles.questionCard}>
            <Text style={styles.noteText}>{currentQuestion.note}</Text>
            <Text style={styles.questionText}>{currentQuestion.q}</Text>

            <TextInput
              style={styles.input}
              value={userAnswer}
              onChangeText={setUserAnswer}
              placeholder="اكتب الجواب هنا..."
              placeholderTextColor="#64748B"
              textAlign="right"
            />

            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleCheckAnswer}>
                <Text style={styles.primaryBtnText}>تحقق من الجواب</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => setShowAnswer((prev) => !prev)}
              >
                <Text style={styles.secondaryBtnText}>{showAnswer ? 'إخفاء الجواب' : 'كشف الجواب'}</Text>
              </TouchableOpacity>
            </View>

            {feedback && (
              <View style={[styles.feedbackBox, feedback.ok ? styles.feedbackOk : styles.feedbackErr]}>
                <Text style={styles.feedbackText}>{feedback.message}</Text>
              </View>
            )}

            {showAnswer && (
              <View style={styles.answerRevealBox}>
                <Text style={styles.answerRevealLabel}>الجواب الصحيح:</Text>
                <Text style={styles.answerRevealValue}>{currentQuestion.a}</Text>
              </View>
            )}

            <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
              <Text style={styles.nextBtnText}>التحدي التالي →</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0B132B',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#111C3A',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    gap: 8,
  },
  metricBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C2541',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 5,
    minWidth: 58,
    justifyContent: 'center',
  },
  metricIcon: {
    color: '#FBBF24',
    fontSize: 14,
    fontWeight: '700',
  },
  metricValue: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPill: {
    width: '100%',
    maxWidth: 190,
    backgroundColor: '#0B132B',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
  },
  centerPillText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  miniTrack: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    backgroundColor: '#1E293B',
    overflow: 'hidden',
  },
  miniFill: {
    height: '100%',
    backgroundColor: '#38BDF8',
    borderRadius: 2,
  },
  mapContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  headerCard: {
    backgroundColor: '#162447',
    borderRadius: 18,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  appTitle: {
    color: '#F8FAFC',
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  appSubtitle: {
    color: '#94A3B8',
    fontSize: 12.5,
    textAlign: 'center',
    marginTop: 5,
  },
  trailWrapper: {
    alignItems: 'center',
  },
  nodeRow: {
    width: '100%',
    alignItems: 'center',
    position: 'relative',
  },
  connectorLine: {
    width: 3,
    height: 28,
    backgroundColor: 'rgba(148, 163, 184, 0.35)',
    marginVertical: 2,
  },
  nodeBlock: {
    width: '100%',
    paddingHorizontal: Math.max(12, SCREEN_WIDTH * 0.08),
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  nodeTouchArea: {
    alignItems: 'center',
  },
  nodeCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'visible',
  },
  nodeNumber: {
    fontSize: 22,
    fontWeight: '900',
  },
  nodeCount: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  cloudOverlay: {
    position: 'absolute',
    width: 108,
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  cloudPuffMain: {
    position: 'absolute',
    width: 82,
    height: 46,
    borderRadius: 24,
    backgroundColor: 'rgba(226, 232, 240, 0.9)',
    bottom: 8,
  },
  cloudPuffLeft: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(241, 245, 249, 0.92)',
    left: 8,
    bottom: 14,
  },
  cloudPuffRight: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(241, 245, 249, 0.92)',
    right: 10,
    bottom: 12,
  },
  lockGlyph: {
    position: 'relative',
    zIndex: 10,
    fontSize: 18,
    color: '#0F172A',
    fontWeight: '900',
  },
  stageLabelBox: {
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#111C3A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  stageTitle: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  playContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  playHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  backBtn: {
    backgroundColor: '#1C2541',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  backBtnText: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '700',
  },
  stageTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  stageTagText: {
    fontSize: 13,
    fontWeight: '800',
  },
  questionCard: {
    backgroundColor: '#162447',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  noteText: {
    color: '#94A3B8',
    fontSize: 12,
    textAlign: 'right',
    marginBottom: 8,
  },
  questionText: {
    color: '#F8FAFC',
    fontSize: 18,
    lineHeight: 30,
    fontWeight: '700',
    textAlign: 'right',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#0B132B',
    color: '#F8FAFC',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.3)',
    marginBottom: 14,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '700',
  },
  feedbackBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
  },
  feedbackOk: {
    backgroundColor: 'rgba(34, 197, 94, 0.18)',
    borderWidth: 1,
    borderColor: '#22C55E',
  },
  feedbackErr: {
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  feedbackText: {
    color: '#F8FAFC',
    fontSize: 13.5,
    textAlign: 'right',
    fontWeight: '600',
  },
  answerRevealBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#0B132B',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.45)',
  },
  answerRevealLabel: {
    color: '#FBBF24',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
  },
  answerRevealValue: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'right',
    marginTop: 4,
  },
  nextBtn: {
    marginTop: 16,
    backgroundColor: '#0F172A',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  nextBtnText: {
    color: '#38BDF8',
    fontSize: 14,
    fontWeight: '800',
  },
});
