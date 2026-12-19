import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
    Image as ImageIcon,
    Video,
    X,
    Maximize2,
    Calendar,
    MapPin,
    FolderOpen,
    Search,
    Sparkles,
    BookOpen,
    HeartHandshake,
    Users,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react';
import { resolvePhotoUrl } from '../services/cmsService';
import { useData } from '../context/DataContext';
import { lockPageScroll } from '../hooks/lockPageScroll';
import {
    Eyebrow,
    SmartImage,
    GlassChip,
    SoftCard,
} from '../components/ui/SoftUI';

const DEFAULT_GALLERY = [
    {
        id: 'gal-1',
        title: 'Kebersamaan Kader ROKABA',
        subtitle: 'SMAN 1 Baturraden',
        category: 'Sosial',
        type: 'Foto',
        date: 'Februari 2026',
        image: '/documentation/01-kebersamaan.jpg',
        featured: true,
    },
    {
        id: 'gal-2',
        title: 'Musyawarah & Kaderisasi',
        subtitle: 'Koordinasi pengurus lintas sekolah',
        category: 'Organisasi',
        type: 'Foto',
        date: 'Januari 2026',
        image: '/documentation/02-muskerda.jpg',
        featured: false,
    },
    {
        id: 'gal-3',
        title: 'Kajian Pelajar',
        subtitle: 'Pembinaan ruhiyah dan diskusi',
        category: 'Kajian',
        type: 'Foto',
        date: 'Januari 2026',
        image: '/documentation/03-kajian.jpg',
        featured: false,
    },
    {
        id: 'gal-4',
        title: 'Temu Koordinasi Wilayah',
        subtitle: 'Silaturahmi 17 ROHIS sekolah anggota',
        category: 'Organisasi',
        type: 'Foto',
        date: 'Maret 2026',
        image: '/documentation/04-kegiatan.jpg',
        featured: false,
    },
    {
        id: 'gal-5',
        title: 'Workshop Media & Kepemimpinan',
        subtitle: 'Pelatihan jurnalistik dan manajemen ROHIS',
        category: 'Kajian',
        type: 'Foto',
        date: 'Februari 2026',
        image: '/documentation/05-workshop.jpg',
        featured: false,
    },
];

const ALBUMS = [
    {
        title: 'Kajian & Pembinaan',
        count: '12 dokumentasi',
        category: 'Kajian',
        desc: 'Halaqah pelajar, kajian lintas sekolah, dan mentoring adab.',
    },
    {
        title: 'Musyawarah & Organisasi',
        count: '9 dokumentasi',
        category: 'Organisasi',
        desc: 'Muskerda, rapat koordinasi BPH & divisi, serta temu pengurus.',
    },
    {
        title: 'Kebersamaan & Sosial',
        count: '15 dokumentasi',
        category: 'Sosial',
        desc: 'Rihlah ukhuwah, silaturahmi akbar, dan kepedulian pelajar.',
    },
];

const FILTERS = [
    { key: 'Semua', label: 'Semua', icon: Sparkles },
    { key: 'Foto', label: 'Foto', icon: ImageIcon },
    { key: 'Video', label: 'Video', icon: Video },
    { key: 'Kajian', label: 'Kajian', icon: BookOpen },
    { key: 'Sosial', label: 'Sosial', icon: HeartHandshake },
    { key: 'Organisasi', label: 'Organisasi', icon: Users },
];

function isVideoUrl(url = '') {
    if (!url || typeof url !== 'string') return false;
    return (
        /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url) ||
        /youtube\.com|youtu\.be|tiktok\.com|instagram\.com\/reel/i.test(url)
    );
}

function getYouTubeThumb(url = '') {
    if (!url || typeof url !== 'string') return '';
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
    return match ? `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg` : '';
}

// Retain the old photo while the new one loads, instead of flashing an empty frame.
function LightboxPhoto({ photo, current, waiting, fading, onReady }) {
    const layer = useRef(null);
    useEffect(() => {
        if (!current) return;
        const img = layer.current?.querySelector('img');
        if (img?.complete && img.naturalWidth) onReady(photo.key);
        else if (layer.current?.querySelector('[role="img"]')) onReady(photo.key);
    }, [current, photo.key, onReady]);

    return (
        <div ref={layer} className="rk-lightbox-layer" data-current={current}
            data-waiting={waiting} data-fading={fading} aria-hidden={!current}
            onLoadCapture={current ? () => onReady(photo.key) : undefined}>
            <SmartImage className="rk-lightbox-photo-motion" src={photo.item.image}
                alt={current ? photo.item.title : ''} eager />
        </div>
    );
}

