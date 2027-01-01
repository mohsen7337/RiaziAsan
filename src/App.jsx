import React, { useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, BrainCircuit, Calculator, Gamepad2, GraduationCap, Search, Sparkles, Trophy, ChevronLeft, Menu, X, Star, Target, CheckCircle2, ArrowRight, Lightbulb, Send, RotateCcw, Award, MessageCircle, Home, Camera } from 'lucide-react'
import { askMathTeacher, apiUrl } from './lib/aiClient'
import { synthesizePersianAudio } from './lib/persianTts'
import { getLesson, getCurriculum } from './data/lessonCatalog'
import { getGradeDescription, getChapterDescription } from './data/gradeDescriptions'
import { mathFacts } from './data/mathFacts'

const cleanTutorText = value => String(value ?? '')
  .replace(/```[a-z]*\n?/gi, '').replace(/```/g, '')
  .replace(/^\s{0,3}#{1,6}\s*/gm, '')
  .replace(/\*\*(.*?)\*\*/gs, '$1').replace(/__(.*?)__/gs, '$1')
  .replace(/(?<!\*)\*(?!\s)(.*?)(?<!\s)\*(?!\*)/gs, '$1')
  .replace(/~~(.*?)~~/gs, '$1').replace(/^\s*[-*+]\s+/gm, '• ')
  .replace(/\\([*_{}\[\]()#+.!|>])/g, '$1').replace(/[✦✧]/g, '')
  .replace(/\n{3,}/g, '\n\n').trim();

const lessonFor = getLesson;

function buildChapterGame(grade, chapterIndex, track='') {
 const current = grades.find(g => g.n === grade);
 const title = getCurriculum(grade, track)[chapterIndex] || current?.chapters[chapterIndex] || 'ریاضی';
 const lesson = lessonFor(grade, title);
 const make = (i) => ({ q: lesson.exercise, answer: lesson.options[lesson.answer], options: lesson.options, explanation: lesson.explanation });
 return { id: `chapter-${grade}-${chapterIndex}`, title: `چالش ${title}`, icon:'🧠', description:`چالش کوتاه ویژهٔ پایه ${current?.title} · ${title}`, kind:'choice', questions:[make(0)] };
}

const normalizeAnswer = value => String(value ?? '').replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[−–]/g, '-')
const parseQuizReview = value => { const raw=String(value??'').trim(); const match=raw.match(/\{[\s\S]*\}/); if(!match)return null; try { const data=JSON.parse(match[0]); return Array.isArray(data.parts)&&Number.isFinite(Number(data.earned_points))?data:null; } catch { return null; } }

const grades = [
  { n:7, title:'هفتم', color:'blue', desc:'شروعی شیرین برای دنیای ریاضی', chapters:['راهبردهای حل مسئله','عددهای صحیح','جبر و معادله','هندسه و استدلال','شمارنده‌ها و اعداد اول','سطح و حجم','توان و جذر','بردار و مختصات','آمار و احتمال'] },
  { n:8, title:'هشتم', color:'purple', desc:'الگوها، عددها و کشف رابطه‌ها', chapters:['عددهای صحیح و گویا','عددهای اول','چندضلعی‌ها','جبر و معادله','بردار و مختصات','مثلث','توان و جذر','آمار و احتمال','دایره'] },
  { n:9, title:'نهم', color:'teal', desc:'آماده شو برای مفاهیم پیشرفته‌تر', chapters:['مجموعه‌ها','عددهای حقیقی','استدلال و اثبات در هندسه','توان و ریشه','عبارت‌های جبری','خط و معادله‌های خطی','عبارت‌های گویا','حجم و مساحت'] }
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
 const [page,setPage]=useState('خانه'),[grade,setGrade]=useState(null),[track,setTrack]=useState(''),[chapter,setChapter]=useState(null),[query,setQuery]=useState(''),[toast,setToast]=useState('')
 const [done,setDone]=useState(()=>{try{return JSON.parse(localStorage.getItem('riazi-done')||'[]')}catch{return []}})
 const [quizHistory,setQuizHistory]=useState(()=>{try{return JSON.parse(localStorage.getItem('riazi-quiz-history')||'[]')}catch{return []}})
 const [qIndex,setQIndex]=useState(0),[answers,setAnswers]=useState({}),[finished,setFinished]=useState(false),[quizQuestions,setQuizQuestions]=useState([]),[quizGrade,setQuizGrade]=useState('7'),[quizChapter,setQuizChapter]=useState('1'),[quizTrack,setQuizTrack]=useState('general'),[quizMode,setQuizMode]=useState('choice'),[quizLoading,setQuizLoading]=useState(false),[quizIsSample,setQuizIsSample]=useState(false)
 const [quizImage,setQuizImage]=useState(''),[quizImageName,setQuizImageName]=useState(''),[quizImageAnalysis,setQuizImageAnalysis]=useState(''),[quizImageLoading,setQuizImageLoading]=useState(false),[quizReviews,setQuizReviews]=useState({}),[quizWrittenStarted,setQuizWrittenStarted]=useState(false),[quizTimeLeft,setQuizTimeLeft]=useState(180),[quizTimeExpired,setQuizTimeExpired]=useState(false),[quizAwaitingPhoto,setQuizAwaitingPhoto]=useState(false);const quizCameraRef=useRef(null),quizGalleryRef=useRef(null)
 const [gameGrade,setGameGrade]=useState(''),[gameChapter,setGameChapter]=useState(null),[availableGames,setAvailableGames]=useState([]),[activeGame,setActiveGame]=useState(null),[gameStep,setGameStep]=useState(0),[gameResponses,setGameResponses]=useState({}),[gameFinished,setGameFinished]=useState(false),[matchPick,setMatchPick]=useState(null)
 const welcomeText='سلام قهرمان ریاضی! 🌟 من هوش مصنوعی اختصاصی باران هستم و ازتون میخوام سؤال درسی‌ات را بنویس یا از برگه‌ات عکس بگیر تا با هم بررسی کنیم.'
 const [chat,setChat]=useState([{role:'bot',text:welcomeText}]),[chatInput,setChatInput]=useState(''),[chatImage,setChatImage]=useState(''),[chatImageName,setChatImageName]=useState(''),[aiLoading,setAiLoading]=useState(false),[aiConnection,setAiConnection]=useState('checking'),[topicHistory,setTopicHistory]=useState([])
 const chatFileRef=useRef(null),healthCheckedRef=useRef(false),lessonAudioRef=useRef(null)
 const [lessonAudioUrl,setLessonAudioUrl]=useState(''),[lessonAudioLoading,setLessonAudioLoading]=useState(false)
 const [lessonVoice,setLessonVoice]=useState('male'),[lessonStyle,setLessonStyle]=useState('friendly')
 const checkAiConnection=async()=>{healthCheckedRef.current=true;setAiConnection('checking');for(let attempt=0;attempt<3;attempt++){const controller=new AbortController();const timeout=window.setTimeout(()=>controller.abort(),5000);try{const response=await fetch(apiUrl('/api/health'),{cache:'no-store',signal:controller.signal});const data=await response.json().catch(()=>({}));if(!response.ok||data.ok!==true||data.connected!==true)throw new Error(data.error||'Health check was not confirmed');setAiConnection('connected');window.clearTimeout(timeout);return}catch(error){window.clearTimeout(timeout);if(attempt<2)await new Promise(resolve=>window.setTimeout(resolve,900))}}setAiConnection('unknown')}
 useEffect(()=>{if(page==='معلم هوشمند'&&!healthCheckedRef.current)checkAiConnection()},[page])
 useEffect(()=>{setQuizImage('');setQuizImageName('');setQuizImageAnalysis('');setQuizWrittenStarted(false);setQuizTimeLeft(180);setQuizTimeExpired(false);setQuizAwaitingPhoto(false)},[qIndex])
 useEffect(()=>{if(page!=='آزمون'||!quizWrittenStarted||finished||quizQuestions[qIndex]?.type!=='written'||quizTimeLeft<=0)return;const timer=window.setInterval(()=>setQuizTimeLeft(t=>{if(t<=1){window.clearInterval(timer);setQuizTimeExpired(true);return 0}return t-1}),1000);return()=>window.clearInterval(timer)},[page,quizWrittenStarted,finished,qIndex,quizTimeLeft===0])
 const [search,setSearch]=useState('')
 const notify=(s)=>{setToast(s);window.clearTimeout(window.__riaziToast);window.__riaziToast=window.setTimeout(()=>setToast(''),2600)}
 const openGrade=(g)=>{setGrade(g);setTrack('');setChapter(null);setPage('پایه‌ها')}
 const markDone=(id)=>{const next=[...new Set([...done,id])];setDone(next);localStorage.setItem('riazi-done',JSON.stringify(next));notify('آفرین! پیشرفتت ذخیره شد.')}
 const quizTotalPoints=quizQuestions.reduce((sum,q)=>sum+(Number(q.points)||1),0);
 const quizEarnedPoints=quizQuestions.reduce((sum,q,i)=>sum+(q.type==='written'?(Number(quizReviews[i]?.earned_points)||0):(answers[i]===q.correct?(Number(q.points)||1):0)),0);
 const quizCorrectCount=quizQuestions.filter((q,i)=>q.type==='written'?Boolean(quizReviews[i]&&Number(quizReviews[i].earned_points)>=Number(quizReviews[i].total_points||q.points||1)):answers[i]===q.correct).length;
 const finishQuiz=()=>{const correct=quizCorrectCount;const entry={date:new Date().toISOString(),grade:Number(quizGrade),chapter:Number(quizChapter),score:Math.round(20*quizEarnedPoints/Math.max(1,quizTotalPoints)),correct,total:quizQuestions.length,sample:quizIsSample};const next=[entry,...quizHistory].slice(0,50);setQuizHistory(next);localStorage.setItem('riazi-quiz-history',JSON.stringify(next));setFinished(true)}
 const filtered=useMemo(()=>grades.filter(g=>(g.title+' '+g.n+' '+g.chapters.join(' ')).includes(search.trim())),[search])
 const go=(p)=>{setPage(p);setGrade(null);setChapter(null);setMobile(false)}
 const startQuiz=async()=>{
  setQuizLoading(true);
  try{
   const selectedType=quizMode==='choice'?'multiple_choice':quizMode==='written'?'constructed_response':'mixed';
   const params=new URLSearchParams({grade:quizGrade,track:quizTrack,chapter:quizChapter,limit:'100',type:selectedType});
    const response=await fetch(apiUrl('/api/questions?'+params.toString()));
   const data=await response.json().catch(()=>({}));
   if(!response.ok||!data.ok)throw new Error(data.error||'دریافت سؤال‌ها ممکن نشد.');
   const pool=(data.questions||[]).map(row=>{
    const options=Array.isArray(row.options)?row.options:[];
    const isChoice=row.question_type==='multiple_choice';
    return {id:row.id,q:row.prompt,a:options,correct:options.indexOf(row.correct_answer),answer:row.correct_answer,why:row.solution,rubric:row.rubric,points:Number(row.points)||1,type:isChoice?'choice':'written'};
   }).filter(q=>q.type!=='choice'||(q.a.length>=2&&q.correct>=0));
   if(!pool.length){
    const selectedGrade=grades.find(g=>g.n===Number(quizGrade));
    const selectedChapter=getCurriculum(Number(quizGrade),quizTrack)[Number(quizChapter)-1]||selectedGrade?.chapters[Number(quizChapter)-1]||'ریاضی';
    const sample=lessonFor(Number(quizGrade),selectedChapter);
    if(quizMode==='written'){
     pool.push({id:`sample-written-${quizGrade}-${quizChapter}`,q:sample.worked.question,a:[],correct:-1,answer:sample.worked.answer,why:(sample.worked.steps||[]).join(' '),rubric:{criteria:(sample.worked.steps||[]).map((step,index)=>({name:`مرحلهٔ ${index+1}`,description:step}))},points:5,type:'written'});
    }else{
     pool.push({id:`sample-${quizGrade}-${quizChapter}`,q:sample.exercise,a:sample.options,correct:sample.answer,answer:sample.options[sample.answer],why:sample.explanation,type:'choice',points:1});
    }
    setQuizIsSample(true);
    notify(quizMode==='written'?'برای این فصل سؤال تشریحی منتشرشده‌ای در بانک نبود؛ یک تمرین تشریحی نمونه نمایش داده می‌شود.':'بانک سؤال این فصل هنوز سؤال منتشرشده ندارد؛ یک تمرین نمونهٔ آموزشی نمایش داده می‌شود.');
   } else setQuizIsSample(false);
   const shuffled=[...pool];
   for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
   const selected=shuffled.slice(0,20);
   setQuizQuestions(selected);setQIndex(0);setAnswers({});setQuizReviews({});setQuizWrittenStarted(false);setQuizTimeLeft(180);setQuizTimeExpired(false);setQuizAwaitingPhoto(false);setQuizImage('');setQuizImageName('');setQuizImageAnalysis('');setFinished(false);setPage('آزمون');
  }catch(error){notify(error.message||'ارتباط با بانک سؤال برقرار نشد.')}
  finally{setQuizLoading(false)}
 }
 const handleQuizImage=(file)=>{
  if(!file)return;
  if(!file.type.startsWith('image/')){notify('لطفاً یک فایل تصویری انتخاب کن.');return}
  if(file.size>4*1024*1024){notify('حجم عکس باید کمتر از ۴ مگابایت باشد.');return}
  const reader=new FileReader();
  reader.onload=()=>{setQuizImage(String(reader.result||''));setQuizImageName(file.name);setQuizImageAnalysis('');setQuizReviews(v=>{const n={...v};delete n[qIndex];return n});setAnswers(v=>{const n={...v};delete n[qIndex];return n})};
  reader.onerror=()=>notify('خواندن تصویر انجام نشد؛ دوباره تلاش کن.');
  reader.readAsDataURL(file);
 }
 const analyzeQuizImage=async()=>{
  if(!quizImage||!quizQuestions[qIndex])return;
  setQuizImageLoading(true);setQuizImageAnalysis('');
  try{
   const q=quizQuestions[qIndex];
   const result=await askMathTeacher({
    message:'این تصویر فقط پاسخ دست‌نویس دانش‌آموز است. صورت سؤال را قبلاً نمایش داده‌ایم و دانش‌آموز لازم نیست آن را دوباره بنویسد. پاسخ را جزءبه‌جزء با سؤال، پاسخ مورد انتظار و معیار تصحیح مقایسه کن. برای هر مرحله مشخص کن درست، ناقص، غلط یا ناخواناست. امتیاز هر بخش و مجموع را از حداکثر '+(q.points||1)+' نمره تعیین کن؛ اگر دست‌خط یا بخشی از پاسخ قابل تشخیص نیست، درباره آن حدس نزن و وضعیت را needs_review اعلام کن. پاسخ صحیح کامل و توضیح کوتاه را هم ارائه بده. فقط و فقط یک شیء JSON معتبر و بدون Markdown با این ساختار برگردان: {"status":"graded یا needs_review","earned_points":0,"total_points":'+(q.points||1)+',"parts":[{"part":"نام بخش","status":"correct یا partial یا incorrect یا unreadable","earned_points":0,"total_points":1,"feedback":"توضیح"}],"correct_answer":"پاسخ و راه‌حل صحیح","summary":"جمع‌بندی تشویق‌آمیز"}. سؤال: '+q.q+'\nپاسخ مورد انتظار: '+q.answer+'\nراه‌حل: '+q.why+'\nمعیار تصحیح: '+JSON.stringify(q.rubric||{}),
    imageData:quizImage,grade:'پایه '+quizGrade,track:quizTrack,chapter:'فصل '+quizChapter,mode:'quiz-answer-review'
   });
   const parsed=parseQuizReview(result.answer);
   setQuizImageAnalysis(cleanTutorText(result.answer));
   if(parsed){const max=Number(q.points)||1;const earned=Math.max(0,Math.min(max,Number(parsed.earned_points)||0));const normalized={...parsed,total_points:max,earned_points:Math.round(earned*100)/100};setQuizReviews(v=>({...v,[qIndex]:normalized}));setAnswers(v=>({...v,[qIndex]:'photo-submitted'}));setQuizWrittenStarted(false)};
  }catch(error){setQuizImageAnalysis(error.message||'تحلیل تصویر انجام نشد.')}
  finally{setQuizImageLoading(false)}
 }
 const resetQuiz=()=>{setQuizQuestions([]);setAnswers({});setQuizReviews({});setFinished(false);setQIndex(0);setQuizIsSample(false);setQuizImage('');setQuizImageName('');setQuizImageAnalysis('');setQuizWrittenStarted(false);setQuizTimeLeft(180);setQuizTimeExpired(false);setQuizAwaitingPhoto(false)}
 const sendChat=async()=>{
  const q=chatInput.trim();if(!q&&!chatImage)return;
  const userMessage={role:'user',text:q||'لطفاً این تصویر ریاضی را بررسی کن.',imageData:chatImage};
  // Only the active topic's in-memory history is sent; old chat bubbles are not replayed.
  const history=topicHistory.slice(-10);
  setChat(c=>[...c,userMessage]);setChatInput('');setChatImage('');setChatImageName('');setAiLoading(true);
  try{
   const result=await askMathTeacher({message:q,imageData:chatImage,grade:grade?.title,track,chapter:chapter?.name,mode:'tutor',history});
   setAiConnection('connected');setChat(c=>[...c,{role:'bot',text:cleanTutorText(result.answer)}]);
   setTopicHistory(h=>[...h,{role:'user',content:q||'بررسی تصویر سؤال ریاضی'},{role:'assistant',content:cleanTutorText(result.answer)}].slice(-12));
  }catch(error){setAiConnection(error instanceof TypeError?'unknown':'disconnected');setChat(c=>[...c,{role:'bot',text:error.message||'ارتباط برقرار نشد. کمی بعد دوباره تلاش کن.'}]);}
  finally{setAiLoading(false)}
 }
 const endChatTopic=()=>{
  setTopicHistory([]);
  setChat([{role:'bot',text:welcomeText+' 🌱 حالا سؤال تازه‌ات را بپرس.'}]);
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
 const chooseGameChapter=(index)=>{setGameChapter(index);setAvailableGames([buildChapterGame(Number(gameGrade),index,track)]);setActiveGame(null);setGameResponses({});setGameFinished(false)}
 const launchGame=(game)=>{setActiveGame({...game,matchAnswers:shuffleItems(game.questions.map(q=>q.answer))});setGameStep(0);setGameResponses({});setGameFinished(false);setMatchPick(null)}
 const answerGame=(answer)=>{if(!activeGame)return;const next={...gameResponses,[gameStep]:answer};setGameResponses(next);if(gameStep>=activeGame.questions.length-1)setGameFinished(true);else setGameStep(step=>step+1)}
 const chooseMatchQuestion=(index)=>{setGameResponses(v=>{const next={...v};delete next[index];return next});setMatchPick(index)}
 const chooseMatchAnswer=(answer)=>{if(matchPick===null)return;setGameResponses(v=>({...v,[matchPick]:answer}));setMatchPick(null)}
 const gameCorrectCount=activeGame?activeGame.questions.filter((q,i)=>String(gameResponses[i]??'')===String(q.answer)).length:0
 const lessonKey=(g,c)=>g.n+'-'+c
 const primaryNavItems=[['خانه',Home],['پایه‌ها',GraduationCap],['آزمون',Target],['بازی‌ها',Gamepad2],['معلم هوشمند',BrainCircuit],['درباره من',MessageCircle]]
 const navItems=primaryNavItems
 const [dailyFactIndex]=useState(()=>Math.floor(Math.random()*mathFacts.length))
 const dailyFact=mathFacts[dailyFactIndex]
 const dailyFactCard=<div className="reference-tip page-shared-tip"><div className="reference-tip-title"><Lightbulb size={24}/> {dailyFact.title}</div><div className="reference-tip-number">✦</div><b>{dailyFact.text}</b><p>یک نکتهٔ کوتاه برای یادگیری بهتر ریاضی.</p><small>هر بار یک کشف تازه برای ذهن کنجکاو ✨</small></div>
return <div className="app-shell" dir="rtl">
  <div className="ambient ambient-one"/><div className="ambient ambient-two"/>
<header className="topbar">
   <button className="brand" onClick={()=>go('خانه')}><span className="brand-mark"><Calculator size={25}/><i>✦</i></span><span><b>ریاضی<span>آسان</span></b><small>دنیای شیرین یادگیری ریاضی</small></span></button>
   <div className="header-actions"><button className="profile-btn" onClick={()=>go('پیشرفت من')}><span className="avatar">ب</span><span>پیشرفت من</span></button></div>
   <button className="creator-logo" onClick={()=>go('درباره من')} aria-label="باران عبدی"><img className="creator-logo-image" src={import.meta.env.BASE_URL + 'loogoo.png'} alt="باران عبدی | Baran Abdi"/></button>
  </header>
  <nav className="floating-nav" aria-label="ناوبری اصلی">{navItems.map(([n,I])=><button type="button" role="link" key={n} className={page===n?'active':''} onClick={()=>go(n)} aria-label={n}><I size={17}/>{n!=='خانه'&&<span>{n}</span>}</button>)}</nav>
  <main>
   {page!=='خانه'&&<div className="page-home-return"><button className="home-return-btn" onClick={()=>go('خانه')}><Home size={17}/> بازگشت به صفحه اصلی</button></div>}
   {!(page==='خانه'&&!grade)&&dailyFactCard}
   {page==='خانه'&&!grade&&<>
    <section className="reference-home">
     <div className="reference-hero">
      {dailyFactCard}
      <div className="reference-title"><span className="reference-eyebrow"><Sparkles size={16}/> دنیای شیرین یادگیری ریاضی</span><h1>ریاضی آسان</h1><h2>ریاضی را <em>آسان</em> یاد بگیر!</h2><p>هر روز یک قدم به نابغه شدن نزدیک‌تر شو.</p><div className="reference-title-line"></div></div>
      <div className="reference-character" role="img" aria-label="تصویر دانش‌آموز ریاضی از تصویر مرجع"></div>
     </div>
     <div className="reference-actions">
      <button className="reference-action game" onClick={()=>go('بازی‌ها')}><span>🎮</span><b>بازی با ریاضی</b><small>یادگیری سرگرم‌کننده</small></button>
      <button className="reference-action exam" onClick={()=>go('آزمون')}><span>📋</span><b>آزمون آنلاین</b><small>سنجش یادگیری</small></button>
      <button className="reference-action learn" onClick={()=>go('پایه‌ها')}><span>🧮</span><b>آموزش ریاضی</b><small>درس و تمرین</small></button>
      <button className="reference-action grades" onClick={()=>go('پایه‌ها')}><span>🎓</span><b>پایه‌های تحصیلی</b><small>هفتم تا نهم</small></button>
     </div>
     <div className="reference-search"><Search size={22}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="نام درس یا مبحث را بنویس..."/><button onClick={()=>go('پایه‌ها')} aria-label="جست‌وجوی درس"><ChevronLeft size={22}/></button></div>
    </section>
    <section className="quick-stats"><div><span className="stat-icon violet"><BookOpen/></span><b>۳ پایه تحصیلی</b><small>از هفتم تا نهم</small></div><div><span className="stat-icon cyan"><BrainCircuit/></span><b>آموزش مرحله‌ای</b><small>همراه همیشگی تو</small></div><div><span className="stat-icon yellow"><Trophy/></span><b>{done.length} درس تکمیل‌شده</b><small>هر قدم، یک پیشرفت</small></div></section>
    <section className="content-section"><SectionTitle eyebrow="از کجا شروع کنیم؟" title="پایه تحصیلی‌ات را انتخاب کن" desc="مسیر یادگیری متناسب با کتاب‌های درسی ایران، ویژهٔ پایه‌های هفتم تا نهم."/><div className="search-box"><Search size={19}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="جست‌وجوی پایه یا مبحث..."/>{search&&<button onClick={()=>setSearch('')}>پاک کردن</button>}</div><GradeGrid grades={filtered} onSelect={openGrade}/></section>
    <section className="content-section feature-section"><SectionTitle eyebrow="امکانات همراه تو" title="یادگیری فقط حفظ کردن نیست!" desc="با ابزارهای متنوع، مفاهیم را عمیق‌تر یاد بگیر."/><div className="feature-grid">{features.map(f=><button className="feature-card" key={f.id} onClick={()=>go(f.id==='learn'?'پایه‌ها':f.id==='exam'?'آزمون':f.id==='games'?'بازی‌ها':'معلم هوشمند')}><span className={'feature-icon '+f.color}><f.icon size={25}/></span><span className="feature-tag">{f.tag}</span><b>{f.title}</b><small>{f.desc}</small><span className="feature-arrow"><ArrowRight size={17}/></span></button>)}</div></section>
    
   </>}
   {page==='پایه‌ها'&&!grade&&<section className="content-section page-section"><SectionTitle eyebrow="مسیر مخصوص تو" title="پایه تحصیلی‌ات را انتخاب کن" desc="پایه‌ات را انتخاب کن تا فصل‌ها و درس‌ها را ببینی."/><div className="search-box"><Search size={19}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="جست‌وجوی پایه یا مبحث..."/></div><GradeGrid grades={filtered} onSelect={openGrade}/></section>}
   {grade&&!chapter&&<section className="grade-detail"><button className="back-link" onClick={()=>setGrade(null)}>→ بازگشت به پایه‌ها</button><div className="section-heading"><div><span className="eyebrow">مسیر یادگیری تو</span><h2>ریاضی پایه {grade.title}</h2><p>{getGradeDescription(grade.n)}</p></div><div className={'grade-badge '+grade.color}>{grade.n.toLocaleString('fa-IR')}</div></div>{grade.n>=10&&<div className="track-picker"><b>رشته تحصیلی‌ات را انتخاب کن</b><div>{tracks.map(t=><button key={t} className={track===t?'chosen':''} onClick={()=>setTrack(t)}>{t}</button>)}</div>{!track&&<small>برای دیدن مسیر دقیق‌تر، رشته‌ات را مشخص کن.</small>}</div>}{(grade.n<10||track)&&<div className="chapter-grid">{getCurriculum(grade.n,track).map((c,i)=><button className="chapter-card" key={c} onClick={()=>setChapter({name:c,index:i})}><span className="chapter-index">{(i+1).toLocaleString('fa-IR')}</span><span><b>{c}</b><small>{getChapterDescription(grade.n,c)}</small></span><ChevronLeft/></button>)}</div>}<p className="sample-note"><Lightbulb size={15}/> سرفصل‌ها بر اساس فهرست کتاب‌های رسمی رشد تنظیم شده‌اند. متن آموزش‌ها و مثال‌ها به‌صورت مستقل برای ریاضی آسان تألیف شده‌اند.</p></section>}
   {grade&&chapter&&<section className="lesson-page"><button className="back-link" onClick={()=>setChapter(null)}>→ بازگشت به فصل‌ها</button><span className="eyebrow">پایه {grade.title} · فصل {(chapter.index+1).toLocaleString('fa-IR')}</span><h2>{chapter.name}</h2><div className="lesson-voice-settings"><label>صدای معلم<select value={lessonVoice} onChange={e=>setLessonVoice(e.target.value)}><option value="female">زنانه · صدای طبیعی</option><option value="male">مردانه · صدای طبیعی</option></select></label><label>سبک بیان<select value={lessonStyle} onChange={e=>setLessonStyle(e.target.value)}><option value="friendly">صمیمی و شاد و پرانرژی</option><option value="formal">رسمی و آموزشی</option></select></label></div><button className="ghost-btn lesson-speak-btn" disabled={lessonAudioLoading} onClick={async()=>{const lesson=lessonFor(grade.n,chapter.name);const text=[chapter.name,lesson.overview,'هدف‌های یادگیری',...lesson.goals,'واژه‌های کلیدی',...lesson.concepts.flat(),'روش حل',...lesson.method,'مثال حل‌شده',lesson.worked.question,...lesson.worked.steps,lesson.worked.answer,lesson.worked.check,'اشتباه‌های رایج',...lesson.mistakes,'تمرین‌ها',...lesson.exercises.flatMap(e=>[e.q,...e.options,e.solution]),'جمع‌بندی',lesson.summary].join('۔').slice(0,9000);setLessonAudioLoading(true);try{const blob=await synthesizePersianAudio(text,{voice:lessonVoice==='male'?'fa-IR-FaridNeural':'fa-IR-DilaraNeural',style:lessonStyle});if(lessonAudioRef.current){lessonAudioRef.current.pause();lessonAudioRef.current=null}if(lessonAudioUrl)URL.revokeObjectURL(lessonAudioUrl);const url=URL.createObjectURL(blob);setLessonAudioUrl(url);const player=new Audio(url);lessonAudioRef.current=player;try{await player.play();notify('صدای معلم در حال پخش است.')}catch{notify('فایل صوتی آماده شد؛ برای پخش، دکمهٔ پخش را بزن.')}}catch(error){try{const synth=window.speechSynthesis;const deviceVoices=synth?.getVoices?.()||[];const persianVoices=deviceVoices.filter(v=>/^fa[-_]/i.test(v.lang||''));if(!synth||typeof window.SpeechSynthesisUtterance==='undefined'||!persianVoices.length)throw error;const preferred=lessonVoice==='male'?/farid|male|مرد/i:/dilara|female|زن/i;const utterance=new window.SpeechSynthesisUtterance(text);utterance.voice=persianVoices.find(v=>preferred.test(v.name))||persianVoices[0];utterance.lang='fa-IR';utterance.rate=lessonStyle==='friendly'?1.08:0.95;utterance.pitch=lessonStyle==='friendly'?1.08:1;synth.cancel();synth.speak(utterance);setLessonAudioUrl('');notify('سرویس آنلاین صدا پاسخ نداد؛ پخش با صدای فارسی دستگاه آغاز شد.')}catch{notify(error.message||'ساخت صدای معلم ممکن نشد.')}}finally{setLessonAudioLoading(false)}}}><span>🔊</span> {lessonAudioLoading?'در حال ساخت صدای معلم…':'گوش دادن با صدای معلم'}</button>{lessonAudioUrl&&<div className="lesson-audio-player"><div className="lesson-audio-heading"><span>🎧 فایل صوتی درس آماده است</span><small>{lessonVoice==='female'?'صدای زنانه':'صدای مردانه'} · {lessonStyle==='friendly'?'صمیمی و پرانرژی':'رسمی و آموزشی'}</small></div><button type="button" className="audio-play-btn" onClick={()=>lessonAudioRef.current?.play().catch(()=>notify('پخش صدا ممکن نشد؛ دکمهٔ پخش پلیر را امتحان کن.'))}>▶ پخش درس</button><audio ref={lessonAudioRef} controls preload="metadata" src={lessonAudioUrl} onError={()=>notify('فایل صوتی بارگذاری نشد؛ اتصال و تنظیمات سرویس گفتار را بررسی کن.')}>مرورگر شما پخش صوت را پشتیبانی نمی‌کند.</audio></div>}<div className="lesson-card"><span className="lesson-label">درس‌نامهٔ آموزشی · پایه {grade.title}</span><h3>۱. آموزش مفهومی</h3><p>{lessonFor(grade.n,chapter.name).overview}</p><h3>۲. هدف‌های یادگیری</h3><ul className="lesson-list">{lessonFor(grade.n,chapter.name).goals.map((v,i)=><li key={i}>{v}</li>)}</ul><h3>۳. واژه‌ها و نکته‌های کلیدی</h3><div className="lesson-concepts">{lessonFor(grade.n,chapter.name).concepts.map(([term,definition])=><div className="lesson-concept" key={term}><b>{term}</b><p>{definition}</p></div>)}</div><h3>۴. روش حل مسئله، مرحله‌به‌مرحله</h3><ol className="lesson-list">{lessonFor(grade.n,chapter.name).method.map((v,i)=><li key={i}>{v}</li>)}</ol><div className="example-box"><b>۵. مثال حل‌شدهٔ تشریحی</b><p>{lessonFor(grade.n,chapter.name).worked.question}</p><ol>{lessonFor(grade.n,chapter.name).worked.steps.map((v,i)=><li key={i}>{v}</li>)}</ol><strong>پاسخ نهایی: {lessonFor(grade.n,chapter.name).worked.answer}</strong><p className="lesson-explanation">بررسی پاسخ: {lessonFor(grade.n,chapter.name).worked.check}</p></div><h3>۶. اشتباه‌های رایج</h3><ul className="lesson-list warning-list">{lessonFor(grade.n,chapter.name).mistakes.map((v,i)=><li key={i}>{v}</li>)}</ul><h3>۷. تمرین‌های خودسنجی</h3>{lessonFor(grade.n,chapter.name).exercises.map((exercise,index)=><div className="lesson-exercise" key={index}><b>تمرین {index+1} · {exercise.q}</b><div className="practice-options">{exercise.options.map((option,i)=><button key={i} onClick={()=>{const correct=i===exercise.correct;notify(correct?'آفرین! پاسخ درست است. '+exercise.solution:'این گزینه درست نیست. پاسخ تشریحی: '+exercise.solution);if(correct)markDone(lessonKey(grade,chapter.index))}}>{option}</button>)}</div><p className="lesson-explanation"><b>راه‌حل تشریحی:</b> {exercise.solution}</p></div>)}<h3>۸. جمع‌بندی درس</h3><p>{lessonFor(grade.n,chapter.name).summary}</p><p className="lesson-source">{lessonFor(grade.n,chapter.name).source} <a href="https://www.roshd.ir/riazi" target="_blank" rel="noopener noreferrer">پایگاه رسمی رشد</a> · <a href="https://chap.sch.ir" target="_blank" rel="noopener noreferrer">کتاب‌های درسی رسمی</a></p></div><button className="primary-btn complete-btn" onClick={()=>markDone(lessonKey(grade,chapter.index))}><CheckCircle2 size={18}/> علامت‌گذاری به‌عنوان تکمیل‌شده</button></section>}
{page==='پیشرفت من'&&<section className="content-section page-section progress-page"><SectionTitle eyebrow="مسیر رشد تو" title="پیشرفت من" desc="اینجا فعالیت‌های یادگیری‌ات روی همین دستگاه ثبت می‌شود؛ با تکمیل درس و انجام آزمون، آمار تو به‌روز می‌شود."/><div className="progress-dashboard"><div className="progress-metric"><span>📚</span><b>{done.length.toLocaleString('fa-IR')}</b><small>درس تکمیل‌شده</small></div><div className="progress-metric"><span>📝</span><b>{quizHistory.length.toLocaleString('fa-IR')}</b><small>آزمون انجام‌شده</small></div><div className="progress-metric"><span>🏆</span><b>{quizHistory.length?Math.round(quizHistory.reduce((sum,x)=>sum+x.score,0)/quizHistory.length).toLocaleString('fa-IR'):'—'}</b><small>میانگین نمره از ۲۰</small></div></div>{quizHistory.length===0&&done.length===0?<div className="progress-empty"><span>🌱</span><b>هنوز سفر یادگیری‌ات شروع نشده!</b><p>یک درس را بخوان و «تکمیل شد» را بزن یا یک آزمون انجام بده. نتیجه‌ها از این به بعد اینجا ذخیره می‌شوند.</p><button className="primary-btn" onClick={()=>go('پایه‌ها')}>شروع یادگیری</button></div>:<div className="progress-history"><h3>آخرین آزمون‌ها</h3>{quizHistory.length?quizHistory.slice(0,8).map((item,i)=><div className="progress-history-row" key={item.date+i}><span>پایه {item.grade} · فصل {item.chapter}{item.sample?' · تمرین نمونه':''}</span><b>{item.score.toLocaleString('fa-IR')} از ۲۰</b><small>{new Date(item.date).toLocaleDateString('fa-IR')}</small></div>):<p>هنوز آزمونی انجام نداده‌ای.</p>}</div>}<p className="progress-storage-note">🔒 اطلاعات فقط در همین مرورگر ذخیره می‌شود و با پاک کردن داده‌های مرورگر ممکن است حذف شود.</p></section>}
    {page==='درباره من'&&<section className="content-section page-section about-page"><SectionTitle eyebrow="داستان ریاضی آسان" title="سلام، من باران عبدی هستم! 💜" desc="یک دانش‌آموز پایه نهم با کلی ایده و علاقه به ساختن چیزهای تازه."/><div className="about-profile-card"><div className="about-profile-icon"><img src={`${import.meta.env.BASE_URL}baran-about.webp`} alt="تصویر باران عبدی" /></div><div className="about-profile-copy"><span className="about-kicker">از یک ایده تا یک پروژه واقعی</span><h3>یادگیری، خلاقیت و کمی جسارت!</h3><p>«ریاضی آسان» برای من فقط یک پروژه نیست؛ نتیجهٔ علاقه‌ام به یادگیری، خلاقیت و تجربه کردن چیزهای تازه است.</p><p>این ایده را با راهنمایی و مشورت معلم عزیزم، سرکار خانم هاشمیان، شروع کردم. طراحی بخش‌های مختلف را انجام دادم و با کمک برنامه‌نویسی و هوش مصنوعی توانستم ایده‌ام را به یک وب‌سایت آموزشی تبدیل کنم.</p><p>کدهای این پروژه در GitHub نوشته و نگهداری می‌شوند و سایت با استفاده از زیرساخت Cloudflare اجرا می‌شود. در این مسیر، با کمک هوش مصنوعی حتی توانستم یک معلم هوشمند برای کمک به یادگیری ریاضی طراحی کنم.</p><p>شاید من هنوز دانش‌آموز پایه نهم باشم، اما باور دارم برای ساختن ایده‌های بزرگ لازم نیست صبر کنیم تا بزرگ‌تر شویم؛ کافی است با علاقه، پشتکار و کمک گرفتن از افراد باتجربه شروع کنیم.</p><p>از معلم عزیزم، سرکار خانم هاشمیان، بابت راهنمایی‌ها و حمایت‌هایشان صمیمانه سپاسگزارم. 💙</p><p className="about-closing">امیدوارم «ریاضی آسان» یادگیری ریاضی را برای شما شیرین‌تر و لذت‌بخش‌تر کند!</p><strong>با عشق و خلاقیت، باران عبدی</strong></div></div></section>}
    {page==='آزمون'&&<section className="content-section page-section"><SectionTitle eyebrow="خودت را بسنج" title="آزمون هوشمند ریاضی" desc="درس و نوع پاسخ را انتخاب کن؛ تا ۲۰ سؤال از بانک دریافت می‌کنی."/><div className="quiz-card">
    {!quizQuestions.length?<div className="quiz-setup">
     <h3>تنظیم آزمون</h3><p>سؤال‌های بازبینی و منتشرشده از بانک دریافت می‌شوند. اگر هنوز سؤالی منتشر نشده باشد، یک تمرین نمونهٔ آموزشی از همان مبحث نمایش داده می‌شود.</p>
     <b>پایه تحصیلی</b><select className="quiz-select" value={quizGrade} onChange={e=>{setQuizGrade(e.target.value);setQuizChapter('1');setQuizTrack(Number(e.target.value)>=10?'experimental_sciences':'general')}}>{grades.map(g=><option key={g.n} value={String(g.n)}>پایه {g.title}</option>)}</select>
     <b>فصل</b><select className="quiz-select" value={quizChapter} onChange={e=>setQuizChapter(e.target.value)}>{getCurriculum(Number(quizGrade),quizTrack).map((name,index)=><option key={index} value={String(index+1)}>فصل {index+1} ـ {name}</option>)}</select>
     {Number(quizGrade)>=10&&<><b>رشته تحصیلی</b><div className="quiz-mode-picker">{[['math_physics','ریاضی و فیزیک'],['experimental_sciences','علوم تجربی'],['humanities','علوم انسانی']].map(([value,label])=><button type="button" key={value} className={quizTrack===value?'chosen':''} onClick={()=>setQuizTrack(value)}>{label}</button>)}</div></>}
     <b>نوع پاسخ‌گویی</b><div className="quiz-mode-picker">{[['choice','چهارگزینه‌ای'],['written','تشریحی'],['mixed','ترکیبی']].map(([v,label])=><button key={v} className={quizMode===v?'chosen':''} onClick={()=>setQuizMode(v)}>{v==='written'&&<Camera size={16}/>} {label}</button>)}</div>
     {quizMode==='written'&&<div className="quiz-written-mode-note"><Camera size={17}/><span>پاسخ تشریحی را روی کاغذ بنویس؛ پس از شروع آزمون، دوربین و گالری برای ارسال عکس پاسخ در دسترس هستند.</span></div>}
     <div className="quiz-count-note"><strong>حداکثر ۲۰ سؤال</strong><span>از بانک منتشرشده یا تمرین نمونهٔ همان مبحث</span></div>
     <button className="primary-btn" onClick={startQuiz} disabled={quizLoading}>{quizLoading?'در حال دریافت سؤال‌ها…':'شروع آزمون'} <ChevronLeft size={17}/></button>
    </div>:!finished?<> {quizQuestions[qIndex].type==='written'&&!quizWrittenStarted?<div className="written-start-card"><div className="written-start-icon"><Camera size={28}/></div><h3>آماده‌ای قهرمان؟</h3><p>عزیزم، کاغذ و قلمت رو کنار دستت آماده کن. لازم نیست سؤال رو بنویسی؛ فقط جواب رو روی کاغذ حل کن و از پاسخت عکس بگیر و بفرست.</p><span>بعد از زدن شروع، ۳ دقیقه فرصت داری.</span><button className="primary-btn" onClick={()=>{setQuizWrittenStarted(true);setQuizTimeLeft(180);setQuizTimeExpired(false);setQuizAwaitingPhoto(false)}}>شروع <ChevronLeft size={17}/></button></div>:<><div className="quiz-progress"><span>پرسش {(qIndex+1).toLocaleString('fa-IR')} از {quizQuestions.length.toLocaleString('fa-IR')}</span><div><i style={{width:((qIndex+1)/quizQuestions.length*100)+'%'}}/></div></div>{quizIsSample&&<p className="quiz-count-note">تمرین نمونهٔ آموزشی · هنوز سؤال منتشرشده‌ای در بانک این فصل وجود ندارد.</p>}<h3>{quizQuestions[qIndex].q}</h3>
     {quizQuestions[qIndex].type==='written'?<div className="written-answer"><div className="quiz-timer"><span>زمان باقی‌مانده</span><strong>{`${Math.floor(quizTimeLeft/60).toLocaleString('fa-IR')}:${String(quizTimeLeft%60).padStart(2,'0').replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)])}`}</strong></div><small>عزیزم، فقط جواب رو روی کاغذ بنویس؛ لازم نیست صورت سؤال رو دوباره بنویسی. بعد با دوربین عکس بگیر یا از گالری انتخاب کن.</small>
      {quizTimeExpired&&!quizAwaitingPhoto&&<div className="quiz-time-expired"><b>عزیزم، وقتت تموم شد!</b><p>می‌خوای ۳ دقیقه دیگه بهت فرصت بدم؟</p><button type="button" className="primary-btn" onClick={()=>{setQuizTimeLeft(180);setQuizTimeExpired(false);setQuizWrittenStarted(true)}}>بله، ۳ دقیقهٔ دیگه</button><button type="button" className="ghost-btn" onClick={()=>setQuizAwaitingPhoto(true)}>نه، منتظر ارسال عکس باش</button></div>}
      {quizAwaitingPhoto&&<p className="quiz-waiting-photo">منتظر ارسال عکس تو هستم 💙</p>}
      <div className="quiz-image-actions"><button type="button" className="ghost-btn" onClick={()=>quizCameraRef.current?.click()}><Camera size={16}/> گرفتن عکس با دوربین</button><button type="button" className="ghost-btn" onClick={()=>quizGalleryRef.current?.click()}>انتخاب از گالری</button></div>
      <input ref={quizCameraRef} className="hidden-file" type="file" accept="image/*" capture="environment" onChange={e=>handleQuizImage(e.target.files?.[0])}/>
      <input ref={quizGalleryRef} className="hidden-file" type="file" accept="image/*" onChange={e=>handleQuizImage(e.target.files?.[0])}/>
      {quizImage&&<div className="quiz-image-preview"><img src={quizImage} alt="تصویر پاسخ دست‌نویس"/><div><span>{quizImageName}</span><button type="button" onClick={()=>{setQuizImage('');setQuizImageName('');setQuizImageAnalysis('');setQuizReviews(v=>{const n={...v};delete n[qIndex];return n});setAnswers(v=>{const n={...v};delete n[qIndex];return n})}}>حذف عکس</button><button type="button" onClick={analyzeQuizImage} disabled={quizImageLoading}>{quizImageLoading?'در حال تصحیح…':'ارسال عکس برای تصحیح'}</button></div></div>}
      {quizImageLoading&&<p className="quiz-correcting-message">در حال تصحیح کردن جوابت هستم؛ پس صبر کن عزیزم. 💙</p>}
      {quizImageAnalysis&&<div className="quiz-image-analysis"><b>نتیجهٔ تصحیح پاسخ</b>{quizReviews[qIndex]?<><p>{quizReviews[qIndex].summary}</p><div className="quiz-review-parts">{quizReviews[qIndex].parts.map((part,i)=><div key={i}><span className={part.status==='correct'?'part-correct':part.status==='incorrect'?'part-wrong':'part-partial'}>{part.status==='correct'?'درست':part.status==='incorrect'?'غلط':part.status==='unreadable'?'ناخوانا':'نسبتاً درست'}</span><b>{part.part}</b><small>{part.feedback}</small><em>{Number(part.earned_points)||0} از {Number(part.total_points)||0}</em></div>)}</div><strong className="quiz-review-score">نمرهٔ این سؤال: {Number(quizReviews[qIndex].earned_points).toLocaleString('fa-IR')} از {Number(quizReviews[qIndex].total_points).toLocaleString('fa-IR')}</strong><p><b>پاسخ صحیح:</b> {quizReviews[qIndex].correct_answer}</p>{Number(quizReviews[qIndex].earned_points)>=Number(quizReviews[qIndex].total_points)&&<p className="quiz-all-correct">آفرین عزیزم، همه رو درست نوشتی! 🌟</p>}</>:<p>{quizImageAnalysis}</p>}</div>}
     </div>:<div className="quiz-options">{quizQuestions[qIndex].a.map((a,i)=><button key={a} className={answers[qIndex]===i?'picked':''} onClick={()=>setAnswers(v=>({...v,[qIndex]:i}))}>{a}</button>)}</div>}
     <div className="quiz-controls"><button className="ghost-btn" disabled={qIndex===0} onClick={()=>setQIndex(i=>i-1)}>قبلی</button><button className="primary-btn" disabled={answers[qIndex]===undefined||String(answers[qIndex]).trim()===''} onClick={()=>qIndex===quizQuestions.length-1?finishQuiz():setQIndex(i=>i+1)}>{qIndex===quizQuestions.length-1?'دیدن نتیجه':'سؤال بعدی'} <ChevronLeft size={17}/></button></div>
    </>}</>:<div className="quiz-result"><span className="result-trophy"><Trophy size={38}/></span><h2>{quizIsSample?'نتیجهٔ تمرین نمونه':'نتیجهٔ آزمون تو'}</h2><strong>{Math.round(20*quizEarnedPoints/Math.max(1,quizTotalPoints)).toLocaleString('fa-IR')} از ۲۰</strong><p>{quizCorrectCount.toLocaleString('fa-IR')} پاسخ کاملاً درست از {quizQuestions.length.toLocaleString('fa-IR')} پرسش</p>{quizQuestions.map((q,i)=>{const ok=q.type==='written'?Boolean(quizReviews[i]&&Number(quizReviews[i].earned_points)>=Number(quizReviews[i].total_points||q.points||1)):answers[i]===q.correct;return <div className="answer-review" key={q.id}><b>{i+1}. {q.q}</b><small className={ok?'correct':'wrong'}>{ok?'پاسخ درست':'پاسخ صحیح: '+(q.type==='written'?q.answer:q.a[q.correct])}</small><p>{q.type==='written'?(quizReviews[i]?.correct_answer||q.answer):q.why}</p></div>})}<button className="primary-btn" onClick={resetQuiz}><RotateCcw size={17}/> تنظیم آزمون جدید</button></div>}
   </div></section>}
    {page==='بازی‌ها'&&<section className="content-section page-section"><SectionTitle eyebrow="بازی کن و یاد بگیر" title="شهر بازی ریاضی" desc="پایه و سپس فصل را انتخاب کن تا بازی دقیقاً از همان مبحث ساخته شود."/>
     {!gameGrade?<div className="game-grade-grid">{grades.map(g=><button key={g.n} className="game-grade-card" onClick={()=>chooseGameGrade(String(g.n))}><span>{g.n.toLocaleString('fa-IR')}</span><b>پایه {g.title}</b><small>{getCurriculum(g.n,track).length.toLocaleString('fa-IR')} فصل درسی</small></button>)}</div>
     :gameChapter===null?<><div className="game-level-head"><button className="ghost-btn" onClick={()=>setGameGrade('')}>تغییر پایه</button><b>انتخاب فصل پایه {grades.find(g=>g.n===Number(gameGrade))?.title}</b></div><div className="game-list-grid">{getCurriculum(Number(gameGrade),track).map((name,index)=><button key={name} className="game-choice-card" onClick={()=>chooseGameChapter(index)}><span className="game-choice-icon">🧠</span><span><b>{name}</b><small>بازی و تمرین ویژهٔ همین فصل</small></span><em>فصل {(index+1).toLocaleString('fa-IR')}</em></button>)}</div></>:!activeGame?<><div className="game-level-head"><button className="ghost-btn" onClick={()=>setGameGrade('')}>تغییر پایه</button><b>بازی‌های پایه {grades.find(g=>g.n===Number(gameGrade))?.title}</b><span>بازی اختصاصی فصل</span></div><div className="game-list-grid">{availableGames.map((game,index)=><button key={game.id} className="game-choice-card" onClick={()=>launchGame(game)}><span className="game-choice-icon">{game.icon}</span><span><b>{game.title}</b><small>{game.description}</small></span><em>بازی {(index+1).toLocaleString('fa-IR')}</em></button>)}</div><button className="primary-btn random-game-btn" onClick={()=>launchGame(availableGames[Math.floor(Math.random()*availableGames.length)])}><Sparkles size={17}/> انتخاب یک بازی تصادفی</button></>
     :<div className="game-play-card"><div className="game-play-top"><button className="ghost-btn" onClick={()=>setActiveGame(null)}>بازگشت به بازی‌ها</button><span>پایه {grades.find(g=>g.n===Number(gameGrade))?.title}</span></div><div className="game-play-title"><span>{activeGame.icon}</span><div><h3>{activeGame.title}</h3><p>{activeGame.description}</p></div></div>
      {!gameFinished?<>{activeGame.kind==='match'?<><div className="match-instructions">ابتدا یک سؤال از ستون راست و سپس جواب درست آن را از ستون چپ انتخاب کن.</div><div className="match-board"><div className="match-column"><b>سؤال‌ها</b>{activeGame.questions.map((q,i)=><button key={i} className={matchPick===i?'selected':gameResponses[i]!==undefined?'matched':''} onClick={()=>chooseMatchQuestion(i)}>{q.q}</button>)}</div><div className="match-column"><b>جواب‌ها</b>{activeGame.matchAnswers.map((answer,i)=><button key={i} className={Object.values(gameResponses).includes(answer)?'matched':''} disabled={Object.values(gameResponses).includes(answer)} onClick={()=>chooseMatchAnswer(answer)}>{answer}</button>)}</div></div><button className="primary-btn" disabled={Object.keys(gameResponses).length!==activeGame.questions.length} onClick={()=>setGameFinished(true)}>بررسی اتصال‌ها</button></>
      :<><div className="game-question-progress">پرسش {(gameStep+1).toLocaleString('fa-IR')} از {activeGame.questions.length.toLocaleString('fa-IR')}</div><h3 className="game-question">{activeGame.questions[gameStep].q}</h3><div className="game-answer-options">{activeGame.questions[gameStep].options.map(option=><button key={option} onClick={()=>answerGame(option)}>{option}</button>)}</div></>}
      </>:<div className="game-results"><span className="game-result-icon">🏆</span><h3>آفرین! بازی تمام شد</h3><strong>{gameCorrectCount.toLocaleString('fa-IR')} از {activeGame.questions.length.toLocaleString('fa-IR')} پاسخ درست</strong><p>پاسخ‌های صحیح و توضیح آن‌ها:</p>{activeGame.questions.map((q,i)=><div className="game-answer-review" key={i}><b>{(i+1).toLocaleString('fa-IR')}. {q.q}</b><span className={String(gameResponses[i]??'')===String(q.answer)?'correct':'wrong'}>پاسخ تو: {gameResponses[i]??'بدون پاسخ'} · پاسخ درست: {q.answer}</span><small>{q.explanation}</small></div>)}<div className="game-result-actions"><button className="primary-btn" onClick={()=>launchGame(availableGames[Math.floor(Math.random()*availableGames.length)])}>بازی تصادفی بعدی</button><button className="ghost-btn" onClick={()=>setActiveGame(null)}>فهرست بازی‌ها</button></div></div>}
     </div>}
    </section>}
   {page==='معلم هوشمند'&&<section className="content-section page-section"><SectionTitle eyebrow="همراه آموزشی تو" title="از معلمت بپرس" desc="سؤالت را بنویس یا از دفتر و برگهٔ امتحانت عکس بگیر."/><div className="chat-card"><div className="chat-head"><span><BrainCircuit/> هوش مصنوعی اختصاصی باران</span><small className={'ai-connection '+aiConnection}>{aiConnection==='checking'?'در حال بررسی اتصال…':aiConnection==='connected'?'اتصال سرور برقرار است':aiConnection==='unknown'?'اتصال تأیید نشد؛ ارسال سؤال را امتحان کن':'پاسخ‌گویی سرویس با مشکل روبه‌روست'}</small><button type="button" className="ghost-btn ai-recheck-btn" onClick={checkAiConnection} disabled={aiConnection==='checking'}>بررسی دوباره</button></div><div className="chat-messages">{chat.map((m,i)=><div key={i} className={'chat-bubble '+m.role}>{m.imageData&&<img className="chat-image" src={m.imageData} alt="تصویر سؤال ارسال‌شده"/>}{cleanTutorText(m.text)}</div>)}{aiLoading&&<div className="chat-bubble bot">در حال بررسی سؤال و آماده‌سازی پاسخ مرحله‌به‌مرحله…</div>}</div><div className="chat-topic-actions"><button type="button" className="ghost-btn" onClick={endChatTopic} disabled={aiLoading}>پایان سؤال و شروع مبحث جدید</button></div><form className="chat-compose" onSubmit={e=>{e.preventDefault();sendChat()}}><input ref={chatFileRef} className="hidden-file" type="file" accept="image/*" capture="environment" onChange={e=>handleChatImage(e.target.files?.[0])}/><button type="button" className="camera-btn" onClick={()=>chatFileRef.current?.click()} aria-label="گرفتن عکس"><Camera size={19}/></button><input value={chatInput} onChange={e=>setChatInput(e.target.value)} placeholder="سؤالت را اینجا بنویس..."/><button type="submit" aria-label="ارسال" disabled={aiLoading||(!chatInput.trim()&&!chatImage)}><Send size={18}/></button></form>{chatImage&&<div className="image-pending"><img src={chatImage} alt="پیش‌نمایش عکس"/><span>{chatImageName}</span><button type="button" onClick={()=>{setChatImage('');setChatImageName('')}}>حذف عکس</button></div>}<p className="chat-note">من همراه آموزشی اختصاصی باران هستم؛ سؤال‌ها را قدم‌به‌قدم با هم بررسی می‌کنیم. 🌟</p></div></section>}
   
   <section className="progress-strip"><div><Award/><span><b>پیشرفت تو ذخیره می‌شود</b><small>{done.length.toLocaleString('fa-IR')} فعالیت تکمیل‌شده روی این دستگاه</small></span></div><div className="progress-bar"><i style={{width:Math.min(100,done.length*8)+'%'}}/></div></section>
  </main>
<footer><div className="footer-brand"><img className="footer-logo-image" src={`${import.meta.env.BASE_URL}loogoo.png`} alt="باران عبدی | Baran Abdi"/><b>ریاضی آسان</b></div><span className="designer-credit">طراح: <strong>باران عبدی</strong></span><small>ساخته‌شده برای لذت بردن از یادگیری ریاضی ✦</small></footer>
{toast&&<div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
 </div>
}
function SectionTitle({eyebrow,title,desc}){return <div className="section-title"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{desc}</p></div>}
function GradeGrid({grades,onSelect}){return <div className="grade-grid">{grades.map(g=><button className="grade-card" key={g.n} onClick={()=>onSelect(g)}><span className={'grade-number '+g.color}>{g.n.toLocaleString('fa-IR')}</span><span className="grade-copy"><b>پایه {g.title}</b><small>{g.n>=10?'انتخاب رشته و مشاهدهٔ فصل‌ها':getCurriculum(g.n).length.toLocaleString('fa-IR')+' فصل آموزشی'}</small><em>{getGradeDescription(g.n)}</em></span><span className="grade-arrow"><ChevronLeft size={18}/></span></button>)}{!grades.length&&<p className="empty-state">موردی با این جست‌وجو پیدا نشد.</p>}</div>}
export default App
