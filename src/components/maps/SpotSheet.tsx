import { CITY_BY_ID } from '../../data/spots';
import { addPhotos } from '../../db/photos';
import { kakaoLink, naverAppLink, naverWebLink } from '../../lib/mapLinks';
import type { Spot } from '../../types';
import { Icon } from '../Icon';
import { PhotoGallery, usePhotos } from '../PhotoGallery';
import { PhotoPicker } from '../PhotoPicker';
import { Sheet } from '../Sheet';

function openNaver(spot: Spot) {
  // try the app; if the page is still visible shortly after, fall back to the web map
  const t = window.setTimeout(() => {
    if (document.visibilityState === 'visible') window.open(naverWebLink(spot), '_blank', 'noopener');
  }, 900);
  const cancel = () => {
    if (document.visibilityState === 'hidden') window.clearTimeout(t);
  };
  document.addEventListener('visibilitychange', cancel, { once: true });
  window.location.href = naverAppLink(spot);
}

export function SpotSheet({ spot, onClose }: { spot: Spot; onClose: () => void }) {
  const photos = usePhotos('spot', spot.id);
  const city = CITY_BY_ID[spot.cityId];

  return (
    <Sheet title={spot.name} subtitle={`${spot.nameKo}  ·  ${city.label}`} onClose={onClose}>
      <div className="space-y-4">
        <p>{spot.blurb}</p>

        <PhotoGallery photos={photos} />
        {!photos.length && <p className="text-muted text-sm">No photos yet. Add one to light this spot up.</p>}

        <PhotoPicker onFiles={(files) => addPhotos('spot', spot.id, files).then(() => undefined)} />

        <div className="flex gap-3">
          <a
            href={kakaoLink(spot)}
            target="_blank"
            rel="noopener"
            className="bg-seoul-3 flex h-12 flex-1 items-center justify-center gap-2 font-bold"
          >
            Kakao Map <Icon name="external" size={16} />
          </a>
          <button
            onClick={() => openNaver(spot)}
            className="bg-seoul-3 flex h-12 flex-1 items-center justify-center gap-2 font-bold"
          >
            Naver Map <Icon name="external" size={16} />
          </button>
        </div>
      </div>
    </Sheet>
  );
}
