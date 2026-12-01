import { useEffect, useRef, useState } from 'react';
import { FlyingAnimation, IdleAnimation, RunningAnimation, SkinViewer, WalkingAnimation } from 'skinview3d';
import type { SkinModel, SkinPose } from '@klymon/api-client';
import { useSession } from '../../core/session';
import { loadTexture } from './SkinPreview';

const WIDTH = 220;
const HEIGHT = 300;

function animationFor(pose: SkinPose): IdleAnimation | WalkingAnimation | RunningAnimation | FlyingAnimation | null {
  switch (pose) {
    case 'walk':
      return new WalkingAnimation();
    case 'run':
      return new RunningAnimation();
    case 'fly':
      return new FlyingAnimation();
    case 'static':
      return null;
    default:
      return new IdleAnimation();
  }
}

/** 3D skin on the profile, in the pose the owner chose. Drag to turn it; `static` is the plain front view. */
export function SkinStage({ skinId, model, pose, label }: { skinId: string; model: SkinModel; pose: SkinPose; label: string }): React.JSX.Element {
  const { client } = useSession();
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<SkinViewer | null>(null);
  const [failed, setFailed] = useState(false);

  // One WebGL context per card, updated in place when the skin or pose changes.
  useEffect(() => {
    if (!canvas.current) return undefined;
    const instance = new SkinViewer({ canvas: canvas.current, width: WIDTH, height: HEIGHT, enableControls: true });
    instance.background = null;
    instance.fov = 45;
    instance.zoom = 0.85;
    instance.controls.enableZoom = false;
    instance.controls.enablePan = false;
    viewer.current = instance;
    return () => {
      instance.dispose();
      viewer.current = null;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    loadTexture(client, skinId).then(
      (texture) => {
        if (!cancelled) void viewer.current?.loadSkin(texture.src, { model: model === 'slim' ? 'slim' : 'default' }).catch(() => setFailed(true));
      },
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [client, skinId, model]);

  useEffect(() => {
    const instance = viewer.current;
    if (!instance) return;
    instance.animation = animationFor(pose);
    instance.autoRotate = false;
    instance.playerObject.rotation.y = 0;
    instance.renderPaused = false;
  }, [pose]);

  return <canvas ref={canvas} className={failed ? 'skin-canvas is-failed' : 'skin-canvas'} width={WIDTH} height={HEIGHT} aria-label={label} role="img" />;
}
