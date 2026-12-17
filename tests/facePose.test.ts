import { describe, expect, it } from 'vitest';
import { analyzeFacePose } from '../utils/facePose';

const FRAME_HEIGHT = 192;

describe('analyzeFacePose', () => {
  it('treats upright forward-facing posture as good', () => {
    const pose = analyzeFacePose({
      topLeft: [96, 48],
      bottomRight: [160, 112],
      landmarks: [
        [114, 72], // right eye
        [142, 72], // left eye
        [128, 86], // nose
        [128, 98], // mouth
      ],
      frameHeight: FRAME_HEIGHT,
    });

    expect(pose).toEqual({
      isSlouching: false,
      isFacingAway: false,
      isLookingDown: false,
    });
  });

  it('does not flag looking down and to the left at a piece of paper', () => {
    const pose = analyzeFacePose({
      topLeft: [85, 132],
      bottomRight: [121, 168], // faceY = 150 (0.781 * 192), faceHeight = 36 (0.188 * 192)
      landmarks: [
        [95, 151],  // right eye (eyePosInBox = 0.528 -> looking down)
        [115, 151], // left eye (eyeDistance = 20)
        [89, 160],  // nose (noseRelativePos = -0.30, noseVerticalRatio = 0.69)
        [98, 164],  // mouth
      ],
      frameHeight: FRAME_HEIGHT,
    });

    expect(pose.isLookingDown).toBe(true);
    expect(pose.isFacingAway).toBe(false);
    expect(pose.isSlouching).toBe(false);
  });

  it('does not flag looking down and to the right at a piece of paper', () => {
    const pose = analyzeFacePose({
      topLeft: [110, 132],
      bottomRight: [146, 168],
      landmarks: [
        [118, 151], // right eye
        [138, 151], // left eye (eyeDistance = 20)
        [144, 160], // nose (noseRelativePos = 1.30)
        [135, 164], // mouth
      ],
      frameHeight: FRAME_HEIGHT,
    });

    expect(pose.isLookingDown).toBe(true);
    expect(pose.isFacingAway).toBe(false);
    expect(pose.isSlouching).toBe(false);
  });

  it('allows slight level glances left or right (e.g. side monitor or notes)', () => {
    const pose = analyzeFacePose({
      topLeft: [96, 48],
      bottomRight: [160, 112],
      landmarks: [
        [114, 72],
        [142, 72],
        [115, 86], // noseRelativePos = 0.036
        [124, 98],
      ],
      frameHeight: FRAME_HEIGHT,
    });

    expect(pose.isLookingDown).toBe(false);
    expect(pose.isFacingAway).toBe(false);
  });

  it('still flags genuinely turning away horizontally', () => {
    const pose = analyzeFacePose({
      topLeft: [96, 48],
      bottomRight: [160, 112],
      landmarks: [
        [120, 72],
        [132, 72], // eyeDistance = 12
        [112, 86], // noseRelativePos = -0.67
        [120, 98],
      ],
      frameHeight: FRAME_HEIGHT,
    });

    expect(pose.isFacingAway).toBe(true);
  });

  it('still flags extreme side profile even when looking down', () => {
    const pose = analyzeFacePose({
      topLeft: [96, 120],
      bottomRight: [144, 168],
      landmarks: [
        [112, 146],
        [124, 146], // eyeDistance = 12
        [102, 156], // noseRelativePos = -0.83
        [112, 160],
      ],
      frameHeight: FRAME_HEIGHT,
    });

    expect(pose.isLookingDown).toBe(true);
    expect(pose.isFacingAway).toBe(true);
  });

  it('still flags slouching far back from the camera', () => {
    const pose = analyzeFacePose({
      topLeft: [110, 80],
      bottomRight: [130, 100], // faceHeight = 20 (< 0.12 * 192 = 23.04)
      landmarks: [
        [115, 88],
        [125, 88],
        [120, 93],
        [120, 97],
      ],
      frameHeight: FRAME_HEIGHT,
    });

    expect(pose.isSlouching).toBe(true);
  });

  it('still flags slouching low in the frame when not looking down or leaning in', () => {
    const pose = analyzeFacePose({
      topLeft: [100, 138],
      bottomRight: [136, 174], // faceY = 156 (0.8125 * 192), faceHeight = 36 (0.1875 * 192)
      landmarks: [
        [110, 151], // eyePosInBox = 0.36 -> not looking down
        [126, 151],
        [118, 160], // noseVerticalRatio = 0.50 -> not looking down
        [118, 169],
      ],
      frameHeight: FRAME_HEIGHT,
    });

    expect(pose.isLookingDown).toBe(false);
    expect(pose.isSlouching).toBe(true);
  });
});
