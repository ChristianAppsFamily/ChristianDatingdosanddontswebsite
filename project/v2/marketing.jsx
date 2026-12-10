/* marketing.jsx — landing page */
function LifestylePhoto({ src, alt }) {
  return <img src={src} alt={alt} loading="lazy" decoding="async" />;
}

function Landing({ onNav, posts }) {
  return (
    <div data-screen-label="01 Landing">
      <AppBanner />
      <header className="mk-nav">
        <div className="wrap">
          <Brand onClick={() => onNav('landing')} />
          <nav className="mk-nav-actions" aria-label="Account">
            <button className="btn btn-text btn-sm" onClick={() => onNav('login')}>Sign in</button>
            <button className="btn btn-primary btn-sm" onClick={() => onNav('signup')}>Join free</button>
          </nav>
        </div>
      </header>
      <main>
        <Hero onNav={onNav} post={posts.find(p => p.id === 'p2')} />
        <TablePreview onNav={onNav} posts={posts} />
        <Features posts={posts} />
        <Pricing onNav={onNav} />
        <FinalCTA onNav={onNav} />
      </main>
      <SiteFooter onNav={onNav} />
    </div>
  );
}

function Hero({ onNav, post }) {
  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="rise">
          <p className="mk-mark">A small Christian community</p>
          <h1 className="display">Grow in faith. Date with purpose. Find your people.</h1>
          <p className="hero-sub">A verse every morning, a private Journal, and believers encouraging one another about dating and faith.</p>
          <div className="hero-cta">
            <button className="btn btn-primary" onClick={() => onNav('signup')}>Join free <Icon name="arrow-right" /></button>
            <a className="btn btn-text" href="#what-you-get">Learn more</a>
          </div>
          <p className="hero-fine">Free to join. Daily Word, Journal, and reading The Table stay free. Join the conversation with Pro: 7 days free, then $7.99/mo or $69/yr.</p>
          <div className="hero-proof">
            <span className="stage-dots" aria-hidden="true">{STAGE_ORDER.map(s => <span key={s} style={{ background: `var(--${s}-dot)` }}></span>)}</span>
            <span>For those seeking, dating, engaged, or starting over.</span>
          </div>
        </div>
        <div className="hero-media">
          <div className="photo hero-photo">
            <LifestylePhoto src="uploads/hero-friends.jpg" alt="Friends laughing together outdoors on a blanket" />
          </div>
          {post && (
            <div className="hero-post">
              <div className="hero-post-label">Example post</div>
              <PostItem post={post} teaser />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function TablePreview({ onNav, posts }) {
  const shown = posts.slice(0, 3);
  return (
    <section className="mk-table inverse" id="the-table">
      <div className="wrap mk-table-grid">
        <div>
          <p className="sec-label">The Table</p>
          <h2 className="display">The conversation is already happening.</h2>
          <p className="mk-table-sub">Real people. First names, sometimes a city. Anonymous when you need it. Built around Scripture.</p>
          <div className="mk-legend">
            {STAGE_ORDER.map(s => <div key={s}><StageBadge stage={s} /><p>{STAGES[s].note}</p></div>)}
          </div>
        </div>
        <div className="table-sheet">
          <div className="table-sheet-head"><h3>The Table</h3><span>Example posts</span></div>
          {shown.map((p, i) => (
            <div key={p.id} className={i > 0 ? 'gated' : ''} aria-hidden={i > 0 ? 'true' : undefined}>
              <PostItem post={p} teaser />
            </div>
          ))}
          <div className="gate">
            <div className="gate-inner">
              <p>Join free to read the full Table</p>
              <button className="btn btn-primary" onClick={() => onNav('signup')}>Join free <Icon name="arrow-right" /></button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Features({ posts }) {
  const word = DAILY_WORDS[0];
  const p = posts.find(x => x.id === 'p6') || posts[0];
  return (
    <section className="mk-section" id="what-you-get">
      <div className="wrap">
        <div className="mk-head">
          <div><p className="sec-label">What you get</p><h2 className="display">Three things. That's it.</h2></div>
          <p>No swiping. No feed. No matching. A daily verse and a community that knows your stage.</p>
        </div>
        <div className="feat feat-a">
          <div>
            <span className="feat-num">01</span>
            <h3>A Daily Word</h3>
            <p>A short scripture, a short note, or a piece of wisdom chosen for where you are right now.</p>
          </div>
          <div className="feat-visual">
            <div className="photo feat-photo">
              <LifestylePhoto src="uploads/feature-friends.jpg" alt="Two friends embracing in a sunlit field" />
            </div>
            <div className="stage-panel panel-gold">
              <div className="word-preview">
                <span className="type">{word.type}</span>
                <blockquote>{word.body}</blockquote>
                <p className="word-ref"><b>{word.reference}</b>{word.translation}</p>
              </div>
            </div>
          </div>
        </div>
        <div className="feat-pair">
          <div className="feat-card panel-sage">
            <span className="feat-num">02</span>
            <h3>The Table</h3>
            <p>An anonymous community thread. Pray, encourage, and amen one another by first name only.</p>
            <div className="preview mini-feed"><p className="example-tag">Example post</p><PostItem post={p} teaser /></div>
          </div>
          <div className="feat-card panel-plum">
            <span className="feat-num">03</span>
            <h3>Stage-aware</h3>
            <p>Seeking, dating, engaged, or starting over. Filter to people in the same season.</p>
            <div className="preview stage-stack">{STAGE_ORDER.map(s => <StageBadge key={s} stage={s} large />)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Pricing({ onNav }) {
  const includes = ['Daily Word every morning, free', 'Private Journal, free', 'Read the whole Table, free', 'Post, react, and reply with Pro'];
  return (
    <section className="mk-section" id="pricing" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <div className="mk-head">
          <div><p className="sec-label">Pricing</p><h2 className="display">$7.99 a month. Or $69 a year.</h2></div>
          <p>Joining is free, including your private Journal. Pro unlocks full participation at The Table, with a 7-day free trial (card required, cancel anytime). We do not gate Scripture.</p>
        </div>
        <div className="pricing">
          <div className="plan">
            <div className="plan-top"><span className="plan-name">Monthly</span></div>
            <div className="plan-price"><b>$7.99</b><span>per month</span></div>
            <p className="plan-line">7 days free, then $7.99 a month.</p>
            <button className="btn btn-line btn-block" onClick={() => onNav('signup')}>Join free, try Pro monthly</button>
          </div>
          <div className="plan plan-featured inverse">
            <div className="plan-top"><span className="plan-name">Annual</span><span className="plan-badge">Best value · save ~28%</span></div>
            <div className="plan-price"><b>$69</b><span>per year</span></div>
            <p className="plan-line">7 days free, then $69 a year. About $5.75 a month.</p>
            <button className="btn btn-primary btn-block" onClick={() => onNav('signup')}>Join free, try Pro annual</button>
          </div>
          <ul className="plan-includes">{includes.map(t => <li key={t}><Icon name="check" />{t}</li>)}</ul>
        </div>
      </div>
    </section>
  );
}

function FinalCTA({ onNav }) {
  return (
    <section className="mk-cta">
      <div className="wrap mk-cta-grid">
        <div>
          <p className="mk-mark">Join the Table</p>
          <h2 className="display">You don't have to do this alone.</h2>
          <p>Free to join. A verse, a question, and people who will pray with you.</p>
          <button className="btn btn-ink" onClick={() => onNav('signup')}>Join free <Icon name="arrow-right" /></button>
        </div>
        <div className="photo cta-photo">
          <LifestylePhoto src="uploads/cta-gathering.jpg" alt="Friends sharing tea and laughing together" />
        </div>
      </div>
    </section>
  );
}

const FOOTER_LINKS = {
  'Daily Word': 'daily-word',
  'The Table': 'dashboard',
  'Weekly Prompt': 'journal',
  'Library': 'library',
  'Our story': 'our-story',
  'Statement of faith': 'what-we-believe',
  'Pricing': 'landing#pricing',
  'Contact': 'mailto:ChristianAppEmpire@gmail.com',
  'Privacy': 'privacy',
  'Terms': 'terms',
  'Community rules': 'community-rules',
};

function SiteFooter({ onNav }) {
  const cols = [
    ['Community', ['Daily Word', 'The Table', 'Weekly Prompt', 'Library']],
    ['About', ['Our story', 'Statement of faith', 'Pricing', 'Contact']],
    ['Quiet', ['Privacy', 'Terms', 'Community rules']],
  ];
  const go = (label) => (e) => {
    e.preventDefault();
    const target = FOOTER_LINKS[label];
    if (!target) return;
    if (target.startsWith('mailto:')) {
      window.location.href = target;
      return;
    }
    if (target === 'landing#pricing') {
      if (onNav) onNav('landing', { hash: '#pricing' });
      else window.location.href = '/#pricing';
      return;
    }
    if (onNav) onNav(target);
    else window.location.href = '/' + (target === 'landing' ? '' : target);
  };
  return (
    <footer className="mk-foot">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <Brand size={44} onClick={() => onNav && onNav('landing')} />
            <p className="foot-blurb">A small community for Christians in dating, engagement, and starting over. Anonymous when you need it. Built around the Word.</p>
          </div>
          {cols.map(([h, links]) => (
            <nav className="foot-col" key={h} aria-label={h}>
              <h4>{h}</h4>
              <ul>{links.map(l => <li key={l}><a href="#" onClick={go(l)}>{l}</a></li>)}</ul>
            </nav>
          ))}
        </div>
        <div className="foot-base">
          <span>© {new Date().getFullYear()} Christian App Empire LLC</span>
          <span><q>Plans fail for lack of counsel, but with many advisers they succeed.</q> (Proverbs 15:22)</span>
        </div>
      </div>
    </footer>
  );
}

Object.assign(window, { Landing, SiteFooter, LifestylePhoto });
