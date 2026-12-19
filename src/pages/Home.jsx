import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { flushSync } from 'react-dom';
import {
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    CalendarDays,
    BookOpen,
    Image as ImageIcon,
    MessageCircle,
    School,
    Users,
    Layers,
    CalendarCheck,
} from 'lucide-react';
import { resolvePhotoUrl } from '../services/cmsService';
import { useData } from '../context/DataContext';
import FeatureCarousel from '../components/FeatureCarousel';
import {
    Eyebrow,
    FramedPhoto,
    PrimaryButton,
    SecondaryButton,
    SoftCard,
} from '../components/ui/SoftUI';

const EXPLORE_LINKS = [
    { to: '/about', title: 'Tentang ROHIS', description: 'Profil dan program kerja', icon: Users },
    { to: '/agenda', title: 'Agenda', description: 'Jadwal kegiatan ROHIS', icon: CalendarDays },
    { to: '/articles', title: 'Artikel', description: 'Bacaan seputar ROHIS', icon: BookOpen },
    { to: '/gallery', title: 'Galeri', description: 'Dokumentasi kegiatan', icon: ImageIcon },
    { to: '/schools', title: 'ROHIS Anggota', description: 'Daftar sekolah anggota', icon: School },
    { to: '/contact', title: 'Kontak', description: 'Hubungi pengurus', icon: MessageCircle },
];

