import type { Spot } from '../types';

const enc = encodeURIComponent;
const label = (s: Spot) => s.nameKo || s.name;

export const kakaoLink = (s: Spot) => `https://map.kakao.com/link/map/${enc(label(s))},${s.lat},${s.lng}`;

export const naverAppLink = (s: Spot) =>
  `nmap://place?lat=${s.lat}&lng=${s.lng}&name=${enc(label(s))}&appname=io.github.koreadex`;

export const naverWebLink = (s: Spot) => `https://map.naver.com/p/search/${enc(label(s))}`;
