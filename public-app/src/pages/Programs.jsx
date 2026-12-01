import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
    Users,
    Sparkles,
    Share2,
    PenTool,
    HeartHandshake,
    CheckCircle2,
    ArrowRight,
    Award,
    Compass,
    Heart,
    ChevronDown,
    ChevronRight,
} from 'lucide-react';
import {
    Eyebrow,
    FramedPhoto,
    GlassChip,
    PrimaryButton,
    SoftCard,
} from '../components/ui/SoftUI';

const PILLARS = [
    {
        id: 'pembinaan',
        label: 'Pembinaan',
        shortDesc: 'Ruhiyah, adab, dan literasi keislaman pelajar.',
        spotlightTitle: 'Program Pembinaan & Dakwah',
        desc: 'Halaqah belajar, mentoring sebaya, kajian pelajar, dan pembiasaan adab yang ramah bagi siswa SMA, SMK, dan MA.',
        highlights: [
            'Kajian rutin pelajar lintas sekolah',
            'Mentoring adab & pendampingan ROHIS',
            'Karya literasi dakwah harian',
        ],
        photo: '/documentation/03-kajian.jpg',
        captionTitle: 'Kajian & pembinaan pelajar',
        captionSub: 'Pendampingan ruhiyah lintas sekolah',
        icon: Heart,
    },
    {
        id: 'kepemimpinan',
        label: 'Kepemimpinan',
        shortDesc: 'Manajemen organisasi dan kaderisasi pengurus.',
        spotlightTitle: 'Kaderisasi & Kepemimpinan Pelajar',
        desc: 'Menempa kapasitas manajemen organisasi, komunikasi publik, musyawarah kerja, dan regenerasi pengurus ROHIS sekolah yang tertib serta amanah.',
        highlights: [
            'Latihan Dasar Kepemimpinan (LDK) ROHIS',
            'Musyawarah Kerja Daerah (Muskerda)',
            'Workshop manajemen program & media',
        ],
        photo: '/documentation/02-muskerda.jpg',
        captionTitle: 'Musyawarah & latihan kepemimpinan',
        captionSub: 'Penguatan kapasitas pengurus ROHIS',
        icon: Compass,
    },
    {
        id: 'kepedulian',
        label: 'Kepedulian',
        shortDesc: 'Kolaborasi sosial dan kontribusi nyata di masyarakat.',
        spotlightTitle: 'Aksi Kepedulian & Kolaborasi Sosial',
        desc: 'Menggerakkan solidaritas pelajar Banyumas melalui bakti sosial, kolaborasi lingkungan, dan ruang silaturahmi yang memberi manfaat langsung.',
        highlights: [
            'Aksi sosial & kemanusiaan pelajar',
            'Kolaborasi lintas komunitas Banyumas',
            'Kemandirian program & kewirausahaan muda',
        ],
        photo: '/documentation/04-kegiatan.jpg',
        captionTitle: 'Kebersamaan & kolaborasi kader',
        captionSub: 'Aksi nyata pelajar Muslim Banyumas',
        icon: Users,
    },
];

