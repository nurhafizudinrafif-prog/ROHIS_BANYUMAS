import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Search,
    BookOpen,
    Clock,
    User,
    ArrowRight,
    X,
    Sparkles,
    Compass,
    Heart,
    Award,
} from 'lucide-react';
import { resolvePhotoUrl } from '../services/cmsService';
import { useData } from '../context/DataContext';
import {
    Eyebrow,
    GlassChip,
    PrimaryButton,
    SoftCard,
    formatIndonesianDate,
} from '../components/ui/SoftUI';

import { DEFAULT_ARTICLES } from '@shared/data/defaultArticles.js';
export { DEFAULT_ARTICLES };

const ARTICLE_CATEGORIES = [
    { key: 'Semua', label: 'Semua', icon: Sparkles },
    { key: 'Motivasi', label: 'Motivasi', icon: Award },
    { key: 'Ibadah', label: 'Ibadah', icon: Heart },
    { key: 'Kepemimpinan', label: 'Kepemimpinan', icon: Compass },
];

export default function Articles() {
    const { cms } = useData();
    const [category, setCategory] = useState('Semua');
    const [query, setQuery] = useState('');

    const articles = useMemo(() => {
        const raw =
            Array.isArray(cms?.articles) && cms.articles.length > 0
                ? cms.articles
                : DEFAULT_ARTICLES;
        return raw.map((item, idx) => {
            const fallback = DEFAULT_ARTICLES[idx % DEFAULT_ARTICLES.length];
            const rawDate = item.date || fallback.date;
            return {
                id: item.id || fallback.id || `art-${idx}`,
                slug: item.slug || fallback.slug || `artikel-${idx + 1}`,
                title: item.title || fallback.title,
                category: item.category || fallback.category || 'Motivasi',
                readTime: item.readTime || fallback.readTime || '4 menit baca',
                date: formatIndonesianDate(rawDate) || rawDate,
                author: item.author || fallback.author || 'Tim Literasi ROKABA',
                image: resolvePhotoUrl(item.image || item.coverImage || item.photo, fallback.image),
                excerpt:
                    item.excerpt ||
                    item.summary ||
                    item.description ||
                    (typeof item.content === 'string' ? item.content.replace(/[#*_>`-]/g, '').slice(0, 150) : '') ||
                    fallback.excerpt,
            };
        });
    }, [cms]);

    const categories = useMemo(() => {
        const known = new Set(ARTICLE_CATEGORIES.map((c) => c.key.toLowerCase()));
        const extras = [];
        articles.forEach((a) => {
            const cat = (a.category || '').trim();
            if (cat && !known.has(cat.toLowerCase())) {
                known.add(cat.toLowerCase());
                extras.push({ key: cat, label: cat, icon: BookOpen });
            }
        });
        return [...ARTICLE_CATEGORIES, ...extras];
    }, [articles]);

    const filteredArticles = useMemo(() => {
        const q = query.trim().toLowerCase();
        return articles.filter((a) => {
            const matchCat =
                category === 'Semua' ||
                (a.category || '').toLowerCase() === category.toLowerCase();
            const matchQuery =
                !q ||
                a.title.toLowerCase().includes(q) ||
                a.excerpt.toLowerCase().includes(q) ||
                (a.author || '').toLowerCase().includes(q);
            return matchCat && matchQuery;
        });
    }, [articles, category, query]);

    const featured = filteredArticles[0];
    const rest = filteredArticles.slice(1);

    return (
        <div className="rk-page">
            <section className="rk-hero-section">
                <div className="rk-container">
                    <div className="rk-section-head">
                        <div>
                            <Eyebrow>Literasi & Catatan Pelajar</Eyebrow>
                            <h1 className="rk-page-title">Artikel Dakwah</h1>
                            <p className="rk-page-lead" style={{ marginTop: 10 }}>
                                Tulisan singkat seputar iman, adab, belajar, dan
                                kepemimpinan pelajar.
                            </p>
                        </div>
                    </div>

                    {/* FILTER KATEGORI & PENCARIAN */}
                    <div className="rk-filter-bar">
                        <div
                            className="rk-filter-pills"
                            role="tablist"
                            aria-label="Kategori artikel dakwah"
                        >
                            {categories.map((cat) => {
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

                        <div className="rk-search-box">
                            <Search size={17} />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Cari artikel..."
                                aria-label="Cari artikel dakwah"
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

                    {/* ARTIKEL PILIHAN UTAMA DENGAN FOTO (PAPAN 08-ARTIKEL-PC) */}
                    {featured ? (
                        <>
                            <SoftCard
                                className="rk-article-featured-v3"
                                style={{ marginTop: 24 }}
                            >
                                <Link
                                    to={`/articles/${featured.slug}`}
                                    className="rk-article-featured-thumb"
                                >
                                    <img
                                        src={featured.image}
                                        alt={featured.title}
                                        loading="lazy"
                                    />
                                </Link>

                                <div className="rk-article-featured-copy">
                                    <div className="rk-article-meta-row">
                                        <GlassChip>{featured.category}</GlassChip>
                                        <span>
                                            <Clock size={14} />
                                            {featured.readTime}
                                        </span>
                                        <span>{featured.date}</span>
                                    </div>

                                    <h2>
                                        <Link to={`/articles/${featured.slug}`}>
                                            {featured.title}
                                        </Link>
                                    </h2>

                                    <p>{featured.excerpt}</p>

                                    <div className="rk-article-featured-footer">
                                        <span className="rk-news-card-author">
                                            <User size={15} />
                                            {featured.author}
                                        </span>
                                        <PrimaryButton to={`/articles/${featured.slug}`}>
                                            <span>Baca selengkapnya</span>
                                            <ArrowRight size={16} />
                                        </PrimaryButton>
                                    </div>
                                </div>
                            </SoftCard>

                            {/* DAFTAR ARTIKEL LAINNYA (GRID 2 KOLOM BERGAMBAR) */}
                            {rest.length > 0 && (
                                <div
                                    className="rk-articles-grid-v3"
                                    style={{ marginTop: 22 }}
                                >
                                    {rest.map((art) => (
                                        <SoftCard
                                            key={art.id}
                                            as="article"
                                            className="rk-article-card-v3"
                                        >
                                            <Link
                                                to={`/articles/${art.slug}`}
                                                className="rk-article-card-thumb"
                                            >
                                                <img
                                                    src={art.image}
                                                    alt={art.title}
                                                    loading="lazy"
                                                />
                                            </Link>

                                            <div className="rk-article-card-body-v3">
                                                <div className="rk-article-meta-row">
                                                    <GlassChip>{art.category}</GlassChip>
                                                    <span>{art.date}</span>
                                                </div>

                                                <h3>
                                                    <Link to={`/articles/${art.slug}`}>
                                                        {art.title}
                                                    </Link>
                                                </h3>

                                                <p>{art.excerpt}</p>

                                                <div className="rk-article-card-footer-v3">
                                                    <span className="rk-news-card-author">
                                                        <Clock size={13} />
                                                        {art.readTime}
                                                    </span>
                                                    <Link
                                                        to={`/articles/${art.slug}`}
                                                        className="rk-article-arrow-btn"
                                                        aria-label={`Baca ${art.title}`}
                                                    >
                                                        <ArrowRight size={16} />
                                                    </Link>
                                                </div>
                                            </div>
                                        </SoftCard>
                                    ))}
                                </div>
                            )}
                        </>
                    ) : (
                        <SoftCard className="rk-empty-card" style={{ marginTop: 24 }}>
                            <p>
                                Tidak ditemukan artikel untuk kategori{' '}
                                <strong>{category}</strong> dan kata kunci{' '}
                                <strong>“{query}”</strong>.
                            </p>
                            <button
                                type="button"
                                className="rk-btn-secondary"
                                onClick={() => {
                                    setCategory('Semua');
                                    setQuery('');
                                }}
                            >
                                Tampilkan semua artikel
                            </button>
                        </SoftCard>
                    )}
                </div>
            </section>
        </div>
    );
}
