import { fetchAllData, fetchData, saveData } from '@shared/services/cloudSync.js';
import { fallbackData } from '@shared/data/fallback.js';
import {
    extractDriveId,
    getDriveThumbnailUrl,
    parseImageUrl,
} from '@shared/services/mediaHelper.js';
import { normalizeTeamData } from '../components/ui/SoftUI';
import { localDocumentationPhoto } from './documentationPhotos';

let publicDataRequest;

export function fetchPublicData() {
    if (!publicDataRequest) {
        publicDataRequest = fetchAllData().finally(() => { publicDataRequest = undefined; });
    }
    return publicDataRequest;
}

export function getDriveImageUrl(raw = '') {
    if (!raw) return '';
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^data:image\//i.test(trimmed)) return trimmed;
    const localPhoto = localDocumentationPhoto(trimmed);
    if (localPhoto) return localPhoto;
    if (trimmed.startsWith('/')) return trimmed;
    const driveId = extractDriveId(trimmed);
    if (driveId) {
        return getDriveThumbnailUrl(driveId, 1400);
    }
    return parseImageUrl(trimmed) || trimmed;
}

export function resolvePhotoUrl(raw, fallback = '') {
    if (!raw || typeof raw !== 'string') return fallback;
    const trimmed = raw.trim();
    if (!trimmed) return fallback;
    if (/^data:image\//i.test(trimmed)) return trimmed;
    const localPhoto = localDocumentationPhoto(trimmed);
    if (localPhoto) return localPhoto;
    if (trimmed.startsWith('/')) return trimmed;
    if (trimmed.startsWith('http')) {
        const driveId = extractDriveId(trimmed);
        return driveId ? getDriveThumbnailUrl(driveId, 1400) : trimmed;
    }
    return getDriveImageUrl(trimmed) || fallback;
}

function normalizeHero(rawHero = {}) {
    const hero = {};
    if (rawHero.tag || rawHero.badge) hero.badge = rawHero.tag || rawHero.badge;
    if (rawHero.titleLine1) hero.titleLine1 = rawHero.titleLine1;
    if (rawHero.titleLine2) hero.titleLine2 = rawHero.titleLine2;
    if (rawHero.narrative || rawHero.subtitle) {
        hero.subtitle = rawHero.narrative || rawHero.subtitle;
    }
    if (rawHero.btnPrimaryText || rawHero.ctaPrimaryText) {
        hero.ctaPrimaryText = rawHero.btnPrimaryText || rawHero.ctaPrimaryText;
    }
    if (rawHero.btnPrimaryLink || rawHero.ctaPrimaryLink) {
        hero.ctaPrimaryLink = rawHero.btnPrimaryLink || rawHero.ctaPrimaryLink;
    }
    if (rawHero.btnSecondaryText || rawHero.ctaSecondaryText) {
        hero.ctaSecondaryText = rawHero.btnSecondaryText || rawHero.ctaSecondaryText;
    }
    if (rawHero.btnSecondaryLink || rawHero.ctaSecondaryLink) {
        hero.ctaSecondaryLink = rawHero.btnSecondaryLink || rawHero.ctaSecondaryLink;
    }
    if (rawHero.photoUrl || rawHero.backgroundImage) {
        hero.backgroundImage = rawHero.photoUrl || rawHero.backgroundImage;
    }
    if (rawHero.captionTitle) hero.captionTitle = rawHero.captionTitle;
    if (rawHero.captionSub) hero.captionSub = rawHero.captionSub;
    return hero;
}

function normalizeWelcome(home = {}, allMembers = []) {
    const sambutan = home.sambutan || home.welcome || home.homeWelcome || {};
    const sharedParagraphs = [sambutan.paragraph1, sambutan.paragraph2].filter(
        (p) => typeof p === 'string' && p.trim() !== ''
    );

    const findBphMember = (roleKeyword) =>
        allMembers.find((m) =>
            (m.role || '').toLowerCase().includes(roleKeyword)
        );

    const bphKetum = findBphMember('ketua umum');
    const bphAkhwat = findBphMember('ketua akhwat');
    const bphIkhwan = findBphMember('ketua ikhwan');

    const baseLeaders = Array.isArray(sambutan.leaders) ? sambutan.leaders : [];
    const leaders = [
        {
            ...(baseLeaders[0] || {}),
            name: sambutan.ketuaUmumName || baseLeaders[0]?.name || bphKetum?.name || '',
            photo: sambutan.ketuaUmumPhoto || baseLeaders[0]?.photo || bphKetum?.photo || '',
            school: baseLeaders[0]?.school || bphKetum?.school || '',
            paragraphs:
                Array.isArray(baseLeaders[0]?.paragraphs) && baseLeaders[0].paragraphs.length > 0
                    ? baseLeaders[0].paragraphs
                    : sharedParagraphs,
        },
        {
            ...(baseLeaders[1] || {}),
            name: sambutan.ketuaAkhwatName || baseLeaders[1]?.name || bphAkhwat?.name || '',
            photo: sambutan.ketuaAkhwatPhoto || baseLeaders[1]?.photo || bphAkhwat?.photo || '',
            school: baseLeaders[1]?.school || bphAkhwat?.school || '',
            paragraphs:
                Array.isArray(baseLeaders[1]?.paragraphs) && baseLeaders[1].paragraphs.length > 0
                    ? baseLeaders[1].paragraphs
                    : undefined,
        },
        {
            ...(baseLeaders[2] || {}),
            name: sambutan.ketuaIkhwanName || baseLeaders[2]?.name || bphIkhwan?.name || '',
            photo: sambutan.ketuaIkhwanPhoto || baseLeaders[2]?.photo || bphIkhwan?.photo || '',
            school: baseLeaders[2]?.school || bphIkhwan?.school || '',
            paragraphs:
                Array.isArray(baseLeaders[2]?.paragraphs) && baseLeaders[2].paragraphs.length > 0
                    ? baseLeaders[2].paragraphs
                    : undefined,
        },
    ];

    return {
        title: sambutan.titleLine1 || sambutan.title || '',
        greeting: sambutan.greeting || '',
        closingGreeting: sambutan.closingGreeting || '',
        leaders,
    };
}

function normalizeAbout(rawAbout = {}) {
    const about = {};
    if (rawAbout.title || rawAbout.sectionTitle) {
        about.sectionTitle = rawAbout.title || rawAbout.sectionTitle;
    }
    if (rawAbout.lead || rawAbout.intro) {
        about.intro = rawAbout.lead || rawAbout.intro;
    }
    if (rawAbout.paragraph1 || rawAbout.paragraph) {
        about.paragraph = rawAbout.paragraph1 || rawAbout.paragraph;
    }
    if (rawAbout.photoUrl || rawAbout.image) {
        about.image = rawAbout.photoUrl || rawAbout.image;
    }
    if (Array.isArray(rawAbout.values) && rawAbout.values.length > 0) {
        about.values = rawAbout.values;
    } else if (rawAbout.point1Title || rawAbout.point2Title) {
        const vals = [];
        if (rawAbout.point1Title) {
            vals.push({
                title: rawAbout.point1Title,
                desc:
                    rawAbout.point1Desc ||
                    'Menghubungkan ROHIS sekolah agar saling bertukar gagasan dan bergerak bersama.',
            });
        }
        if (rawAbout.point2Title) {
            vals.push({
                title: rawAbout.point2Title,
                desc:
                    rawAbout.point2Desc ||
                    'Menumbuhkan kepemimpinan pelajar yang santun, amanah, dan siap berkontribusi.',
            });
        }
        about.values = vals;
    }
    return about;
}

function normalizeCta(home = {}) {
    const raw = home.closing || home.cta || home.homeCta || {};
    return {
        title: raw.headline || raw.title || '',
        description: raw.lead || raw.description || '',
        primaryText: raw.btnPrimaryText || raw.primaryText || '',
        primaryLink: raw.btnPrimaryLink || raw.primaryLink || '',
        secondaryText: raw.btnSecondaryText || raw.secondaryText || '',
        secondaryLink: raw.btnSecondaryLink || raw.secondaryLink || '',
    };
}

function normalizeSectionHeaders(home = {}) {
    const secEvents = home.sections?.events || {};
    const hdrEvents = home.sectionHeaders?.events || {};
    return {
        events: {
            tag: hdrEvents.tag || secEvents.tag || '',
            title: hdrEvents.title || secEvents.title || '',
            description: hdrEvents.description || secEvents.desc || '',
            linkText: hdrEvents.linkText || secEvents.btnText || '',
        },
    };
}

export function mapRawToCmsShape(source = {}) {
    const home = source['rokaba:home'] || source.home || fallbackData['rokaba:home'] || {};
    const teamRaw = source['rokaba:team'] || source.team || fallbackData['rokaba:team'] || null;
    const { allMembers } = normalizeTeamData(teamRaw);

    return {
        homeHero: normalizeHero(home.hero || home.homeHero || {}),
        homeStats: home.stats || home.homeStats || [],
        homeWelcome: normalizeWelcome(home, allMembers),
        homeAbout: normalizeAbout(home.about || home.homeAbout || {}),
        homePrograms:
            source['rokaba:programs'] ||
            source.programs ||
            home.programs ||
            home.homePrograms ||
            fallbackData['rokaba:programs'] ||
            [],
        homeCta: normalizeCta(home),
        sectionHeaders: normalizeSectionHeaders(home),
        articles:
            source['rokaba:articles'] || source.articles || fallbackData['rokaba:articles'] || [],
        events:
            source['rokaba:events'] || source.events || fallbackData['rokaba:events'] || [],
        schools:
            source['rokaba:schools'] || source.schools || fallbackData['rokaba:schools'] || [],
        gallery:
            source['rokaba:gallery'] || source.gallery || fallbackData['rokaba:gallery'] || [],
        members: allMembers,
        settings:
            source['rokaba:settings'] || source.settings || fallbackData['rokaba:settings'] || {},
    };
}

export async function fetchCmsData() {
    try {
        const all = await fetchPublicData();
        return mapRawToCmsShape(all || fallbackData);
    } catch {
        return mapRawToCmsShape(fallbackData);
    }
}

export async function submitQuestion({ name, category, question }) {
    try {
        const existing =
            (await fetchData('rokaba:questions')) ||
            fallbackData['rokaba:questions'] ||
            [];
        const list = Array.isArray(existing) ? [...existing] : [];
        const newEntry = {
            id: `q-${Date.now()}`,
            name: name || 'Anonim',
            category: category || 'Keislaman',
            question,
            answer: '',
            status: 'pending',
            createdAt: new Date().toISOString(),
        };
        list.unshift(newEntry);
        await saveData('rokaba:questions', list);
        return { success: true, item: newEntry };
    } catch (err) {
        return { success: false, error: err?.message };
    }
}
