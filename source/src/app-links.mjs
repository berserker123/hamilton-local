import LINKS from './data/app-links.json' with {type:'json'};

// Phone app links (2026-12-16). Each place on the site that links to the App Store passes its own
// campaign name (ct), so App Store Connect can count downloads by where people came from.
// Campaign links need the account's provider token (pt) in data/app-links.json; while it is empty
// the plain App Store link is used and nothing is counted.
export const APP_CAMPAIGNS={home:'web-home',footer:'web-footer',landing:'web-qr'};
export const APP_PATH='/app/';

export function iosLink(ct){
  const {ios,pt}=LINKS;
  if(!ios)return '';
  return pt&&ct?ios+'?pt='+encodeURIComponent(pt)+'&ct='+encodeURIComponent(ct)+'&mt=8':ios;
}
export const androidLink=()=>LINKS.android||'';
