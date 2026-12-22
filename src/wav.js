const DEFAULT_SAMPLE_RATE = 24000;
const DEFAULT_CHANNELS = 1;
const DEFAULT_BITS_PER_SAMPLE = 16;

/**
 * Parse sample rate and channel count from a MIME type string such as
 * "audio/l16;codec=pcm;rate=24000" or "audio/pcm;rate=24000".
 *
 * @param {string | undefined} mimeType
 * @returns {{ sampleRate: number, channels: number, bitsPerSample: number }}
 */
function parsePcmMimeType(mimeType = '') {
  const rateMatch = /rate=(\d+)/i.exec(mimeType);
  const chanMatch = /channels=(\d+)/i.exec(mimeType);
  return {
    sampleRate: rateMatch ? Number(rateMatch[1]) : DEFAULT_SAMPLE_RATE,
    channels: chanMatch ? Number(chanMatch[1]) : DEFAULT_CHANNELS,
    bitsPerSample: DEFAULT_BITS_PER_SAMPLE,
  };
}

/**
 * Extract raw PCM bytes and format metadata from either a RIFF/WAVE buffer
 * or a raw headerless PCM buffer.
 *
 * @param {Buffer} buffer
 * @param {string} [mimeType]
 * @returns {{ pcm: Buffer, sampleRate: number, channels: number, bitsPerSample: number }}
 */
function parseAudioChunk(buffer, mimeType = '') {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('Audio chunk is empty.');
  }

  const isRiffWave =
    buffer.length >= 44 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WAVE';

  if (!isRiffWave) {
    const fmt = parsePcmMimeType(mimeType);
    return { pcm: buffer, ...fmt };
  }

  let sampleRate = DEFAULT_SAMPLE_RATE;
  let channels = DEFAULT_CHANNELS;
  let bitsPerSample = DEFAULT_BITS_PER_SAMPLE;
  const dataSlices = [];

  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString('ascii', offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const bodyStart = offset + 8;
    const bodyEnd = Math.min(bodyStart + chunkSize, buffer.length);

    if (chunkId === 'fmt ' && chunkSize >= 16 && bodyStart + 16 <= buffer.length) {
      channels = buffer.readUInt16LE(bodyStart + 2);
      sampleRate = buffer.readUInt32LE(bodyStart + 4);
      bitsPerSample = buffer.readUInt16LE(bodyStart + 14);
    } else if (chunkId === 'data') {
      dataSlices.push(buffer.subarray(bodyStart, bodyEnd));
    }

    offset = bodyStart + chunkSize + (chunkSize % 2);
  }

  const pcm =
    dataSlices.length === 1
      ? dataSlices[0]
      : dataSlices.length > 1
        ? Buffer.concat(dataSlices)
        : buffer.subarray(44);

  return {
    pcm,
    sampleRate,
    channels,
    bitsPerSample,
  };
}

/**
 * Trim excess leading and trailing dead air from 16-bit signed PCM so reel
 * hooks start immediately without awkward silence, while keeping a short
 * natural pad around speech boundaries. Pure silence buffers are untouched.
 *
 * @param {Buffer} pcmData
 * @param {{ sampleRate?: number, channels?: number, threshold?: number, leadPadMs?: number, tailPadMs?: number }} [options]
 * @returns {Buffer}
 */
function trimSilenceEdges(
  pcmData,
  {
    sampleRate = DEFAULT_SAMPLE_RATE,
    channels = DEFAULT_CHANNELS,
    threshold = 200,
    leadPadMs = 45,
    tailPadMs = 110,
  } = {}
) {
  const frameBytes = Math.max(2, channels * 2);
  const frameCount = Math.floor(pcmData.length / frameBytes);
  if (frameCount === 0) return pcmData;

  let firstActive = -1;
  let lastActive = -1;

  for (let frame = 0; frame < frameCount; frame += 1) {
    let active = false;
    const base = frame * frameBytes;
    for (let ch = 0; ch < channels; ch += 1) {
      if (Math.abs(pcmData.readInt16LE(base + ch * 2)) >= threshold) {
        active = true;
        break;
      }
    }
    if (active) {
      if (firstActive === -1) firstActive = frame;
      lastActive = frame;
    }
  }

  // Leave pure silence unchanged.
  if (firstActive === -1) return pcmData;

  const leadFrames = Math.round((sampleRate * leadPadMs) / 1000);
  const tailFrames = Math.round((sampleRate * tailPadMs) / 1000);
  const startFrame = Math.max(0, firstActive - leadFrames);
  const endFrame = Math.min(frameCount, lastActive + 1 + tailFrames);

  if (startFrame === 0 && endFrame === frameCount) {
    return pcmData;
  }

  return pcmData.subarray(startFrame * frameBytes, endFrame * frameBytes);
}

