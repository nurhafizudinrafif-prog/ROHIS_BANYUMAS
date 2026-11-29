import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    Target,
    Flag,
    Users,
    ArrowRight,
} from 'lucide-react';
import { fetchCmsData, getDriveImageUrl } from '../services/cmsService';
import MemberDirectory from '../components/MemberDirectory';
import Programs from './Programs';
import {
    Eyebrow,
    FramedPhoto,
    SecondaryButton,
    SoftCard,
} from '../components/ui/SoftUI';

function resolvePhotoUrl(raw, fallback) {
    if (!raw) return fallback;
    if (raw.startsWith('http') || raw.startsWith('/')) return raw;
    return getDriveImageUrl(raw);
}

export default function About() {
    const [cms, setCms] = useState(null);
    const { hash, key } = useLocation();
    const navigate = useNavigate();
    const waitingForSection = Boolean(hash) && cms === null;

    useEffect(() => {
        if (hash === '#sekolah') {
            navigate('/schools', { replace: true });
            return;
        }
        if (!hash || waitingForSection) return;

        let cancelled = false;
        document.fonts.ready.then(() => {
            if (!cancelled) {
                document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
            }
        });
        return () => {
            cancelled = true;
        };
    }, [hash, key, navigate, waitingForSection]);

    useEffect(() => {
        let mounted = true;
        fetchCmsData().then((data) => {
            if (mounted && data) setCms(data);
        });
        return () => {
            mounted = false;
        };
    }, []);

    const aboutImage = resolvePhotoUrl(
        cms?.homeAbout?.image,
        '/documentation/02-muskerda.jpg'
    );

    return (
        <div className="rk-page">
            {/* 1. PROFIL ORGANISASI */}
            <section className="rk-hero-section">
                <div className="rk-container">
                    <div className="rk-hero-grid">
                        <div className="rk-hero-copy">
                            <Eyebrow>Profil & Sejarah</Eyebrow>
                            <h1 className="rk-page-title">Mengenal ROKABA</h1>
                            <p className="rk-brass-subtitle">
                                Ukhuwah, kepemimpinan, kontribusi
                            </p>
                            <p className="rk-page-lead">
                                {cms?.homeAbout?.intro ||
                                    'ROHIS Kabupaten Banyumas adalah forum komunikasi dan kolaborasi ROHIS SMA, SMK, dan MA yang berdiri sejak 2017 untuk membina pelajar Muslim yang beradab dan berdampak.'}
                            </p>
                            <p className="rk-body-text">
                                {cms?.homeAbout?.paragraph ||
                                    'Kami mempertemukan semangat belajar keislaman, latihan kepemimpinan, kepedulian sosial, dan karya kreatif pelajar agar setiap ROHIS sekolah memiliki teman seperjalanan yang saling menguatkan.'}
                            </p>

                            <div className="rk-hero-actions">
                                <a href="#pengurus" className="rk-btn-primary">
                                    <Users size={17} />
                                    <span>Struktur 45 Pengurus</span>
                                </a>
                                <SecondaryButton to="#program">
                                    <span>Program & Kaderisasi</span>
                                    <ArrowRight size={16} />
                                </SecondaryButton>
                            </div>
                        </div>

                        <div className="rk-hero-visual">
                            <FramedPhoto
                                src={aboutImage}
                                alt="Dokumentasi kader ROKABA"
                                captionTitle="Dokumentasi kader ROKABA"
                                captionSub="Musyawarah Kerja Daerah & Kaderisasi"
                                aspectRatio="16 / 10.6"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. VISI & MISI (PAPAN 03-PROFIL-PC) */}
            <section className="rk-section">
                <div className="rk-container">
                    <div className="rk-visi-misi-grid-v3">
                        <SoftCard className="rk-visi-card-v3">
                            <div className="rk-visi-card-row">
                                <span className="rk-service-icon-badge rk-service-icon-badge--lg">
                                    <Flag size={22} />
                                </span>
                                <div className="rk-visi-card-copy">
                                    <h2>Visi</h2>
                                    <p>
                                        Menjadikan pelajar Muslim Banyumas yang berilmu,
                                        berakhlak, bersaudara, dan aktif berkontribusi bagi
                                        sekolah serta masyarakat.
                                    </p>
                                </div>
                            </div>
                        </SoftCard>

                        <SoftCard className="rk-misi-card-v3">
                            <div className="rk-visi-card-row">
                                <span className="rk-service-icon-badge rk-service-icon-badge--lg">
                                    <Target size={22} />
                                </span>
                                <div className="rk-visi-card-copy">
                                    <h2>Misi</h2>
                                    <p>
                                        Menguatkan pembinaan ruhiyah, jejaring antar-ROHIS
                                        sekolah, kepemimpinan kader, dan karya dakwah yang
                                        relevan dengan zaman.
                                    </p>
                                </div>
                            </div>
                        </SoftCard>
                    </div>
                </div>
            </section>

            <Programs cms={cms} />

            <MemberDirectory cmsMembers={cms?.members} />
        </div>
    );
}
