import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Search,
    Clock,
    User,
    ArrowRight,
    X,
} from 'lucide-react';
import { resolvePhotoUrl } from '../services/cmsService';
import { useData } from '../context/DataContext';
import {
    Eyebrow,
    PrimaryButton,
    SoftCard,
    formatIndonesianDate,
} from '../components/ui/SoftUI';

import { DEFAULT_ARTICLES } from '@shared/data/defaultArticles.js';
export { DEFAULT_ARTICLES };

export default function Articles() {
    const { cms } = useData();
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

    const filteredArticles = useMemo(() => {
        const q = query.trim().toLowerCase();
        return articles.filter((a) => {
            const matchQuery =
                !q ||
                a.title.toLowerCase().includes(q) ||
                a.excerpt.toLowerCase().includes(q) ||
                (a.author || '').toLowerCase().includes(q);
            return matchQuery;
        });
    }, [articles, query]);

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

                    {/* PENCARIAN */}
                    <div className="rk-filter-bar">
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
                                Tidak ditemukan artikel untuk kata kunci{' '}
                                <strong>“{query}”</strong>.
                            </p>
                            <button
                                type="button"
                                className="rk-btn-secondary"
                                onClick={() => setQuery('')}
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
