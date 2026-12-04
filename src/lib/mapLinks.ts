import type { Spot } from '../types';

const enc = encodeURIComponent;

export const kakaoLink = (s: Spot) => `https://map.kakao.com/link/map/${enc(s.nameKo)},${s.lat},${s.lng}`;

export const naverAppLink = (s: Spot) =>
  `nmap://place?lat=${s.lat}&lng=${s.lng}&name=${enc(s.nameKo)}&appname=io.github.koreadex`;

export const naverWebLink = (s: Spot) => `https://map.naver.com/p/search/${enc(s.nameKo)}`;
