const editions = Object.freeze({
  web: Object.freeze({ id: 'web', label: 'Web Edition', winterCampaign: true }),
  full: Object.freeze({ id: 'full', label: 'Full Edition', winterCampaign: true }),
  lite: Object.freeze({ id: 'lite', label: 'Lite Edition', winterCampaign: false }),
});

export function distributionEdition(id) {
  return Object.hasOwn(editions, id) ? editions[id] : editions.web;
}
