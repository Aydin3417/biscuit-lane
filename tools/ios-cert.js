/* A distribution certificate that lives for one build.

     node tools/ios-cert.js create <dir>     needs <dir>/csr.pem
     node tools/ios-cert.js revoke <dir>     by hand only; see below

   WHY THIS EXISTS. The first uploads from .github/workflows/ios.yml were
   signed with the certificate Apple keeps on its own side ("cloud
   signing"), and App Store Connect refused every one of them: error
   90035, "code failed to satisfy specified code requirement(s)", for all
   five binaries, although each verified on the machine that signed it.

   The fourth run (tag ios-7, 4 Oct 2026) printed why. The certificate's
   common name is "Apple Distribution: Emre Ömer Yldz (894Y9VXD2N)" with
   the Ö as one character, bytes C3 96. The requirement Xcode writes into
   a cloud-signed binary spells the same name with the Ö taken apart, an
   O followed by a combining diaeresis, bytes 4F CC 88. The signature
   asks for a certificate whose name it does not match, byte for byte,
   and Apple's server compares bytes. A requirement set by hand before
   the export is thrown away by it; that was tried in the same run.

   A binary signed by codesign with a key that is actually on the
   machine carries no written-out requirement at all, so there is nothing
   to mismatch. That needs a private key on the runner, and a runner is
   thrown away after every build. So the key is made on the runner and
   the App Store Connect API is asked for a certificate and an App Store
   profile for it.

   THE CERTIFICATE IS NOT REVOKED WHEN THE BUILD ENDS. It was, at first,
   on the belief that a binary already with Apple no longer needs the
   certificate that signed it. That is true of an app on sale and false
   of one waiting to be reviewed: build 202610041833 was uploaded and
   accepted at 21:35 on 4 Oct 2026, its certificate was revoked a minute
   later, and when it was submitted for review at 21:55 Apple checked the
   signature again and sent back ITMS-90035, invalid signature.

   So the certificate outlives the run, and the key that made it does
   not: nobody can sign with it again, which is the property that
   mattered. What is cleared is the run before last - `create` first
   removes every "Pawtika CI" profile and its certificate except the
   newest one, so that the build most likely to be in front of a reviewer
   keeps its certificate and the team's few certificate places are not
   used up.

   Reads ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_P8 from the environment.
   Prints ids and names, never key material. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const BUNDLE = 'com.pawtika.game';
const TEAM = '894Y9VXD2N';
const API = 'https://api.appstoreconnect.apple.com/v1';
const b64u = b => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

function token() {
  const { ASC_KEY_ID: kid, ASC_ISSUER_ID: iss, ASC_KEY_P8: p8 } = process.env;
  if (!kid || !iss || !p8) throw new Error('ASC_KEY_ID, ASC_ISSUER_ID and ASC_KEY_P8 must be set');
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: 'ES256', kid, typ: 'JWT' }));
  const body = b64u(JSON.stringify({ iss, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' }));
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), { key: p8, dsaEncoding: 'ieee-p1363' });
  return head + '.' + body + '.' + b64u(sig);
}

async function call(method, url, body) {
  const res = await fetch(url.startsWith('http') ? url : API + url, {
    method,
    headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  if (!res.ok) {
    let why = text.slice(0, 600);
    try { why = JSON.parse(text).errors.map(e => e.status + ' ' + e.code + ': ' + e.detail).join(' | '); } catch (e) { }
    throw new Error(method + ' ' + url.replace(API, '') + ' -> ' + why);
  }
  return text ? JSON.parse(text) : null;
}

/* GAME_CENTER and ICLOUD on the App ID, before the profile is made. A
   profile carries the capabilities its App ID had at the moment it was
   made, and from 1.5 the app is signed with both (Game Center's
   leaderboards, and the save copied to iCloud's key-value store —
   ios/App/App/App.entitlements). An export whose entitlements the
   profile does not grant is refused, so this has to come first. Turning
   one on that is already on is skipped; one that will not turn on is
   said, and the export step is where it shows. */
