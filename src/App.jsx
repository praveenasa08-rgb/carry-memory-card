import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, Camera, Check, ChevronDown, Download, Heart, ImagePlus, Layers3, Menu, MessageCircleHeart, Palette, PenLine, Plus, Sparkles, Star, WandSparkles, X } from 'lucide-react';
import { toPng } from 'html-to-image';

const starterAnswers = {
  wish: '', happiest: '', achievement: '', takeaway: '',
};
const questions = [
  { key: 'wish', label: 'A wish I had', prompt: 'What was one thing you really wanted to do this year?', hint: 'A place, a skill, a brave step, or a small dream…' },
  { key: 'happiest', label: 'My happiest moment', prompt: 'What was the happiest moment of your year?', hint: 'Tell Carry what happened and why it mattered.' },
  { key: 'achievement', label: 'Something I am proud of', prompt: 'What is one achievement or experience you want to celebrate?', hint: 'It can be big, small, personal, or unexpected.' },
  { key: 'takeaway', label: 'What I am taking forward', prompt: 'What is one lesson or thought you want to carry into the new year?', hint: 'A reminder, a promise, or something you now know.' },
];
const themes = [
  { id: 'lavender', name: 'Lavender dreams', className: 'theme-lavender', emoji: '💜' },
  { id: 'sunset', name: 'Golden hour', className: 'theme-sunset', emoji: '🌅' },
  { id: 'garden', name: 'Little garden', className: 'theme-garden', emoji: '🌷' },
  { id: 'retro', name: 'Retro film', className: 'theme-retro', emoji: '🎞️' },
  { id: 'midnight', name: 'Midnight notes', className: 'theme-midnight', emoji: '🌙' },
  { id: 'candy', name: 'Candy pop', className: 'theme-candy', emoji: '🍬' },
];
const modes = [
  { id: 'year', title: 'My Year in Memories', description: 'A colourful little scrapbook packed with photos, stories and the moments that made your year.', icon: Layers3, tag: 'Lots of memories', theme: 'lavender' },
  { id: 'moment', title: 'My One Moment', description: 'One favourite photo in the spotlight, surrounded by your milestones and little wins.', icon: Camera, tag: 'One big highlight', theme: 'sunset' },
  { id: 'greeting', title: 'A Card for Someone', description: 'Turn a heartfelt paragraph into a greeting card for someone who made your year special.', icon: Heart, tag: 'Made with feeling', theme: 'garden' },
];

async function carryRewrite(text, style) {
  const response = await fetch('/api/carry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, tone: style }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Carry could not respond. Please try again.');
  return data.suggestion || '';
}