const DEFAULT_DIVISIONS = [
    {
        id: 'sdm',
        code: 'SDM',
        name: 'Pengembangan Sumber Daya Manusia',
        summary:
            'Berfokus pada kaderisasi, penjagaan semangat pengurus, pelatihan kepemimpinan, dan penguatan kapasitas anggota ROHIS.',
        programs: [
            'Kaderisasi dan pembinaan pengurus',
            'Pelatihan kepemimpinan pelajar',
            'Pendampingan keaktifan anggota',
        ],
        icon: Users,
    },
    {
        id: 'dakwah',
        code: 'Dakwah',
        name: 'Syiar & Pembinaan Keislaman',
        summary:
            'Menggerakkan kajian pelajar, penguatan ruhiyah, syiar hari besar Islam, dan ruang diskusi keislaman yang sejuk.',
        programs: [
            'Kajian pelajar lintas sekolah',
            'Penguatan adab dan ibadah harian',
            'Konten pengingat kebaikan',
        ],
        icon: Sparkles,
    },
    {
        id: 'jurnalistik',
        code: 'Jurnalistik',
        name: 'Media, Literasi & Dokumentasi',
        summary:
            'Mengelola publikasi kreatif, dokumentasi visual kegiatan, penulisan berita, serta syiar digital ROKABA.',
        programs: [
            'Dokumentasi kegiatan dan galeri',
            'Publikasi berita dan artikel pelajar',
            'Pengelolaan identitas visual',
        ],
        icon: PenTool,
    },
    {
        id: 'humas',
        code: 'HUMAS',
        name: 'Hubungan Masyarakat & Jejaring',
        summary:
            'Menjaga komunikasi dengan 17 ROHIS sekolah anggota, kemitraan eksternal, dan silaturahmi antar-komunitas pelajar.',
        programs: [
            'Komunikasi 17 ROHIS sekolah anggota',
            'Silaturahmi dan kolaborasi kegiatan',
            'Koordinasi informasi eksternal',
        ],
        icon: Share2,
    },
    {
        id: 'danus',
        code: 'DANUS',
        name: 'Dana & Usaha Kemandirian',
        summary:
            'Mendorong kemandirian finansial organisasi melalui wirausaha pelajar yang halal, kreatif, dan mendukung keberlanjutan program.',
        programs: [
            'Dukungan kemandirian kegiatan',
            'Pengelolaan usaha kreatif organisasi',
            'Kemitraan pendukung program',
        ],
        icon: HeartHandshake,
    },
];

const RBC_COMPETITIONS = [
    "Da'i Muda",
    'MTQ',
    'Nasyid',
    'Poster Dakwah',
    'CCAI',
];