export default function Gallery() {
    const { cms } = useData();
    const [activeFilter, setActiveFilter] = useState('Semua');
    const [query, setQuery] = useState('');
    const [lightboxIdx, setLightboxIdx] = useState(-1);
    const photoTransition = useRef(null);
    const [sharedEntry, setSharedEntry] = useState(null);
    const [previousPhoto, setPreviousPhoto] = useState(null);
    const [readyPhoto, setReadyPhoto] = useState(null);
    const [closing, setClosing] = useState(false);
    const closeTimer = useRef(null);
    const opener = useRef(null);
    const closeButton = useRef(null);

    useEffect(() => () => {
        clearTimeout(closeTimer.current);
        if (!photoTransition.current) return;
        photoTransition.current.skipTransition();
        photoTransition.current = null;
        delete document.documentElement.dataset.rkPhotoTransition;
    }, []);

    const items = useMemo(() => {
        const raw =
            Array.isArray(cms?.gallery) && cms.gallery.length > 0
                ? cms.gallery
                : DEFAULT_GALLERY;
        return raw.map((g, idx) => {
            const fallback = DEFAULT_GALLERY[idx % DEFAULT_GALLERY.length];
            const mediaList = Array.isArray(g.media) ? g.media : [];
            const firstImageMedia = mediaList.find((m) => m?.url && m.type !== 'video' && !isVideoUrl(m.url));
            const firstMediaUrl = firstImageMedia?.url || mediaList[0]?.url || '';
            const rawImg = g.coverImage || g.image || g.url || g.photo || firstMediaUrl;
            const ytThumb = getYouTubeThumb(rawImg) || getYouTubeThumb(mediaList.find((m) => isVideoUrl(m?.url))?.url || '');
            const resolvedImage = isVideoUrl(rawImg) && ytThumb
                ? ytThumb
                : resolvePhotoUrl(rawImg, ytThumb || fallback.image);
            const rawType = String(g.type || '').toLowerCase();
            const hasVideo =
                rawType === 'video' ||
                isVideoUrl(rawImg) ||
                mediaList.some((m) => m?.type === 'video' || isVideoUrl(m?.url));
            const hasPhoto =
                rawType !== 'video' ||
                mediaList.some((m) => m && m.type !== 'video' && !isVideoUrl(m.url));
            return {
                id: g.id || fallback.id || `gal-${idx}`,
                title: g.title || g.caption || fallback.title,
                subtitle: g.description || g.subtitle || g.location || fallback.subtitle,
                category: g.category || fallback.category || 'Dokumentasi',
                type: rawType === 'video' ? 'Video' : 'Foto',
                hasVideo,
                hasPhoto,
                date: g.date || fallback.date || '2026',
                image: resolvedImage,
                featured: idx === 0,
            };
        });
    }, [cms]);

    const filters = useMemo(() => {
        const knownKeys = new Set(FILTERS.map((f) => f.key.toLowerCase()));
        const extras = [];
        items.forEach((item) => {
            const cat = (item.category || '').trim();
            if (cat && !knownKeys.has(cat.toLowerCase())) {
                knownKeys.add(cat.toLowerCase());
                extras.push({ key: cat, label: cat, icon: FolderOpen });
            }
        });
        return [...FILTERS, ...extras];
    }, [items]);

    const albums = useMemo(() => {
        return ALBUMS.map((alb) => {
            const count = items.filter(
                (it) => (it.category || '').toLowerCase() === alb.category.toLowerCase()
            ).length;
            return {
                ...alb,
                count: `${count} dokumentasi`,
            };
        });
    }, [items]);

    const filteredItems = useMemo(() => {
        const q = query.trim().toLowerCase();
        return items.filter((item) => {
            const matchFilter =
                activeFilter === 'Semua' ||
                (activeFilter === 'Foto' && item.hasPhoto) ||
                (activeFilter === 'Video' && item.hasVideo) ||
                item.category.toLowerCase() === activeFilter.toLowerCase();
            const matchQuery =
                !q ||
                item.title.toLowerCase().includes(q) ||
                item.subtitle.toLowerCase().includes(q) ||
                item.category.toLowerCase().includes(q);
            return matchFilter && matchQuery;
        });
    }, [items, activeFilter, query]);

    const activeLightboxItem =
        lightboxIdx >= 0 && lightboxIdx < filteredItems.length
            ? filteredItems[lightboxIdx]
            : null;

    const currentPhoto = activeLightboxItem ? {
        key: `${lightboxIdx}-${activeLightboxItem.id}-${activeLightboxItem.image}`,
        item: activeLightboxItem,
    } : null;
    const showPrevious = previousPhoto && currentPhoto && previousPhoto.key !== currentPhoto.key;
    const lightboxOpen = Boolean(currentPhoto);

    useLayoutEffect(() => {
        if (!lightboxOpen) return;
        const unlockScroll = lockPageScroll();
        closeButton.current?.focus({ preventScroll: true });
        return () => {
            unlockScroll();
            opener.current?.focus({ preventScroll: true });
        };
    }, [lightboxOpen]);

    function openPhoto(event, index) {
        if (photoTransition.current) return;

        opener.current = event.currentTarget;
        setClosing(false);
        setPreviousPhoto(null);
        setReadyPhoto(null);
        const source = event.currentTarget.querySelector('.rk-gallery-media > img');
        if (!document.startViewTransition || !source?.complete || !source.naturalWidth ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setSharedEntry(null);
            setLightboxIdx(index);
            return;
        }

        const root = document.documentElement;
        source.style.viewTransitionName = 'rk-gallery-photo';
        root.dataset.rkPhotoTransition = '';
        const transition = document.startViewTransition(() => {
            source.style.removeProperty('view-transition-name');
            if (photoTransition.current !== transition) return;
            flushSync(() => {
                setSharedEntry(source.isConnected ? index : null);
                setLightboxIdx(index);
            });
        });
        photoTransition.current = transition;

        const reset = () => {
            if (photoTransition.current !== transition) return;
            photoTransition.current = null;
            delete root.dataset.rkPhotoTransition;
            source.style.removeProperty('view-transition-name');
        };
        transition.ready.catch(() => {
            if (photoTransition.current === transition) setSharedEntry(null);
        });
        transition.finished.then(reset, reset);
    }

    const finishClose = () => {
        clearTimeout(closeTimer.current);
        setLightboxIdx(-1);
        setClosing(false);
        setSharedEntry(null);
        setPreviousPhoto(null);
        setReadyPhoto(null);
    };

    const closePhoto = () => {
        if (closing) return;
        photoTransition.current?.skipTransition();
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            finishClose();
            return;
        }
        setClosing(true);
        closeTimer.current = setTimeout(finishClose, 480);
    };

    const movePhoto = (direction) => {
        if (closing || !currentPhoto || filteredItems.length < 2) return;
        photoTransition.current?.skipTransition();
        if (readyPhoto === currentPhoto.key) setPreviousPhoto(currentPhoto);
        setLightboxIdx((prev) => (prev + direction + filteredItems.length) % filteredItems.length);
    };

    const handlePrev = (e) => { e.stopPropagation(); movePhoto(-1); };
    const handleNext = (e) => { e.stopPropagation(); movePhoto(1); };

    const handleLightboxKey = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); closePhoto(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); movePhoto(-1); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); movePhoto(1); }
    };

    return (
        <div className="rk-page">
            <section className="rk-hero-section rk-gallery-section">
                <div className="rk-container">
                    <div className="rk-page-header-row">
                        <div>
                            <Eyebrow>Arsip Visual</Eyebrow>
                            <h1 className="rk-page-title">Galeri Dokumentasi</h1>
                            <p className="rk-page-lead" style={{ marginTop: 10 }}>
                                Arsip visual kegiatan kebersamaan, kajian, musyawarah,
                                dan kaderisasi ROHIS Kabupaten Banyumas.
                            </p>
                        </div>
                    </div>

                    {/* FILTER PILLS */}
                    <div className="rk-filter-bar rk-gallery-toolbar">
                        <div
                            className="rk-filter-pills"
                            role="tablist"
                            aria-label="Filter galeri"
                        >
                            {filters.map((f) => {
                                const IconComp = f.icon;
                                const active = activeFilter === f.key;
                                return (
                                    <button
                                        key={f.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        className={`rk-filter-pill ${
                                            active ? 'is-active' : ''
                                        }`}
                                        onClick={() => setActiveFilter(f.key)}
                                    >
                                        <IconComp size={14} />
                                        <span>{f.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <div className="rk-search-box rk-gallery-search">
                            <Search size={17} />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Cari galeri..."
                                aria-label="Cari dokumentasi galeri"
                            />
                            {query && (
                                <button
                                    type="button"
                                    onClick={() => setQuery('')}
                                    aria-label="Hapus pencarian"
                                >
                                    <X size={15} />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Uniform photo cards keep captions outside the image. */}
                    {filteredItems.length > 0 ? (
                        <div className="rk-gallery-grid">
                            {filteredItems.map((item, idx) => {
                                const CategoryIcon = FILTERS.find((filter) => filter.key === item.category)?.icon || FolderOpen;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        className="rk-gallery-tile"
                                        onClick={(event) => openPhoto(event, idx)}
                                        aria-label={`Lihat dokumentasi ${item.title}`}
                                    >
                                        <span className="rk-gallery-media">
                                            <SmartImage src={item.image} alt={item.title} eager={idx < 3} />
                                            <span className="rk-gallery-zoom-badge" aria-hidden="true">
                                                <Maximize2 size={15} />
                                            </span>
                                        </span>
                                        <span className="rk-gallery-caption">
                                            <span className="rk-gallery-title">{item.title}</span>
                                            <span className="rk-gallery-meta">
                                                <span><CategoryIcon size={15} aria-hidden="true" />{item.category}</span>
                                                {item.date && <span><Calendar size={15} aria-hidden="true" />{item.date}</span>}
                                            </span>
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <SoftCard className="rk-empty-card" style={{ marginTop: 24 }}>
                            <p>
                                Belum ada item dokumentasi pada kategori{' '}
                                <strong>{activeFilter}</strong>.
                            </p>
                            <button
                                type="button"
                                className="rk-btn-secondary"
                                onClick={() => {
                                    setActiveFilter('Semua');
                                    setQuery('');
                                }}
                            >
                                Lihat semua dokumentasi
                            </button>
                        </SoftCard>
                    )}
                </div>
            </section>

            {/* ALBUM KEGIATAN (PAPAN 11-GALERI-PC) */}
            <section className="rk-section">
                <div className="rk-container">
                    <div className="rk-section-head">
                        <div>
                            <h2
                                className="rk-section-title"
                                style={{ fontSize: '1.5rem' }}
                            >
                                Album kegiatan
                            </h2>
                        </div>
                    </div>

                    <div className="rk-albums-grid">
                        {albums.map((album) => (
                            <SoftCard
                                key={album.title}
                                className="rk-album-card rk-album-card--v3"
                                onClick={() => setActiveFilter(album.category)}
                                style={{ cursor: 'pointer' }}
                            >
                                <div className="rk-album-head">
                                    <span className="rk-service-icon-badge">
                                        <FolderOpen size={20} />
                                    </span>
                                    <div>
                                        <h3>{album.title}</h3>
                                        <small style={{ color: 'var(--rk-muted)' }}>
                                            {album.count}
                                        </small>
                                    </div>
                                </div>
                                <p>{album.desc}</p>
                            </SoftCard>
                        ))}
                    </div>
                </div>
            </section>

            {/* LIGHTBOX MODAL DENGAN TOMBOL PREV/NEXT (PAPAN 11-GALERI-PC) */}
            {activeLightboxItem && (
                <div
                    className="rk-modal-backdrop rk-lightbox-backdrop"
                    data-closing={closing}
                    role="dialog"
                    aria-modal="true"
                    aria-label={activeLightboxItem.title}
                    onClick={closePhoto}
                    onKeyDown={handleLightboxKey}
                    onAnimationEnd={(e) => {
                        if (e.target === e.currentTarget && e.animationName === 'rk-lightbox-exit') finishClose();
                    }}
                >
                    <button
                        type="button"
                        className="rk-lightbox-nav rk-lightbox-nav--prev"
                        onClick={handlePrev}
                        aria-label="Foto sebelumnya"
                    >
                        <ChevronLeft size={22} />
                    </button>

                    <div
                        className="rk-modal-card rk-lightbox-card"
                        data-shared-entry={sharedEntry !== null}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="rk-modal-head">
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 10,
                                }}
                            >
                                <GlassChip>
                                    {activeLightboxItem.category}
                                </GlassChip>
                                <small style={{ color: 'var(--rk-muted)' }}>
                                    {lightboxIdx + 1} / {filteredItems.length}
                                </small>
                            </div>
                            <button
                                type="button"
                                ref={closeButton}
                                className="rk-modal-close"
                                onClick={closePhoto}
                                aria-label="Tutup pratinjau foto"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="rk-lightbox-media">
                            {[...(showPrevious ? [previousPhoto] : []), currentPhoto].map((photo) => {
                                const current = photo.key === currentPhoto.key;
                                const waiting = current && Boolean(showPrevious) && readyPhoto !== photo.key;
                                return <LightboxPhoto key={photo.key} photo={photo} current={current}
                                    waiting={waiting} fading={current && Boolean(showPrevious) && !waiting}
                                    onReady={setReadyPhoto} />;
                            })}
                        </div>

                        <div className="rk-lightbox-caption">
                            <h3>{activeLightboxItem.title}</h3>
                            <div className="rk-detail-meta" style={{ marginTop: 6 }}>
                                <span>
                                    <MapPin size={14} />
                                    {activeLightboxItem.subtitle}
                                </span>
                                <span>
                                    <Calendar size={14} />
                                    {activeLightboxItem.date}
                                </span>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="rk-lightbox-nav rk-lightbox-nav--next"
                        onClick={handleNext}
                        aria-label="Foto berikutnya"
                    >
                        <ChevronRight size={22} />
                    </button>
                </div>
            )}
        </div>
    );
}