function ExploreLinks() {
    const count = EXPLORE_LINKS.length;
    const [active, setActive] = useState(1);
    const gesture = useRef(null);
    const suppressClickUntil = useRef(0);
    const wrap = (index) => (index + count) % count;
    const slide = (direction) => setActive((index) => wrap(index + direction));
    const positionOf = (index) => {
        const distance = wrap(index - active);
        return distance > count / 2 ? distance - count : distance;
    };

    function beginSwipe(event) {
        if (!event.isPrimary || event.button !== 0) return;
        gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false };
    }

    function moveSwipe(event) {
        const start = gesture.current;
        if (!start || start.id !== event.pointerId) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (!start.horizontal) {
            if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
                gesture.current = null;
                return;
            }
            if (Math.abs(dx) < 9 || Math.abs(dx) <= Math.abs(dy)) return;
            start.horizontal = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            event.currentTarget.dataset.dragging = 'true';
        }
        const limit = Math.min(event.currentTarget.clientWidth * .26, 140);
        event.currentTarget.style.setProperty('--explore-drag', `${Math.max(-limit, Math.min(limit, dx * .65))}px`);
    }

    function endSwipe(event, cancelled = false) {
        const start = gesture.current;
        if (!start || start.id !== event.pointerId) return;
        gesture.current = null;
        if (start.horizontal) {
            suppressClickUntil.current = performance.now() + 350;
            const dx = event.clientX - start.x;
            if (!cancelled && Math.abs(dx) >= 38) slide(dx < 0 ? 1 : -1);
        }
        delete event.currentTarget.dataset.dragging;
        event.currentTarget.style.removeProperty('--explore-drag');
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    }

    return (
        <nav className="rk-container rk-home-explore" id="jelajahi-rohis" aria-labelledby="home-explore-title">
            <div className="rk-home-explore-header">
                <h2 id="home-explore-title">Jelajahi ROHIS Banyumas</h2>
            </div>
            <div className="rk-home-explore-carousel" role="region" aria-roledescription="carousel" aria-label="Direktori halaman ROHIS">
                <button type="button" className="rk-home-explore-arrow rk-home-explore-arrow--prev" aria-label="Geser ke kiri" aria-controls="home-explore-links" onClick={() => slide(-1)}>
                    <ChevronLeft size={23} aria-hidden="true" />
                </button>
                <div className="rk-home-explore-stage" onPointerDown={beginSwipe} onPointerMove={moveSwipe}
                    onPointerUp={endSwipe} onPointerCancel={(event) => endSwipe(event, true)}
                    onLostPointerCapture={(event) => endSwipe(event, true)}
                    onDragStart={(event) => event.preventDefault()}
                    onClickCapture={(event) => {
                        if (performance.now() < suppressClickUntil.current) {
                            event.preventDefault(); event.stopPropagation(); suppressClickUntil.current = 0;
                        }
                    }}
                    onKeyDown={(event) => {
                        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                            event.preventDefault(); slide(event.key === 'ArrowRight' ? 1 : -1);
                        }
                    }}>
                    <ul className="rk-home-explore-links" id="home-explore-links">
                        {EXPLORE_LINKS.map(({ to, title, description, icon: Icon }, index) => {
                            const position = positionOf(index);
                            const visible = Math.abs(position) <= 1;
                            return (
                                <li key={to} className="rk-home-explore-card" data-position={position} data-visible={visible}
                                    style={{ '--explore-position': position }} aria-hidden={!visible}>
                                    <Link to={to} className="rk-home-explore-link" tabIndex={visible ? 0 : -1}
                                        aria-label={position === 0 ? `Buka halaman ${title}` : `Pilih ${title}`}
                                        onClick={(event) => {
                                            if (position !== 0 && !event.target.closest('.rk-home-explore-cta')) {
                                                event.preventDefault(); setActive(index);
                                            }
                                        }}>
                                        <span className="rk-home-explore-icon"><Icon size={25} strokeWidth={1.9} aria-hidden="true" /></span>
                                        <span className="rk-home-explore-label"><strong>{title}</strong><span>{description}</span></span>
                                        <span className="rk-home-explore-cta">Buka halaman <ArrowRight size={17} aria-hidden="true" /></span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </div>
                <button type="button" className="rk-home-explore-arrow rk-home-explore-arrow--next" aria-label="Geser ke kanan" aria-controls="home-explore-links" onClick={() => slide(1)}>
                    <ChevronRight size={23} aria-hidden="true" />
                </button>
                <div className="rk-home-explore-dots" aria-label="Pilih halaman">
                    {EXPLORE_LINKS.map(({ title, to }, index) => (
                        <button type="button" key={to} aria-label={`Tampilkan ${title}`} aria-current={index === active ? 'true' : undefined} onClick={() => setActive(index)}><span /></button>
                    ))}
                </div>
                <span className="rk-home-explore-status" aria-live="polite">{EXPLORE_LINKS[active].title}, {active + 1} dari {count}</span>
            </div>
        </nav>
    );
}

const DEFAULT_HERO = {
    badge: 'Forum Komunikasi ROHIS Kabupaten Banyumas',
    titleLine1: 'Satu ukhuwah.',
    titleLine2: 'Banyak langkah kebaikan.',
    subtitle:
        'Ruang bertumbuh bagi pelajar Muslim SMA, SMK, dan MA di Banyumas untuk belajar, berjejaring, dan menghadirkan karya yang bermanfaat.',
    ctaPrimaryText: 'Mengenal ROKABA',
    ctaPrimaryLink: '/about',
    ctaSecondaryText: 'Jelajahi program',
    ctaSecondaryLink: '/about#program',
    backgroundImage: '/documentation/01-kebersamaan.jpg',
    captionTitle: 'Dokumentasi kebersamaan kader ROKABA',
    captionSub: 'SMAN 1 Baturraden',
};

const DEFAULT_STATS = [
    { value: '17', suffix: '', label: 'Sekolah anggota', icon: School },
    { value: '45', suffix: '', label: 'Pengurus', icon: Users },
    { value: '5', suffix: '', label: 'Divisi', icon: Layers },
    { value: '2017', suffix: '', label: 'Tahun berdiri', icon: CalendarCheck },
];

const STAT_ICONS = [School, Users, Layers, CalendarCheck];

const DEFAULT_LEADERS = [
    {
        id: 'ketum',
        role: 'Ketua Umum',
        name: 'M. Rayyan Alfarabi',
        period: 'Periode 2025/2026',
        school: 'SMAN 1 Purwokerto',
        photo: '',
        salutationOpen: "Assalamu'alaikum warahmatullahi wabarakatuh.",
        paragraphs: [
            'Segala puji bagi Allah SWT yang mempertemukan kita dalam ukhuwah yang hangat. Di ROHIS Kabupaten Banyumas, kami percaya bahwa setiap pelajar memiliki potensi untuk tumbuh menjadi pribadi yang berilmu, beradab, dan bermanfaat bagi lingkungannya.',
            'Melalui kolaborasi lintas sekolah, kajian, kaderisasi, dan aksi kepedulian, kami ingin menghadirkan ruang belajar yang ramah, tertib, dan relevan dengan dunia pelajar hari ini. Mari berjalan bersama, saling menguatkan, dan menyalakan kebaikan dari sekolah kita masing-masing.',
        ],
        salutationClose: "Wassalamu'alaikum warahmatullahi wabarakatuh.",
    },
    {
        id: 'akhwat',
        role: 'Ketua Akhwat',
        name: 'Neesa Azkia Shafa',
        period: 'Periode 2025/2026',
        school: 'SMAN 1 Purwokerto',
        photo: '/documentation/06-ketua-akhwat.jpg',
        salutationOpen: "Assalamu'alaikum warahmatullahi wabarakatuh.",
        paragraphs: [
            'Alhamdulillah, kemuslimahan ROKABA hadir sebagai ruang aman dan suportif bagi pelajar putri Muslimah di Kabupaten Banyumas untuk bertumbuh dalam ilmu, adab, serta kepemimpinan yang santun.',
            'Semoga setiap perjumpaan, halaqah belajar, dan karya kolaborasi yang kita rangkai bersama menjadi jejak kebaikan yang menguatkan langkah kita di sekolah maupun masyarakat.',
        ],
        salutationClose: "Wassalamu'alaikum warahmatullahi wabarakatuh.",
    },
    {
        id: 'ikhwan',
        role: 'Ketua Ikhwan',
        name: 'Muhammad Raif Ramadhan',
        period: 'Periode 2025/2026',
        school: 'SMAN 2 Purwokerto',
        photo: '',
        salutationOpen: "Assalamu'alaikum warahmatullahi wabarakatuh.",
        paragraphs: [
            'Ukhuwah antar pelajar di Banyumas tumbuh kuat ketika kita saling hadir, mendengar, dan bergerak bersama. Koordinasi lapangan dan pembinaan kader ikhwan terus kami arahkan agar setiap ROHIS sekolah memiliki teman seperjalanan.',
            'Mari jadikan masa putih abu-abu ini sebagai waktu terbaik untuk menempa karakter, memperluas jejaring kebaikan, dan menghadirkan manfaat nyata.',
        ],
        salutationClose: "Wassalamu'alaikum warahmatullahi wabarakatuh.",
    },
];

const DEFAULT_ABOUT_SUMMARY = {
    sectionTitle: 'Tentang ROKABA',
    intro:
        'Forum Komunikasi ROHIS Kabupaten Banyumas (ROKABA) adalah wadah kolaborasi ROHIS di tingkat SMA, SMK, dan MA se-Kabupaten Banyumas.',
    paragraph:
        'Sejak dirintis pada 2017, ROKABA berkomitmen menjadi ruang silaturahmi, berbagi inspirasi, menguatkan kapasitas pelajar Muslim, serta mendorong lahirnya program-program kebaikan yang berdampak di sekolah dan masyarakat.',
    image: '/documentation/02-muskerda.jpg',
    values: [
        {
            title: 'Ukhuwah Lintas Sekolah',
            desc: 'Menghubungkan 17 ROHIS sekolah agar saling bertukar gagasan dan bergerak bersama.',
        },
        {
            title: 'Kaderisasi Beradab',
            desc: 'Menumbuhkan kepemimpinan pelajar yang santun, amanah, dan siap berkontribusi.',
        },
    ],
};

function tiltCover(event) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const frame = event.currentTarget;
    const bounds = frame.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    frame.style.setProperty('--cover-yaw', `${x * 4}deg`);
    frame.style.setProperty('--cover-pitch', `${y * -3}deg`);
}

function resetCover(event) {
    event.currentTarget.style.removeProperty('--cover-yaw');
    event.currentTarget.style.removeProperty('--cover-pitch');
}

export default function Home() {
    const { cms } = useData();
    const [activeLeaderIdx, setActiveLeaderIdx] = useState(0);
    const leaderPortrait = useRef(null);
    const leaderMotion = useRef(null);

    useEffect(() => () => leaderMotion.current?.cancel(), []);

    const hero = {
        ...DEFAULT_HERO,
        ...(cms?.homeHero || {}),
    };
    const heroPhoto = resolvePhotoUrl(
        cms?.homeHero?.backgroundImage,
        DEFAULT_HERO.backgroundImage
    );

    const stats =
        Array.isArray(cms?.homeStats) && cms.homeStats.length > 0
            ? cms.homeStats
            : DEFAULT_STATS;

    // Build the 3 leaders list from CMS + defaults, preserving real names & photos
    const cmsLeaders = cms?.homeWelcome?.leaders;
    const leaders = DEFAULT_LEADERS.map((def, idx) => {
        const custom = Array.isArray(cmsLeaders) ? cmsLeaders[idx] : null;
        let photoRaw = custom?.photo || def.photo;
        // Ensure Ketua Akhwat always has her authentic portrait available
        if (def.id === 'akhwat' && (!photoRaw || photoRaw === '1RBwhz_vc2aPWPjAIdGpKR8YnMXOVBDCA')) {
            photoRaw = '/documentation/06-ketua-akhwat.jpg';
        }
        return {
            ...def,
            name: custom?.name || def.name,
            role: custom?.role || def.role,
            school: custom?.school || def.school,
            period: cms?.settings?.period ? `Periode ${cms.settings.period}` : def.period,
            salutationOpen: cms?.homeWelcome?.greeting || def.salutationOpen,
            salutationClose: cms?.homeWelcome?.closingGreeting || def.salutationClose,
            photo: resolvePhotoUrl(photoRaw, def.photo),
            paragraphs:
                Array.isArray(custom?.paragraphs) && custom.paragraphs.length > 0
                    ? custom.paragraphs
                    : def.paragraphs,
        };
    });

    const activeLeader = leaders[activeLeaderIdx] || leaders[0];

    const aboutData = {
        ...DEFAULT_ABOUT_SUMMARY,
        ...(cms?.homeAbout || {}),
    };
    const aboutPhoto = resolvePhotoUrl(
        cms?.homeAbout?.image,
        DEFAULT_ABOUT_SUMMARY.image
    );

    const eventsList = Array.isArray(cms?.events) ? cms.events : [];

    const ctaData = {
        title: cms?.homeCta?.title || 'Mari tumbuh dan bergerak bersama.',
        description:
            cms?.homeCta?.description ||
            'Terbuka untuk kolaborasi antar-ROHIS sekolah, kunjungan belajar, dan komunikasi kegiatan pelajar di Kabupaten Banyumas.',
        primaryText: cms?.homeCta?.primaryText || 'Hubungi sekretariat',
        primaryLink: cms?.homeCta?.primaryLink || '/contact',
        secondaryText: cms?.homeCta?.secondaryText || 'Lihat ROHIS sekolah',
        secondaryLink: cms?.homeCta?.secondaryLink || '/schools',
    };

    function changeLeader(index) {
        if (index === activeLeaderIdx) return;
        const portrait = leaderPortrait.current;
        leaderMotion.current?.cancel();

        if (!portrait?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setActiveLeaderIdx(index);
            return;
        }

        const outgoing = portrait.animate([
            { transform: 'none' },
            { transform: 'perspective(1100px) rotateY(-82deg)' },
        ], { duration: 120, easing: 'ease-in', fill: 'forwards' });
        leaderMotion.current = outgoing;
        outgoing.onfinish = () => {
            if (leaderMotion.current !== outgoing) return;
            flushSync(() => setActiveLeaderIdx(index));
            leaderMotion.current = portrait.animate([
                { transform: 'perspective(1100px) rotateY(82deg)' },
                { transform: 'none' },
            ], { duration: 265, easing: 'cubic-bezier(.16,1,.3,1)' });
            outgoing.cancel();
        };
    }

    return (
        <div className="rk-page">
            {/* 1. HERO SECTION */}
            <section className="rk-hero-section rk-home-cover" data-scene="welcome">
                <div className="rk-container">
                    <div className="rk-hero-grid">
                        <div className="rk-hero-copy">
                            <Eyebrow>{hero.badge}</Eyebrow>
                            <h1 className="rk-hero-title">
                                {hero.titleLine1}
                                <span className="rk-accent-line">{hero.titleLine2}</span>
                            </h1>
                            <p className="rk-hero-subtitle">{hero.subtitle}</p>

                            <div className="rk-hero-actions">
                                <PrimaryButton to={hero.ctaPrimaryLink || '/about'}>
                                    <span>{hero.ctaPrimaryText || 'Mengenal ROKABA'}</span>
                                    <ArrowRight size={17} />
                                </PrimaryButton>
                                <SecondaryButton to={hero.ctaSecondaryLink || '/about#program'}>
                                    <span>{hero.ctaSecondaryText || 'Jelajahi program'}</span>
                                    <ArrowRight size={16} />
                                </SecondaryButton>
                            </div>
                        </div>

                        <div className="rk-hero-visual" onPointerMove={tiltCover} onPointerLeave={resetCover}>
                            <FramedPhoto
                                src={heroPhoto}
                                alt="Dokumentasi kebersamaan kader ROKABA"
                                captionTitle={hero.captionTitle}
                                captionSub={hero.captionSub}
                                eager
                                aspectRatio="16 / 10.8"
                            />
                        </div>
                    </div>

                    {/* 2. RINGKASAN ORGANISASI (4 STATISTIK CAPSULE BAR) */}
                    <div className="rk-stats-capsule-bar" aria-label="Ringkasan organisasi ROKABA">
                        {stats.map((stat, idx) => {
                            const IconComponent = stat.icon || STAT_ICONS[idx % STAT_ICONS.length];
                            return (
                                <div key={idx} className="rk-stats-capsule-item">
                                    <span className="rk-stats-capsule-icon" aria-hidden="true">
                                        <IconComponent size={20} />
                                    </span>
                                    <div className="rk-stats-capsule-copy">
                                        <strong>
                                            {stat.value}
                                            {stat.suffix || ''}
                                        </strong>
                                        <span>{stat.label}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            <div className="rk-home-flow" data-scene="calm">
                <section className="rk-section rk-welcome-letter" id="sambutan" aria-labelledby="sambutan-title">
                    <div className="rk-container">
                        <header className="rk-welcome-heading">
                            <div>
                                <h2 className="rk-section-title" id="sambutan-title">
                                    {cms?.homeWelcome?.title || 'Sambutan pengurus'}
                                </h2>
                                <p>{cms?.settings?.orgName || 'ROHIS Kabupaten Banyumas'}</p>
                            </div>
                            <p>{activeLeader.period}</p>
                        </header>

                        <div className="rk-welcome-grid">
                            <div className="rk-welcome-people">
                                <div ref={leaderPortrait} className="rk-welcome-flip">
                                    <FramedPhoto
                                        key={activeLeader.id}
                                        className="rk-flow-glass rk-welcome-portrait"
                                        src={activeLeader.photo}
                                        alt={activeLeader.name}
                                        aspectRatio="1 / 1.08"
                                        captionTitle={activeLeader.name}
                                        captionSub={activeLeader.role}
                                        fallback={
                                            <div className="rk-welcome-monogram" aria-hidden="true">
                                                {activeLeader.name.trim().split(/\s+/).slice(-2).map(word => word[0]).join('')}
                                            </div>
                                        }
                                    />
                                </div>
                                <div
                                    className="rk-welcome-selector"
                                    role="group"
                                    aria-label="Pilih sambutan pengurus"
                                >
                                    {leaders.map((leader, idx) => (
                                        <button
                                            key={leader.id}
                                            type="button"
                                            aria-pressed={idx === activeLeaderIdx}
                                            aria-controls="sambutan-content"
                                            onClick={() => changeLeader(idx)}
                                        >
                                            {leader.role}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <article className="rk-flow-glass rk-welcome-pane" id="sambutan-content" aria-labelledby="sambutan-role">
                                <h3 className="rk-welcome-role" id="sambutan-role" aria-live="polite">
                                    Sambutan {activeLeader.role}
                                </h3>
                                <div className="rk-sambutan-body rk-motion-content" key={activeLeader.id}>
                                    <p className="rk-salutation">{activeLeader.salutationOpen}</p>
                                    {activeLeader.paragraphs.map((paragraph, pIdx) => (
                                        <p key={pIdx}>{paragraph}</p>
                                    ))}
                                    <p className="rk-salutation-close">{activeLeader.salutationClose}</p>
                                    <div className="rk-welcome-byline">
                                        <strong>{activeLeader.name}</strong>
                                        <span>{activeLeader.school}</span>
                                    </div>
                                </div>

                                <footer className="rk-welcome-actions">
                                    <Link to="/about#pengurus">Kenali pengurus</Link>
                                    <button type="button" className="rk-btn-primary" onClick={() => changeLeader((activeLeaderIdx + 1) % leaders.length)}>
                                        <span>Sambutan berikutnya</span>
                                        <ArrowRight size={16} aria-hidden="true" />
                                    </button>
                                </footer>
                            </article>
                        </div>
                    </div>
                </section>

                <section className="rk-section rk-home-profile" aria-labelledby="home-profile-title">
                    <div className="rk-container">
                        <h2 className="rk-section-title" id="home-profile-title">{aboutData.sectionTitle}</h2>
                        <div className="rk-about-preview-grid">
                            <FramedPhoto
                                src={aboutPhoto}
                                alt="Musyawarah dan kolaborasi pengurus ROKABA"
                                className="rk-flow-glass rk-profile-photo"
                                aspectRatio="16 / 10"
                            />

                            <div className="rk-about-preview-copy">
                                <p className="rk-lead-text">{aboutData.intro}</p>
                                <p className="rk-body-text">{aboutData.paragraph}</p>

                                <div className="rk-about-values-grid">
                                    {(aboutData.values || DEFAULT_ABOUT_SUMMARY.values).map(
                                        (val, idx) => (
                                            <SoftCard key={idx} className="rk-mini-value-card">
                                                <strong>{val.title}</strong>
                                                <p>{val.desc}</p>
                                            </SoftCard>
                                        )
                                    )}
                                </div>

                                <div className="rk-profile-actions">
                                    <PrimaryButton to="/about">
                                        <span>Pelajari profil ROKABA</span>
                                        <ArrowRight size={16} aria-hidden="true" />
                                    </PrimaryButton>
                                    <SecondaryButton to="/about#pengurus">
                                        <span>Direktori pengurus</span>
                                    </SecondaryButton>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>

            {/* 6. CUPLIKAN AGENDA & KAJIAN (CAROUSEL 3 KARTU) */}
            <FeatureCarousel
                id="agenda-terdekat"
                variant="agenda"
                eyebrow={cms?.sectionHeaders?.events?.tag || "Jadwal Terdekat"}
                title={cms?.sectionHeaders?.events?.title || 'Agenda & kegiatan bersama'}
                description={
                    cms?.sectionHeaders?.events?.description ||
                    'Ikuti kajian pelajar, pelatihan kepemimpinan, musyawarah kerja, dan aksi kolaborasi terdekat.'
                }
                ctaHref="/agenda"
                ctaLabel={cms?.sectionHeaders?.events?.linkText || 'Lihat kalender agenda'}
                items={eventsList}
            />

            <ExploreLinks />

            {/* 7. PENUTUP / AJAKAN KOLABORASI */}
            <section className="rk-section">
                <div className="rk-container">
                    <SoftCard className="rk-cta-card">
                        <div style={{ maxWidth: 620 }}>
                            <Eyebrow>Kolaborasi & Silaturahmi</Eyebrow>
                            <h2>{ctaData.title}</h2>
                            <p>{ctaData.description}</p>
                        </div>
                        <div className="rk-cta-actions">
                            <PrimaryButton to={ctaData.primaryLink}>
                                <span>{ctaData.primaryText}</span>
                                <ArrowRight size={16} />
                            </PrimaryButton>
                            <SecondaryButton to={ctaData.secondaryLink}>
                                <span>{ctaData.secondaryText}</span>
                            </SecondaryButton>
                        </div>
                    </SoftCard>
                </div>
            </section>
        </div>
    );
}
