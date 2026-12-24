// Label for an event's link: "official" when the page belongs to the organiser or venue,
// "details" for listing and ticket sites. Works from the existing source_url / source_kind,
// so the weekly events data keeps its format.
const LISTING_HOSTS = ['eventfinda.co.nz', 'eventbrite.co.nz', 'eventbrite.com', 'humanitix.com', 'ticketek.co.nz', 'ticketmaster.co.nz', 'iticket.co.nz', 'moshtix.co.nz', 'waikatonz.com', 'cambridge.co.nz', 'facebook.com'];
const ORGANISER_HOSTS = ['lovethecentre.co.nz', 'waikatofarmersmarkets.co.nz', 'hamiltongardens.co.nz', 'hamiltonzoo.co.nz', 'hamiltonlibraries.co.nz', 'goeco.org.nz', 'cambridgemarket.nz'];
const onHost = (url, hosts) => {
  let host;
  try { host = new URL(url).hostname; } catch { return false; }
  return hosts.some(h => host === h || host.endsWith('.' + h));
};
export function eventLinkLabel(item) {
  const official = !onHost(item.source_url, LISTING_HOSTS)
    && (onHost(item.source_url, ORGANISER_HOSTS) || /^official\b/i.test(item.source_kind || ''));
  return official ? { zh: '主办方官网', en: 'Official site' } : { zh: '活动详情', en: 'Event details' };
}
