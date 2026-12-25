import SECTION_PHOTOS from './section-photos.json';
import TEASER_IMAGES from './teaser-images.json';

/** Photos for the homepage article cards, by article id. An article without one gets a drawn panel, so a new article needs nothing here.
 *  `credit` is the id in section-photos.json or teaser-images.json. Photos already used on the site without a credit line have none. */
type TalkPhoto = { file: string; position?: string; credit?: string };
export const TALK_PHOTOS: Record<string, TalkPhoto> = {
  'hamilton-student-start-2027': { file: 'weekend-skyline.webp', credit: 'weekend-skyline' },
  'hamilton-rent-by-suburb': { file: 'chartwell-river-rd.webp', position: '50% 30%', credit: 'services-chartwell' },
  'nz-student-part-time-work': { file: 'cafe-national-library.webp', position: '40% 80%', credit: 'cafe-national-library' },
  'convert-overseas-driver-licence-nz': { file: 'victoria-bridge.webp', position: '50% 20%', credit: 'tools-victoria-bridge' },
  'hamilton-swimming-pools': { file: 'waterworld.webp' },
  'hamilton-libraries-free': { file: 'central-library-v25e.webp', credit: 'central-library' },
  'hamilton-student-discounts-2027': { file: 'hamilton-gardens.webp', credit: 'living-gardens' },
  'hamilton-student-transport': { file: 'teaser-tools-b.webp', credit: 'teaser-tools-b' },
};
// Recorded in public/photos/CREDITS-v25e.md.
const LIBRARY = { id: 'central-library', zh: '汉密尔顿中央图书馆', name: 'Hamilton Central Library', photoCredit: 'lumoplank', photoLicense: 'CC0', photoLicenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', photoSource: 'https://commons.wikimedia.org/wiki/File:Hamilton_-_Hamilton9817.jpg' };

// Resized and converted to WebP; also listed in the photo credits dialog.
export const CAFE = { id: 'cafe-national-library', zh: '\u60E0\u7075\u987F\u56FD\u5BB6\u56FE\u4E66\u9986 Home \u5496\u5561\u9986', name: 'Home cafe, National Library, Wellington', photoCredit: 'Mike Dickison', photoLicense: 'CC BY 4.0', photoLicenseUrl: 'https://creativecommons.org/licenses/by/4.0/', photoSource: 'https://commons.wikimedia.org/wiki/File:Home_cafe_NLNZ.jpg' };

/** Footer credits for the photos of these articles. */
export function talkPhotoCredits(ids: string[]) {
  return ids.flatMap(id => {
    const credit = TALK_PHOTOS[id]?.credit;
    if (!credit) return [];
    if (credit === LIBRARY.id) return [LIBRARY];
    if (credit === CAFE.id) return [CAFE];
    const section = SECTION_PHOTOS.find(item => item.id === credit);
    if (section) return [{ id: section.id, zh: section.zh, name: section.en, photoCredit: section.author, photoLicense: section.license, photoLicenseUrl: section.licenseUrl, photoSource: section.source }];
    const teaser = TEASER_IMAGES.credits.find(item => item.id === credit);
    if (teaser) return [{ id: teaser.id, zh: '汉密尔顿 Orbiter 公交', name: 'Hamilton Orbiter buses', photoCredit: teaser.author, photoLicense: teaser.license, photoLicenseUrl: teaser.licenseUrl, photoSource: teaser.url }];
    return [];
  });
}
