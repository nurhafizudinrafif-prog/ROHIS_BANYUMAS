import React, { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
    Calendar,
    Clock,
    MapPin,
    Sparkles,
    ListFilter,
    BookOpen,
    Award,
    HeartHandshake,
    Users,
    User,
    ArrowRight,
    X,
} from 'lucide-react';
import { resolvePhotoUrl } from '../services/cmsService';
import { useData } from '../context/DataContext';
import {
    getEffectiveEventStatus,
    getEventStartTimestamp,
    sortEventsByDate,
} from '@shared/services/eventSchedule.js';
import { lockPageScroll } from '../hooks/lockPageScroll';
import FeatureCarousel from '../components/FeatureCarousel';
import {
    Eyebrow,
    FramedPhoto,
    GlassChip,
    PrimaryButton,
    SoftCard,
    formatIndonesianDate,
    formatShortDayMonth,
} from '../components/ui/SoftUI';

export const DEFAULT_EVENTS = [
    {
        id: 'evt-1',
        title: 'Kajian Pelajar & Silaturahmi ROHIS',
        category: 'Kajian',
        date: '18 Januari 2026',
        shortDate: '18 Jan',
        time: '08.30 – 11.30 WIB',
        location: 'Masjid Agung / Sekolah Anggota',
        status: 'Terdekat',
        image: '/documentation/03-kajian.jpg',
        description:
            'Kajian rutin dan temu pelajar lintas SMA, SMK, dan MA se-Kabupaten Banyumas untuk menguatkan ilmu, adab, dan persaudaraan.',
    },
    {
        id: 'evt-2',
        title: 'Musyawarah & Koordinasi Pengurus',
        category: 'Organisasi',
        date: '2 Februari 2026',
        shortDate: '02 Feb',
        time: '08.00 – 14.00 WIB',
        location: 'Sekretariat & Sekolah Tuan Rumah',
        status: 'Terjadwal',
        image: '/documentation/02-muskerda.jpg',
        description:
            'Forum koordinasi pengurus BPH dan lima divisi bersama perwakilan 17 ROHIS sekolah anggota untuk menyelaraskan agenda semester berjalan.',
    },
    {
        id: 'evt-3',
        title: 'Workshop Media & Kepemimpinan',
        category: 'Pelatihan',
        date: '16 Februari 2026',
        shortDate: '16 Feb',
        time: '08.30 – 13.00 WIB',
        location: 'Aula Pendidikan Banyumas',
        status: 'Terjadwal',
        image: '/documentation/05-workshop.jpg',
        description:
            'Pelatihan manajemen organisasi, komunikasi publik, penulisan rilis kegiatan, dan desain syiar visual bagi pengurus ROHIS sekolah.',
    },
    {
        id: 'evt-4',
        title: 'Silaturahmi Wilayah & Aksi Kepedulian Pelajar',
        category: 'Sosial',
        date: '1 Maret 2026',
        shortDate: '01 Mar',
        time: '08.00 – 12.00 WIB',
        location: 'SMAN 1 Baturraden & Sekitarnya',
        status: 'Terjadwal',
        image: '/documentation/01-kebersamaan.jpg',
        description:
            'Temu ukhuwah kader lintas sekolah yang dirangkai dengan aksi sosial dan berbagi manfaat bersama masyarakat sekitar.',
    },
    {
        id: 'evt-5',
        title: 'Persiapan Semarak RBC × PECETIKAH',
        category: 'Kajian',
        date: '15 Maret 2026',
        shortDate: '15 Mar',
        time: '09.00 – 13.00 WIB',
        location: 'Purwokerto, Kabupaten Banyumas',
        status: 'Mendatang',
        image: '/documentation/04-kegiatan.jpg',
        description:
            "Sosialisasi cabang lomba Da'i Muda, MTQ, Nasyid, Poster Dakwah, dan CCAI bagi seluruh ROHIS SMA, SMK, dan MA di Banyumas.",
    },
];

const EVENT_CATEGORIES = [
    { key: 'Semua', label: 'Semua', icon: Sparkles },
    { key: 'Kajian', label: 'Kajian', icon: BookOpen },
    { key: 'Pelatihan', label: 'Pelatihan', icon: Award },
    { key: 'Sosial', label: 'Sosial', icon: HeartHandshake },
    { key: 'Organisasi', label: 'Organisasi', icon: Users },
];

function formatEventStatus(status) {
    const raw = String(status || '').trim().toLowerCase();
    if (raw === 'upcoming') return 'Mendatang';
    if (raw === 'completed') return 'Selesai';
    if (raw === 'cancelled') return 'Dibatalkan';
    return status || 'Terjadwal';
}

