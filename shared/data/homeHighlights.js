import { fallbackData } from './fallback.js';

const defaultAbout = fallbackData['rokaba:home'].about;
const fallbackFirstDescription = 'Menghubungkan ROHIS sekolah agar saling bertukar gagasan dan bergerak bersama.';

export function getHomeHighlights(about = {}) {
  if (Array.isArray(about.values) && about.values.length > 0) {
    return Array.from({ length: Math.max(2, about.values.length) }, (_, index) => {
      const value = about.values[index];
      return {
        ...value,
        title: value?.title ?? '',
        desc: value?.desc ?? value?.description ?? '',
      };
    });
  }

  const hasLegacyTitles = Boolean(about.point1Title || about.point2Title);
  return [1, 2].map(number => {
    const title = `point${number}Title`;
    const desc = `point${number}Desc`;
    if (!hasLegacyTitles) return { title: defaultAbout[title], desc: defaultAbout[desc] };
    if (!about[title]) return { title: '', desc: '' };
    return {
      title: about[title],
      desc: about[desc] ?? (number === 1 ? fallbackFirstDescription : defaultAbout[desc]),
    };
  });
}
