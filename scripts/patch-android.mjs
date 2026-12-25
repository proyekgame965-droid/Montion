import fs from 'node:fs';
import path from 'node:path';
const file=path.resolve('android/app/src/main/AndroidManifest.xml');
if(!fs.existsSync(file))throw new Error('AndroidManifest.xml not found. Run npx cap add android first.');
let xml=fs.readFileSync(file,'utf8');
const match=xml.match(/<activity\\b[^>]*android:name="[^"]*MainActivity"[^>]*>/s);
if(!match)throw new Error('MainActivity activity element not found in AndroidManifest.xml.');
let tag=match[0];
tag=/android:screenOrientation="[^"]+"/.test(tag)
  ?tag.replace(/android:screenOrientation="[^"]+"/,'android:screenOrientation="landscape"')
  :tag.replace(/>$/,' android:screenOrientation="landscape">');
xml=xml.replace(match[0],tag);fs.writeFileSync(file,xml);
console.log('Montion Android activity is locked to landscape.');
