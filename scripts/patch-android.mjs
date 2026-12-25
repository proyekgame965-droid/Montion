import fs from 'node:fs';
import path from 'node:path';

const manifest=path.resolve('android/app/src/main/AndroidManifest.xml');
if(!fs.existsSync(manifest))throw new Error('AndroidManifest.xml not found. Run npx cap add android first.');
let xml=fs.readFileSync(manifest,'utf8');
const blocks=[...xml.matchAll(/<activity\\b[\\s\\S]*?<\\/activity>/g)];
if(!blocks.length)throw new Error('No activity entries found in AndroidManifest.xml.');
const launcher=blocks.find(m=>/android.intent.action.MAIN/.test(m[0])&&/android.intent.category.LAUNCHER/.test(m[0]))||blocks[0];
const opening=launcher[0].match(/^<activity\\b[^>]*>/s);
if(!opening)throw new Error('Could not read launcher activity tag.');
let tag=opening[0];
tag=/android:screenOrientation="[^"]+"/.test(tag)
  ?tag.replace(/android:screenOrientation="[^"]+"/,'android:screenOrientation="landscape"')
  :tag.replace(/>$/,' android:screenOrientation="landscape">');
xml=xml.replace(opening[0],tag);
fs.writeFileSync(manifest,xml);
console.log('Montion launcher activity is locked to landscape.');
