import { useEffect, useState } from 'react';
import type { Platform } from '../content';

export type PlatformId = Platform['id'];

function detectPlatform(): PlatformId {
  if (typeof navigator === 'undefined') return 'windows';
  const uaData = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData;
  const platform = (uaData?.platform ?? navigator.platform ?? '').toLowerCase();
  if (/mac|darwin|iphone|ipad/.test(platform)) return 'macos';
  if (/linux|android/.test(platform)) return 'linux';
  return 'windows';
}

export function usePlatform(): PlatformId {
  const [platform, setPlatform] = useState<PlatformId>('windows');
  useEffect(() => {
    setPlatform(detectPlatform());
  }, []);
  return platform;
}