function App() {
  const [screen, setScreen] = useState('home');
  const [mode, setMode] = useState('year');
  const [answers, setAnswers] = useState(starterAnswers);
  const [photos, setPhotos] = useState([]);
  const [message, setMessage] = useState('');
  const [recipient, setRecipient] = useState('Someone special');
  const [theme, setTheme] = useState('lavender');
  const [cardTitle, setCardTitle] = useState('A year to remember');
  const [carryInput, setCarryInput] = useState('');
  const [carryOutput, setCarryOutput] = useState('');
  const [carryStyle, setCarryStyle] = useState('warm');
  const [showCarry, setShowCarry] = useState(false);
  const [saved, setSaved] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [appearance, setAppearance] = useState(() => localStorage.getItem('carry-appearance') || 'light');
  const cardRef = useRef(null);
  const fileRef = useRef(null);
  const currentTheme = themes.find(t => t.id === theme) || themes[0];
  const toggleAppearance = () => setAppearance(value => { const next = value === 'light' ? 'dark' : 'light'; localStorage.setItem('carry-appearance', next); return next; });
  const selectedMode = modes.find(m => m.id === mode) || modes[0];

  useEffect(() => {
    const draft = localStorage.getItem('carry-draft-v1');
    if (draft) {
      try {
        const data = JSON.parse(draft);
        setMode(data.mode || 'year'); setAnswers(data.answers || starterAnswers);
        setMessage(data.message || ''); setRecipient(data.recipient || 'Someone special');
        setTheme(data.theme || 'lavender'); setCardTitle(data.cardTitle || 'A year to remember');
      } catch { /* Ignore an older or damaged draft. */ }
    }
  }, []);

  const saveDraft = () => {
    localStorage.setItem('carry-draft-v1', JSON.stringify({ mode, answers, message, recipient, theme, cardTitle }));
    setSaved(true); window.setTimeout(() => setSaved(false), 1800);
  };
  const updateAnswer = (key, value) => setAnswers(prev => ({ ...prev, [key]: value }));
  const addPhotos = files => {
    const incoming = Array.from(files || []).filter(file => file.type.startsWith('image/'));
    const remaining = Math.max(0, (mode === 'moment' ? 1 : 12) - photos.length);
    incoming.slice(0, remaining).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => setPhotos(prev => [...prev, { id: `${file.name}-${Date.now()}-${Math.random()}`, src: reader.result, name: file.name }]);
      reader.readAsDataURL(file);
    });
  };
  const removePhoto = id => setPhotos(prev => prev.filter(photo => photo.id !== id));
  const updatePhoto = (id, patch) => setPhotos(prev => prev.map(photo => photo.id === id ? { ...photo, ...patch } : photo));
  const start = nextMode => { setMode(nextMode); setTheme(modes.find(m => m.id === nextMode)?.theme || 'lavender'); setScreen(nextMode === 'greeting' ? 'greeting' : 'questions'); };
  const downloadCard = async () => {
    if (!cardRef.current) return;
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true, backgroundColor: '#ffffff', filter: node => !node.classList?.contains('photo-adjust-tools') });
      const link = document.createElement('a'); link.download = `carry-${mode}-card.png`; link.href = dataUrl; link.click();
    } catch (error) { alert('The card could not be exported. Please try again or use a smaller image.'); console.error(error); }
  };
  const populatedAnswers = useMemo(() => questions.filter(q => answers[q.key]?.trim()), [answers]);

  return <div className={`app-shell ${appearance === 'dark' ? 'dark-theme' : 'light-theme'}`}><div className="snow-layer" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * -1.7}s`, animationDuration: `${10 + (i % 8)}s`, opacity: 0.35 + (i % 5) * 0.12, fontSize: `${8 + (i % 4) * 3}px` }}>✦</span>)}</div>
    <header className="topbar">
      <button className="brand" onClick={() => setScreen('home')} aria-label="Carry home"><span className="brand-mark"><Sparkles size={20}/></span><span>carry<span className="brand-dot">.</span></span></button>
      <nav className={mobileMenu ? 'nav-links nav-open' : 'nav-links'}>
        <button onClick={() => setScreen('home')}>Home</button>
        <button onClick={() => start('year')}>Year recap</button>
        <button onClick={() => start('greeting')}>Greeting cards</button>
      </nav>
      <div className="top-actions"><button className="theme-toggle" onClick={toggleAppearance} aria-label={`Switch to ${appearance === 'light' ? 'dark' : 'light'} theme`}>{appearance === 'light' ? <span>☾</span> : <span>☀</span>} <span>{appearance === 'light' ? 'Dark' : 'Light'}</span></button><button className="text-button" onClick={saveDraft}>Save draft</button><button className="primary-button small" onClick={() => setScreen('choose')}>Create a card <ArrowRight size={16}/></button><button className="menu-button" onClick={() => setMobileMenu(v => !v)} aria-label="Toggle menu">{mobileMenu ? <X/> : <Menu/>}</button></div>
    </header>

    {screen === 'home' && <main>
      <section className="hero section-wrap">
        <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-star">✳</span> A LITTLE SPACE FOR BIG FEELINGS</div><h1>Some moments<br/>deserve to <em>stay.</em></h1><p className="hero-description">Turn your favourite memories, little victories and heartfelt words into a card worth keeping.</p><div className="hero-buttons"><button className="primary-button" onClick={() => setScreen('choose')}>Make your memory card <ArrowRight size={18}/></button><button className="quiet-button" onClick={() => start('greeting')}><Heart size={17}/> Create a greeting card</button></div><div className="hero-note"><span className="avatar-stack"><i>✿</i><i>♡</i><i>✦</i></span><span>A little keepsake, made by you.</span></div></div>
        <div className="hero-art" aria-label="Decorative memory collage"><div className="art-glow"></div><div className="floating-note note-top">the good old days ✨</div><div className="polaroid polaroid-one"><div className="photo-placeholder photo-peach"><span>☀</span><small>golden days</small></div><p>the days we’ll replay</p></div><div className="polaroid polaroid-two"><div className="photo-placeholder photo-lilac"><span>✿</span><small>little joys</small></div><p>kept close, always</p></div><div className="mini-ticket">MEMORY<br/><b>NO. 027</b></div><div className="doodle doodle-star">✳</div><div className="doodle doodle-heart">♡</div><div className="floating-note note-bottom">made with a little love</div></div>
      </section>
      <section className="intro-strip"><span>YOUR YEAR, YOUR PEOPLE, YOUR WORDS</span><span className="strip-line"></span><span>ONE BEAUTIFUL LITTLE CARD</span></section>
      <section className="section-wrap choice-section"><div className="section-heading"><div><div className="eyebrow">PICK YOUR KIND OF KEEPSAKE</div><h2>What are we making <em>today?</em></h2></div><p>Every story is different. Choose the card that feels like yours.</p></div><div className="mode-grid">{modes.map((item, index) => <ModeCard key={item.id} item={item} index={index} onClick={() => start(item.id)}/>)}</div></section>
      <section className="carry-banner section-wrap"><div className="carry-orb"><Sparkles size={28}/></div><div><div className="eyebrow">MEET YOUR WRITING SIDEKICK</div><h2>Words feeling a little <em>stuck?</em></h2><p>Carry can help you find the words — while keeping your story yours.</p></div><button className="light-button" onClick={() => { setShowCarry(true); setCarryInput(''); }}>Meet Carry <ArrowRight size={17}/></button></section>
    </main>}

    {screen === 'choose' && <main className="builder-page section-wrap"><StepHeader step="01" title="Choose your card story" subtitle="Start with the kind of memory you want to keep." onBack={() => setScreen('home')}/><div className="mode-grid choose-grid">{modes.map((item, index) => <ModeCard key={item.id} item={item} index={index} onClick={() => start(item.id)}/>)}</div></main>}

    {screen === 'questions' && <main className="builder-page section-wrap"><StepHeader step="02" title="Gather your little moments" subtitle="Answer the questions that speak to you. Skipping is absolutely okay." onBack={() => setScreen('choose')}/><div className="question-layout"><div className="question-list">{questions.map((q, i) => <label className="question-card" key={q.key}><span className="question-number">0{i + 1}</span><span className="question-label">{q.label}</span><strong>{q.prompt}</strong><textarea value={answers[q.key]} onChange={e => updateAnswer(q.key, e.target.value)} placeholder={q.hint} rows="2"/></label>)}</div><aside className="question-assistant"><div className="side-panel"><div className="side-panel-icon"><Sparkles/></div><h3>Your year, in your words.</h3><p>There’s no perfect answer. A few honest words can bring a memory right back.</p><div className="progress-line"><span style={{ width: `${populatedAnswers.length / questions.length * 100}%` }}></span></div><small>{populatedAnswers.length} of {questions.length} prompts answered</small><button className="primary-button full" onClick={() => setScreen('photos')}>Continue to photos <ArrowRight size={17}/></button></div><InlineCarry value={carryInput} onChange={setCarryInput} onUse={text => { const target = questions.find(q => !answers[q.key]?.trim()) || questions[3]; updateAnswer(target.key, text); }}/></aside></div></main>}

    {screen === 'photos' && <main className="builder-page section-wrap"><StepHeader step="03" title="Add the faces and places" subtitle={mode === 'moment' ? 'Choose the one photo that says it all.' : 'Add the photos that bring your story to life.'} onBack={() => setScreen('questions')}/><div className="upload-layout"><div className="upload-main"><input ref={fileRef} type="file" accept="image/*" multiple onChange={e => addPhotos(e.target.files)} hidden/><button className="upload-drop" onClick={() => fileRef.current?.click()}><span className="upload-icon"><ImagePlus size={28}/></span><strong>Drop your memories here</strong><span>or click to browse your photos</span><small>JPG, PNG or WEBP · {mode === 'moment' ? '1 photo' : 'Up to 12 photos'}</small></button><div className="upload-photo-count">{photos.length} photo{photos.length === 1 ? "" : "s"} added</div><button className="secondary-button" onClick={() => fileRef.current?.click()}><Plus size={16}/> Add more photos</button></div><aside className="side-panel"><div className="side-panel-icon"><Camera/></div><h3>Little snapshots, big feelings.</h3><p>Pick photos that remind you of the people, places and unexpected moments you want to remember.</p><label className="field-label">A title for your card<input value={cardTitle} onChange={e => setCardTitle(e.target.value)} maxLength="42"/></label><button className="primary-button full" onClick={() => setScreen('customise')}>Make it yours <ArrowRight size={17}/></button></aside></div>{photos.length > 0 && <section className="added-photo-preview"><div className="added-photo-preview-heading"><div><span className="eyebrow">YOUR MEMORIES SO FAR</span><h2>Look at them <em>coming together.</em></h2><p>This preview updates whenever you add or remove a photo.</p></div><span className="preview-photo-badge">{photos.length} photo{photos.length === 1 ? '' : 's'} added</span></div><div className="added-photo-card-wrap"><MemoryCard mode={mode} theme={currentTheme.className} photos={photos} answers={answers} message={message} recipient={recipient} title={cardTitle} interactive={false} photosUpdater={updatePhoto}/></div></section>}</main>}

    {screen === 'greeting' && <main className="builder-page section-wrap"><StepHeader step="02" title="Put your feelings into words" subtitle="A little note for someone who made this year matter." onBack={() => setScreen('choose')}/><div className="greeting-layout"><div className="greeting-form"><label className="field-label">Who is this card for?<input value={recipient} onChange={e => setRecipient(e.target.value)} placeholder="A friend, sibling, parent…"/></label><label className="field-label">Your heartfelt message<textarea className="big-message" value={message} onChange={e => setMessage(e.target.value)} placeholder="I just wanted to tell you how much this year meant because…" rows="9"/></label><div className="carry-inline"><Sparkles size={18}/><div><strong>Need a little help writing?</strong><span>Carry can help shape your thoughts into a message.</span></div><button className="secondary-button" onClick={() => { setCarryInput(message); setShowCarry(true); }}>Ask Carry</button></div><button className="primary-button" onClick={() => setScreen('customise')}>Choose a card style <ArrowRight size={17}/></button></div><div className="greeting-aside"><div className="quote-mark">“</div><h3>The best gifts are sometimes just the words we needed to hear.</h3><p>Write freely. You can always edit your message later.</p><span className="aside-sparkle">✳　♡　✦</span></div></div></main>}

    {screen === 'customise' && <main className="builder-page section-wrap"><StepHeader step="04" title="Give your memories a look" subtitle="Choose a theme, then preview your card as it comes together." onBack={() => setScreen(mode === 'greeting' ? 'greeting' : 'photos')}/><div className="editor-layout"><div className="editor-controls"><div className="control-block"><div className="control-heading"><Palette size={18}/> <strong>Pick a theme</strong></div><div className="theme-grid">{themes.map(t => <button className={`theme-option ${theme === t.id ? 'selected' : ''}`} key={t.id} onClick={() => setTheme(t.id)}><span className={`theme-swatch ${t.className}`}>{t.emoji}</span><small>{t.name}</small>{theme === t.id && <Check size={14}/>}</button>)}</div></div><div className="control-block"><div className="control-heading"><PenLine size={18}/> <strong>Card title</strong></div><input className="title-input" value={cardTitle} onChange={e => setCardTitle(e.target.value)} maxLength="42"/></div><div className="control-block"><div className="control-heading"><Sparkles size={18}/> <strong>Carry can help</strong></div><p className="muted-copy">Polish a line or find a caption for your card.</p><button className="secondary-button" onClick={() => { setCarryInput(mode === 'greeting' ? message : answers.takeaway || answers.sentence || ''); setShowCarry(true); }}> <WandSparkles size={16}/> Open Carry</button></div><button className="primary-button full" onClick={saveDraft}>{saved ? <><Check size={17}/> Draft saved</> : <>Save my draft <Check size={17}/></>}</button></div><div className="preview-area"><div className="preview-top"><span>LIVE PREVIEW</span><span><span className="live-dot"></span> Updates as you edit</span></div><MemoryCard refObj={cardRef} mode={mode} theme={currentTheme.className} photos={photos} answers={answers} message={message} recipient={recipient} title={cardTitle} interactive={false} photosUpdater={updatePhoto}/><div className="preview-actions"><button className="secondary-button" onClick={() => setScreen('preview')}>Full preview <ArrowRight size={16}/></button><button className="primary-button" onClick={downloadCard}><Download size={17}/> Download PNG</button></div></div></div></main>}

    {screen === 'preview' && <main className="builder-page section-wrap"><StepHeader step="05" title="A little memory, made to keep" subtitle="Your card is ready. You can still go back and make changes." onBack={() => setScreen('customise')}/><div className="final-preview"><MemoryCard refObj={cardRef} mode={mode} theme={currentTheme.className} photos={photos} answers={answers} message={message} recipient={recipient} title={cardTitle} interactive photosUpdater={updatePhoto}/><div className="final-actions"><button className="secondary-button" onClick={() => setScreen('customise')}><Palette size={16}/> Edit design</button><button className="primary-button" onClick={downloadCard}><Download size={17}/> Download your card</button></div><p className="download-note">Your card is exported as a PNG image, ready to share or print.</p></div></main>}

    <footer className="footer"><button className="brand footer-brand" onClick={() => setScreen('home')}><span className="brand-mark"><Sparkles size={17}/></span><span>carry<span className="brand-dot">.</span></span></button><span>Made for the moments you want to keep. ♡</span><span>© 2026 Carry</span></footer>
    {showCarry && <CarryModal input={carryInput} setInput={setCarryInput} output={carryOutput} setOutput={setCarryOutput} style={carryStyle} setStyle={setCarryStyle} onClose={() => setShowCarry(false)} onUse={() => { if (mode === 'greeting') setMessage(carryOutput); else updateAnswer('takeaway', carryOutput); setShowCarry(false); }}/ >}
  </div>;
}

function ModeCard({ item, index, onClick }) {
  const Icon = item.icon;
  return <button className={`mode-card mode-${item.id}`} onClick={onClick}><div className="mode-card-top"><span className="mode-icon"><Icon size={21}/></span><span className="mode-index">0{index + 1}</span></div><div className="mode-illustration"><div className="illustration-paper"><span>{item.id === 'year' ? '✿' : item.id === 'moment' ? '☼' : '♡'}</span><i>{item.id === 'year' ? 'little memories' : item.id === 'moment' ? 'the one moment' : 'dear you'}</i></div><span className="illustration-spark">✦</span></div><span className="mode-tag">{item.tag}</span><h3>{item.title}</h3><p>{item.description}</p><span className="mode-cta">Create this card <ArrowRight size={16}/></span></button>;
}
function StepHeader({ step, title, subtitle, onBack }) { return <div className="step-header"><button className="back-link" onClick={onBack}><ArrowLeft size={16}/> Back</button><div className="step-eyebrow">STEP {step} <span>✳</span></div><h1>{title}</h1><p>{subtitle}</p></div>; }

function MemoryCard({ refObj, mode, theme, photos, answers, message, recipient, title, interactive = false, photosUpdater }) {
  const keyMoments = questions.filter(q => answers[q.key]?.trim()).slice(0, 4);
  const photoView = (photo, alt, className = '') => <EditableCardPhoto photo={photo} alt={alt} className={className} interactive={interactive} onUpdate={photosUpdater}/>;
  return <div className={`memory-card ${theme} ${mode === 'moment' ? 'moment-card' : ''}`} ref={refObj}>
    <div className="card-decoration decor-one">✳</div><div className="card-decoration decor-two">♡</div><div className="card-decoration decor-three">✦</div>
    <div className="card-kicker">{mode === 'greeting' ? 'A NOTE FROM THE HEART' : 'A COLLECTION OF LITTLE MOMENTS'}</div>
    <h2>{title || (mode === 'greeting' ? 'Just for you' : 'A year to remember')}</h2>
    {mode === 'greeting' ? <div className="card-greeting"><div className="greeting-photo">{photos[0] ? photoView(photos[0], 'Card memory') : <span>♡</span>}</div><p className="to-line">For {recipient || 'someone special'},</p><p className="greeting-message">{message || 'Some people make an ordinary year feel extraordinary. Thank you for being one of those people.'}</p><div className="card-signoff">with love, always <span>♡</span></div></div> : mode === 'moment' ? <><div className="single-memory-photo">{photos[0] ? photoView(photos[0], 'Favourite memory') : <div className="empty-photo"><Camera size={30}/><span>Your favourite photo goes here</span></div>}</div><div className="moment-notes">{keyMoments.slice(0, 3).map((q, i) => <div className="moment-note" key={q.key}><span>{['✿','✦','♡'][i]}</span><small>{q.label}</small><p>{answers[q.key]}</p></div>)}</div><div className="card-footer-line">THE MOMENTS MADE THE YEAR <span>✳</span></div></> : <><div className="collage-grid">{photos.slice(0, 6).map((photo, i) => <div className={`collage-photo collage-${i}`} key={photo.id}>{photoView(photo, `Memory ${i + 1}`)}</div>)}{photos.length === 0 && <div className="collage-empty"><ImagePlus size={28}/><span>Your photos will live here</span></div>}</div><div className="memory-snippets">{keyMoments.slice(0, 3).map((q, i) => <div key={q.key}><span>{['01','02','03'][i]}</span><p><b>{q.label}</b>{answers[q.key]}</p></div>)}</div><div className="card-thought">“{answers.takeaway || answers.sentence || 'Collect moments, not things.'}”</div><div className="card-footer-line">A YEAR FULL OF STORIES <span>♡</span></div></>}
    {interactive && photos.length > 0 && <p className="card-edit-hint">Drag to move · + / − resize · ↶ / ↷ rotate</p>}
  </div>;
}

function EditableCardPhoto({ photo, alt, className = '', interactive, onUpdate }) {
  const drag = useRef(null);
  const onPointerDown = event => {
    if (!interactive || event.target.closest('button')) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, startX: photo.x || 0, startY: photo.y || 0 };
  };
  const onPointerMove = event => {
    if (!drag.current || !interactive) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    onUpdate(photo.id, { x: drag.current.startX + dx, y: drag.current.startY + dy });
  };
  const stopDrag = () => { drag.current = null; };
  return <div className={`editable-card-photo ${className} ${interactive ? 'is-editable' : ''}`} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={stopDrag} onPointerCancel={stopDrag} style={{ transform: `translate(${photo.x || 0}px, ${photo.y || 0}px) scale(${photo.scale || 1}) rotate(${photo.rotation || 0}deg)` }}>
    <img src={photo.src} alt={alt}/>
    {interactive && <div className="photo-adjust-tools" onPointerDown={e => e.stopPropagation()}><button type="button" aria-label="Make photo smaller" onClick={() => onUpdate(photo.id, { scale: Math.max(0.55, (photo.scale || 1) - 0.1) })}>−</button><button type="button" aria-label="Make photo bigger" onClick={() => onUpdate(photo.id, { scale: Math.min(1.8, (photo.scale || 1) + 0.1) })}>+</button><button type="button" aria-label="Rotate photo left" onClick={() => onUpdate(photo.id, { rotation: (photo.rotation || 0) - 5 })}>↶</button><button type="button" aria-label="Rotate photo right" onClick={() => onUpdate(photo.id, { rotation: (photo.rotation || 0) + 5 })}>↷</button></div>}
  </div>;
}

function InlineCarry({ value, onChange, onUse }) {
  const [tone, setTone] = useState('warm');
  const [suggestion, setSuggestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const generate = async () => {
    setLoading(true); setError(''); setSuggestion('');
    try { setSuggestion(await carryRewrite(value, tone)); }
    catch (err) { setError(err.message || 'Carry could not respond. Please try again.'); }
    finally { setLoading(false); }
  };
  return <section className="inline-carry"><div className="inline-carry-heading"><span className="modal-icon"><Sparkles size={19}/></span><div><strong>Carry is right here</strong><small>Your writing companion</small></div></div><p>Share a rough thought. Carry will make it clearer without adding details.</p><textarea value={value} onChange={e => onChange(e.target.value)} rows="3" placeholder="Tell Carry what happened…"/><select value={tone} onChange={e => setTone(e.target.value)}><option value="warm">Warm & heartfelt</option><option value="short">Short & simple</option><option value="poetic">A little poetic</option><option value="reflective">Thoughtful</option></select><button className="primary-button full" disabled={!value.trim() || loading} onClick={generate}><WandSparkles size={16}/> {loading ? 'Carry is thinking…' : 'Help me phrase it'}</button>{error && <p role="alert" className="carry-error">{error}</p>}{suggestion && <div className="inline-carry-result"><p>{suggestion}</p><button className="secondary-button" onClick={() => onUse(suggestion)}>Add to an answer</button></div>}</section>;
}

function CarryModal({ input, setInput, output, setOutput, style, setStyle, onClose, onUse }) {
  const [tone, setTone] = useState(style);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const generate = async () => {
    setStyle(tone); setLoading(true); setError(''); setOutput('');
    try { setOutput(await carryRewrite(input, tone)); }
    catch (err) { setError(err.message || 'Carry could not respond. Please try again.'); }
    finally { setLoading(false); }
  };
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="carry-modal"><button className="modal-close" onClick={onClose} aria-label="Close Carry"><X/></button><div className="modal-icon"><Sparkles size={24}/></div><div className="eyebrow">YOUR WRITING SIDEKICK</div><h2>Hi, I'm <em>Carry.</em></h2><p className="modal-intro">Share your rough thought. I’ll make it clearer and more natural, without adding details you didn’t give me.</p><label className="field-label">Your rough thoughts<textarea value={input} onChange={e => setInput(e.target.value)} rows="4" placeholder="It doesn't have to sound perfect. Just start…"/></label><label className="field-label">The feeling you're going for<select value={tone} onChange={e => setTone(e.target.value)}><option value="warm">Warm & heartfelt</option><option value="short">Short & simple</option><option value="poetic">A little poetic</option><option value="reflective">Thoughtful & reflective</option></select></label><button className="primary-button full" onClick={generate} disabled={!input.trim() || loading}><WandSparkles size={17}/> {loading ? 'Carry is thinking…' : 'Make my words clearer'}</button>{error && <p role="alert" className="carry-error">{error}</p>}{output && <div className="carry-result"><div className="result-label"><Sparkles size={15}/> A little suggestion</div><p>{output}</p><div className="result-actions"><button className="secondary-button" onClick={() => navigator.clipboard?.writeText(output)}>Copy text</button><button className="primary-button" onClick={onUse}>Use this writing <Check size={16}/></button></div></div>}<small className="privacy-note">Carry sends only the text you enter to its secure server for rewriting. Avoid adding private or identifying information.</small></section></div>;
}

export default App;
