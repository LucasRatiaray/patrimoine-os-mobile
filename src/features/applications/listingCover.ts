import type { Listing } from '../../types/applications';

/** Photos d'une annonce : celles déposées par le bailleur d'abord, puis les liens publics. */
export function listingPhotos(listing: Listing): string[] {
  const links = [listing.imageUrl, ...listing.photos].filter(
    (url): url is string => typeof url === 'string' && /^https:\/\//.test(url),
  );
  return [...listing.uploadedPhotos.map((p) => p.url), ...new Set(links)];
}

export function listingCover(listing: Listing): string | null {
  return listingPhotos(listing)[0] ?? null;
}
