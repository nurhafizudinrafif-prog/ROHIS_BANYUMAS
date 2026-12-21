// Media processing utilities ported to admin-app
// Supports Google Drive (Photos & Videos), YouTube, TikTok, Instagram & Direct Media

export function extractGoogleDriveId(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const match1 = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (match1) return match1[1];
  const match2 = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (match2) return match2[1];
  const match3 = trimmed.match(/\/open\?id=([a-zA-Z0-9_-]+)/);
  if (match3) return match3[1];
  const match4 = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match4) return match4[1];
  return null;
}

export function isGoogleDriveUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return (
    url.includes('drive.google.com') ||
    url.includes('docs.google.com') ||
    url.includes('googleusercontent.com')
  );
}

export function getGoogleDriveEmbedUrl(url) {
  const fileId = extractGoogleDriveId(url);
  if (!fileId) return null;
  return `https://drive.google.com/file/d/${fileId}/preview`;
}

export function getGoogleDriveDirectImageUrl(url) {
  const fileId = extractGoogleDriveId(url);
  if (!fileId) return url;
  return `https://lh3.googleusercontent.com/d/${fileId}`;
}

export function getGoogleDriveThumbnail(url) {
  const fileId = extractGoogleDriveId(url);
  if (!fileId) return null;
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w600`;
}

const BUNDLED_DOCUMENTATION = {
  '1PUOOkf_OLutx7LItdz6_7U7cNRtd1XrB': '/documentation/01-kebersamaan.jpg',
  '1FSPbsFV9dStzLQsxXRi3VdOj_FfE-BKJ': '/documentation/02-muskerda.jpg',
  '1D26IYfzW_4GuBuTxbiELEyPbE8z6CGoV': '/documentation/03-kajian.jpg',
  '12Hg2mUTC7wH-Tse3oAjONPAyRljJ87CJ': '/documentation/04-kegiatan.jpg',
  '1HdH8cv2QHiUo8UByGHFFm3ASIDh5-2JU': '/documentation/05-workshop.jpg',
  '1RBwhz_vc2aPWPjAIdGpKR8YnMXOVBDCA': '/documentation/06-ketua-akhwat.jpg',
};

function getBundledDocumentationUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const id = Object.keys(BUNDLED_DOCUMENTATION).find((key) => url.includes(key));
  return id ? BUNDLED_DOCUMENTATION[id] : null;
}

export function getDirectImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const bundled = getBundledDocumentationUrl(url);
  if (bundled) return bundled;
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    return getYouTubeThumbnail(url) || url;
  }
  if (isGoogleDriveUrl(url)) {
    return getGoogleDriveDirectImageUrl(url);
  }
  return url;
}

export function extractYouTubeId(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const regExp = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/;
  const match = trimmed.match(regExp);
  return match ? match[1] : null;
}

export function getYouTubeEmbedUrl(url) {
  const videoId = extractYouTubeId(url);
  if (!videoId) return null;
  return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
}

export function getYouTubeThumbnail(url) {
  const videoId = extractYouTubeId(url);
  if (!videoId) return null;
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function extractTikTokId(input = '') {
  if (!input || typeof input !== 'string') return '';
  const trimmed = input.trim();
  const match = trimmed.match(/tiktok\.com\/(?:@[^/]+\/video\/|v\/|embed\/v2\/)(\d+)/i);
  return match ? match[1] : '';
}

export function getTikTokEmbedUrl(url) {
  const id = extractTikTokId(url);
  if (!id) return null;
  return `https://www.tiktok.com/embed/v2/${id}`;
}

export function extractInstagramCode(input = '') {
  if (!input || typeof input !== 'string') return '';
  const trimmed = input.trim();
  const match = trimmed.match(/instagram\.com\/(?:p|reel|tv)\/([a-zA-Z0-9_-]+)/i);
  return match ? match[1] : '';
}

export function getInstagramEmbedUrl(url) {
  const code = extractInstagramCode(url);
  if (!code) return null;
  return `https://www.instagram.com/p/${code}/embed/captioned/`;
}

export function isVideoMedia(mediaItem) {
  if (!mediaItem) return false;
  if (typeof mediaItem === 'object' && mediaItem.type === 'video') return true;
  const url = (typeof mediaItem === 'string' ? mediaItem : mediaItem.url || '').toLowerCase();
  if (!url) return false;
  if (/^data:video\//i.test(url)) return true;
  if (url.includes('youtube.com') || url.includes('youtu.be')) return true;
  if (url.includes('tiktok.com')) return true;
  if (url.includes('instagram.com/reel')) return true;
  if (isGoogleDriveUrl(url) && ((typeof mediaItem === 'object' && mediaItem.type === 'video') || url.includes('video') || url.includes('mp4'))) return true;
  if (/\.(mp4|m4v|webm|og[gv]|mov|avi|mkv|wmv|mpeg|mpg|3gp)(?:[?#].*)?$/i.test(url)) return true;
  return false;
}

export function getMediaEmbedUrl(url) {
  if (!url) return null;
  if (url.includes('youtube.com') || url.includes('youtu.be')) return getYouTubeEmbedUrl(url);
  if (url.includes('tiktok.com')) return getTikTokEmbedUrl(url);
  if (url.includes('instagram.com')) return getInstagramEmbedUrl(url);
  if (isGoogleDriveUrl(url)) return getGoogleDriveEmbedUrl(url);
  return null;
}

export function getMediaThumbnail(mediaItem) {
  if (!mediaItem || !mediaItem.url) return '';
  const url = mediaItem.url;
  const bundled = getBundledDocumentationUrl(url);
  if (bundled) return bundled;
  if (isVideoMedia(mediaItem)) {
    const ytThumb = getYouTubeThumbnail(url);
    if (ytThumb) return ytThumb;
    const driveThumb = getGoogleDriveThumbnail(url);
    if (driveThumb) return driveThumb;
  } else {
    if (isGoogleDriveUrl(url)) {
      const driveThumb = getGoogleDriveThumbnail(url);
      if (driveThumb) return driveThumb;
    }
  }
  return mediaItem.url;
}

export function normalizeMediaList(item) {
  if (!item) return [];
  if (Array.isArray(item.media) && item.media.length > 0) {
    return item.media.map((m, idx) => ({
      id: m.id || `m-${idx}`,
      type: m.type || (isVideoMedia(m) ? 'video' : 'image'),
      url: m.url || '',
      caption: m.caption || '',
    }));
  }
  if (item.image) {
    return [
      {
        id: 'm-default',
        type: 'image',
        url: item.image,
        caption: item.title || '',
      },
    ];
  }
  return [];
}

export function getCoverMedia(item) {
  if (!item) return '';
  if (item.coverImage) {
    return getDirectImageUrl(item.coverImage);
  }
  const mediaList = normalizeMediaList(item);
  if (mediaList.length > 0) {
    return getMediaThumbnail(mediaList[0]);
  }
  return getDirectImageUrl(item.image || '');
}

export function getMediaSummary(item) {
  const mediaList = normalizeMediaList(item);
  let photos = 0;
  let videos = 0;
  for (const m of mediaList) {
    if (isVideoMedia(m)) {
      videos++;
    } else {
      photos++;
    }
  }
  return {
    total: mediaList.length,
    photos,
    videos,
    label: [
        photos > 0 ? `${photos} Foto` : null,
        videos > 0 ? `${videos} Video` : null,
      ].filter(Boolean).join(' • ') || '0 Media',
  };
}