function DivisionPrograms({ divisions }) {
    const [openId, setOpenId] = useState(divisions[0].id);
    const gridRef = useRef(null);
    const openPanel = useRef(null);
    const origin = useRef(null);
    const baseId = useId();

    useLayoutEffect(() => {
        const from = origin.current;
        origin.current = null;
        const panel = openPanel.current;
        if (!from || !panel?.animate) return;
        const to = panel.getBoundingClientRect();
        if (!to.width || !to.height) return;

        const bloom = panel.animate([
            {
                transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
                opacity: .42,
            },
            { transform: 'none', opacity: 1 },
        ], { duration: 490, easing: 'cubic-bezier(.2,.82,.2,1)' });
        const content = panel.querySelector('.rk-division-detail').animate([
            { opacity: 0, transform: 'translateY(8px)' },
            { opacity: 0, transform: 'translateY(8px)', offset: .34 },
            { opacity: 1, transform: 'none' },
        ], { duration: 490, easing: 'ease-out' });
        return () => { bloom.cancel(); content.cancel(); };
    }, [openId]);

    useEffect(() => {
        const grid = gridRef.current;
        const touchMotion = window.matchMedia('(hover: none) and (prefers-reduced-motion: no-preference)');
        let frame = 0;
        const update = () => {
            frame = 0;
            const panel = openPanel.current;
            if (!panel || !touchMotion.matches) return;
            const bounds = panel.getBoundingClientRect();
            const distance = (bounds.top + bounds.height / 2) / window.innerHeight - .5;
            grid.style.setProperty('--division-scroll-y', `${Math.max(-16, Math.min(16, distance * 32))}px`);
        };
        const schedule = () => {
            if (touchMotion.matches && !frame) frame = requestAnimationFrame(update);
        };
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        touchMotion.addEventListener('change', schedule);
        schedule();
        return () => {
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            touchMotion.removeEventListener('change', schedule);
            cancelAnimationFrame(frame);
        };
    }, [openId]);

    function selectDivision(event, id) {
        if (id === openId) return;
        if (window.matchMedia('(min-width: 801px) and (prefers-reduced-motion: no-preference)').matches) {
            origin.current = event.currentTarget.getBoundingClientRect();
        }
        setOpenId(id);
    }

    function moveLight(event) {
        if (event.pointerType !== 'mouse' || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
        const panel = event.currentTarget;
        const bounds = panel.getBoundingClientRect();
        panel.style.setProperty('--division-light-x', `${(event.clientX - bounds.left - bounds.width / 2) * .045}px`);
        panel.style.setProperty('--division-light-y', `${(event.clientY - bounds.top - bounds.height / 2) * .055}px`);
    }

    function resetLight(event) {
        event.currentTarget.style.removeProperty('--division-light-x');
        event.currentTarget.style.removeProperty('--division-light-y');
    }

    return (
        <div ref={gridRef} className="rk-division-grid">
            {divisions.map(({ id, code, name, summary, programs, icon: Icon }, index) => {
                const isOpen = openId === id;
                const buttonId = `${baseId}-${id}`;
                const panelId = `${buttonId}-detail`;
                return (
                    <div key={id} className="rk-division-item" style={{ '--division-row': index + 1 }}>
                        <button
                            id={buttonId}
                            type="button"
                            className="rk-division-toggle"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={(event) => selectDivision(event, id)}
                        >
                            <span className="rk-division-icon"><Icon size={22} aria-hidden="true" /></span>
                            <span>{code}</span>
                            <ChevronRight size={18} className="rk-division-arrow" aria-hidden="true" />
                            <ChevronDown size={18} className="rk-division-chevron" aria-hidden="true" />
                        </button>
                        <div
                            id={panelId}
                            className="rk-division-panel"
                            ref={isOpen ? openPanel : null}
                            role="region"
                            aria-labelledby={buttonId}
                            inert={!isOpen}
                            onPointerMove={moveLight}
                            onPointerLeave={resetLight}
                        >
                            <div className="rk-division-clip">
                                <div className="rk-division-detail">
                                    <div className="rk-division-detail-head">
                                        <span className="rk-division-icon"><Icon size={29} aria-hidden="true" /></span>
                                        <div>
                                            <h3>{name}</h3>
                                        </div>
                                    </div>
                                    <p className="rk-division-summary">{summary}</p>
                                    <ul className="rk-division-list">
                                        {programs.map((program) => (
                                            <li key={program}>
                                                <CheckCircle2 size={17} aria-hidden="true" />
                                                <span>{program}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export default function Programs({ cms }) {
    const [activePillar, setActivePillar] = useState('pembinaan');

    const selectedPillar =
        PILLARS.find((p) => p.id === activePillar) || PILLARS[0];

    const divisions = DEFAULT_DIVISIONS.map((def, idx) => {
        const cmsDiv = Array.isArray(cms?.homePrograms)
            ? cms.homePrograms.find(
                  (d) =>
                      (d.title || '').toLowerCase().includes(def.code.toLowerCase()) ||
                      (d.name || '').toLowerCase().includes(def.code.toLowerCase())
              ) || cms.homePrograms[idx]
            : null;
        return {
            ...def,
            summary: cmsDiv?.description || def.summary,
        };
    });

    return (
        <section id="program" aria-labelledby="program-title">
            {/* 1. HEADER & 3 PILAR GERAK + SPOTLIGHT BERGAMBAR */}
            <section className="rk-section">
                <div className="rk-container">
                    <div className="rk-section-head">
                        <div>
                            <Eyebrow>Gerak & Kaderisasi</Eyebrow>
                            <h2 id="program-title" className="rk-section-title">Program & Kaderisasi</h2>
                            <p className="rk-page-lead" style={{ marginTop: 12 }}>
                                Tiga pilar gerak dan lima divisi yang saling menguatkan
                                pelajar Muslim di Kabupaten Banyumas.
                            </p>
                        </div>
                    </div>

                    <div
                        className="rk-pillar-tabs"
                        role="tablist"
                        aria-label="Pilar program ROKABA"
                    >
                        {PILLARS.map((pillar) => {
                            const Icon = pillar.icon;
                            const active = pillar.id === activePillar;
                            return (
                                <button
                                    key={pillar.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    className={`rk-pillar-tab ${active ? 'is-active' : ''}`}
                                    onClick={() => setActivePillar(pillar.id)}
                                >
                                    <span className="rk-pillar-tab-icon">
                                        <Icon size={18} />
                                    </span>
                                    <span className="rk-pillar-tab-copy">
                                        <strong>{pillar.label}</strong>
                                        <small>{pillar.shortDesc}</small>
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <SoftCard className="rk-pillar-spotlight rk-pillar-spotlight--v3">
                        <div className="rk-pillar-spotlight-copy">
                            <GlassChip>Pilar {selectedPillar.label}</GlassChip>
                            <h2 style={{ marginTop: 12 }}>
                                {selectedPillar.spotlightTitle}
                            </h2>
                            <p style={{ marginTop: 10 }}>{selectedPillar.desc}</p>

                            <ul className="rk-pillar-highlights" style={{ marginTop: 18 }}>
                                {selectedPillar.highlights.map((item, i) => (
                                    <li key={i}>
                                        <CheckCircle2 size={17} />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>

                            <div style={{ marginTop: 22 }}>
                                <PrimaryButton to="/agenda">
                                    <span>Lihat kegiatan</span>
                                    <ArrowRight size={16} />
                                </PrimaryButton>
                            </div>
                        </div>

                        <div className="rk-pillar-spotlight-media">
                            <FramedPhoto
                                src={selectedPillar.photo}
                                alt={selectedPillar.spotlightTitle}
                                captionTitle={selectedPillar.captionTitle}
                                captionSub={selectedPillar.captionSub}
                                aspectRatio="16 / 10.2"
                            />
                        </div>
                    </SoftCard>
                </div>
            </section>

            <section className="rk-section rk-division-section" aria-labelledby="division-program-title">
                <div className="rk-container">
                    <div className="rk-division-heading">
                        <span className="rk-brass-Rule" aria-hidden="true" />
                        <h2 className="rk-section-title" id="division-program-title">
                            Program kerja 5 divisi utama
                        </h2>
                        <p className="rk-section-desc">
                            Setiap divisi menjalankan program kerja untuk mendukung
                            pertumbuhan kader dan ROHIS sekolah.
                        </p>
                    </div>
                    <DivisionPrograms divisions={divisions} />
                </div>
            </section>

            {/* 3. SOROTAN KEGIATAN BESAR (RBC x PECETIKAH BANNER) */}
            <section className="rk-section">
                <div className="rk-container">
                    <SoftCard className="rk-flagship-banner-v3">
                        <div className="rk-flagship-banner-left">
                            <div className="rk-flagship-banner-title-row">
                                <span className="rk-service-icon-badge rk-service-icon-badge--lg">
                                    <Award size={22} />
                                </span>
                                <div>
                                    <Eyebrow>Sorotan Kegiatan Tahunan</Eyebrow>
                                    <h2 style={{ marginTop: 6 }}>RBC × PECETIKAH</h2>
                                </div>
                            </div>
                            <p className="rk-flagship-banner-desc">
                                Ruang syiar, kompetisi sehat, dan kolaborasi karya pelajar
                                Muslim se-Kabupaten Banyumas.
                            </p>
                            <div className="rk-flagship-pills-row">
                                {RBC_COMPETITIONS.map((comp) => (
                                    <span key={comp} className="rk-flagship-comp-pill">
                                        <Sparkles size={13} />
                                        <span>{comp}</span>
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="rk-flagship-banner-right">
                            <PrimaryButton to="/agenda">
                                <span>Lihat agenda</span>
                                <ArrowRight size={16} />
                            </PrimaryButton>
                        </div>
                    </SoftCard>
                </div>
            </section>
        </section>
    );
}
