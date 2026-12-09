import React, { useEffect, useMemo, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { LEVELS, LESSONS, SHOP_ITEMS } from './data/english.js';

const DEFAULT_PROFILE = {
  name: 'Gamal',
  xp: 1240,
  coins: 850,
  gems: 34,
  streak: 7,
  completed: [],
  achievements: ['First Steps'],
  inventory: ['cap'],
  equipped: { item: 'cap', character: 'Explorer' },
  language: 'ar',
  theme: 'dark'
};

function readProfile() {
  try { return { ...DEFAULT_PROFILE, ...JSON.parse(localStorage.getItem('english-quest-profile') || '{}') }; }
  catch { return DEFAULT_PROFILE; }
}

const icons = {
  dashboard: '⌂', map: '▦', games: '✦', avatar: '♙', shop: '◇', stats: '◫', profile: '◎', settings: '⚙', about: 'i'
};

export default function App() {
  const [profile, setProfile] = useState(readProfile);
  const [page, setPage] = useState('dashboard');
  const [splash, setSplash] = useState(!localStorage.getItem('english-quest-seen'));
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [toast, setToast] = useState('');
  const [gameMode, setGameMode] = useState(null);

  useEffect(() => {
    localStorage.setItem('english-quest-profile', JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'ar';
    document.documentElement.dataset.theme = profile.theme;
  }, [profile.theme]);

  useEffect(() => {
    registerSW({ immediate: false });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const navigate = (next) => {
    setPage(next);
    if (next !== 'lesson') setSelectedLesson(null);
    setGameMode(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const completeLesson = (lesson) => {
    if (!profile.completed.includes(lesson.id)) {
      setProfile((p) => ({
        ...p,
        xp: p.xp + 120,
        coins: p.coins + 35,
        gems: p.gems + (p.completed.length === 0 ? 5 : 1),
        completed: [...p.completed, lesson.id],
        achievements: p.achievements.includes('First Lesson') ? p.achievements : [...p.achievements, 'First Lesson']
      }));
      setToast('Lesson completed! +120 XP • +35 coins');
    } else {
      setToast('You already completed this lesson');
    }
  };

  const buyItem = (item) => {
    if (profile.inventory.includes(item.id)) {
      setProfile((p) => ({ ...p, equipped: { ...p.equipped, item: item.id } }));
      setToast(`${item.name} equipped`);
      return;
    }
    if (item.unlock === 'gems' ? profile.gems < item.price : profile.coins < item.price) {
      setToast(item.unlock === 'gems' ? 'Not enough gems' : 'Not enough coins');
      return;
    }
    setProfile((p) => ({
      ...p,
      gems: item.unlock === 'gems' ? p.gems - item.price : p.gems,
      coins: item.unlock === 'coins' ? p.coins - item.price : p.coins,
      inventory: [...p.inventory, item.id],
      equipped: { ...p.equipped, item: item.id }
    }));
    setToast(`${item.name} unlocked and equipped`);
  };

  if (splash) {
    return (
      <Splash onDone={() => {
        localStorage.setItem('english-quest-seen', 'true');
        setSplash(false);
      }} />
    );
  }

  return (
    <div className="quest-app">
      <div className="bg-orb orb-a" /><div className="bg-orb orb-b" />
      <aside className="sidebar">
        <button className="brand" onClick={() => navigate('dashboard')} aria-label="English Quest home">
          <span className="brand-icon">EQ</span><span><b>ENGLISH QUEST</b><small>GAMAL EDITION</small></span>
        </button>
        <nav>
          {[['dashboard','Dashboard'],['map','Learning Map'],['games','Games'],['avatar','Avatar'],['shop','Shop'],['stats','Statistics']].map(([id,label]) =>
            <button key={id} className={page === id ? 'active' : ''} onClick={() => navigate(id)}>
              <span>{icons[id]}</span><b>{label}</b>
            </button>
          )}
        </nav>
        <div className="sidebar-bottom">
          <button onClick={() => navigate('profile')}><span>{icons.profile}</span><b>Profile</b></button>
          <button onClick={() => navigate('settings')}><span>{icons.settings}</span><b>Settings</b></button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div><small>Welcome back</small><h1>{profile.name} <span>👋</span></h1></div>
          <div className="wallet">
            <button><span>⚡</span><b>{profile.xp}</b><small>XP</small></button>
            <button><span>🪙</span><b>{profile.coins}</b></button>
            <button><span>💎</span><b>{profile.gems}</b></button>
          </div>
        </header>

        {page === 'dashboard' && <Dashboard profile={profile} navigate={navigate} setSelectedLesson={setSelectedLesson} />}
        {page === 'map' && <LevelMap profile={profile} setSelectedLesson={(lesson) => { setSelectedLesson(lesson); setPage('lesson'); }} />}
        {page === 'lesson' && selectedLesson && <Lesson lesson={selectedLesson} profile={profile} completeLesson={completeLesson} back={() => navigate('map')} />}
        {page === 'games' && <Games gameMode={gameMode} setGameMode={setGameMode} profile={profile} setProfile={setProfile} />}
        {page === 'avatar' && <Avatar profile={profile} setProfile={setProfile} navigate={navigate} />}
        {page === 'shop' && <Shop profile={profile} buyItem={buyItem} />}
        {page === 'stats' && <Stats profile={profile} />}
        {page === 'profile' && <Profile profile={profile} setProfile={setProfile} navigate={navigate} />}
        {page === 'settings' && <Settings profile={profile} setProfile={setProfile} />}
        {page === 'about' && <About />}
      </main>

      <nav className="mobile-nav">
        {[['dashboard','Dashboard','⌂'],['map','Learn','▦'],['games','Games','✦'],['avatar','Avatar','♙'],['shop','Shop','◇']].map(([id,label,icon]) =>
          <button key={id} className={page === id ? 'active' : ''} onClick={() => navigate(id)}><span>{icon}</span><small>{label}</small></button>
        )}
      </nav>
      {toast && <div className="toast"><span>✓</span>{toast}</div>}
    </div>
  );
}

function Splash({ onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2200); return () => clearTimeout(t); }, [onDone]);
  return <div className="splash"><div className="splash-rings"><span>EQ</span></div><h1>ENGLISH QUEST</h1><p>GAMAL EDITION</p><div className="loading-bar"><i /></div></div>;
}

function Dashboard({ profile, navigate, setSelectedLesson }) {
  const nextLesson = LESSONS.find((lesson) => !profile.completed.includes(lesson.id)) || LESSONS[0];
  const progress = Math.min(100, Math.round(profile.completed.length / LESSONS.length * 100));
  return (
    <div className="page page-enter">
      <section className="hero">
        <div className="hero-copy"><div className="eyebrow">DAILY QUEST</div><h2>Ready for your next adventure?</h2><p>Continue your journey and become fluent one challenge at a time.</p>
          <button className="primary" onClick={() => { setSelectedLesson(nextLesson); navigate('lesson'); }}>Continue learning <span>→</span></button>
        </div>
        <div className="hero-quest">
          <div className="quest-ring"><span>{progress}%</span></div>
          <div><small>Course progress</small><b>Level {LEVELS[Math.min(profile.completed.length, 6)].id}</b></div>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="panel streak-panel"><div className="panel-title"><div><small>YOUR JOURNEY</small><h3>7-day streak</h3></div><b>🔥 {profile.streak}</b></div>
          <div className="week">{['S','M','T','W','T','F','S'].map((day,i)=><div key={i} className={i < profile.streak ? 'done' : ''}><span>{i < profile.streak ? '✓' : day}</span><small>{day}</small></div>)}</div>
        </section>
        <section className="panel missions"><div className="panel-title"><div><small>TODAY</small><h3>Daily missions</h3></div><button onClick={() => navigate('games')}>View all</button></div>
          <Mission icon="◉" title="Complete 1 lesson" value={profile.completed.length ? '1/1' : '0/1'} amount={Math.min(100, profile.completed.length ? 100 : 0)} reward="+40" />
          <Mission icon="✦" title="Play a vocabulary game" value="0/1" amount={0} reward="+25" />
        </section>
      </div>

      <section className="recommend">
        <div className="section-title"><div><small>RECOMMENDED</small><h3>Continue learning</h3></div><button onClick={() => navigate('map')}>See all</button></div>
        <button className="lesson-card" onClick={() => { setSelectedLesson(nextLesson); navigate('lesson'); }}>
          <span className="lesson-icon">{nextLesson.level}</span><div><small>LEVEL {nextLesson.level} • LESSON</small><b>{nextLesson.title}</b><p>{nextLesson.ar}</p></div><span className="play">▶</span>
        </button>
      </section>
    </div>
  );
}

function Mission({ icon, title, value, amount, reward }) {
  return <div className="mission"><span>{icon}</span><div><b>{title}</b><div className="progress"><i style={{ width: `${amount}%` }} /></div></div><strong>{value}</strong><em>{reward}</em></div>;
}

function LevelMap({ profile, setSelectedLesson }) {
  const [selectedLevel, setSelectedLevel] = useState(1);
  const levelLessons = LESSONS.filter((lesson) => lesson.level === selectedLevel);
  return (
    <div className="page page-enter">
      <PageHeading eyebrow="YOUR JOURNEY" title="Learning map" />
      <div className="level-tabs">{LEVELS.map((level) => <button key={level.id} className={selectedLevel === level.id ? 'active' : ''} onClick={() => setSelectedLevel(level.id)}><span style={{ '--level': level.color }}>{level.icon}</span><b>{level.ar}</b><small>{level.title}</small></button>)}</div>
      {levelLessons.length ? <div className="lesson-path">{levelLessons.map((lesson, i) => (
        <button key={lesson.id} className={`path-card ${profile.completed.includes(lesson.id) ? 'complete' : ''}`} onClick={() => setSelectedLesson(lesson)}>
          <span className="path-number">{profile.completed.includes(lesson.id) ? '✓' : i + 1}</span><div><small>LESSON {i + 1}</small><b>{lesson.title}</b><p>{lesson.ar}</p></div><em>{profile.completed.includes(lesson.id) ? 'Completed' : '120 XP'}</em>
        </button>
      ))}</div> : <div className="empty-state"><span>🔒</span><h3>More lessons coming</h3><p>Complete the previous level to unlock this content.</p></div>}
    </div>
  );
}

function Lesson({ lesson, completeLesson, back }) {
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState(null);
  const options = useMemo(() => [lesson.words[0][1], lesson.words[1][1], lesson.words[2][1]], [lesson]);
  const check = () => setResult(answer === lesson.words[0][1] ? 'correct' : 'wrong');
  const speak = () => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(lesson.example);
      utterance.lang = 'en-US';
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    }
  };
  return (
    <div className="page page-enter lesson-page">
      <button className="back-button" onClick={back}>← Back to map</button>
      <div className="lesson-layout">
        <section className="panel lesson-main">
          <div className="lesson-header"><div><small>LEVEL {lesson.level}</small><h2>{lesson.title}</h2></div><button className="sound-button" onClick={speak}>🔊</button></div>
          <h4 className="arabic-heading">الشرح</h4><p className="lesson-copy">تعلم الكلمات الأساسية واستخدمها في جمل عملية باللغة الإنجليزية.</p>
          <div className="vocab-grid">{lesson.words.map(([en,ar]) => <button key={en} onClick={() => {
            if ('speechSynthesis' in window) {
              const u = new SpeechSynthesisUtterance(en); u.lang='en-US'; speechSynthesis.speak(u);
            }
          }}><b>{en}</b><small>{ar}</small><span>🔊</span></button>)}</div>
          <div className="example-box"><small>PRACTICAL EXAMPLE</small><b>{lesson.example}</b><p>{lesson.translation}</p></div>
        </section>
        <aside className="panel quiz-card">
          <small>QUICK QUIZ</small><h3>اختر معنى الكلمة</h3><p className="quiz-word">{lesson.words[0][0]}</p>
          <div className="quiz-options">{options.map((option) => <button key={option} className={answer === option ? 'selected' : ''} onClick={() => { setAnswer(option); setResult(null); }}>{option}</button>)}</div>
          {result && <div className={`result ${result}`}>{result === 'correct' ? 'إجابة صحيحة!' : 'حاول مرة أخرى'} </div>}
          <button className="primary full" onClick={result === 'correct' ? () => completeLesson(lesson) : check}>{result === 'correct' ? 'Complete lesson' : 'Check answer'}</button>
        </aside>
      </div>
    </div>
  );
}

function Games({ gameMode, setGameMode, profile, setProfile }) {
  const games = [
    { id: 'matching', name: 'Vocabulary Match', ar: 'مطابقة الكلمات', icon: '▦', color: '#62b7ff' },
    { id: 'translation', name: 'Translation Duel', ar: 'اختيار الترجمة', icon: 'Aa', color: '#9d85ff' },
    { id: 'sentence', name: 'Sentence Builder', ar: 'ترتيب الجمل', icon: '≡', color: '#ffb657' },
    { id: 'memory', name: 'Memory Cards', ar: 'بطاقات الذاكرة', icon: '◈', color: '#ec79c8' },
    { id: 'speed', name: 'Speed Vocabulary', ar: 'سرعة المفردات', icon: '⚡', color: '#6cf2c2' },
    { id: 'quiz', name: 'Daily Knowledge Quiz', ar: 'مسابقة المعرفة', icon: '✓', color: '#ff7d70' }
  ];
  if (gameMode) return <GameScreen mode={gameMode} back={() => setGameMode(null)} profile={profile} setProfile={setProfile} />;
  return (
    <div className="page page-enter">
      <PageHeading eyebrow="PLAY & LEARN" title="Educational games" />
      <div className="game-grid">{games.map((game) => <button key={game.id} className="game-card" onClick={() => setGameMode(game)} style={{ '--game': game.color }}><span>{game.icon}</span><div><small>CHALLENGE</small><b>{game.name}</b><p>{game.ar}</p></div><em>▶</em></button>)}</div>
    </div>
  );
}

function GameScreen({ mode, back, profile, setProfile }) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState(null);
  const lesson = LESSONS[index % LESSONS.length];
  const check = (value) => {
    if (answer !== null) return;
    setAnswer(value);
    if (value === lesson.words[0][1]) setScore((v) => v + 20);
  };
  const next = () => {
    setIndex((v) => v + 1);
    setAnswer(null);
  };
  const finish = () => {
    setProfile((p) => ({ ...p, xp: p.xp + score, coins: p.coins + Math.ceil(score / 10) }));
    back();
  };
  return (
    <div className="page page-enter game-screen">
      <button className="back-button" onClick={back}>← Exit game</button>
      <section className="panel game-arena">
        <div className="game-header"><span style={{ background: mode.color }}>{mode.icon}</span><div><small>{mode.name}</small><h2>Round {index + 1}</h2></div><b>{score} pts</b></div>
        <h3>ما معنى الكلمة؟</h3><p className="big-word">{lesson.words[0][0]}</p>
        <div className="quiz-options three">{lesson.words.map((word) => <button key={word[1]} className={answer === word[1] ? (word[1] === lesson.words[0][1] ? 'correct-answer' : 'wrong-answer') : ''} onClick={() => check(word[1])}>{word[1]}</button>)}</div>
        {answer !== null && <div className="game-actions"><button className="primary" onClick={next}>Next challenge</button>{index >= 2 && <button className="button-outline" onClick={finish}>Collect rewards</button>}</div>}
      </section>
    </div>
  );
}

function Avatar({ profile, setProfile, navigate }) {
  const characters = ['Explorer', 'Scholar', 'Hero'];
  const equipped = profile.equipped || DEFAULT_PROFILE.equipped;
  const item = SHOP_ITEMS.find((entry) => entry.id === equipped.item) || SHOP_ITEMS[3];
  return (
    <div className="page page-enter">
      <PageHeading eyebrow="MAKE IT YOURS" title="Avatar wardrobe" />
      <div className="avatar-layout">
        <section className="avatar-stage">
          <div className="avatar-glow" />
          <div className="avatar-character"><div className="hair" /><div className="head"><span /></div><div className="body"><b>{item.icon}</b></div><div className="legs" /></div>
          <div className="avatar-name"><small>CURRENT CHARACTER</small><b>{equipped.character}</b></div>
        </section>
        <section className="panel wardrobe-panel"><div className="panel-title"><div><small>CUSTOMIZE</small><h3>Characters</h3></div></div>
          <div className="character-grid">{characters.map((character) => <button key={character} className={equipped.character === character ? 'active' : ''} onClick={() => setProfile((p) => ({ ...p, equipped: { ...p.equipped, character } }))}><span>{character === 'Explorer' ? '🧭' : character === 'Scholar' ? '🎓' : '⚡'}</span><b>{character}</b></button>)}</div>
          <div className="wardrobe-actions"><button className="primary" onClick={() => navigate('shop')}>Open shop</button><button className="button-outline" onClick={() => setProfile((p) => ({ ...p, equipped: { item: 'cap', character: 'Explorer' } }))}>Reset</button></div>
        </section>
      </div>
    </div>
  );
}

function Shop({ profile, buyItem }) {
  const [rarity, setRarity] = useState('ALL');
  const rarities = ['ALL','COMMON','RARE','EPIC','LEGENDARY'];
  const items = rarity === 'ALL' ? SHOP_ITEMS : SHOP_ITEMS.filter((item) => item.rarity === rarity);
  return (
    <div className="page page-enter">
      <PageHeading eyebrow="AVATAR SHOP" title="Rare treasures" />
      <div className="rarity-tabs">{rarities.map((value) => <button key={value} className={rarity === value ? 'active' : ''} onClick={() => setRarity(value)}>{value}</button>)}</div>
      <div className="shop-grid">{items.map((item) => {
        const owned = profile.inventory.includes(item.id);
        const equipped = profile.equipped.item === item.id;
        return <article className="shop-card" key={item.id} style={{ '--rarity': item.rarity === 'LEGENDARY' ? '#f4de68' : item.rarity === 'EPIC' ? '#ec79c8' : item.rarity === 'RARE' ? '#62b7ff' : '#9ca6b7' }}>
          <span className={`rarity ${item.rarity.toLowerCase()}`}>{item.rarity}</span><div className="shop-item">{item.icon}</div><small>AVATAR ITEM</small><h3>{item.name}</h3><p>{item.ar}</p>
          <button className={equipped ? 'owned equipped' : 'owned'} onClick={() => buyItem(item)}>{equipped ? 'Equipped' : owned ? 'Equip' : <><span>{item.unlock === 'gems' ? '💎' : '🪙'}</span>{item.price}</>}</button>
        </article>;
      })}</div>
    </div>
  );
}

function Stats({ profile }) {
  const progress = [
    ['Vocabulary', profile.completed.length * 6 + 18],
    ['Grammar', 48],
    ['Listening', 34],
    ['Speaking', 29],
    ['Reading', 62]
  ];
  return (
    <div className="page page-enter">
      <PageHeading eyebrow="YOUR PERFORMANCE" title="Learning statistics" />
      <div className="stats-grid">
        <article className="stat-card"><span>⚡</span><small>Total XP</small><b>{profile.xp.toLocaleString()}</b><em>+12% this week</em></article>
        <article className="stat-card"><span>🔥</span><small>Current streak</small><b>{profile.streak} days</b><em>Personal best</em></article>
        <article className="stat-card"><span>✓</span><small>Lessons done</small><b>{profile.completed.length}</b><em>of {LESSONS.length} available</em></article>
      </div>
      <section className="panel skill-panel"><div className="panel-title"><div><small>SKILLS</small><h3>Learning balance</h3></div></div>{progress.map(([name,value]) => <div className="skill" key={name}><div><b>{name}</b><small>{value}%</small></div><div className="progress"><i style={{ width: `${Math.min(value,100)}%` }} /></div></div>)}</section>
    </div>
  );
}

function Profile({ profile, setProfile, navigate }) {
  const [name, setName] = useState(profile.name);
  return (
    <div className="page page-enter">
      <PageHeading eyebrow="MY ACCOUNT" title="Profile" />
      <section className="panel profile-card"><div className="profile-avatar">{profile.name.charAt(0).toUpper()}</div><div className="profile-fields"><label>Display name<input value={name} onChange={(e) => setName(e.target.value)} /></label><button className="primary" onClick={() => setProfile((p) => ({ ...p, name: name.trim() || 'Learner' }))}>Save profile</button></div></section>
      <button className="about-link" onClick={() => navigate('about')}>i <span><b>About English Quest</b><small>Creator & copyright</small></span>→</button>
    </div>
  );
}

function Settings({ profile, setProfile }) {
  return (
    <div className="page page-enter">
      <PageHeading eyebrow="PREFERENCES" title="Settings" />
      <section className="panel settings-panel">
        <Setting label="Dark theme" description="Use the premium dark interface" checked={profile.theme === 'dark'} onChange={(checked) => setProfile((p) => ({ ...p, theme: checked ? 'dark' : 'light' }))} />
        <Setting label="Daily reminders" description="Receive learning notifications" checked={true} onChange={() => {}} />
        <Setting label="Pronunciation practice" description="Enable microphone support where available" checked={true} onChange={() => {}} />
      </section>
    </div>
  );
}

function Setting({ label, description, checked, onChange }) {
  return <div className="setting"><div><b>{label}</b><small>{description}</small></div><button className={`toggle ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)}><i /></button></div>;
}

function About() {
  return (
    <div className="page page-enter">
      <section className="about-hero"><div className="brand-icon large">EQ</div><div className="eyebrow">PROJECT IDENTITY</div><h1>ENGLISH QUEST — GAMAL EDITION</h1><p>An immersive, game-based English learning platform built for learners everywhere.</p><h2>Created & Developed by GAMAL</h2><b>All Rights Reserved © GAMAL</b></section>
    </div>
  );
}

function PageHeading({ eyebrow, title }) {
  return <div className="page-heading"><small>{eyebrow}</small><h1>{title}</h1></div>;
}
