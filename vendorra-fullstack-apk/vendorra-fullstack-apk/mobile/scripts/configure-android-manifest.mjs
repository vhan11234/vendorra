import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
if (!fs.existsSync(manifestPath)) {
  console.error('AndroidManifest.xml not found. Run "npx cap add android" first.');
  process.exit(1);
}

let xml = fs.readFileSync(manifestPath, 'utf8');

const permissions = [
  'android.permission.INTERNET',
  'android.permission.ACCESS_NETWORK_STATE',
  'android.permission.CAMERA',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.POST_NOTIFICATIONS'
];

for (const perm of permissions) {
  const tag = `<uses-permission android:name="${perm}" />`;
  if (!xml.includes(perm)) {
    xml = xml.replace('</manifest>', `    ${tag}
</manifest>`);
  }
}

if (!xml.includes('android:usesCleartextTraffic')) {
  xml = xml.replace('<application', '<application android:usesCleartextTraffic="true"');
}

fs.writeFileSync(manifestPath, xml, 'utf8');
console.log('Configured AndroidManifest.xml with Camera, GPS, Internet & Notification permissions.');


// Apply custom Vendorra orange launcher icons across all Android densities
const densityMap = [
  ['mipmap-mdpi', 'icon-48.png'],
  ['mipmap-hdpi', 'icon-72.png'],
  ['mipmap-xhdpi', 'icon-96.png'],
  ['mipmap-xxhdpi', 'icon-144.png'],
  ['mipmap-xxxhdpi', 'icon-192.png']
];
for (const [folder, file] of densityMap) {
  const srcIcon = path.resolve('assets/icons', file);
  const resDir = path.resolve('android/app/src/main/res', folder);
  if (fs.existsSync(srcIcon) && fs.existsSync(resDir)) {
    fs.copyFileSync(srcIcon, path.join(resDir, 'ic_launcher.png'));
    fs.copyFileSync(srcIcon, path.join(resDir, 'ic_launcher_round.png'));
    fs.copyFileSync(srcIcon, path.join(resDir, 'ic_launcher_foreground.png'));
  }
}
console.log('Applied custom Vendorra orange launcher icons to Android APK.');