async function ensureCaps(bundle) {
  /* no ?limit here: this relationship refuses the parameter (ios-13,
     24 Nov 2026, 400 PARAMETER_ERROR.ILLEGAL) */
  const have = await call('GET', '/bundleIds/' + bundle.id + '/bundleIdCapabilities');
  const types = have.data.map(c => c.attributes.capabilityType);
  console.log('capabilities on ' + BUNDLE + ': ' + (types.join(', ') || 'none listed'));
  const want = [
    { capabilityType: 'GAME_CENTER' },
    { capabilityType: 'ICLOUD', settings: [{ key: 'ICLOUD_VERSION', options: [{ key: 'XCODE_6' }] }] }
  ];
  for (const w of want) {
    if (types.indexOf(w.capabilityType) >= 0) continue;
    try {
      await call('POST', '/bundleIdCapabilities', {
        data: { type: 'bundleIdCapabilities', attributes: w, relationships: { bundleId: { data: { type: 'bundleIds', id: bundle.id } } } }
      });
      console.log('  turned on ' + w.capabilityType);
    } catch (e) { console.log('  could not turn on ' + w.capabilityType + ': ' + e.message); }
  }
}

async function create(dir) {
  const csr = fs.readFileSync(path.join(dir, 'csr.pem'), 'utf8');
  const state = {};
  const save = () => fs.writeFileSync(path.join(dir, 'signing.json'), JSON.stringify(state, null, 1));

  await sweep();

  /* how many are there already: Apple allows a team only a few */
  const have = await call('GET', '/certificates?filter[certificateType]=DISTRIBUTION&limit=50');
  console.log('distribution certificates on the team before this run: ' + have.data.length);
  have.data.forEach(c => console.log('  ' + c.id + '  ' + c.attributes.name + '  expires ' + (c.attributes.expirationDate || '').slice(0, 10)));

  const ask = () => call('POST', '/certificates', {
    data: { type: 'certificates', attributes: { certificateType: 'DISTRIBUTION', csrContent: csr } }
  });
  /* A team holds two distribution certificates at most. ios-13 made one
     and failed before any profile named it, and ios-14 was refused with
     409 "You already have a current Distribution certificate". A
     certificate no profile on the team names has signed nothing that can
     still be signed with, so on that refusal those are removed — and only
     those: the one behind the build in review or on sale is in a profile
     sweep() kept — and the request made once more. */
  let cert;
  try { cert = await ask(); } catch (e) {
    if (!/409/.test(e.message)) throw e;
    const profiles = await call('GET', '/profiles?limit=200&include=certificates');
    const used = new Set();
    profiles.data.forEach(p => ((p.relationships.certificates || {}).data || []).forEach(c => used.add(c.id)));
    const loose = have.data.filter(c => !used.has(c.id));
    console.log('refused (' + e.message.slice(0, 80) + '); certificates no profile names: ' + (loose.map(c => c.id).join(', ') || 'none'));
    for (const c of loose) { await call('DELETE', '/certificates/' + c.id); console.log('  removed ' + c.id); }
    /* ios-18 (11 Dec 2026): both places were taken by certificates that
       profiles name, ios-17's and one made on 10 Dec outside this file.
       The other one is not ours to touch; ios-17's profile and certificate
       are, and revoking a distribution certificate leaves a build already
       on sale or in review as it is. So with nothing loose, the profile
       sweep() kept goes too. */
    if (!loose.length) await sweep(true);
    cert = await ask();
  }
  state.certId = cert.data.id; save();
  fs.writeFileSync(path.join(dir, 'cert.cer'), Buffer.from(cert.data.attributes.certificateContent, 'base64'));
  console.log('certificate ' + cert.data.id + '  ' + cert.data.attributes.name + '  serial ' + cert.data.attributes.serialNumber);

  /* Anything that fails from here on would leave the certificate just
     made standing with no profile pointing at it, where sweep() never
     looks — ios-13 did exactly that. So a failure takes it back. */
  let bundle;
  try {
    const ids = await call('GET', '/bundleIds?filter[identifier]=' + BUNDLE + '&limit=50');
    bundle = ids.data.find(b => b.attributes.identifier === BUNDLE);
    if (!bundle) throw new Error('no bundle id ' + BUNDLE + ' on the team');
    await ensureCaps(bundle);
  } catch (e) {
    try { await call('DELETE', '/certificates/' + cert.data.id); console.log('certificate ' + cert.data.id + ' taken back'); } catch (e2) { }
    throw e;
  }

  const name = 'Pawtika CI ' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const prof = await call('POST', '/profiles', {
    data: {
      type: 'profiles',
      attributes: { name, profileType: 'IOS_APP_STORE' },
      relationships: {
        bundleId: { data: { type: 'bundleIds', id: bundle.id } },
        certificates: { data: [{ type: 'certificates', id: cert.data.id }] }
      }
    }
  });
  state.profileId = prof.data.id; state.profileName = name; state.profileUuid = prof.data.attributes.uuid; save();
  fs.writeFileSync(path.join(dir, 'profile.mobileprovision'), Buffer.from(prof.data.attributes.profileContent, 'base64'));
  console.log('profile ' + prof.data.id + '  "' + name + '"  ' + prof.data.attributes.uuid);

  fs.writeFileSync(path.join(dir, 'exportOptions.plist'), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>method</key>
	<string>app-store-connect</string>
	<key>destination</key>
	<string>export</string>
	<key>teamID</key>
	<string>${TEAM}</string>
	<key>signingStyle</key>
	<string>manual</string>
	<key>signingCertificate</key>
	<string>Apple Distribution</string>
	<key>provisioningProfiles</key>
	<dict>
		<key>${BUNDLE}</key>
		<string>${name}</string>
	</dict>
	<key>manageAppVersionAndBuildNumber</key>
	<false/>
	<key>uploadSymbols</key>
	<true/>
</dict>
</plist>
`);
}

/* Every profile this file made, oldest first, and all but the newest of
   them removed together with the certificate each was made for. */
async function sweep(all_of_them) {
  const all = await call('GET', '/profiles?filter[profileType]=IOS_APP_STORE&limit=200');
  const ours = all.data.filter(p => /^Pawtika CI \d{12}$/.test(p.attributes.name))
    .sort((x, y) => x.attributes.name < y.attributes.name ? -1 : 1);
  const keep = all_of_them ? 0 : 1;
  console.log('profiles from earlier runs: ' + ours.length + (ours.length && keep ? ', keeping "' + ours[ours.length - 1].attributes.name + '"' : ''));
  for (const p of ours.slice(0, ours.length - keep)) {
    try {
      const certs = await call('GET', '/profiles/' + p.id + '/certificates');
      await call('DELETE', '/profiles/' + p.id);
      for (const c of certs.data) await call('DELETE', '/certificates/' + c.id);
      console.log('  removed "' + p.attributes.name + '" and ' + certs.data.length + ' certificate(s)');
    } catch (e) { console.log('  could not remove "' + p.attributes.name + '": ' + e.message); }
  }
}

async function revoke(dir) {
  const file = path.join(dir, 'signing.json');
  if (!fs.existsSync(file)) { console.log('nothing was created, nothing to revoke'); return; }
  const state = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const [what, url] of [['profile', state.profileId && '/profiles/' + state.profileId], ['certificate', state.certId && '/certificates/' + state.certId]]) {
    if (!url) continue;
    try { await call('DELETE', url); console.log(what + ' revoked'); }
    catch (e) { console.log(what + ' NOT revoked: ' + e.message); process.exitCode = 1; }
  }
}

const [mode, dir] = process.argv.slice(2);
(mode === 'create' ? create : mode === 'revoke' ? revoke : () => Promise.reject(new Error('create <dir> | revoke <dir>')))(dir)
  .catch(e => { console.error(String(e.message || e)); process.exit(1); });
