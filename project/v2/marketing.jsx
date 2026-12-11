/* Public homepage */
const HOME_PHOTOS = {
  friends: { file: 'hero-friends', alt: 'Friends laughing together on a picnic blanket in a sunlit park', wide: true },
  morning: { file: 'hero-morning', alt: 'An open Bible, journal and coffee in the morning light' },
  conversation: { file: 'hero-conversation', alt: 'A couple talking together on a garden bench' },
  meal: { file: 'hero-meal', alt: 'Friends sharing a meal outside' },
  seeking: { file: 'season-seeking', alt: 'A woman taking a quiet moment on a wooded trail' },
  dating: { file: 'season-dating', alt: 'A couple talking as they walk through a park' },
  engaged: { file: 'season-engaged', alt: 'A couple laughing together on a patio' },
  starting: { file: 'season-starting', alt: 'A man looking out from a bench in the sunlight' },
  journal: { file: 'feature-journal', alt: 'An open journal and Bible resting on warm linen' },
  weeklyQuestion: { file: 'feature-weekly-question', alt: 'A couple talking across a table on a sunlit patio' },
  gathering: { file: 'feature-table', alt: 'Friends sharing tea and conversation at a table' },
  table: { file: 'community-table', alt: 'Friends talking over a meal at a dining table' },
  invitation: { file: 'closing-friends', alt: 'Friends enjoying dinner together on a shaded porch' },
};

