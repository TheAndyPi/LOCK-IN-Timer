export interface FacePoseInput {
  topLeft: [number, number];
  bottomRight: [number, number];
  landmarks?: number[][];
  frameHeight: number;
}

export interface FacePoseResult {
  isSlouching: boolean;
  isFacingAway: boolean;
  isLookingDown: boolean;
}

// Horizontal yaw bounds measured as nose X relative to [minEyeX, maxEyeX]:
// 0.5 = straight ahead, 0.0 / 1.0 = nose aligned with an eye.
const LEVEL_YAW_MIN = -0.1;
const LEVEL_YAW_MAX = 1.1;

// Wider yaw bounds when looking down (e.g. reading/writing on paper to the left or right of the laptop).
const LOOKING_DOWN_YAW_MIN = -0.45;
const LOOKING_DOWN_YAW_MAX = 1.45;

// Vertical pitch heuristics indicating head tilted down toward the desk.
const EYE_IN_BOX_DOWN_THRESHOLD = 0.47;
const NOSE_TO_MOUTH_DOWN_THRESHOLD = 0.62;

// Posture thresholds relative to frame height.
const MIN_FACE_HEIGHT_RATIO = 0.12;
const LEANING_IN_HEIGHT_RATIO = 0.22;
const TOO_LOW_Y_RATIO = 0.78;

export const analyzeFacePose = ({
  topLeft,
  bottomRight,
  landmarks,
  frameHeight,
}: FacePoseInput): FacePoseResult => {
  const faceY = (topLeft[1] + bottomRight[1]) / 2;
  const faceWidth = bottomRight[0] - topLeft[0];
  const faceHeight = bottomRight[1] - topLeft[1];

  let isLookingDown = false;
  let isFacingAway = false;

  if (landmarks && landmarks.length >= 3) {
    const rightEye = landmarks[0];
    const leftEye = landmarks[1];
    const nose = landmarks[2];
    const mouth = landmarks.length >= 4 ? landmarks[3] : undefined;

    const eyeCenterY = (rightEye[1] + leftEye[1]) / 2;

    if (faceHeight > 1) {
      const eyePosInBox = (eyeCenterY - topLeft[1]) / faceHeight;
      if (eyePosInBox > EYE_IN_BOX_DOWN_THRESHOLD) {
        isLookingDown = true;
      }
    }

    if (mouth) {
      const eyeToMouth = mouth[1] - eyeCenterY;
      if (eyeToMouth > 1) {
        const noseVerticalRatio = (nose[1] - eyeCenterY) / eyeToMouth;
        if (noseVerticalRatio > NOSE_TO_MOUTH_DOWN_THRESHOLD) {
          isLookingDown = true;
        }
      }
    }

    const minEyeX = Math.min(rightEye[0], leftEye[0]);
    const eyeDistance = Math.abs(leftEye[0] - rightEye[0]);

    if (eyeDistance > 1) {
      const noseRelativePos = (nose[0] - minEyeX) / eyeDistance;
      const yawMin = isLookingDown ? LOOKING_DOWN_YAW_MIN : LEVEL_YAW_MIN;
      const yawMax = isLookingDown ? LOOKING_DOWN_YAW_MAX : LEVEL_YAW_MAX;

      if (noseRelativePos < yawMin || noseRelativePos > yawMax) {
        isFacingAway = true;
      }
    } else if (faceWidth > 10) {
      // Eyes collapsed horizontally in a near-profile view
      isFacingAway = true;
    }
  }

  let isSlouching = false;
  if (faceHeight < frameHeight * MIN_FACE_HEIGHT_RATIO) {
    isSlouching = true;
  }

  const isLeaningIn = faceHeight > frameHeight * LEANING_IN_HEIGHT_RATIO;
  const isTooLow = faceY > frameHeight * TOO_LOW_Y_RATIO;
  if (isTooLow && !isLeaningIn && !isLookingDown) {
    isSlouching = true;
  }

  return {
    isSlouching,
    isFacingAway,
    isLookingDown,
  };
};
