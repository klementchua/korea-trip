import { memo } from 'react';
import { MODELS } from './models';
import { renderVoxel, svgToUrl } from './voxel';

const cache = new Map<string, string>();

function urlFor(artId: string, silhouette: boolean): string {
  const key = `${artId}:${silhouette ? 's' : 'c'}`;
  let url = cache.get(key);
  if (!url) {
    url = svgToUrl(renderVoxel(MODELS[artId] ?? [], silhouette));
    cache.set(key, url);
  }
  return url;
}

interface Props {
  artId: string;
  silhouette?: boolean;
  className?: string;
}

/** Blocky isometric dish. Rendered once per variant, then just an image. */
export const DishArt = memo(function DishArt({ artId, silhouette = false, className }: Props) {
  return <img src={urlFor(artId, silhouette)} alt="" draggable={false} className={`select-none ${className ?? ''}`} />;
});