function getShortDate(dateStr = '', idx = 0) {
    const clean = String(dateStr).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
        const { day, month } = formatShortDayMonth(clean);
        return `${day} ${month.charAt(0) + month.slice(1).toLowerCase()}`;
    }
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
        return `${parts[0].padStart(2, '0')} ${parts[1].slice(0, 3)}`;
    }
    return DEFAULT_EVENTS[idx % DEFAULT_EVENTS.length]?.shortDate || 'Agenda';
}

// The same content is used in the desktop side panel and the phone dialog.
function EventDetailContent({ event, eager = false }) {
    return (
        <>
            <FramedPhoto
                src={event.image}
                alt={event.title}
                captionTitle={event.category}
                captionSub={event.location}
                aspectRatio="16 / 9.5"
                eager={eager}
            />
            <div className="rk-agenda-detail-body">
                <div className="rk-agenda-row-badges">
                    <GlassChip>{event.category}</GlassChip>
                    <span className="rk-agenda-status">{event.status}</span>
                </div>
                <h3>{event.title}</h3>
                <div className="rk-modal-meta-grid">
                    <div><Calendar size={15} /><span>{event.date}</span></div>
                    <div><Clock size={15} /><span>{event.time}</span></div>
                    <div><MapPin size={15} /><span>{event.location}</span></div>
                    {event.speaker && <div><User size={15} /><span>{event.speaker}</span></div>}
                </div>
                <p>{event.description}</p>
                <div style={{ marginTop: 6 }}>
                    <PrimaryButton to="/contact">
                        <span>Koordinasi Kehadiran</span><ArrowRight size={15} />
                    </PrimaryButton>
                </div>
            </div>
        </>
    );
}

const agendaCompactQuery = '(max-width: 1024px)';

function EventDetailDialog({ event, onDismiss, opener }) {
    const dialogRef = useRef(null);
    const closeTimer = useRef(null);
    const titleId = useId();

    useLayoutEffect(() => {
        const dialog = dialogRef.current;
        const focusBefore = opener || document.activeElement;
        const unlockScroll = lockPageScroll();
        dialog.showModal();
        dialog.querySelector('button')?.focus({ preventScroll: true });
        return () => {
            clearTimeout(closeTimer.current);
            if (dialog.open) dialog.close();
            unlockScroll();
            if (focusBefore?.isConnected) focusBefore.focus({ preventScroll: true });
        };
    }, [opener]);

    function dismiss() {
        const dialog = dialogRef.current;
        if (dialog.hasAttribute('data-closing')) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            onDismiss();
            return;
        }
        const panelStyle = getComputedStyle(dialog);
        const backdropStyle = getComputedStyle(dialog, '::backdrop');
        dialog.style.setProperty('--agenda-from-transform', panelStyle.transform);
        dialog.style.setProperty('--agenda-from-opacity', panelStyle.opacity);
        dialog.style.setProperty('--agenda-from-blur', backdropStyle.backdropFilter || 'blur(8px)');
        dialog.style.setProperty('--agenda-from-bg', backdropStyle.backgroundColor);
        dialog.dataset.closing = 'true';
        // Keep the backdrop and the scroll lock alive through the last frame.
        closeTimer.current = setTimeout(onDismiss, 500);
    }

    return (
        <dialog ref={dialogRef} className="rk-agenda-detail-dialog" aria-labelledby={titleId}
            onAnimationEnd={(e) => {
                if (e.target === e.currentTarget && e.animationName === 'rk-agenda-popup-out') {
                    clearTimeout(closeTimer.current);
                    onDismiss();
                }
            }}
            onCancel={(e) => { e.preventDefault(); dismiss(); }}
            onClick={(e) => {
                if (e.target !== e.currentTarget) return;
                const r = e.currentTarget.getBoundingClientRect();
                if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss();
            }}>
            <div className="rk-agenda-dialog-head">
                <h2 id={titleId}>Detail kegiatan</h2>
                <button type="button" className="rk-dialog-close" onClick={dismiss} aria-label="Tutup detail kegiatan"><X size={21} aria-hidden="true" /></button>
            </div>
            <div className="rk-agenda-dialog-scroll">
                <EventDetailContent event={event} eager />
            </div>
        </dialog>
    );
}

