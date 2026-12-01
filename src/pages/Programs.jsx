import React, { useId, useLayoutEffect, useRef, useState } from 'react';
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
    Maximize2,
    X,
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

function DivisionContent({ division, titleId }) {
    const Icon = division.icon;
    return (
        <div className="rk-division-detail">
            <div className="rk-division-detail-head">
                <span className="rk-division-icon"><Icon size={29} aria-hidden="true" /></span>
                <h3 id={titleId}>{division.name}</h3>
            </div>
            <p className="rk-division-summary">{division.summary}</p>
            <ul className="rk-division-list">
                {division.programs.map((program) => (
                    <li key={program}>
                        <CheckCircle2 size={17} aria-hidden="true" />
                        <span>{program}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

const divisionMotion = '(prefers-reduced-motion: no-preference)';

function divisionCardTransform(card, panel) {
    return 'translate(' + (card.left - panel.left) + 'px,' + (card.top - panel.top) + 'px) ' +
        'scale(' + (card.width / panel.width) + ',' + (card.height / panel.height) + ')';
}

function DivisionDialog({ division, trigger, onDismiss }) {
    const dialogRef = useRef(null);
    const barRef = useRef(null);
    const surfaceRef = useRef(null);
    const lightRef = useRef(null);
    const titleId = useId();

    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        const root = document.documentElement;
        const { overflowY, scrollbarGutter } = root.style;
        root.style.scrollbarGutter = 'stable';
        root.style.overflowY = 'hidden';
        dialog.showModal();
        if (dialog.animate && window.matchMedia(divisionMotion).matches) {
            dialog.animate([
                { transform: divisionCardTransform(trigger.getBoundingClientRect(), dialog.getBoundingClientRect()), opacity: .7 },
                { transform: 'none', opacity: 1 },
            ], { duration: 560, easing: 'cubic-bezier(.18,.84,.24,1)' });
            surfaceRef.current.animate([
                { opacity: 0, transform: 'translateY(22px)' },
                { opacity: 0, transform: 'translateY(22px)', offset: .27 },
                { opacity: 1, transform: 'none' },
            ], { duration: 560, easing: 'ease-out' });
            lightRef.current.animate([
                { transform: 'translate(-82px,55px)' },
                { transform: 'none' },
            ], { duration: 770, easing: 'cubic-bezier(.18,.84,.24,1)' });
        }

        return () => {
            dialog.getAnimations?.({ subtree: true }).forEach((animation) => animation.cancel());
            if (dialog.open) dialog.close();
            root.style.overflowY = overflowY;
            root.style.scrollbarGutter = scrollbarGutter;
            if (trigger.isConnected) trigger.focus({ preventScroll: true });
        };
    }, [trigger]);

    function dismiss() {
        const dialog = dialogRef.current;
        if (dialog.hasAttribute('data-closing')) return;
        if (!dialog.animate || !window.matchMedia(divisionMotion).matches || !trigger.isConnected) {
            onDismiss();
            return;
        }

        const style = getComputedStyle(dialog);
        const from = {
            transform: style.transform,
            opacity: style.opacity,
            easing: 'cubic-bezier(.28,.64,.25,1)',
        };
        const backdropOpacity = getComputedStyle(dialog, '::backdrop').opacity;
        dialog.getAnimations().forEach((animation) => animation.cancel());
        const to = divisionCardTransform(trigger.getBoundingClientRect(), dialog.getBoundingClientRect());
        dialog.style.setProperty('--division-backdrop-opacity', backdropOpacity);
        dialog.dataset.closing = '';

        for (const part of [barRef.current, surfaceRef.current]) {
            const style = getComputedStyle(part);
            const visible = { transform: style.transform, opacity: style.opacity };
            part.getAnimations().forEach((animation) => animation.cancel());
            part.animate([visible, { transform: 'translateY(5px)', opacity: 0 }], {
                duration: 180,
                easing: 'ease-out',
                fill: 'forwards',
            });
        }

        const animation = dialog.animate([
            from,
            { transform: to, opacity: .46, offset: .76, easing: 'ease-out' },
            { transform: to, opacity: 0 },
        ], { duration: 540, fill: 'forwards' });
        animation.onfinish = onDismiss;
    }

    function moveLight(event) {
        const dialog = event.currentTarget;
        if (dialog.hasAttribute('data-closing') || !window.matchMedia(divisionMotion).matches) return;
        const bounds = dialog.getBoundingClientRect();
        const x = (event.clientX - bounds.left - bounds.width / 2) * .065;
        const y = (event.clientY - bounds.top - bounds.height / 2) * .075;
        dialog.style.setProperty('--division-light-x', Math.max(-40, Math.min(40, x)) + 'px');
        dialog.style.setProperty('--division-light-y', Math.max(-32, Math.min(32, y)) + 'px');
    }

    function resetLight(event) {
        const dialog = event.currentTarget;
        dialog.style.removeProperty('--division-light-x');
        dialog.style.removeProperty('--division-light-y');
    }

    return (
        <dialog
            ref={dialogRef}
            className="rk-division-dialog"
            aria-labelledby={titleId}
            onCancel={(event) => { event.preventDefault(); dismiss(); }}
            onClick={(event) => {
                if (event.target !== event.currentTarget) return;
                const bounds = event.currentTarget.getBoundingClientRect();
                if (event.clientX < bounds.left || event.clientX > bounds.right ||
                    event.clientY < bounds.top || event.clientY > bounds.bottom) dismiss();
            }}
            onPointerMove={moveLight}
            onPointerLeave={resetLight}
            onPointerCancel={resetLight}
        >
            <div ref={lightRef} className="rk-division-parallax" aria-hidden="true" />
            <div ref={barRef} className="rk-division-dialog-bar">
                <span>{division.code}</span>
                <button type="button" className="rk-division-close" aria-label="Tutup rincian divisi" onClick={dismiss} autoFocus>
                    <X size={23} aria-hidden="true" />
                </button>
            </div>
            <div
                ref={surfaceRef}
                className="rk-division-dialog-scroll"
                onScroll={(event) => {
                    const distance = Math.min(event.currentTarget.scrollTop * .24, 36);
                    dialogRef.current.style.setProperty('--division-scroll-y', distance + 'px');
                }}
            >
                <DivisionContent division={division} titleId={titleId} />
            </div>
        </dialog>
    );
}

function DivisionPrograms({ divisions }) {
    const [selectedId, setSelectedId] = useState(divisions[0].id);
    const [trigger, setTrigger] = useState(null);
    const selected = divisions.find((division) => division.id === selectedId) || divisions[0];

    return (
        <div className="rk-division-grid">
            {divisions.map(({ id, code, icon: Icon }, index) => (
                <button
                    key={id}
                    type="button"
                    className="rk-division-toggle"
                    style={{ '--division-row': index + 1 }}
                    data-selected={selectedId === id}
                    aria-haspopup="dialog"
                    onClick={(event) => {
                        setSelectedId(id);
                        setTrigger(event.currentTarget);
                    }}
                >
                    <span className="rk-division-icon"><Icon size={22} aria-hidden="true" /></span>
                    <span>{code}</span>
                    <Maximize2 size={17} aria-hidden="true" />
                </button>
            ))}
            <div className="rk-division-panel">
                <DivisionContent division={selected} />
            </div>
            {trigger && <DivisionDialog division={selected} trigger={trigger} onDismiss={() => setTrigger(null)} />}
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
