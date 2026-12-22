import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { lockPageScroll } from '../hooks/lockPageScroll';
import {
    Users,
    Sparkles,
    Share2,
    PenTool,
    HeartHandshake,
    CheckCircle2,
    Maximize2,
    ChevronRight,
    X,
} from 'lucide-react';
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

function DivisionContent({ division, titleId }) {
    const Icon = division.icon;
    return (
        <div className="rk-division-detail">
            <div className="rk-division-detail-head">
                <span className="rk-division-icon"><Icon size={29} aria-hidden="true" /></span>
                <h3 id={titleId}>{division.name}</h3>
            </div>
            <p className="rk-division-summary">{division.summary}</p>
            {division.programs.length > 0 && (
                <ul className="rk-division-list">
                    {division.programs.map((program, index) => (
                        <li key={index} style={{ '--item-idx': index }}>
                            <CheckCircle2 size={17} aria-hidden="true" />
                            <span>{program}</span>
                        </li>
                    ))}
                </ul>
            )}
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
        const unlockScroll = lockPageScroll();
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
            unlockScroll();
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

// Match the breakpoint that switches from the side panel to the phone layout.
const divisionMobileQuery = '(max-width: 800px)';

function DivisionPrograms({ divisions }) {
    const [selectedId, setSelectedId] = useState(divisions[0].id);
    const [trigger, setTrigger] = useState(null);
    const [isMobile, setIsMobile] = useState(() => window.matchMedia(divisionMobileQuery).matches);
    const panelId = useId();
    const selected = divisions.find((division) => division.id === selectedId) || divisions[0];

    useLayoutEffect(() => {
        const media = window.matchMedia(divisionMobileQuery);
        function syncLayout() {
            setIsMobile(media.matches);
            if (!media.matches) setTrigger(null);
        }
        syncLayout();
        media.addEventListener('change', syncLayout);
        return () => media.removeEventListener('change', syncLayout);
    }, []);

    return (
        <div className="rk-division-grid">
            {divisions.map(({ id, code, icon: Icon }, index) => (
                <button
                    key={id}
                    type="button"
                    className="rk-division-toggle"
                    style={{ '--division-row': index + 1 }}
                    data-selected={selectedId === id}
                    aria-haspopup={isMobile ? 'dialog' : undefined}
                    aria-controls={isMobile ? undefined : panelId}
                    aria-pressed={isMobile ? undefined : selectedId === id}
                    onClick={(event) => {
                        setSelectedId(id);
                        if (isMobile) setTrigger(event.currentTarget);
                    }}
                >
                    <span className="rk-division-icon"><Icon size={22} aria-hidden="true" /></span>
                    <span>{code}</span>
                    {isMobile ? <Maximize2 size={17} aria-hidden="true" /> : <ChevronRight size={17} aria-hidden="true" />}
                </button>
            ))}
            <div id={panelId} className="rk-division-panel" aria-live={isMobile ? undefined : 'polite'}>
                <DivisionContent key={selected.id} division={selected} />
            </div>
            {isMobile && trigger && <DivisionDialog division={selected} trigger={trigger} onDismiss={() => setTrigger(null)} />}
        </div>
    );
}


export default function Programs({ cms }) {
    const savedDivisions = Array.isArray(cms?.homePrograms) ? cms.homePrograms : [];
    const divisions = DEFAULT_DIVISIONS.map((def, idx) => {
        const divisionCode = def.code.toLowerCase();
        const cmsDiv = savedDivisions.find(d => String(d?.division ?? '').trim().toLowerCase() === divisionCode)
            || savedDivisions.find(d => [d?.division, d?.title, d?.name].some(
                label => typeof label === 'string' && label.toLowerCase().includes(divisionCode)
            ))
            || savedDivisions[idx];
        return {
            ...def,
            name: cmsDiv?.title || cmsDiv?.name || def.name,
            summary: cmsDiv?.description || def.summary,
            programs:
                Array.isArray(cmsDiv?.details)
                    ? cmsDiv.details.filter(item => typeof item === 'string' && item.trim())
                    : def.programs,
        };
    });

    return (
        <section id="program" className="rk-section rk-division-section" aria-labelledby="division-program-title">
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
    );
}
