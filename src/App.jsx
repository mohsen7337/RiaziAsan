import React, { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, BrainCircuit, Calculator, Gamepad2, GraduationCap, Search, Sparkles, Trophy, ChevronLeft, Menu, X, Star, Target, CheckCircle2, ArrowRight, Lightbulb, Send, RotateCcw, Award, MessageCircle, Home, Camera } from 'lucide-react'
import { askMathTeacher } from './lib/aiClient'

const cleanTutorText = value => String(value ?? '')
  .replace(/```[a-z]*\n?/gi, '').replace(/```/g, '')
  .replace(/^\s{0,3}#{1,6}\s*/gm, '')
  .replace(/\*\*(.*?)\*\*/gs, '$1').replace(/__(.*?)__/gs, '$1')
  .replace(/(?<!\*)\*(?!\s)(.*?)(?<!\s)\*(?!\*)/gs, '$1')
  .replace(/~~(.*?)~~/gs, '$1').replace(/^\s*[-*+]\s+/gm, '• ')
  .replace(/\\([*_{}\[\]()#+.!|>])/g, '$1').replace(/[✦✧]/g, '')
  .replace(/\n{3,}/g, '\n\n').trim();

function lessonFor(gradeNumber, chapterName) {
  const t = chapterName || '';
  const has = (...words) => words.some(w => t.includes(w));
  if (has('مجموعه')) return { idea:'مجموعه یعنی گردآوری مشخصی از اشیا یا عددها. هر عضو یا در مجموعه هست یا نیست؛ برای نمایش مجموعه معمولاً از آکولاد استفاده می‌کنیم.', example:'A={۱،۲،۳} و B={۳،۴}. عضو مشترک دو مجموعه ۳ است؛ پس A∩B={۳} و اجتماع آن‌ها A∪B={۱،۲،۳،۴} می‌شود.', steps:['اعضای هر مجموعه را داخل آکولاد می‌نویسیم.','برای اشتراک، فقط عضوهای مشترک را نگه می‌داریم.','برای اجتماع، همهٔ عضوها را بدون تکرار می‌نویسیم.'], exercise:'اگر A={۲،۴،۶} و B={۴،۶،۸} باشد، اشتراک دو مجموعه چیست؟', options:['{۲،۸}','{۴،۶}','{۲،۴،۶،۸}','∅'], answer:1, explanation:'۴ و ۶ تنها عضوهایی هستند که در هر دو مجموعه حضور دارند.' };
  if (has('صحیح','حقیقی','گویا','منفی')) return { idea:'عددهای مثبت از صفر بزرگ‌تر و عددهای منفی از صفر کوچک‌ترند. روی محور اعداد، هرچه به راست برویم مقدار بزرگ‌تر می‌شود.', example:'برای محاسبهٔ ۵−(−۳)، کم کردن عدد منفی مانند اضافه کردن قرینهٔ آن است؛ بنابراین ۵+۳=۸.', steps:['علامت عددها را مشخص کن.','برای جمع دو عدد هم‌علامت، قدرمطلق‌ها را جمع کن.','برای عددهای ناهم‌علامت، قدرمطلق کوچک‌تر را از بزرگ‌تر کم کن و علامت عدد بزرگ‌تر را نگه دار.'], exercise:'حاصل ۳−(−۴) کدام است؟', options:['−۷','−۱','۷','۱'], answer:2, explanation:'منفیِ منفی به مثبت تبدیل می‌شود: ۳+۴=۷.' };
  if (has('جبر','معادله','عبارت')) return { idea:'در جبر، حرفی مانند x نمایندهٔ عددی نامعلوم یا متغیر است. معادله دو عبارت مساوی دارد و با انجام یک عمل یکسان روی دو طرف، تساوی حفظ می‌شود.', example:'در معادلهٔ x+۵=۱۲، از هر دو طرف ۵ کم می‌کنیم؛ پس x=۷.', steps:['جمله‌های دارای متغیر را از عددهای ثابت جدا کن.','عمل معکوس را روی هر دو طرف انجام بده.','جواب را در معادلهٔ اصلی جای‌گذاری و بررسی کن.'], exercise:'اگر x+۸=۱۵ باشد، x چند است؟', options:['۵','۶','۷','۸'], answer:2, explanation:'۱۵−۸=۷؛ با جای‌گذاری، ۷+۸=۱۵.' };
  if (has('هندسه','مثلث','چندضلعی','دایره')) return { idea:'در هندسه، ویژگی شکل‌ها را با اندازه‌گیری و استدلال بررسی می‌کنیم. مجموع زاویه‌های داخلی مثلث ۱۸۰ درجه است و محیط، مجموع طول ضلع‌هاست.', example:'اگر ضلع‌های یک مثلث ۳، ۴ و ۵ سانتی‌متر باشند، محیط آن ۳+۴+۵=۱۲ سانتی‌متر است.', steps:['شکل را رسم و داده‌ها را روی آن مشخص کن.','رابطه یا قضیهٔ مناسب را انتخاب کن.','اندازه‌ها را در رابطه قرار بده و واحد را بنویس.'], exercise:'مجموع زاویه‌های داخلی هر مثلث چند درجه است؟', options:['۹۰','۱۸۰','۲۷۰','۳۶۰'], answer:1, explanation:'مجموع زاویه‌های داخلی مثلث همیشه ۱۸۰ درجه است.' };
  if (has('توان','ریشه','جذر')) return { idea:'توان، ضرب تکراری یک عدد در خودش است. در a به توان n، عدد a پایه و n نماست. جذر دوم عدد، مقداری است که مربع آن عدد داده‌شده شود.', example:'۳ به توان ۲ یعنی ۳×۳=۹؛ بنابراین جذر دوم ۹ برابر ۳ است.', steps:['پایه و نما را تشخیص بده.','اگر نما ۲ است، پایه را در خودش ضرب کن.','برای جذر، عددی را پیدا کن که مربعش برابر عدد زیر رادیکال باشد.'], exercise:'۲ به توان ۳ چند می‌شود؟', options:['۶','۸','۹','۱۲'], answer:1, explanation:'۲×۲×۲=۸.' };
  if (has('آمار','احتمال')) return { idea:'آمار با گردآوری و خلاصه‌کردن داده‌ها سروکار دارد. میانگین از تقسیم مجموع داده‌ها بر تعداد آن‌ها به دست می‌آید. احتمال برابر نسبت حالت‌های مطلوب به کل حالت‌های هم‌شانس است.', example:'میانگین ۲، ۴ و ۶ برابر (۲+۴+۶)÷۳=۴ است.', steps:['داده‌ها را مرتب و تعدادشان را مشخص کن.','برای میانگین، همه را جمع و بر تعداد تقسیم کن.','برای احتمال، تعداد حالت‌های مطلوب را بر کل حالت‌ها تقسیم کن.'], exercise:'میانگین عددهای ۳، ۵ و ۷ کدام است؟', options:['۳','۴','۵','۶'], answer:2, explanation:'(۳+۵+۷)÷۳=۱۵÷۳=۵.' };
  if (has('مثلثات')) return { idea:'در مثلث قائم‌الزاویه، نسبت‌های مثلثاتی زاویهٔ تند با ضلع‌های مقابل، مجاور و وتر تعریف می‌شوند. سینوس برابر مقابل بر وتر و کسینوس برابر مجاور بر وتر است.', example:'در مثلث ۳-۴-۵، برای زاویه‌ای که ضلع مقابلش ۳ و وتر ۵ است، سینوس زاویه ۳/۵ است.', steps:['زاویهٔ موردنظر را مشخص کن.','ضلع مقابل، مجاور و وتر را نسبت به آن زاویه پیدا کن.','نسبت مناسب را بنویس و ساده کن.'], exercise:'در مثلث قائم‌الزاویه، sin زاویه برابر کدام نسبت است؟', options:['مجاور/وتر','مقابل/وتر','مقابل/مجاور','وتر/مقابل'], answer:1, explanation:'تعریف سینوس: ضلع مقابل تقسیم بر وتر.' };
  if (has('تابع')) return { idea:'تابع به هر ورودی مجاز دقیقاً یک خروجی نسبت می‌دهد. معمولاً ورودی را x و خروجی را f(x) می‌نویسیم.', example:'اگر f(x)=۲x+۱ باشد، با جای‌گذاری x=۳ داریم f(۳)=۲×۳+۱=۷.', steps:['ضابطهٔ تابع را بخوان.','مقدار ورودی را به جای x قرار بده.','عملیات را با رعایت ترتیب انجام بده.'], exercise:'اگر f(x)=۳x−۲ باشد، f(۴) چند است؟', options:['۸','۹','۱۰','۱۲'], answer:2, explanation:'۳×۴−۲=۱۲−۲=۱۰.' };
  if (has('مشتق')) return { idea:'مشتق نرخ تغییر لحظه‌ای تابع را نشان می‌دهد و از نظر هندسی شیب خط مماس بر نمودار در یک نقطه است.', example:'اگر f(x)=x² باشد، مشتق آن f′(x)=۲x است؛ پس در x=۳ شیب برابر ۶ می‌شود.', steps:['قاعدهٔ مشتق را تشخیص بده.','برای توان xⁿ، توان را در ضریب ضرب و یک واحد از نما کم کن.','در صورت نیاز مقدار x را جای‌گذاری کن.'], exercise:'مشتق f(x)=x³ کدام است؟', options:['x²','۲x','۳x²','۳x'], answer:2, explanation:'با قاعدهٔ توان، مشتق x³ برابر ۳x² است.' };
  if (has('حد')) return { idea:'حد، مقداری است که تابع هنگام نزدیک شدن ورودی به یک عدد به آن نزدیک می‌شود؛ حتی اگر مقدار تابع در آن نقطه متفاوت یا تعریف‌نشده باشد.', example:'برای f(x)=x+۲، وقتی x به ۳ نزدیک می‌شود، مقدار تابع به ۵ نزدیک می‌شود.', steps:['ابتدا مقدار را مستقیم جای‌گذاری کن.','اگر عبارت تعریف‌پذیر بود، همان مقدار حد است.','اگر حالت مبهم به دست آمد، عبارت را ساده یا تجزیه کن.'], exercise:'حد x+۴ وقتی x به ۲ نزدیک می‌شود چند است؟', options:['۴','۵','۶','۸'], answer:2, explanation:'با جای‌گذاری مستقیم، ۲+۴=۶.' };
  if (has('دنباله','الگو')) return { idea:'دنباله، فهرستی مرتب از عددهاست که معمولاً با یک قاعده ساخته می‌شود. در دنبالهٔ حسابی اختلاف جمله‌های پیاپی ثابت است.', example:'در دنبالهٔ ۲، ۵، ۸، ۱۱ اختلاف هر دو جملهٔ متوالی ۳ است؛ جملهٔ بعدی ۱۴ خواهد بود.', steps:['اختلاف یا نسبت جمله‌های متوالی را بررسی کن.','قاعدهٔ تکرار را پیدا کن.','قاعده را برای جملهٔ بعدی به کار ببر.'], exercise:'عدد بعدی دنبالهٔ ۴، ۷، ۱۰، ۱۳ چیست؟', options:['۱۴','۱۵','۱۶','۱۷'], answer:1, explanation:'هر بار ۳ واحد اضافه می‌شود؛ ۱۳+۳=۱۶.' };
  return { idea:`در مبحث «${t}»، ابتدا باید مفهوم و واژه‌های اصلی را بشناسی، سپس رابطه‌ها و قواعد را با مثال بررسی کنی. هنگام حل مسئله، داده‌ها را جدا کن و دلیل هر مرحله را بنویس.`, example:`یک نمونه از «${t}»: مسئله را به داده‌های کوچک‌تر تقسیم می‌کنیم، رابطهٔ مناسب این مبحث را انتخاب می‌کنیم و پاسخ را با جای‌گذاری یا بررسی دوباره می‌سنجیم.`, steps:['صورت مسئله و داده‌های معلوم را دقیق بخوان.','مفهوم یا رابطهٔ مربوط به این فصل را انتخاب کن.','محاسبه را مرحله‌به‌مرحله انجام بده و پاسخ را بررسی کن.'], exercise:`کدام گزینه بهترین گام نخست برای حل یک مسئله در مبحث «${t}» است؟`, options:['حدس زدن پاسخ','مشخص کردن داده‌ها و خواسته','نوشتن پاسخ بدون محاسبه','نادیده گرفتن شرط‌ها'], answer:1, explanation:'ابتدا باید داده‌ها و خواسته را دقیق بشناسیم تا روش مناسب را انتخاب کنیم.' };
}

function buildChapterGame(grade, chapterIndex) {
 const current = grades.find(g => g.n === grade);
 const title = current?.chapters[chapterIndex] || 'ریاضی';
 const lesson = lessonFor(grade, title);
 const make = (i) => ({ q: lesson.exercise, answer: lesson.options[lesson.answer], options: lesson.options, explanation: lesson.explanation });
 return { id: `chapter-${grade}-${chapterIndex}`, title: `چالش ${title}`, icon:'🧠', description:`بازی آموزشی ویژهٔ پایه ${current?.title} · ${title}`, kind:'choice', questions:Array.from({length:4}, make) };
}

const normalizeAnswer = value => String(value ?? '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[−–]/g, '-')

const grades = [
  { n:7, title:'هفتم', color:'blue', desc:'شروعی شیرین برای دنیای ریاضی', chapters:['راهبردهای حل مسئله','عددهای صحیح','جبر و معادله','هندسه و استدلال','شمارنده‌ها و اعداد اول','سطح و حجم','توان و جذر','بردار و مختصات','آمار و احتمال'] },
  { n:8, title:'هشتم', color:'purple', desc:'الگوها، عددها و کشف رابطه‌ها', chapters:['عددهای صحیح و گویا','عددهای اول','چندضلعی‌ها','جبر و معادله','بردار و مختصات','مثلث','توان و جذر','آمار و احتمال'] },
  { n:9, title:'نهم', color:'teal', desc:'آماده شو برای مفاهیم پیشرفته‌تر', chapters:['مجموعه‌ها','عددهای حقیقی','استدلال و اثبات در هندسه','توان و ریشه','عبارت‌های جبری','خط و معادله‌های خطی','عبارت‌های گویا','حجم و مساحت'] },
  { n:10, title:'دهم', color:'orange', desc:'مسیر اختصاصی رشته تحصیلی تو', chapters:['مجموعه، الگو و دنباله','مثلثات','توان‌های گویا و عبارت‌های جبری','معادله‌ها و نامعادله‌ها','تابع','شمارش بدون شمردن','آمار و احتمال'] },
  { n:11, title:'یازدهم', color:'pink', desc:'یادگیری عمیق‌تر و هدفمندتر', chapters:['هندسه تحلیلی و جبر','هندسه','تابع','مثلثات','توابع نمایی و لگاریتمی','حد و پیوستگی','آمار و احتمال'] },
  { n:12, title:'دوازدهم', color:'indigo', desc:'جمع‌بندی هوشمند برای امتحان نهایی', chapters:['تابع','مثلثات','حدهای نامتناهی و حد در بی‌نهایت','مشتق','کاربرد مشتق','هندسه','احتمال'] }
]
const tracks = ['ریاضی و فیزیک','علوم تجربی','علوم انسانی']
const features = [
 { id:'learn',title:'آموزش تعاملی',desc:'درس‌های ساده با مثال و تمرین',icon:BookOpen,color:'violet',tag:'یادگیری' },
 { id:'exam',title:'آزمون هوشمند',desc:'خودت را بسنج و نمره بگیر',icon:Target,color:'cyan',tag:'سنجش' },
 { id:'games',title:'بازی با ریاضی',desc:'با چالش‌های کوتاه یاد بگیر',icon:Gamepad2,color:'yellow',tag:'سرگرمی' },
 { id:'ai',title:'معلم هوشمند',desc:'سؤالت را بپرس و راهنمایی بگیر',icon:BrainCircuit,color:'pink',tag:'همراه تو' }
]

const makeOptions=(answer)=>{const n=Number(answer);return [...new Set([n,n+1,n-1,n+2].map(String))].sort(()=>Math.random()-.5)}
const buildGradeGames=(grade)=>{
 const chapters=grades.find(g=>g.n===grade)?.chapters||[];
 const make=(id,title,icon,description,kind,fn)=>({id,title,icon,description,kind,questions:Array.from({length:4},(_,i)=>fn(i))});
 const games=[
  make('match','جدول وصل‌کردنی','🔗','سؤال‌ها را به جواب درست وصل کن.','match',i=>{const a=grade+i+3,b=i+2,answer=String(a+b);return{q:`${a} + ${b} = ؟`,answer,explanation:`${a} به‌علاوه ${b} برابر ${answer} است.`}}),
  make('equation','کارآگاه معادله','🕵️','مقدار مجهول را پیدا کن.','choice',i=>{const x=grade+i+2,k=i+3,total=x+k;return{q:`اگر x + ${k} = ${total} باشد، x چند است؟`,answer:String(x),options:makeOptions(x),explanation:`با کم کردن ${k} از دو طرف، x=${x} به دست می‌آید.`}}),
  make('pattern','شکارچی الگو','🧩','عدد بعدی الگو را پیدا کن.','choice',i=>{const start=grade+i,step=i+2,answer=start+step*4;return{q:`الگو: ${start}، ${start+step}، ${start+2*step}، ${start+3*step}، ؟`,answer:String(answer),options:makeOptions(answer),explanation:`در هر مرحله ${step} واحد اضافه می‌شود؛ عدد بعدی ${answer} است.`}}),
  make('geometry','استاد هندسه','📐','محیط مربع را حساب کن.','choice',i=>{const side=grade+i+1,answer=4*side;return{q:`محیط مربعی با ضلع ${side} واحد چند واحد است؟`,answer:String(answer),options:makeOptions(answer),explanation:`محیط مربع برابر ۴ برابر ضلع است: ۴ × ${side} = ${answer}.`}}),
  make('powers','نبرد توان‌ها','⚡','توان عدد را محاسبه کن.','choice',i=>{const n=i+2,answer=n*n;return{q:`${n} به توان ۲ چند می‌شود؟`,answer:String(answer),options:makeOptions(answer),explanation:`${n} × ${n} = ${answer}.`}}),
  make('multiply','سرعت‌سنج ضرب','🚀','حاصل ضرب را سریع پیدا کن.','choice',i=>{const a=grade+i,b=i+3,answer=a*b;return{q:`${a} × ${b} = ؟`,answer:String(answer),options:makeOptions(answer),explanation:`حاصل ضرب ${a} در ${b} برابر ${answer} است.`}}),
  make('subtract','چالش تفریق','🎯','تفاضل دو عدد را پیدا کن.','choice',i=>{const a=grade*2+i+8,b=grade+i+2,answer=a-b;return{q:`${a} − ${b} = ؟`,answer:String(answer),options:makeOptions(answer),explanation:`با کم کردن ${b} از ${a}، پاسخ ${answer} است.`}}),
  make('half','نیمه‌یاب','🍉','نصف عدد را پیدا کن.','choice',i=>{const answer=grade+i+4,n=answer*2;return{q:`نصف عدد ${n} چند است؟`,answer:String(answer),options:makeOptions(answer),explanation:`${n} تقسیم بر ۲ برابر ${answer} است.`}}),
  make('negative','ماموریت عددهای صحیح','🧭','محاسبه را با دقت انجام بده.','choice',i=>{const a=grade+i+2,b=grade+i+5,answer=a-b;return{q:`${a} − ${b} = ؟`,answer:String(answer),options:makeOptions(answer),explanation:`چون ${b} بزرگ‌تر از ${a} است، پاسخ منفی و برابر ${answer} است.`}}),
  make('final','چالش نهایی','🏆','معادله‌ی دو مرحله‌ای را حل کن.','choice',i=>{const x=grade+i+1,k=i+2,total=2*x+k;return{q:`اگر ۲x + ${k} = ${total} باشد، x چند است؟`,answer:String(x),options:makeOptions(x),explanation:`ابتدا ${k} را کم می‌کنیم و سپس بر ۲ تقسیم می‌کنیم؛ x=${x}.`}})
 ];
 return games.map((game,i)=>({...game,description:`${game.description} · ${chapters[i%Math.max(1,chapters.length)]||'ریاضی'}`}));
};

function App(){
 const [page,setPage]=useState('خانه'),[grade,setGrade]=useState(null),[track,setTrack]=useState(''),[chapter,setChapter]=useState(null),[query,setQuery]=useState(''),[mobile,setMobile]=useState(false),[toast,setToast]=useState('')
 const [done,setDone]=useState(()=>{try{return JSON.parse(localStorage.getItem('riazi-done')||'[]')}catch{return []}})
 const [qIndex,setQIndex]=useState(0),[answers,setAnswers]=useState({}),[finished,setFinished]=useState(false),[quizQuestions,setQuizQuestions]=useState([]),[quizGrade,setQuizGrade]=useState('7'),[quizChapter,setQuizChapter]=useState('1'),[quizTrack,setQuizTrack]=useState('general'),[quizMode,setQuizMode]=useState('choice'),[quizLoading,setQuizLoading]=useState(false),[quizIsSample,setQuizIsSample]=useState(false)
 const [gameGrade,setGameGrade]=useState(''),[gameChapter,setGameChapter]=useState(null),[availableGames,setAvailableGames]=useState([]),[activeGame,setActiveGame]=useState(null),[gameStep,setGameStep]=useState(0),[gameResponses,setGameResponses]=useState({}),[gameFinished,setGameFinished]=useState(false),[matchPick,setMatchPick]=useState(null)
 const [chat,setChat]=useState([{role:'bot',text:'سلام قهرمان ریاضی! 🌟 سؤال درسی‌ات را بنویس یا از برگه‌ات عکس بگیر تا با هم بررسی کنیم.'}]),[chatInput,setChatInput]=useState(''),[chatImage,setChatImage]=useState(''),[chatImageName,setChatImageName]=useState(''),[aiLoading,setAiLoading]=useState(false),[aiConnection,setAiConnection]=useState('checking'),[topicHistory,setTopicHistory]=useState([])
 const chatFileRef=useRef(null),healthCheckedRef=useRef(false)
 useEffect(()=>{if(page!=='معلم هوشمند'||healthCheckedRef.current)return;healthCheckedRef.current=true;let active=true;setAiConnection('checking');fetch('https://riaziasan.drpanda-joon.workers.dev/api/health',{cache:'no-store'}).then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok||!data.connected)throw new Error('AI unavailable');if(active)setAiConnection('connected')}).catch(()=>{if(active)setAiConnection('disconnected')});return()=>{active=false}},[page])
 const [search,setSearch]=useState('')
 const notify=(s)=>{setToast(s);window.clearTimeout(window.__riaziToast);window.__riaziToast=window.setTimeout(()=>setToast(''),2600)}
 const openGrade=(g)=>{setGrade(g);setTrack('');setChapter(null);setPage('پایه‌ها')}
 const markDone=(id)=>{const next=[...new Set([...done,id])];setDone(next);localStorage.setItem('riazi-done',JSON.stringify(next));notify('آفرین! پیشرفتت ذخیره شد.')}
 const filtered=useMemo(()=>grades.filter(g=>(g.title+' '+g.n+' '+g.chapters.join(' ')).includes(search.trim())),[search])
 const go=(p)=>{setPage(p);setGrade(null);setChapter(null);setMobile(false)}
 const startQuiz=async()=>{
  setQuizLoading(true);
  try{
   const selectedType=quizMode==='choice'?'multiple_choice':quizMode==='written'?'constructed_response':'mixed';
   const params=new URLSearchParams({grade:quizGrade,track:quizTrack,chapter:quizChapter,limit:'100',type:selectedType});
    const response=await fetch('https://riaziasan.drpanda-joon.workers.dev/api/questions?'+params.toString());
   const data=await response.json().catch(()=>({}));
   if(!response.ok||!data.ok)throw new Error(data.error||'دریافت سؤال‌ها ممکن نشد.');
   const pool=(data.questions||[]).map(row=>{
    const options=Array.isArray(row.options)?row.options:[];
    const isChoice=row.question_type==='multiple_choice';
    return {id:row.id,q:row.prompt,a:options,correct:options.indexOf(row.correct_answer),answer:row.correct_answer,why:row.solution,type:isChoice?'choice':'written'};
   }).filter(q=>q.type!=='choice'||(q.a.length>=2&&q.correct>=0));
   if(!pool.length){
    const selectedGrade=grades.find(g=>g.n===Number(quizGrade));
    const selectedChapter=selectedGrade?.chapters[Number(quizChapter)-1]||'ریاضی';
    const sample=lessonFor(Number(quizGrade),selectedChapter);
    pool.push({id:`sample-${quizGrade}-${quizChapter}`,q:sample.exercise,a:sample.options,correct:sample.answer,answer:sample.options[sample.answer],why:sample.explanation,type:'choice'});
    setQuizIsSample(true);
    notify('بانک سؤال این فصل هنوز سؤال منتشرشده ندارد؛ یک تمرین نمونهٔ آموزشی نمایش داده می‌شود.');
   } else setQuizIsSample(false);
   const shuffled=[...pool];
   for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
   const selected=shuffled.slice(0,10);
   setQuizQuestions(selected);setQIndex(0);setAnswers({});setFinished(false);setPage('آزمون');
  }catch(error){notify(error.message||'ارتباط با بانک سؤال برقرار نشد.')}
  finally{setQuizLoading(false)}
 }
 const resetQuiz=()=>{setQuizQuestions([]);setAnswers({});setFinished(false);setQIndex(0);setQuizIsSample(false)}
 const sendChat=async()=>{
  const q=chatInput.trim();if(!q&&!chatImage)return;
  const userMessage={role:'user',text:q||'لطفاً این تصویر ریاضی را بررسی کن.',imageData:chatImage};
  // Only the active topic's in-memory history is sent; old chat bubbles are not replayed.
  const history=topicHistory.slice(-10);
  setChat(c=>[...c,userMessage]);setChatInput('');setChatImage('');setChatImageName('');setAiLoading(true);
  try{
   const result=await askMathTeacher({message:q,imageData:chatImage,grade:grade?.title,track,chapter:chapter?.name,mode:'tutor',history});
   setChat(c=>[...c,{role:'bot',text:cleanTutorText(result.answer)}]);
   setTopicHistory(h=>[...h,{role:'user',content:q||'بررسی تصویر سؤال ریاضی'},{role:'assistant',content:cleanTutorText(result.answer)}].slice(-12));
  }catch(error){setChat(c=>[...c,{role:'bot',text:error.message||'ارتباط برقرار نشد. کمی بعد دوباره تلاش کن.'}]);}
  finally{setAiLoading(false)}
 }
 const endChatTopic=()=>{
  setTopicHistory([]);
  setChat([{role:'bot',text:'موضوع قبلی پایان یافت. 🌱 حالا سؤال تازه‌ات را بپرس تا از ابتدا شروع کنیم.'}]);
  setChatInput('');setChatImage('');setChatImageName('');
  notify('موضوع قبلی پاک شد؛ آمادهٔ سؤال جدیدی.');
 }
 const handleChatImage=(file)=>{
  if(!file)return;
  if(!file.type.startsWith('image/')){notify('لطفاً یک فایل تصویری انتخاب کن.');return}
  if(file.size>4*1024*1024){notify('حجم عکس باید کمتر از ۴ مگابایت باشد.');return}
  const reader=new FileReader();reader.onload=()=>{setChatImage(String(reader.result||''));setChatImageName(file.name)};reader.readAsDataURL(file)
 }
 const shuffleItems=(items)=>{const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}
 const chooseGameGrade=(value)=>{setGameGrade(value);setGameChapter(null);setAvailableGames([]);setActiveGame(null);setGameResponses({});setGameFinished(false)}
 const chooseGameChapter=(index)=>{setGameChapter(index);setAvailableGames([buildChapterGame(Number(gameGrade),index)]);setActiveGame(null);setGameResponses({});setGameFinished(false)}
 const launchGame=(game)=>{setActiveGame({...game,matchAnswers:shuffleItems(game.questions.map(q=>q.answer))});setGameStep(0);setGameResponses({});setGameFinished(false);setMatchPick(null)}
 const answerGame=(answer)=>{if(!activeGame)return;const next={...gameResponses,[gameStep]:answer};setGameResponses(next);if(gameStep>=activeGame.questions.length-1)setGameFinished(true);else setGameStep(step=>step+1)}
 const chooseMatchQuestion=(index)=>{setGameResponses(v=>{const next={...v};delete next[index];return next});setMatchPick(index)}
 const chooseMatchAnswer=(answer)=>{if(matchPick===null)return;setGameResponses(v=>({...v,[matchPick]:answer}));setMatchPick(null)}
 const gameCorrectCount=activeGame?activeGame.questions.filter((q,i)=>String(gameResponses[i]??'')===String(q.answer)).length:0
 const lessonKey=(g,c)=>g.n+'-'+c
 const navItems=[['خانه',Home],['پایه‌ها',GraduationCap],['آزمون',Target],['بازی‌ها',Gamepad2],['معلم هوشمند',BrainCircuit]]
return <div className="app-shell" dir="rtl">
  <div className="ambient ambient-one"/><div className="ambient ambient-two"/>
  <header className="topbar">
   <button className="brand" onClick={()=>go('خانه')}><span className="brand-mark"><Calculator size={25}/><i>✦</i></span><span><b>ریاضی<span>آسان</span></b><small>دنیای شیرین یادگیری ریاضی</small></span></button>
   <nav className="desktop-nav">{navItems.map(([n,I])=><button key={n} className={'nav-link '+(page===n?'active':'')} onClick={()=>go(n)}>{n}</button>)}</nav>
   <div className="header-actions"><button className="profile-btn" onClick={()=>notify('پیشرفت تو روی همین دستگاه ذخیره می‌شود.')}><span className="avatar">ب</span><span>پیشرفت من</span></button><button className="menu-btn" onClick={()=>setMobile(!mobile)} aria-label="منو">{mobile?<X/>:<Menu/>}</button></div>
  </header>
  {mobile&&<div className="mobile-menu">{navItems.map(([n])=><button key={n} onClick={()=>go(n)}>{n}</button>)}</div>}
  <main>
   {page!=='خانه'&&<div className="page-home-return"><button className="home-return-btn" onClick={()=>go('خانه')}><Home size={17}/> بازگشت به صفحه اصلی</button></div>}
   {page==='خانه'&&!grade&&<>
    <section className="hero"><div className="hero-copy"><div className="eyebrow"><Sparkles size={15}/> یادگیری هوشمند، تجربه‌ای شیرین</div><h1>ریاضی را <span>آسان</span><br/>یاد بگیر!</h1><p>هر روز یک قدم به نابغه شدن نزدیک‌تر شو. با آموزش‌های ساده، تمرین‌های جذاب و یک همراه همیشه کنار خودت.</p><div className="hero-actions"><button className="primary-btn" onClick={()=>go('پایه‌ها')}>شروع یادگیری <ChevronLeft size={18}/></button><button className="ghost-btn" onClick={()=>go('معلم هوشمند')}><MessageCircle size={16}/> پرسش از معلم</button></div><div className="hero-proof"><div className="proof-avatars"><i>م</i><i>س</i><i>ع</i><i>+</i></div><span><b>همراه قدم‌به‌قدم تو</b><small>از پایه هفتم تا دوازدهم</small></span></div></div>
    <div className="hero-art"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="math-card card-main"><span className="math-spark">✦</span><div className="math-symbol">∑</div><strong>ریاضی، ساده‌تر از همیشه!</strong><small>یاد بگیر • تمرین کن • پیشرفت کن</small><div className="mini-equation"><span>۲x + ۴</span><b>=</b><em>۱۰</em></div></div><div className="float-chip chip-top"><span>π</span><b>دنیای اعداد</b></div><div className="float-chip chip-bottom"><span>√</span><b>فکر کن و حل کن</b></div><div className="tiny-star star-one">✦</div><div className="tiny-star star-two">✧</div></div></section>
    <section className="quick-stats"><div><span className="stat-icon violet"><BookOpen/></span><b>۶ پایه تحصیلی</b><small>از هفتم تا دوازدهم</small></div><div><span className="stat-icon cyan"><BrainCircuit/></span><b>آموزش مرحله‌ای</b><small>همراه همیشگی تو</small></div><div><span className="stat-icon yellow"><Trophy/></span><b>{done.length} درس تکمیل‌شده</b><small>هر قدم، یک پیشرفت</small></div></section>
    <section className="content-section"><SectionTitle eyebrow="از کجا شروع کنیم؟" title="پایه تحصیلی‌ات را انتخاب کن" desc="مسیر یادگیری متناسب با کتاب‌های درسی ایران، از هفتم تا دوازدهم."/><div className="search-box"><Search size={19}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="جست‌وجوی پایه یا مبحث..."/>{search&&<button onClick={()=>setSearch('')}>پاک کردن</button>}</div><GradeGrid grades={filtered} onSelect={openGrade}/></section>
    <section className="content-section feature-section"><SectionTitle eyebrow="امکانات همراه تو" title="یادگیری فقط حفظ کردن نیست!" desc="با ابزارهای متنوع، مفاهیم را عمیق‌تر یاد بگیر."/><div className="feature-grid">{features.map(f=><button className="feature-card" key={f.id} onClick={()=>go(f.id==='learn'?'پایه‌ها':f.id==='exam'?'آزمون':f.id==='games'?'بازی‌ها':'معلم هوشمند')}><span className={'feature-icon '+f.color}><f.icon size={25}/></span><span className="feature-tag">{f.tag}</span><b>{f.title}</b><small>{f.desc}</small><span className="feature-arrow"><ArrowRight size={17}/></span></button>)}</div></section>
    <section className="daily-tip"><div className="tip-icon"><Star size={25} fill="currentColor"/></div><div><span>جرعه‌ای از انگیزه</span><b>اشتباه کردن بخشی از مسیر یادگیری است؛ هر بار که تلاش می‌کنی، یک قدم جلوتر هستی.</b></div><span className="tip-decoration">π</span></section>
   </>}
   {page==='پایه‌ها'&&!grade&&<section className="content-section page-section"><SectionTitle eyebrow="مسیر مخصوص تو" title="پایه تحصیلی‌ات را انتخاب کن" desc="پایه‌ات را انتخاب کن تا فصل‌ها و درس‌ها را ببینی."/><div className="search-box"><Search size={19}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="جست‌وجوی پایه یا مبحث..."/></div><GradeGrid grades={filtered} onSelect={openGrade}/></section>}
   {grade&&!chapter&&<section className="grade-detail"><button className="back-link" onClick={()=>setGrade(null)}>→ بازگشت به پایه‌ها</button><div className="section-heading"><div><span className="eyebrow">مسیر یادگیری تو</span><h2>ریاضی پایه {grade.title}</h2><p>{grade.desc}</p></div><div className={'grade-badge '+grade.color}>{grade.n.toLocaleString('fa-IR')}</div></div>{grade.n>=10&&<div className="track-picker"><b>رشته تحصیلی‌ات را انتخاب کن</b><div>{tracks.map(t=><button key={t} className={track===t?'chosen':''} onClick={()=>setTrack(t)}>{t}</button>)}</div>{!track&&<small>برای دیدن مسیر دقیق‌تر، رشته‌ات را مشخص کن.</small>}</div>}<div className="chapter-grid">{grade.chapters.map((c,i)=><button className="chapter-card" key={c} onClick={()=>setChapter({name:c,index:i})}><span className="chapter-index">{(i+1).toLocaleString('fa-IR')}</span><span><b>{c}</b><small>آموزش مفهومی · مثال · تمرین</small></span><ChevronLeft/></button>)}</div><p className="sample-note"><Lightbulb size={15}/> فهرست‌ها برای شروع طراحی شده‌اند؛ تطبیق نهایی با آخرین چاپ کتاب‌های درسی در مرحلهٔ محتوایی انجام می‌شود.</p></section>}
   {grade&&chapter&&<section className="lesson-page"><button className="back-link" onClick={()=>setChapter(null)}>→ بازگشت به فصل‌ها</button><span className="eyebrow">پایه {grade.title} · فصل {(chapter.index+1).toLocaleString('fa-IR')}</span><h2>{chapter.name}</h2><button className="ghost-btn lesson-speak-btn" onClick={()=>{const text=[chapter.name,lessonFor(grade.n,chapter.name).idea,'مثال حل‌شده',lessonFor(grade.n,chapter.name).example,'نکته‌ها',...lessonFor(grade.n,chapter.name).steps,'تمرین',lessonFor(grade.n,chapter.name).exercise].join('。');if(!('speechSynthesis' in window)){notify('مرورگر این دستگاه از خواندن صوتی پشتیبانی نمی‌کند.');return}window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang='fa-IR';utterance.rate=0.88;const voice=window.speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('fa'));if(voice)utterance.voice=voice;utterance.onend=()=>{};window.speechSynthesis.speak(utterance);notify(voice?'خواندن درس آغاز شد.':'خواندن آغاز شد؛ صدای فارسی به پشتیبانی مرورگر و دستگاه بستگی دارد.')}}><span>🔊</span> گوش دادن به درس</button><div className="lesson-card"><span className="lesson-label">آموزش مفهومی · پایه {grade.title}</span><h3>مفهوم اصلی مبحث</h3><p>{lessonFor(grade.n,chapter.name).idea}</p><div className="example-box"><b>مثال حل‌شده</b><p>{lessonFor(grade.n,chapter.name).example}</p><ol>{lessonFor(grade.n,chapter.name).steps.map(step=><li key={step}>{step}</li>)}</ol><strong>نکته: پس از حل، پاسخ را با داده‌های سؤال بررسی کن.</strong></div><h3>تمرین با پاسخ تشریحی</h3><p>{lessonFor(grade.n,chapter.name).exercise}</p><div className="practice-options">{lessonFor(grade.n,chapter.name).options.map((v,i)=><button key={v} onClick={()=>{const lesson=lessonFor(grade.n,chapter.name);notify(i===lesson.answer?'آفرین! پاسخ درست است. '+lesson.explanation:'هنوز درست نیست. '+lesson.explanation);if(i===lesson.answer)markDone(lessonKey(grade,chapter.index))}}>{v}</button>)}</div><p className="lesson-explanation"><b>پاسخ تشریحی:</b> {lessonFor(grade.n,chapter.name).explanation}</p></div><button className="primary-btn complete-btn" onClick={()=>markDone(lessonKey(grade,chapter.index))}><CheckCircle2 size={18}/> علامت‌گذاری به‌عنوان تکمیل‌شده</button></section>}
{page==='درباره من'&&<section className="content-section page-section about-page"><SectionTitle eyebrow="درباره من" title="به‌زودی با من بیشتر آشنا می‌شوی" desc="این صفحه برای معرفی طراح آماده شده است. متن و جزئیات آن را بعداً با هم تکمیل می‌کنیم."/><div className="about-placeholder"><span>💜</span><b>صفحه درباره من</b><p>منتظر متن معرفی هستیم.</p></div></section>}
    {page==='آزمون'&&<section className="content-section page-section"><SectionTitle eyebrow="خودت را بسنج" title="آزمون هوشمند ریاضی" desc="درس‌ها و نوع پاسخ را انتخاب کن؛ در هر آزمون ۱۰ سؤال تصادفی دریافت می‌کنی."/><div className="quiz-card">
    {!quizQuestions.length?<div className="quiz-setup">
     <h3>تنظیم آزمون</h3><p>سؤال‌های بازبینی و منتشرشده از بانک دریافت می‌شوند. اگر هنوز سؤالی منتشر نشده باشد، یک تمرین نمونهٔ آموزشی از همان مبحث نمایش داده می‌شود.</p>
     <b>پایه تحصیلی</b><select className="quiz-select" value={quizGrade} onChange={e=>{setQuizGrade(e.target.value);setQuizChapter('1');setQuizTrack('general')}}>{grades.map(g=><option key={g.n} value={String(g.n)}>پایه {g.title}</option>)}</select>
     <b>فصل</b><select className="quiz-select" value={quizChapter} onChange={e=>setQuizChapter(e.target.value)}>{(grades.find(g=>g.n===Number(quizGrade))?.chapters||[]).map((name,index)=><option key={index} value={String(index+1)}>فصل {index+1} ـ {name}</option>)}</select>
     {Number(quizGrade)>=10&&<><b>رشته تحصیلی</b><div className="quiz-mode-picker">{[['math_physics','ریاضی و فیزیک'],['experimental_sciences','علوم تجربی'],['humanities','علوم انسانی']].map(([value,label])=><button type="button" key={value} className={quizTrack===value?'chosen':''} onClick={()=>setQuizTrack(value)}>{label}</button>)}</div></>}
     <b>نوع پاسخ‌گویی</b><div className="quiz-mode-picker">{[['choice','چهارگزینه‌ای'],['written','تشریحی'],['mixed','ترکیبی']].map(([v,label])=><button key={v} className={quizMode===v?'chosen':''} onClick={()=>setQuizMode(v)}>{label}</button>)}</div>
     <div className="quiz-count-note"><strong>۱۰ سؤال</strong><span>انتخاب تصادفی از بانک مبحث‌های آماده</span></div>
     <button className="primary-btn" onClick={startQuiz} disabled={quizLoading}>{quizLoading?'در حال دریافت سؤال‌ها…':'شروع آزمون'} <ChevronLeft size={17}/></button>
    </div>:!finished?<><div className="quiz-progress"><span>پرسش {(qIndex+1).toLocaleString('fa-IR')} از {quizQuestions.length.toLocaleString('fa-IR')}</span><div><i style={{width:((qIndex+1)/quizQuestions.length*100)+'%'}}/></div></div>{quizIsSample&&<p className="quiz-count-note">تمرین نمونهٔ آموزشی · هنوز سؤال منتشرشده‌ای در بانک این فصل وجود ندارد.</p>}<h3>{quizQuestions[qIndex].q}</h3>
     {quizQuestions[qIndex].type==='written'?<div className="written-answer"><input value={answers[qIndex]??''} onChange={e=>setAnswers(v=>({...v,[qIndex]:e.target.value}))} placeholder="پاسخ عددی خود را بنویس..." inputMode="decimal"/><small>پاسخ تشریحی این بانک فعلاً به شکل پاسخ عددی بررسی می‌شود.</small></div>:<div className="quiz-options">{quizQuestions[qIndex].a.map((a,i)=><button key={a} className={answers[qIndex]===i?'picked':''} onClick={()=>setAnswers(v=>({...v,[qIndex]:i}))}>{a}</button>)}</div>}
     <div className="quiz-controls"><button className="ghost-btn" disabled={qIndex===0} onClick={()=>setQIndex(i=>i-1)}>قبلی</button><button className="primary-btn" disabled={answers[qIndex]===undefined||String(answers[qIndex]).trim()===''} onClick={()=>qIndex===quizQuestions.length-1?setFinished(true):setQIndex(i=>i+1)}>{qIndex===quizQuestions.length-1?'دیدن نتیجه':'سؤال بعدی'} <ChevronLeft size={17}/></button></div>
    </>:<div className="quiz-result"><span className="result-trophy"><Trophy size={38}/></span><h2>{quizIsSample?'نتیجهٔ تمرین نمونه':'نتیجهٔ آزمون تو'}</h2><strong>{Math.round(20*quizQuestions.filter((q,i)=>q.type==='written'?normalizeAnswer(answers[i]).trim()===q.answer:Number(answers[i])===q.correct).length/quizQuestions.length).toLocaleString('fa-IR')} از ۲۰</strong><p>{quizQuestions.filter((q,i)=>q.type==='written'?normalizeAnswer(answers[i]).trim()===q.answer:Number(answers[i])===q.correct).length.toLocaleString('fa-IR')} پاسخ درست از {quizQuestions.length.toLocaleString('fa-IR')} پرسش</p>{quizQuestions.map((q,i)=>{const ok=q.type==='written'?normalizeAnswer(answers[i]).trim()===q.answer:Number(answers[i])===q.correct;return <div className="answer-review" key={q.id}><b>{i+1}. {q.q}</b><small className={ok?'correct':'wrong'}>{ok?'پاسخ درست':'پاسخ صحیح: '+(q.type==='written'?q.answer:q.a[q.correct])}</small><p>{q.why}</p></div>})}<button className="primary-btn" onClick={resetQuiz}><RotateCcw size={17}/> تنظیم آزمون جدید</button></div>}
   </div></section>}
    {page==='بازی‌ها'&&<section className="content-section page-section"><SectionTitle eyebrow="بازی کن و یاد بگیر" title="شهر بازی ریاضی" desc="پایه و سپس فصل را انتخاب کن تا بازی دقیقاً از همان مبحث ساخته شود."/>
     {!gameGrade?<div className="game-grade-grid">{grades.map(g=><button key={g.n} className="game-grade-card" onClick={()=>chooseGameGrade(String(g.n))}><span>{g.n.toLocaleString('fa-IR')}</span><b>پایه {g.title}</b><small>{g.chapters.length.toLocaleString('fa-IR')} فصل درسی</small></button>)}</div>
     :gameChapter===null?<><div className="game-level-head"><button className="ghost-btn" onClick={()=>setGameGrade('')}>تغییر پایه</button><b>انتخاب فصل پایه {grades.find(g=>g.n===Number(gameGrade))?.title}</b></div><div className="game-list-grid">{(grades.find(g=>g.n===Number(gameGrade))?.chapters||[]).map((name,index)=><button key={name} className="game-choice-card" onClick={()=>chooseGameChapter(index)}><span className="game-choice-icon">🧠</span><span><b>{name}</b><small>بازی و تمرین ویژهٔ همین فصل</small></span><em>فصل {(index+1).toLocaleString('fa-IR')}</em></button>)}</div></>:!activeGame?<><div className="game-level-head"><button className="ghost-btn" onClick={()=>setGameGrade('')}>تغییر پایه</button><b>بازی‌های پایه {grades.find(g=>g.n===Number(gameGrade))?.title}</b><span>بازی اختصاصی فصل</span></div><div className="game-list-grid">{availableGames.map((game,index)=><button key={game.id} className="game-choice-card" onClick={()=>launchGame(game)}><span className="game-choice-icon">{game.icon}</span><span><b>{game.title}</b><small>{game.description}</small></span><em>بازی {(index+1).toLocaleString('fa-IR')}</em></button>)}</div><button className="primary-btn random-game-btn" onClick={()=>launchGame(availableGames[Math.floor(Math.random()*availableGames.length)])}><Sparkles size={17}/> انتخاب یک بازی تصادفی</button></>
     :<div className="game-play-card"><div className="game-play-top"><button className="ghost-btn" onClick={()=>setActiveGame(null)}>بازگشت به بازی‌ها</button><span>پایه {grades.find(g=>g.n===Number(gameGrade))?.title}</span></div><div className="game-play-title"><span>{activeGame.icon}</span><div><h3>{activeGame.title}</h3><p>{activeGame.description}</p></div></div>
      {!gameFinished?<>{activeGame.kind==='match'?<><div className="match-instructions">ابتدا یک سؤال از ستون راست و سپس جواب درست آن را از ستون چپ انتخاب کن.</div><div className="match-board"><div className="match-column"><b>سؤال‌ها</b>{activeGame.questions.map((q,i)=><button key={i} className={matchPick===i?'selected':gameResponses[i]!==undefined?'matched':''} onClick={()=>chooseMatchQuestion(i)}>{q.q}</button>)}</div><div className="match-column"><b>جواب‌ها</b>{activeGame.matchAnswers.map((answer,i)=><button key={i} className={Object.values(gameResponses).includes(answer)?'matched':''} disabled={Object.values(gameResponses).includes(answer)} onClick={()=>chooseMatchAnswer(answer)}>{answer}</button>)}</div></div><button className="primary-btn" disabled={Object.keys(gameResponses).length!==activeGame.questions.length} onClick={()=>setGameFinished(true)}>بررسی اتصال‌ها</button></>
      :<><div className="game-question-progress">پرسش {(gameStep+1).toLocaleString('fa-IR')} از {activeGame.questions.length.toLocaleString('fa-IR')}</div><h3 className="game-question">{activeGame.questions[gameStep].q}</h3><div className="game-answer-options">{activeGame.questions[gameStep].options.map(option=><button key={option} onClick={()=>answerGame(option)}>{option}</button>)}</div></>}
      </>:<div className="game-results"><span className="game-result-icon">🏆</span><h3>آفرین! بازی تمام شد</h3><strong>{gameCorrectCount.toLocaleString('fa-IR')} از {activeGame.questions.length.toLocaleString('fa-IR')} پاسخ درست</strong><p>پاسخ‌های صحیح و توضیح آن‌ها:</p>{activeGame.questions.map((q,i)=><div className="game-answer-review" key={i}><b>{(i+1).toLocaleString('fa-IR')}. {q.q}</b><span className={String(gameResponses[i]??'')===String(q.answer)?'correct':'wrong'}>پاسخ تو: {gameResponses[i]??'بدون پاسخ'} · پاسخ درست: {q.answer}</span><small>{q.explanation}</small></div>)}<div className="game-result-actions"><button className="primary-btn" onClick={()=>launchGame(availableGames[Math.floor(Math.random()*availableGames.length)])}>بازی تصادفی بعدی</button><button className="ghost-btn" onClick={()=>setActiveGame(null)}>فهرست بازی‌ها</button></div></div>}
     </div>}
    </section>}
   {page==='معلم هوشمند'&&<section className="content-section page-section"><SectionTitle eyebrow="همراه آموزشی تو" title="از معلمت بپرس" desc="سؤالت را بنویس یا از دفتر و برگهٔ امتحانت عکس بگیر."/><div className="chat-card"><div className="chat-head"><span><BrainCircuit/> معلم هوشمند ریاضی آسان</span><small className={'ai-connection '+aiConnection}>{aiConnection==='checking'?'در حال بررسی اتصال…':aiConnection==='connected'?'متصل و منتظر سؤال':'فعلاً متصل نیستید'}</small></div><div className="chat-messages">{chat.map((m,i)=><div key={i} className={'chat-bubble '+m.role}>{m.imageData&&<img className="chat-image" src={m.imageData} alt="تصویر سؤال ارسال‌شده"/>}{cleanTutorText(m.text)}</div>)}{aiLoading&&<div className="chat-bubble bot">در حال بررسی سؤال و آماده‌سازی پاسخ مرحله‌به‌مرحله…</div>}</div><div className="chat-topic-actions"><button type="button" className="ghost-btn" onClick={endChatTopic} disabled={aiLoading}>پایان سؤال و شروع مبحث جدید</button></div><form className="chat-compose" onSubmit={e=>{e.preventDefault();sendChat()}}><input ref={chatFileRef} className="hidden-file" type="file" accept="image/*" capture="environment" onChange={e=>handleChatImage(e.target.files?.[0])}/><button type="button" className="camera-btn" onClick={()=>chatFileRef.current?.click()} aria-label="گرفتن عکس"><Camera size={19}/></button><input value={chatInput} onChange={e=>setChatInput(e.target.value)} placeholder="سؤالت را اینجا بنویس..."/><button type="submit" aria-label="ارسال" disabled={aiLoading||(!chatInput.trim()&&!chatImage)}><Send size={18}/></button></form>{chatImage&&<div className="image-pending"><img src={chatImage} alt="پیش‌نمایش عکس"/><span>{chatImageName}</span><button type="button" onClick={()=>{setChatImage('');setChatImageName('')}}>حذف عکس</button></div>}<p className="chat-note">این نسخهٔ آزمایشی منه و حتماً به‌زودی تکمیلش می‌کنم.<br/>با تشکر،<br/><strong>باران عبدی</strong></p></div></section>}
   <section className="progress-strip"><div><Award/><span><b>پیشرفت تو ذخیره می‌شود</b><small>{done.length.toLocaleString('fa-IR')} فعالیت تکمیل‌شده روی این دستگاه</small></span></div><div className="progress-bar"><i style={{width:Math.min(100,done.length*8)+'%'}}/></div></section>
  </main>
<footer><div className="footer-brand"><span className="brand-mark"><Calculator size={21}/></span><b>ریاضی آسان</b></div><span className="designer-credit">طراح: <strong>باران عبدی</strong></span><small>ساخته‌شده برای لذت بردن از یادگیری ریاضی ✦</small></footer>
<button className="about-floating-btn" onClick={()=>go('درباره من')}><MessageCircle size={18}/><span>درباره من</span></button>
   <div className="mobile-bottom">
  {toast&&<div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
 </div>
 </div>
}
function SectionTitle({eyebrow,title,desc}){return <div className="section-title"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{desc}</p></div>}
function GradeGrid({grades,onSelect}){return <div className="grade-grid">{grades.map(g=><button className="grade-card" key={g.n} onClick={()=>onSelect(g)}><span className={'grade-number '+g.color}>{g.n.toLocaleString('fa-IR')}</span><span className="grade-copy"><b>پایه {g.title}</b><small>{g.chapters.length.toLocaleString('fa-IR')} فصل آموزشی</small><em>{g.desc}</em></span><span className="grade-arrow"><ChevronLeft size={18}/></span></button>)}{!grades.length&&<p className="empty-state">موردی با این جست‌وجو پیدا نشد.</p>}</div>}
export default App
