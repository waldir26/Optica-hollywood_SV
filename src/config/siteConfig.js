export const siteConfig = {
    brandName: 'Hollywood Óptica',
    logoUrl: '/logo.png',
    whatsappNumber: '50363114047',
    address: 'Dirección del local, San Miguel, El Salvador',
    googleMapsUrl: 'https://maps.google.com/?q=San+Miguel+El+Salvador',
    socials: {
        instagram: 'https://instagram.com/',
        facebook: 'https://facebook.com/',
        tiktok: 'https://tiktok.com/',
    },
};

export function buildWhatsAppLink(message) {
    const encoded = encodeURIComponent(message);
    return `https://wa.me/${siteConfig.whatsappNumber}?text=${encoded}`;
}