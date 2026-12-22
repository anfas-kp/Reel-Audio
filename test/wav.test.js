const test = require('node:test');
const assert = require('node:assert/strict');
const {
  buildWavBuffer,
  parseAudioChunk,
  trimSilenceEdges,
  polishReelPcm,
  normalizeChunksToWav,
} = require('../src/wav');

test('wraps raw 24kHz mono PCM into a valid RIFF WAV buffer', () => {
  const pcm = Buffer.alloc(24000 * 2); // 1 second of 16-bit mono silence at 24kHz
  const result = normalizeChunksToWav([
    { buffer: pcm, mimeType: 'audio/l16;codec=pcm;rate=24000' },
  ]);

  assert.equal(result.sampleRate, 24000);
  assert.equal(result.channels, 1);
  assert.equal(result.bitsPerSample, 16);
  assert.equal(result.durationSeconds, 1);
  assert.equal(result.wavBuffer.toString('ascii', 0, 4), 'RIFF');
  assert.equal(result.wavBuffer.toString('ascii', 8, 12), 'WAVE');
  assert.equal(result.wavBuffer.length, 44 + pcm.length);
  assert.equal(result.wavBuffer.readUInt32LE(24), 24000);
  assert.equal(result.wavBuffer.readUInt32LE(40), pcm.length);
});

test('extracts PCM from WAV with extra RIFF metadata chunks and merges multiple parts', () => {
  const pcmPart1 = Buffer.from([1, 2, 3, 4]);
  const pcmPart2 = Buffer.from([5, 6, 7, 8]);
  const baseWav = buildWavBuffer(pcmPart1, { sampleRate: 24000 });

  // Inject an extra LIST chunk before data chunk to simulate non-44-byte headers
  const listBody = Buffer.from('INFO', 'ascii');
  const listHeader = Buffer.alloc(8);
  listHeader.write('LIST', 0, 4, 'ascii');
  listHeader.writeUInt32LE(listBody.length, 4);

  const wavWithList = Buffer.concat([
    baseWav.subarray(0, 36),
    listHeader,
    listBody,
    baseWav.subarray(36),
  ]);
  wavWithList.writeUInt32LE(wavWithList.length - 8, 4);

  const parsed = parseAudioChunk(wavWithList, 'audio/wav');
  assert.deepEqual(parsed.pcm, pcmPart1);
  assert.equal(parsed.sampleRate, 24000);

  const merged = normalizeChunksToWav(
    [
      { buffer: wavWithList, mimeType: 'audio/wav' },
      { buffer: buildWavBuffer(pcmPart2, { sampleRate: 24000 }), mimeType: 'audio/wav' },
    ],
    { reelPolish: false }
  );

  assert.equal(merged.wavBuffer.toString('ascii', 0, 4), 'RIFF');
  assert.deepEqual(merged.wavBuffer.subarray(44), Buffer.concat([pcmPart1, pcmPart2]));
});

test('polishReelPcm levels quiet speech without clipping peaks and leaves silence untouched', () => {
  const silent = Buffer.alloc(2400);
  assert.equal(polishReelPcm(silent), silent);

  // Quiet sine wave (~10% amplitude) should be boosted toward reel RMS without clipping
  const sampleCount = 2400;
  const quietPcm = Buffer.alloc(sampleCount * 2);
  for (let i = 0; i < sampleCount; i += 1) {
    const val = Math.round(Math.sin((i / sampleCount) * Math.PI * 20) * 3200);
    quietPcm.writeInt16LE(val, i * 2);
  }

  const polished = polishReelPcm(quietPcm);
  let maxAbs = 0;
  for (let i = 0; i < sampleCount; i += 1) {
    const s = Math.abs(polished.readInt16LE(i * 2));
    if (s > maxAbs) maxAbs = s;
  }

  assert.equal(maxAbs > 3200, true);
  assert.equal(maxAbs <= Math.round(32767 * 0.9), true);
});

test('trimSilenceEdges strips excess dead air while preserving natural boundary pads and pure silence', () => {
  const silent = Buffer.alloc(2400);
  assert.equal(trimSilenceEdges(silent), silent);

  // 500ms lead silence + 200ms tone + 500ms tail silence at 24kHz mono
  const sampleRate = 24000;
  const lead = Buffer.alloc(Math.round(sampleRate * 0.5) * 2);
  const body = Buffer.alloc(Math.round(sampleRate * 0.2) * 2);
  for (let i = 0; i < body.length / 2; i += 1) {
    body.writeInt16LE(Math.round(Math.sin(i / 10) * 6000), i * 2);
  }
  const tail = Buffer.alloc(Math.round(sampleRate * 0.5) * 2);
  const full = Buffer.concat([lead, body, tail]);

  const trimmed = trimSilenceEdges(full, { sampleRate, channels: 1 });
  // Expect ~45ms lead + 200ms body + ~110ms tail = ~355ms (well below 1200ms, above 200ms)
  const expectedMin = body.length;
  const expectedMax = Math.round(sampleRate * 0.45) * 2;
  assert.equal(trimmed.length > expectedMin, true);
  assert.equal(trimmed.length < expectedMax, true);
});
