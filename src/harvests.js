// Une récolte = un plant récolté dans Isley, avec sa durée d'affinage et la
// photo qui l'illustre. Isley reste la seule source.
export const HEAD_PHOTO = 'judgeWeed · tête';
const DAY = 86400000;

const local = (url) => url.replace(/^\/uploads\//, '/isley-uploads/');

// `images` arrive le plus récent d'abord (ordre de l'API).
export function pickPhoto(images) {
  const head = images.find((i) => i.description === HEAD_PHOTO);
  const img = head || images[0];
  return img ? local(img.url) : null;
}

export function toHarvest(plant, images, now) {
  const harvested = plant.harvested_at ? new Date(plant.harvested_at) : null;
  return {
    plant_id: plant.id,
    name: plant.name,
    strain: plant.strain ? plant.strain.name : null,
    harvested_at: plant.harvested_at,
    cure_days: harvested ? Math.floor((now - harvested) / DAY) : null,
    photo_url: pickPhoto(images),
  };
}

const TTL_MS = 5 * 60 * 1000;

export function createHarvestService(isley, now) {
  let cache = null;
  async function list() {
    if (cache && now() - cache.at < TTL_MS) return cache.items;
    const plants = await isley.listHarvestedPlants();
    const items = await Promise.all(plants.map(async (p) => toHarvest(p, await isley.listImages(p.id), now())));
    items.sort((a, b) => (b.harvested_at || '').localeCompare(a.harvested_at || ''));
    cache = { at: now(), items };
    return items;
  }
  return { list, invalidate: () => { cache = null; } };
}