/**
 * Apply studio reel loudness normalization and soft-knee peak limiting to
 * 16-bit signed little-endian PCM so quiet whispers/narrations stay clear
 * on phone speakers without clipping peaks.
 *
 * @param {Buffer} pcmData
 * @param {{ targetRms?: number, maxGain?: number, peakCeiling?: number }} [options]
 * @returns {Buffer}
 */
function polishReelPcm(
  pcmData,
  { targetRms = 0.175, maxGain = 2.8, peakCeiling = 0.89 } = {}
) {
  if (pcmData.length < 2) return pcmData;

  const sampleCount = Math.floor(pcmData.length / 2);
  let sumSq = 0;

  for (let i = 0; i < sampleCount; i += 1) {
    const sample = pcmData.readInt16LE(i * 2) / 32768;
    sumSq += sample * sample;
  }

  const rms = Math.sqrt(sumSq / sampleCount);
  // Skip pure silence or very tiny test buffers to avoid amplifying noise floor.
  if (rms < 0.0005) {
    return pcmData;
  }

  const gain = Math.min(maxGain, Math.max(0.75, targetRms / rms));
  const out = Buffer.allocUnsafe(pcmData.length);
  if (pcmData.length % 2 === 1) {
    out[pcmData.length - 1] = pcmData[pcmData.length - 1];
  }

  for (let i = 0; i < sampleCount; i += 1) {
    let x = (pcmData.readInt16LE(i * 2) / 32768) * gain;
    const knee = peakCeiling * 0.7;
    const absX = Math.abs(x);
    if (absX > knee) {
      const sign = x < 0 ? -1 : 1;
      const excess = absX - knee;
      const headroom = peakCeiling - knee;
      x = sign * (knee + headroom * Math.tanh(excess / headroom));
    }
    const clamped = Math.max(-32768, Math.min(32767, Math.round(x * 32767)));
    out.writeInt16LE(clamped, i * 2);
  }

  return out;
}

/**
 * Build a standard 44-byte RIFF/WAVE PCM file buffer from raw PCM data.
 *
 * @param {Buffer} pcmData
 * @param {{ sampleRate?: number, channels?: number, bitsPerSample?: number }} [format]
 * @returns {Buffer}
 */
function buildWavBuffer(pcmData, format = {}) {
  const sampleRate = format.sampleRate || DEFAULT_SAMPLE_RATE;
  const channels = format.channels || DEFAULT_CHANNELS;
  const bitsPerSample = format.bitsPerSample || DEFAULT_BITS_PER_SAMPLE;

  const blockAlign = channels * (bitsPerSample / 8);
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcmData.length;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 4, 'ascii');
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8, 4, 'ascii');
  header.write('fmt ', 12, 4, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 4, 'ascii');
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmData]);
}

/**
 * Normalize one or more Gemini audio response chunks (either WAV or raw PCM)
 * into a single valid WAV buffer and compute audio metadata.
 *
 * @param {Array<{ buffer: Buffer, mimeType?: string }>} chunks
 * @param {{ reelPolish?: boolean }} [options]
 */
function normalizeChunksToWav(chunks, { reelPolish = true } = {}) {
  if (!Array.isArray(chunks) || chunks.length === 0) {
    throw new Error('No audio chunks were returned by Gemini TTS.');
  }

  const parsed = chunks.map((c) => parseAudioChunk(c.buffer, c.mimeType));
  const { sampleRate, channels, bitsPerSample } = parsed[0];
  let pcmData = Buffer.concat(parsed.map((p) => p.pcm));

  if (pcmData.length === 0) {
    throw new Error('Synthesized audio payload was empty.');
  }

  let polished = false;
  if (reelPolish && bitsPerSample === 16) {
    const trimmedPcm = trimSilenceEdges(pcmData, { sampleRate, channels });
    const nextPcm = polishReelPcm(trimmedPcm);
    polished = trimmedPcm !== pcmData || nextPcm !== trimmedPcm;
    pcmData = nextPcm;
  }

  const wavBuffer = buildWavBuffer(pcmData, {
    sampleRate,
    channels,
    bitsPerSample,
  });

  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const durationSeconds =
    byteRate > 0 ? Number((pcmData.length / byteRate).toFixed(2)) : 0;

  return {
    wavBuffer,
    durationSeconds,
    sampleRate,
    channels,
    bitsPerSample,
    polished,
  };
}

module.exports = {
  DEFAULT_SAMPLE_RATE,
  DEFAULT_CHANNELS,
  DEFAULT_BITS_PER_SAMPLE,
  parsePcmMimeType,
  parseAudioChunk,
  trimSilenceEdges,
  polishReelPcm,
  buildWavBuffer,
  normalizeChunksToWav,
};
