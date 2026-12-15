// Optional maintainer check. Only local files; FFmpeg and ffprobe must be on PATH.
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {strict as assert} from 'node:assert';
import {audioCatalog} from '../docs/js/content.js';

const dir = new URL('../docs/audio/',import.meta.url);
const ids = Object.keys(audioCatalog).sort();
assert.deepEqual(readdirSync(dir).filter(s=>s.endsWith('.mp3')).sort(),ids.map(id=>id+'.mp3').sort());
const credits = readFileSync(new URL('CREDITS.txt',dir),'utf8');
assert(credits.includes('CC BY 4.0') && credits.includes('CC BY-SA 4.0'));
const hash = createHash('sha256'), samples = new Set();
let bytes=0, sec=0, maxPeak=-Infinity;
for (const id of ids) {
  assert(/^[a-zA-Z0-9_-]+$/.test(id));
  const path = fileURLToPath(new URL(id+'.mp3',dir));
  const track = readFileSync(path);
  const audioHash = createHash('sha256').update(track).digest('hex');
  samples.add(audioHash);
  hash.update(JSON.stringify([id,audioCatalog[id].fr,audioHash]));
  const io = ['-v','error','-protocol_whitelist','file,pipe'];
  const {streams} = JSON.parse(execFileSync('ffprobe',[...io,'-show_streams','-of','json',path]));
  assert.equal(streams.length,1,id);
  const s=streams[0];
  assert(s.codec_name==='mp3' && s.channels===1 && Number(s.sample_rate)===22050 && Number(s.bit_rate)===96000,id);
  const pcm=execFileSync('ffmpeg',[...io,'-nostdin','-xerror','-i',path,'-f','f32le','pipe:1']);
  const duration=pcm.length/4/22050;
  assert(duration>.45 && duration<4,id);
  let peak=0, power=0, edges=0;
  for(let i=0;i<pcm.length;i+=4){
    const x=Math.abs(pcm.readFloatLE(i));
    assert(Number.isFinite(x),id);
    peak=Math.max(peak,x);
    power+=x*x;
    if(i<880 || i>=pcm.length-880)edges=Math.max(edges,x);
  }
  assert(peak<.94 && edges<.03,id+' waveform');
  const rms=10*Math.log10(power/(pcm.length/4)), db=20*Math.log10(peak);
  assert(rms>-30 && rms<-14,id+' level');
  bytes+=track.length; sec+=duration; maxPeak=Math.max(maxPeak,db);
  console.log(id.padEnd(14), duration.toFixed(3)+' s', 'peak '+db.toFixed(1), 'RMS '+rms.toFixed(1),'dBFS');
}
assert.equal(samples.size,ids.length);
const digest=hash.digest('hex');
console.log(ids.length+' MP3 • '+bytes+' bytes • '+sec.toFixed(3)+' s • max sample '+maxPeak.toFixed(1)+' dBFS\n'+digest);
// Freeze the 0.1.0 French text ↔ asset pairs. Recheck by ear before approving a new set.
assert.equal(digest,'1e3e9ce0cdb5bc22818911c8fb570b4bc7e03a193af0f974e075bf2a048d8594','French content or audio has changed; check the affected recordings.');