export default function Events() {
    const { events: cmsEvents } = useData();
    const [category, setCategory] = useState('Semua');
    const [viewMode, setViewMode] = useState('all'); // 'all' | 'list'
    const [selectedEventId, setSelectedEventId] = useState(null);
    const [compact, setCompact] = useState(() => window.matchMedia(agendaCompactQuery).matches);
    const [dialogEvent, setDialogEvent] = useState(null);
    const dialogOpener = useRef(null);

    useLayoutEffect(() => {
        const media = window.matchMedia(agendaCompactQuery);
        const sync = () => {
            setCompact(media.matches);
            if (!media.matches) setDialogEvent(null);
        };
        sync();
        media.addEventListener('change', sync);
        return () => media.removeEventListener('change', sync);
    }, []);

    function openDetails(event, trigger = document.activeElement) {
        setSelectedEventId(event.id);
        if (compact) {
            dialogOpener.current = trigger;
            setDialogEvent(event);
        }
    }

    const events = useMemo(() => {
        const raw =
            Array.isArray(cmsEvents) && cmsEvents.length > 0
                ? cmsEvents
                : DEFAULT_EVENTS;
        const mapped = raw.map((evt, idx) => {
            const fallback = DEFAULT_EVENTS[idx % DEFAULT_EVENTS.length];
            const rawDate = evt.date || fallback.date;
            const time = evt.time || fallback.time || '08.30 WIB – Selesai';
            const effectiveStatus = getEffectiveEventStatus({
                date: rawDate,
                time,
                status: evt.status || fallback.status,
            });
            return {
                id: evt.id || fallback.id || `evt-${idx}`,
                title: evt.title || evt.name || fallback.title,
                category: evt.category || evt.type || fallback.category || 'Kajian',
                date: formatIndonesianDate(rawDate) || rawDate,
                rawDate,
                shortDate: evt.shortDate || getShortDate(rawDate, idx),
                time,
                location: evt.location || fallback.location || 'Kabupaten Banyumas',
                speaker: evt.speaker || '',
                statusKey: effectiveStatus,
                status: formatEventStatus(effectiveStatus),
                startTs: getEventStartTimestamp({ rawDate, time }),
                image: resolvePhotoUrl(evt.image || evt.photo, fallback.image),
                description:
                    evt.description || evt.summary || fallback.description,
            };
        });
        const upcoming = sortEventsByDate(
            mapped.filter((e) => e.statusKey !== 'completed'),
            'asc'
        );
        const completed = sortEventsByDate(
            mapped.filter((e) => e.statusKey === 'completed'),
            'desc'
        );
        return [...upcoming, ...completed];
    }, [cmsEvents]);

    const eventCategories = useMemo(() => {
        const known = new Set(EVENT_CATEGORIES.map((c) => c.key.toLowerCase()));
        const extras = [];
        events.forEach((evt) => {
            const cat = (evt.category || '').trim();
            if (cat && !known.has(cat.toLowerCase())) {
                known.add(cat.toLowerCase());
                extras.push({ key: cat, label: cat, icon: ListFilter });
            }
        });
        return [...EVENT_CATEGORIES, ...extras];
    }, [events]);

    const filteredEvents = useMemo(() => {
        return events.filter((evt) => {
            if (category === 'Semua') return true;
            return (evt.category || '').toLowerCase() === category.toLowerCase();
        });
    }, [events, category]);

    const activeDetailEvent = useMemo(() => {
        if (selectedEventId) {
            const found = filteredEvents.find((e) => e.id === selectedEventId);
            if (found) return found;
        }
        return filteredEvents[0] || events[0];
    }, [filteredEvents, events, selectedEventId]);

    return (
        <section id="agenda" className="rk-page rk-agenda-section" data-scene="agenda" aria-labelledby="agenda-heading">
            {/* 1. HEADER & FILTER BAR */}
            <section className="rk-hero-section" style={{ paddingBottom: 16 }}>
                <div className="rk-container">
                    <div className="rk-section-head">
                        <div>
                            <Eyebrow>Kalender Kegiatan</Eyebrow>
                            <h1 className="rk-section-title" id="agenda-heading">Agenda & Kajian</h1>
                            <p className="rk-page-lead" style={{ marginTop: 10 }}>
                                Jadwal kajian pelajar, musyawarah, pelatihan, dan kegiatan
                                bersama ROHIS Kabupaten Banyumas.
                            </p>
                        </div>
                    </div>

                    <div className="rk-filter-bar">
                        <div
                            className="rk-filter-pills"
                            role="tablist"
                            aria-label="Kategori agenda"
                        >
                            {eventCategories.map((cat) => {
                                const IconComp = cat.icon;
                                const active = category === cat.key;
                                return (
                                    <button
                                        key={cat.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        className={`rk-filter-pill ${
                                            active ? 'is-active' : ''
                                        }`}
                                        onClick={() => setCategory(cat.key)}
                                    >
                                        <IconComp size={14} />
                                        <span>{cat.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <div
                            className="rk-view-toggle"
                            role="group"
                            aria-label="Tampilan agenda"
                        >
                            <button
                                type="button"
                                className={`rk-filter-pill ${
                                    viewMode === 'all' ? 'is-active' : ''
                                }`}
                                onClick={() => setViewMode('all')}
                            >
                                <Sparkles size={14} />
                                <span>Sorotan</span>
                            </button>
                            <button
                                type="button"
                                className={`rk-filter-pill ${
                                    viewMode === 'list' ? 'is-active' : ''
                                }`}
                                onClick={() => setViewMode('list')}
                            >
                                <ListFilter size={14} />
                                <span>Daftar kegiatan</span>
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. CAROUSEL 3 KARTU AGENDA */}
            {viewMode === 'all' && (
                <FeatureCarousel
                    id="sorotan-agenda"
                    variant="agenda"
                    eyebrow="Agenda Terdekat"
                    title="Sorotan kegiatan bersama"
                    description="Pilih kartu untuk melihat waktu, lokasi, dan rincian kegiatan."
                    items={filteredEvents.length > 0 ? filteredEvents : events}
                    onSelect={compact ? openDetails : undefined}
                />
            )}

            {/* 3. DAFTAR KEGIATAN + PANEL DETAIL KEGIATAN (PAPAN 09-AGENDA-PC) */}
            <section className="rk-section">
                <div className="rk-container">
                    <div className="rk-agenda-split-layout-v3">
                        {/* KOLOM KIRI: DAFTAR KEGIATAN */}
                        <div className="rk-agenda-list-col-v3">
                            <h2
                                className="rk-section-title"
                                style={{ fontSize: '1.5rem', marginBottom: 16 }}
                            >
                                Daftar kegiatan
                            </h2>

                            <div className="rk-agenda-list">
                                {filteredEvents.map((evt) => {
                                    const isSelected =
                                        activeDetailEvent?.id === evt.id;
                                    return (
                                        <SoftCard
                                            key={evt.id}
                                            as="article"
                                            className={`rk-agenda-row rk-agenda-row--v3 ${
                                                isSelected ? 'is-selected' : ''
                                            }`}
                                        >
                                            <div className="rk-agenda-date-badge">
                                                <Calendar size={16} />
                                                <span>{evt.shortDate}</span>
                                            </div>

                                            <div className="rk-agenda-row-main">
                                                <div className="rk-agenda-row-badges">
                                                    <GlassChip>{evt.category}</GlassChip>
                                                    <span className="rk-agenda-status">
                                                        {evt.status}
                                                    </span>
                                                </div>
                                                <h3>{evt.title}</h3>
                                                <div className="rk-agenda-row-meta">
                                                    <span>
                                                        <MapPin size={14} />
                                                        {evt.location}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="rk-agenda-row-action">
                                                <button
                                                    type="button"
                                                    className={`rk-btn-secondary ${
                                                        isSelected ? 'is-active-btn' : ''
                                                    }`}
                                                    aria-label={`Detail ${evt.title}`}
                                                    aria-haspopup={compact ? 'dialog' : undefined}
                                                    aria-controls={compact ? undefined : 'agenda-detail-panel'}
                                                    onClick={(e) => openDetails(evt, e.currentTarget)}
                                                >
                                                    <span>Detail</span>
                                                    <ArrowRight size={14} />
                                                </button>
                                            </div>
                                        </SoftCard>
                                    );
                                })}
                            </div>
                        </div>

                        {/* KOLOM KANAN: DETAIL KEGIATAN */}
                        {!compact && activeDetailEvent && (
                            <aside className="rk-agenda-detail-col-v3" id="agenda-detail-panel">
                                <h2
                                    className="rk-section-title"
                                    style={{ fontSize: '1.5rem', marginBottom: 16 }}
                                >
                                    Detail kegiatan
                                </h2>

                                <SoftCard className="rk-agenda-detail-panel-v3" key={activeDetailEvent.id}>
                                    <EventDetailContent event={activeDetailEvent} />
                                </SoftCard>
                            </aside>
                        )}
                    </div>
                </div>
            </section>
            {compact && dialogEvent && (
                <EventDetailDialog event={dialogEvent} opener={dialogOpener.current} onDismiss={() => setDialogEvent(null)} />
            )}
        </section>
    );
}
