/** Copies the brand icons and installer art from branding/app into build/ (the electron-builder resources dir). */
import { copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const files = {
  'icon.ico': 'icon.ico',
  'icon.png': 'icon.png',
  'installer-sidebar.bmp': 'installerSidebar.bmp',
  'installer-header.bmp': 'installerHeader.bmp',
};
for (const [from, to] of Object.entries(files)) {
  copyFileSync(join(root, 'branding', 'app', from), join(root, 'build', to));
}
copyFileSync(join(root, 'branding', 'app', 'installer-sidebar.bmp'), join(root, 'build', 'uninstallerSidebar.bmp'));
console.log('branding applied to build/');