function HomepagePhoto({ photo, sizes, eager = false }) {
  const root = '/uploads/home/' + photo.file;
  const widths = photo.wide ? [480, 880, 1440] : [360, 720];
  return (
    <img
      src={root + '-' + widths[0] + '.webp'}
      srcSet={widths.map(width => root + '-' + width + '.webp ' + width + 'w').join(', ')}
      sizes={sizes}
      alt={photo.alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding={eager ? 'auto' : 'async'}
    />
  );
}

function HeroGallery() {
  const photos = [HOME_PHOTOS.friends, HOME_PHOTOS.morning, HOME_PHOTOS.conversation, HOME_PHOTOS.meal];
  const track = useRef(null);
  const [active, setActive] = useState(0);

  const goTo = index => {
    const slide = track.current?.children[index];
    if (!slide) return;
    const root = track.current;
    const offset = slide.getBoundingClientRect().left - root.getBoundingClientRect().left;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.scrollTo({
      left: root.scrollLeft + offset - (root.clientWidth - slide.clientWidth) / 2,
      behavior: reduceMotion ? 'instant' : 'smooth',
    });
  };

  const trackScroll = () => {
    const root = track.current;
    const middle = root.getBoundingClientRect().left + root.clientWidth / 2;
    const distances = Array.from(root.children, slide => {
      const rect = slide.getBoundingClientRect();
      return Math.abs(rect.left + rect.width / 2 - middle);
    });
    setActive(distances.indexOf(Math.min(...distances)));
  };

  const onKeys = event => {
    let target = active;
    if (event.key === 'ArrowLeft') target -= 1;
    else if (event.key === 'ArrowRight') target += 1;
    else if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = photos.length - 1;
    else return;
    event.preventDefault();
    goTo(Math.min(photos.length - 1, Math.max(0, target)));
  };

  return (
    <div className="home-gallery" role="region" aria-roledescription="carousel" aria-label="Scenes of faith and friendship" onKeyDown={onKeys}>
      <div className="home-gallery-frame">
        <div className="home-gallery-track" id="home-gallery-track" ref={track} onScroll={trackScroll}>
          {photos.map((photo, index) => (
            <div className="home-slide" key={photo.file} role="group" aria-roledescription="slide" aria-label={(index + 1) + ' of ' + photos.length}>
              <HomepagePhoto photo={photo} sizes="(min-width: 1260px) 1180px, (min-width: 768px) calc(100vw - 80px), calc(100vw - 40px)" eager={index === 0} />
            </div>
          ))}
        </div>
        <div className="home-gallery-arrows">
          <button type="button" aria-label="Previous photograph" aria-controls="home-gallery-track" disabled={active === 0} onClick={() => goTo(active - 1)}>
            <Icon name="chevron-left" />
          </button>
          <button type="button" aria-label="Next photograph" aria-controls="home-gallery-track" disabled={active === photos.length - 1} onClick={() => goTo(active + 1)}>
            <Icon name="chevron-right" />
          </button>
        </div>
      </div>
      <div className="home-gallery-dots" role="group" aria-label="Choose a photograph">
        {photos.map((photo, index) => (
          <button type="button" key={photo.file} aria-label={photo.alt}
            aria-controls="home-gallery-track" aria-current={active === index ? 'true' : undefined}
            onClick={() => goTo(index)}>
            <span aria-hidden="true" />
          </button>
        ))}
      </div>
      <span className="sr-only" aria-live="polite">Photograph {active + 1} of {photos.length}</span>
    </div>
  );
}

const HOME_SEASONS = [
  { title: 'Seeking', description: 'Single and trusting God.', photo: HOME_PHOTOS.seeking, tone: 'butter' },
  { title: 'Dating', description: 'Building a Christ-centered relationship.', photo: HOME_PHOTOS.dating, tone: 'honey' },
  { title: 'Engaged', description: 'Preparing for marriage.', photo: HOME_PHOTOS.engaged, tone: 'beige' },
  { title: 'Starting Over', description: 'Finding hope in a new season.', photo: HOME_PHOTOS.starting, tone: 'cream' },
];

function RelationshipSeasons() {
  return (
    <section className="home-section home-seasons" aria-labelledby="home-seasons-title">
      <div className="home-wrap">
        <h2 className="display home-section-title" id="home-seasons-title">Every season has a place here.</h2>
        <div className="home-season-grid">
          {HOME_SEASONS.map(({ title, description, photo, tone }) => (
            <article className={'home-season home-tone-' + tone} key={title}>
              <div className="home-season-photo">
                <HomepagePhoto photo={photo} sizes="(min-width: 1240px) 288px, (min-width: 768px) 23vw, calc((100vw - 52px) / 2)" />
              </div>
              <div className="home-card-copy">
                <h3 className="display">{title}</h3>
                <p>{description}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function HomeFeatures() {
  const featureSizes = '(min-width: 1280px) 295px, (min-width: 1024px) 24vw, (min-width: 768px) 48vw, 79vw';
  return (
    <section className="home-section home-features" id="what-you-get" aria-labelledby="home-features-title">
      <div className="home-wrap">
        <div className="home-section-intro">
          <h2 className="display home-section-title" id="home-features-title">Keeping God First Daily</h2>
          <p>A little encouragement. A little reflection. A community that understands.</p>
        </div>
        <div className="home-feature-grid" tabIndex={0} aria-label="Daily Word, Private Journal, Weekly Question and The Table">
          <article className="home-feature" id="feature-daily-word">
            <figure className="home-feature-media home-scripture">
              <blockquote>“Be still, and know that I am God.”</blockquote>
              <cite>Psalm 46:10</cite>
            </figure>
            <div className="home-card-copy">
              <h3 className="display">Daily Word</h3>
              <p>Start your day with Scripture and encouragement for your season.</p>
            </div>
          </article>
          <article className="home-feature">
            <div className="home-feature-media">
              <HomepagePhoto photo={HOME_PHOTOS.journal} sizes={featureSizes} />
            </div>
            <div className="home-card-copy">
              <h3 className="display">Private Journal</h3>
              <p>A space to reflect, pray and process what God is teaching you.</p>
            </div>
          </article>
          <article className="home-feature" id="feature-weekly-question">
            <div className="home-feature-media home-weekly-question">
              <HomepagePhoto photo={HOME_PHOTOS.weeklyQuestion} sizes={featureSizes} />
            </div>
            <div className="home-card-copy">
              <h3 className="display">{WEEKLY_QUESTION_TITLE}</h3>
              <p>Reflect on a question for the season you're in.</p>
            </div>
          </article>
          <article className="home-feature">
            <div className="home-feature-media">
              <HomepagePhoto photo={HOME_PHOTOS.gathering} sizes={featureSizes} />
            </div>
            <div className="home-card-copy">
              <h3 className="display">The Table</h3>
              <p>Ask questions, share your journey and find encouragement from other believers.</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

function HomeTable({ onNav }) {
  return (
    <section className="home-section home-table" id="the-table" aria-labelledby="home-table-title">
      <div className="home-wrap home-split">
        <div className="home-table-photo">
          <HomepagePhoto photo={HOME_PHOTOS.table} sizes="(min-width: 1240px) 584px, (min-width: 768px) 48vw, calc(100vw - 40px)" />
        </div>
        <div className="home-table-copy">
          <p className="home-label">The Table</p>
          <h2 className="display home-section-title" id="home-table-title">There's a seat for you.</h2>
          <p>From seeking to starting over, God can use every season of your journey to encourage, guide and strengthen someone else.</p>
          <a className="btn btn-line" href="/dashboard" onClick={homeLink(onNav, 'dashboard')}>Explore The Table <Icon name="arrow-right" /></a>
        </div>
      </div>
    </section>
  );
}

function HomeMembership({ onNav, onStartTrial, activeMember, trialUsed, authReady }) {
  const [plan, setPlan] = useState(() => currentTrialPlan() || 'monthly');
  const annual = plan === 'annual';
  const planOptions = [['monthly', 'Monthly'], ['annual', 'Annual']];
  return (
    <section className="home-section home-membership" id="pricing" aria-labelledby="home-membership-title">
      <div className="home-wrap">
        <div className="home-section-intro">
          <h2 className="display home-section-title" id="home-membership-title">All Stages Welcome</h2>
          <p>Start for free. Upgrade when you're ready to join the conversation.</p>
        </div>
        <div className="home-plans">
          <article className="home-plan">
            <h3 className="display">Free</h3>
            <p className="home-price">$0</p>
            <PlanBenefits benefits={['Daily Word', 'Private Journal', 'Read The Table']} />
            <a className="btn btn-line btn-block" href="/signup" onClick={homeLink(onNav, 'signup')}>Join free</a>
          </article>
          <article className="home-plan home-plan-pro">
            <h3 className="display">Pro</h3>
            <p className="home-plan-description">Everything in Free, plus full participation at The Table.</p>
            <PlanBenefits benefits={['Create posts', 'React and encourage', 'Reply to conversations']} />
            <fieldset className="home-plan-select">
              <legend className="sr-only">Billing period</legend>
              {planOptions.map(([value, label]) => (
                <label key={value}>
                  <input type="radio" name="home-billing" value={value} checked={plan === value} onChange={() => setPlan(value)} />
                  <span className="home-plan-option">{label}</span>
                </label>
              ))}
            </fieldset>
            <div className="home-plan-cost" aria-live="polite">
              <p className="home-price">{annual ? '$69' : '$7.99'}<span>/{annual ? 'year' : 'month'}</span></p>
              {annual && <span className="home-plan-saving">Save 28%</span>}
            </div>
            <button type="button" className="btn btn-primary btn-block" disabled={!authReady} onClick={() => onStartTrial(plan)}>
              {activeMember ? 'Manage billing' : trialUsed ? 'Rejoin Pro' : 'Start 7-day free trial'}
            </button>
            {!activeMember && (
              <p className="home-plan-terms">
                {trialUsed ? 'Renews at the selected price unless canceled. Cancel anytime.' : '7 days free. Card required. Renews at the selected price unless canceled. Cancel anytime.'}
                {annual && <span>{trialUsed ? '$69 is billed annually.' : '$69 is billed annually after the trial.'}</span>}
              </p>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}

function PlanBenefits({ benefits }) {
  return (
    <ul className="home-plan-benefits">
      {benefits.map(benefit => <li key={benefit}><Icon name="check" />{benefit}</li>)}
    </ul>
  );
}

function StoreBadges() {
  const googlePlayBadge = <img src="/uploads/home/google-play.png" alt="" width="564" height="168" loading="lazy" />;
  return (
    <div className="store-badges">
      <a href={APP_STORE_URL} aria-label="Download on the App Store">
        <img src="/uploads/home/app-store.svg" alt="" width="120" height="40" loading="lazy" />
      </a>
      {CONFIG.PLAY_STORE_URL ? (
        <a href={CONFIG.PLAY_STORE_URL} aria-label="Get it on Google Play">
          {googlePlayBadge}
        </a>
      ) : (
        <div className="store-badge-pending">
          <span>{googlePlayBadge}</span>
          <small>Android · Coming soon</small>
        </div>
      )}
    </div>
  );
}

function HomeAppDownloads() {
  return (
    <section className="home-section home-app-downloads" id="download-app" aria-labelledby="home-app-title">
      <div className="home-wrap home-app-layout">
        <div className="home-app-copy">
          <h2 className="display" id="home-app-title">Staying connected. Wherever you go.</h2>
          <p>Daily Scripture, shared wisdom and a community in your pocket.</p>
          <StoreBadges />
        </div>
        <div className="home-app-phones">
          <div className="home-app-phone home-app-phone-primary">
            <HomepagePhoto
              photo={{ file: 'app-daily-word', alt: 'Daily Word screen with Proverbs 4:23 and its reflection' }}
              sizes="(max-width: 767px) 150px, 220px"
            />
          </div>
          <div className="home-app-phone home-app-phone-secondary">
            <HomepagePhoto
              photo={{ file: 'app-the-table', alt: 'The Table screen with dating stage filters and community posts' }}
              sizes="(max-width: 767px) 130px, 194px"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function HomeInvitation({ onNav }) {
  return (
    <section className="home-section home-invitation" aria-labelledby="home-invitation-title">
      <div className="home-wrap home-split">
        <div className="home-invitation-photo">
          <HomepagePhoto photo={HOME_PHOTOS.invitation} sizes="(min-width: 1240px) 580px, (min-width: 768px) 48vw, calc(100vw - 40px)" />
        </div>
        <div>
          <h2 className="display home-section-title" id="home-invitation-title">Rooted in faith &amp; Growing together</h2>
          <p>A Christ-centered community where every season has something to give and something to gain.</p>
          <a className="btn btn-ink" href="/signup" onClick={homeLink(onNav, 'signup')}>Join free <Icon name="arrow-right" /></a>
        </div>
      </div>
    </section>
  );
}

function homeLink(onNav, target, options) {
  return event => {
    if (!onNav || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNav(target, options);
  };
}

function Landing({ onNav, onStartTrial, activeMember, trialUsed, authReady }) {
  return (
    <div className="home" data-screen-label="01 Landing">
      <header className="home-header">
        <div className="home-wrap">
          <Brand size={38} onClick={() => onNav('landing', { hash: '' })} />
          <nav className="home-header-actions" aria-label="Account">
            <a href="/login" onClick={homeLink(onNav, 'login')}>Sign in</a>
            <a className="btn btn-primary" href="/signup" onClick={homeLink(onNav, 'signup')}>Join free</a>
          </nav>
        </div>
      </header>
      <main>
        <section className="home-hero" aria-labelledby="home-hero-title">
          <HeroGallery />
          <div className="home-wrap home-hero-copy">
            <h1 className="display" id="home-hero-title">Date with purpose.</h1>
            <p>A Christ-centered community for every season of dating.</p>
            <a className="btn btn-primary" href="/signup" onClick={homeLink(onNav, 'signup')}>Join free <Icon name="arrow-right" /></a>
          </div>
        </section>
        <RelationshipSeasons />
        <HomeFeatures />
        <HomeTable onNav={onNav} />
        <HomeMembership onNav={onNav} onStartTrial={onStartTrial} activeMember={activeMember} trialUsed={trialUsed} authReady={authReady} />
        <HomeAppDownloads />
        <HomeInvitation onNav={onNav} />
      </main>
      <SiteFooter onNav={onNav} />
    </div>
  );
}

const FOOTER_GROUPS = [
  ['Community', [
    ['Daily Word', '/#feature-daily-word', 'landing', { hash: '#feature-daily-word' }],
    ['The Table', '/#the-table', 'landing', { hash: '#the-table' }],
    [WEEKLY_QUESTION_TITLE, '/#feature-weekly-question', 'landing', { hash: '#feature-weekly-question' }],
    ['Journal', '/#what-you-get', 'landing', { hash: '#what-you-get' }],
  ]],
  ['About', [
    ['Our story', '/our-story', 'our-story'],
    ['Statement of faith', '/what-we-believe', 'what-we-believe'],
    ['Pricing', '/#pricing', 'landing', { hash: '#pricing' }],
    ['Contact', 'mailto:ChristianAppEmpire@gmail.com'],
  ]],
  ['Legal and privacy', [
    ['Privacy', '/privacy', 'privacy'],
    ['Terms', '/terms', 'terms'],
    ['Community rules', '/community-rules', 'community-rules'],
  ]],
];

function SiteFooter({ onNav }) {
  return (
    <footer className="mk-foot">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <Brand size={40} onClick={() => onNav ? onNav('landing', { hash: '' }) : window.location.assign('/')} />
            <p className="foot-blurb">A Christ-centered community for every season of dating.</p>
          </div>
          {FOOTER_GROUPS.map(([heading, links]) => (
            <nav className="foot-col" key={heading} aria-label={heading}>
              <p className="foot-heading">{heading}</p>
              <ul>{links.map(([label, href, target, opts]) => (
                <li key={label}><a href={href} onClick={target ? homeLink(onNav, target, opts) : undefined}>{label}</a></li>
              ))}</ul>
            </nav>
          ))}
        </div>
        <div className="foot-download">
          <p className="foot-heading">Download the app</p>
          <StoreBadges />
        </div>
        <div className="foot-base">
          <span>Copyright © 2014–2026 Christian App Empire LLC</span>
          <span><q>Plans fail for lack of counsel, but with many advisers they succeed.</q> (Proverbs 15:22)</span>
        </div>
      </div>
    </footer>
  );
}

Object.assign(window, { Landing, SiteFooter });
