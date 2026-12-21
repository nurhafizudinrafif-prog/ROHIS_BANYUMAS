export const DEFAULT_WELCOME_LEADERS = [
    {
        id: 'ketum',
        role: 'Ketua Umum',
        name: 'M. Rayyan Alfarabi',
        period: 'Periode 2025/2026',
        school: 'SMAN 1 Purwokerto',
        photo: '',
        salutationOpen: "Assalamu'alaikum warahmatullahi wabarakatuh.",
        paragraphs: [
            'Segala puji bagi Allah SWT yang mempertemukan kita dalam ukhuwah yang hangat. Di ROHIS Kabupaten Banyumas, kami percaya bahwa setiap pelajar memiliki potensi untuk tumbuh menjadi pribadi yang berilmu, beradab, dan bermanfaat bagi lingkungannya.',
            'Melalui kolaborasi lintas sekolah, kajian, kaderisasi, dan aksi kepedulian, kami ingin menghadirkan ruang belajar yang ramah, tertib, dan relevan dengan dunia pelajar hari ini. Mari berjalan bersama, saling menguatkan, dan menyalakan kebaikan dari sekolah kita masing-masing.',
        ],
        salutationClose: "Wassalamu'alaikum warahmatullahi wabarakatuh.",
    },
    {
        id: 'akhwat',
        role: 'Ketua Akhwat',
        name: 'Neesa Azkia Shafa',
        period: 'Periode 2025/2026',
        school: 'SMAN 1 Purwokerto',
        photo: '/documentation/06-ketua-akhwat.jpg',
        salutationOpen: "Assalamu'alaikum warahmatullahi wabarakatuh.",
        paragraphs: [
            'Alhamdulillah, kemuslimahan ROKABA hadir sebagai ruang aman dan suportif bagi pelajar putri Muslimah di Kabupaten Banyumas untuk bertumbuh dalam ilmu, adab, serta kepemimpinan yang santun.',
            'Semoga setiap perjumpaan, halaqah belajar, dan karya kolaborasi yang kita rangkai bersama menjadi jejak kebaikan yang menguatkan langkah kita di sekolah maupun masyarakat.',
        ],
        salutationClose: "Wassalamu'alaikum warahmatullahi wabarakatuh.",
    },
    {
        id: 'ikhwan',
        role: 'Ketua Ikhwan',
        name: 'Muhammad Raif Ramadhan',
        period: 'Periode 2025/2026',
        school: 'SMAN 2 Purwokerto',
        photo: '',
        salutationOpen: "Assalamu'alaikum warahmatullahi wabarakatuh.",
        paragraphs: [
            'Ukhuwah antar pelajar di Banyumas tumbuh kuat ketika kita saling hadir, mendengar, dan bergerak bersama. Koordinasi lapangan dan pembinaan kader ikhwan terus kami arahkan agar setiap ROHIS sekolah memiliki teman seperjalanan.',
            'Mari jadikan masa putih abu-abu ini sebagai waktu terbaik untuk menempa karakter, memperluas jejaring kebaikan, dan menghadirkan manfaat nyata.',
        ],
        salutationClose: "Wassalamu'alaikum warahmatullahi wabarakatuh.",
    },
];

export function getWelcomeParagraphs(welcome, index) {
    const custom = welcome?.leaders?.[index]?.paragraphs;
    const paragraphs = Array.isArray(custom)
        ? custom.filter(paragraph => typeof paragraph === 'string' && paragraph.trim())
        : [];
    if (paragraphs.length) return paragraphs;

    if (index === 0) {
        const legacy = [welcome?.paragraph1, welcome?.paragraph2].filter(
            paragraph => typeof paragraph === 'string' && paragraph.trim()
        );
        if (legacy.length) return legacy;
    }

    return DEFAULT_WELCOME_LEADERS[index].paragraphs;
}
