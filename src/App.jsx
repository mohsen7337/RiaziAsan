import React, { useMemo, useState } from 'react'
import { BookOpen, BrainCircuit, Calculator, Gamepad2, GraduationCap, Search, Sparkles, Trophy, ChevronLeft, Menu, X, Star, Play, ArrowUpLeft, Target, Flame, Clock3, CheckCircle2, LockKeyhole } from 'lucide-react'

const grades = [
  { n: 7, title: 'هفتم', color: 'blue', topics: '۹ فصل آموزشی', detail: 'از راهبرد حل مسئله تا شمارنده‌ها و هندسه' },
  { n: 8, title: 'هشتم', color: 'purple', topics: '۹ فصل آموزشی', detail: 'عددهای صحیح، جبر، هندسه و آمار' },
  { n: 9, title: 'نهم', color: 'teal', topics: '۸ فصل آموزشی', detail: 'مجموعه‌ها، توان، عبارت‌های جبری و هندسه' },
  { n: 10, title: 'دهم', color: 'orange', topics: 'انتخاب رشته', detail: 'ریاضی، تجربی و انسانی' },
  { n: 11, title: 'یازدهم', color: 'pink', topics: 'انتخاب رشته', detail: 'آموزش متناسب با رشته تحصیلی' },
  { n: 12, title: 'دوازدهم', color: 'indigo', topics: 'انتخاب رشته', detail: 'جمع‌بندی، امتحان نهایی و کنکور' }
]
const features = [
  { id: 'learn', title: 'آموزش تعاملی', desc: 'درس‌ها را ساده و قدم‌به‌قدم یاد بگیر', icon: BookOpen, color: 'violet', tag: 'یادگیری' },
  { id: 'exam', title: 'آزمون آنلاین', desc: 'دانسته‌هایت را بسنج و نمره بگیر', icon: Target, color: 'cyan', tag: 'سنجش' },
  { id: 'games', title: 'بازی با ریاضی', desc: 'با بازی، ریاضی را شیرین‌تر یاد بگیر', icon: Gamepad2, color: 'yellow', tag: 'سرگرمی' },
  { id: 'ai', title: 'معلم هوشمند', desc: 'سؤالت را بپرس؛ پاسخ مرحله‌ای بگیر', icon: BrainCircuit, color: 'pink', tag: 'هوش مصنوعی' }
]
const sampleLessons = ['راهبرد رسم شکل', 'الگوهای عددی', 'معادله و حل مسئله', 'هندسه و استدلال', 'شمارنده‌ها و اعداد اول']
function App() {
  const [active, setActive] = useState('خانه')
  const [query, setQuery] = useState('')
  const [selectedGrade, setSelectedGrade] = useState(null)
  const [notice, setNotice] = useState('')
  const [mobileMenu, setMobileMenu] = useState(false)
  const filtered = useMemo(() => grades.filter(g => (g.title + ' ' + g.n).includes(query.trim())), [query])
  const toast = (msg) => { setNotice(msg); window.clearTimeout(window.__toastTimer); window.__toastTimer = window.setTimeout(() => setNotice(''), 2600) }
  const openGrade = (g) => { setSelectedGrade(g); setActive('پایه‌ها') }
  const nav = ['خانه', 'پایه‌ها', 'آزمون', 'بازی‌ها']
  return <div className="app-shell">
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/>
    <header className="topbar">
      <a className="brand" href="#home" onClick={() => setActive('خانه')}><span className="brand-mark"><Calculator size={25}/><i>✦</i></span><span><b>ریاضی<span>آسان</span></b><small>دنیای شیرین یادگیری ریاضی</small></span></a>
      <nav className="desktop-nav">{nav.map(item => <button key={item} className={active===item?'nav-link active':'nav-link'} onClick={() => {setActive(item);setSelectedGrade(null)}}>{item}</button>)}</nav>
      <div className="header-actions"><button className="profile-btn" onClick={() => toast('بخش پروفایل و پیشرفت به‌زودی فعال می‌شود')}><span className="avatar">ب</span><span>ورود دانش‌آموز</span></button><button className="menu-btn" onClick={() => setMobileMenu(!mobileMenu)} aria-label="منو">{mobileMenu?<X/>:<Menu/>}</button></div>
    </header>
    {mobileMenu && <div className="mobile-menu">{nav.map(item=><button key={item} onClick={()=>{setActive(item);setMobileMenu(false);setSelectedGrade(null)}}>{item}</button>)}</div>}
    <main id="home">
      {!selectedGrade && active==='خانه' && <>
        <section className="hero">
          <div className="hero-copy"><div className="eyebrow"><Sparkles size={15}/> یادگیری هوشمند، تجربه‌ای شیرین</div><h1>ریاضی را <span>آسان</span><br/>یاد بگیر!</h1><p>هر روز یک قدم به نابغه شدن نزدیک‌تر شو. با آموزش‌های ساده، تمرین‌های جذاب و یک معلم همیشه همراه.</p><div className="hero-actions"><button className="primary-btn" onClick={()=>{setActive('پایه‌ها');document.getElementById('grades')?.scrollIntoView({behavior:'smooth'})}}>شروع یادگیری <ChevronLeft size={18}/></button><button className="ghost-btn" onClick={()=>toast('پیش‌نمایش معرفی به‌زودی آماده می‌شود')}><Play size={16}/> آشنایی با برنامه</button></div><div className="hero-proof"><div className="proof-avatars"><i>م</i><i>س</i><i>ع</i><i>+</i></div><span><b>همراه قدم‌به‌قدم تو</b><small>از پایه هفتم تا دوازدهم</small></span></div></div>
          <div className="hero-art"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="math-card card-main"><span className="math-spark">✦</span><div className="math-symbol">∑</div><strong>ریاضی، ساده‌تر از همیشه!</strong><small>یاد بگیر • تمرین کن • پیشرفت کن</small><div className="mini-equation"><span>۲x + ۴</span><b>=</b><em>۱۰</em></div></div><div className="float-chip chip-top"><span>π</span><b>دنیای اعداد</b></div><div className="float-chip chip-bottom"><span>√</span><b>فکر کن و حل کن</b></div><div className="tiny-star star-one">✦</div><div className="tiny-star star-two">✧</div></div>
        </section>
        <section className="quick-stats"><div><span className="stat-icon violet"><BookOpen/></span><b>۶ پایه تحصیلی</b><small>از هفتم تا دوازدهم</small></div><div><span className="stat-icon cyan"><BrainCircuit/></span><b>یادگیری هوشمند</b><small>همراه همیشگی تو</small></div><div><span className="stat-icon yellow"><Trophy/></span><b>تمرین و رقابت</b><small>پیشرفت با انگیزه</small></div></section>
      </>}
      {selectedGrade ? <section className="grade-detail"><button className="back-link" onClick={()=>setSelectedGrade(null)}>→ بازگشت به پایه‌ها</button><div className="section-heading"><div><span className="eyebrow">مسیر یادگیری تو</span><h2>ریاضی پایه {selectedGrade.title}</h2><p>{selectedGrade.detail}</p></div><div className={'grade-badge '+selectedGrade.color}>{selectedGrade.n}</div></div>{selectedGrade.n>=10&&<div className="track-picker"><b>رشته تحصیلی‌ات را انتخاب کن</b><div>{['ریاضی و فیزیک','علوم تجربی','علوم انسانی'].map(t=><button key={t} onClick={()=>toast('مسیر '+t+' انتخاب شد')}>{t}</button>)}</div></div>}<div className="lesson-list">{sampleLessons.map((l,i)=><button className="lesson-row" key={l} onClick={()=>toast('درس «'+l+'» در نسخه آموزشی تکمیل می‌شود')}><span className="lesson-num">{i+1}</span><span><b>{l}</b><small>آموزش + مثال حل‌شده + تمرین</small></span><ChevronLeft/></button>)}</div><p className="sample-note"><LockKeyhole size={15}/> این صفحه پیش‌نمایش گرافیکی است؛ محتوای کامل درس‌ها در مرحله بعد اضافه می‌شود.</p></section> : active==='پایه‌ها' ? <section className="content-section" id="grades"><SectionTitle eyebrow="مسیر مخصوص تو" title="پایه تحصیلی‌ات را انتخاب کن" desc="برای شروع، پایه‌ات را انتخاب کن و وارد دنیای یادگیری شو."/><GradeGrid grades={filtered} onSelect={openGrade}/></section> : active==='آزمون' || active==='بازی‌ها' ? <section className="content-section"><SectionTitle eyebrow={active==='آزمون'?'خودت را بسنج':'یادگیری همراه با هیجان'} title={active==='آزمون'?'آماده‌ای دانسته‌هایت را محک بزنی؟':'بازی کن و ریاضی یاد بگیر'} desc={active==='آزمون'?'آزمون‌های درس‌به‌درس و جامع در مسیر آموزشی قرار دارند.':'برای هر پایه یک بازی آموزشی اختصاصی در نظر گرفته شده است.'}/><div className="coming-panel"><span className="coming-icon">{active==='آزمون'?<Target size={36}/>:<Gamepad2 size={36}/>}</span><h3>{active==='آزمون'?'آزمون‌های هوشمند':'بازی‌های ریاضی'}</h3><p>این بخش در پیش‌نمایش اولیه است و پس از تأیید ظاهر، تکمیل می‌شود.</p><button className="primary-btn" onClick={()=>setActive('پایه‌ها')}>انتخاب پایه <ChevronLeft size={17}/></button></div></section> : null}
      {!selectedGrade && active==='خانه' && <><section className="content-section" id="grades"><SectionTitle eyebrow="از کجا شروع کنیم؟" title="پایه تحصیلی‌ات را انتخاب کن" desc="مسیر یادگیری متناسب با کتاب‌های درسی ایران، از هفتم تا دوازدهم."/><div className="search-box"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="جست‌وجوی پایه تحصیلی..."/>{query&&<button onClick={()=>setQuery('')}>پاک کردن</button>}</div><GradeGrid grades={filtered} onSelect={openGrade}/></section>
      <section className="content-section feature-section"><SectionTitle eyebrow="امکانات همراه تو" title="یادگیری فقط حفظ کردن نیست!" desc="با ابزارهای متنوع، مفاهیم را عمیق‌تر یاد بگیر."/><div className="feature-grid">{features.map(f=><button className="feature-card" key={f.id} onClick={()=>{if(f.id==='exam')setActive('آزمون');else if(f.id==='games')setActive('بازی‌ها');else toast('این قابلیت پس از تأیید نسخه گرافیکی تکمیل می‌شود')}}><span className={'feature-icon '+f.color}><f.icon size={25}/></span><span className="feature-tag">{f.tag}</span><b>{f.title}</b><small>{f.desc}</small><span className="feature-arrow"><ArrowUpLeft size={17}/></span></button>)}</div></section>
      <section className="daily-tip"><div className="tip-icon"><Star size={25} fill="currentColor"/></div><div><span>جرعه‌ای از انگیزه</span><b>اشتباه کردن بخشی از مسیر یادگیری است؛ هر بار که تلاش می‌کنی، یک قدم جلوتر هستی.</b></div><span className="tip-decoration">π</span></section></>}
    </main>
    <footer><div className="footer-brand"><span className="brand-mark"><Calculator size={21}/></span><b>ریاضی آسان</b></div><span>طراح و ایده‌پرداز: <strong>باران عبدی</strong></span><small>ساخته‌شده برای لذت بردن از یادگیری ریاضی ✦</small></footer>
    <div className="mobile-bottom">{[['خانه','⌂'],['پایه‌ها','▦'],['آزمون','✓'],['بازی‌ها','♧']].map(([n,ic])=><button key={n} className={active===n?'selected':''} onClick={()=>{setActive(n);setSelectedGrade(null)}}><b>{ic}</b><small>{n}</small></button>)}</div>
    {notice&&<div className="toast"><CheckCircle2 size={17}/>{notice}</div>}
  </div>
}
function SectionTitle({eyebrow,title,desc}){return <div className="section-title"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{desc}</p></div>}
function GradeGrid({grades,onSelect}){return <div className="grade-grid">{grades.map(g=><button className="grade-card" key={g.n} onClick={()=>onSelect(g)}><span className={'grade-number '+g.color}>{g.n.toLocaleString('fa-IR')}</span><span className="grade-copy"><b>پایه {g.title}</b><small>{g.topics}</small><em>{g.detail}</em></span><span className="grade-arrow"><ChevronLeft size={18}/></span></button>)}{!grades.length&&<p className="empty-state">پایه‌ای با این نام پیدا نشد.</p>}</div>}
export default App