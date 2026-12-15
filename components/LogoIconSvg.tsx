import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Mask, Path, Rect } from 'react-native-svg';
import Animated, {
  SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { Colors } from '../theme/tokens';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export const LOGO_WIDTH = 180;
export const LOGO_HEIGHT = 116; // Matches 550x355 aspect ratio
export const LOGO_VIEWBOX = '-15 -15 580 385';

export const CHECKMARK_LENGTH = 126;

// Tilted ellipse parameters fitted to official Packitfy logo
const ORBIT_CX = 228;
const ORBIT_CY = 216;
const ORBIT_RX = 188;
const ORBIT_RY = 62;
const ORBIT_TILT_RAD = (-13 * Math.PI) / 180;

const THETA_START = (226 * Math.PI) / 180;
const THETA_END = (-28 * Math.PI) / 180;

function getOrbitPoint(u: number) {
  const theta = THETA_START + (THETA_END - THETA_START) * u;
  const cosT = Math.cos(ORBIT_TILT_RAD);
  const sinT = Math.sin(ORBIT_TILT_RAD);

  const ex = ORBIT_RX * Math.cos(theta);
  const ey = ORBIT_RY * Math.sin(theta);
  const x = ORBIT_CX + ex * cosT - ey * sinT;
  const y = ORBIT_CY + ex * sinT + ey * cosT;

  const dex = -ORBIT_RX * Math.sin(theta);
  const dey = ORBIT_RY * Math.cos(theta);
  const tx = dex * cosT - dey * sinT;
  const ty = dex * sinT + dey * cosT;
  const tLen = Math.hypot(tx, ty) || 1;
  return { x, y, nx: ty / tLen, ny: -tx / tLen };
}

/**
 * Builds a closed tapered crescent SVG path between uStart and uEnd (0..1).
 */
function buildCrescentFillPath(
  uStart: number,
  uEnd: number,
  steps: number,
  maxHalfWidth: number
): string {
  const outer: Array<{ x: number; y: number }> = [];
  const inner: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= steps; i++) {
    const u = uStart + (uEnd - uStart) * (i / steps);
    const { x, y, nx, ny } = getOrbitPoint(u);
    const w = maxHalfWidth * Math.pow(Math.sin(Math.PI * u), 0.55);
    outer.push({ x: x + nx * w, y: y + ny * w });
    inner.push({ x: x - nx * w, y: y - ny * w });
  }

  const parts: string[] = [];
  parts.push(`M ${outer[0].x.toFixed(1)} ${outer[0].y.toFixed(1)}`);
  for (let i = 1; i < outer.length; i++) {
    parts.push(`L ${outer[i].x.toFixed(1)} ${outer[i].y.toFixed(1)}`);
  }
  for (let i = inner.length - 1; i >= 0; i--) {
    parts.push(`L ${inner[i].x.toFixed(1)} ${inner[i].y.toFixed(1)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

function buildCenterlinePath(
  uStart: number,
  uEnd: number,
  steps: number
): { d: string; length: number } {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const u = uStart + (uEnd - uStart) * (i / steps);
    pts.push(getOrbitPoint(u));
  }
  let length = 0;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    length += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    d += ` L ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
  }
  return { d, length: Math.ceil(length) };
}

// Overlap slightly at u=0.14..0.16 and u=0.86..0.88 so ringBack & ringFront join seamlessly;
// separation gap only covers the suitcase-crossing span (0.22..0.82).
export const RING_BACK_LEFT_FILL = buildCrescentFillPath(0, 0.16, 10, 13.5);
export const RING_BACK_RIGHT_FILL = buildCrescentFillPath(0.86, 1, 10, 13.5);
export const RING_FRONT_FILL = buildCrescentFillPath(0.14, 0.88, 42, 13.5);
export const RING_FRONT_GAP_FILL = buildCrescentFillPath(0.22, 0.82, 34, 13.5);

const ORBIT_MASK_LINE = buildCenterlinePath(0, 1, 56);
const ORBIT_MASK_LENGTH = ORBIT_MASK_LINE.length;

// Final airplane pose in 550x355 space
const PLANE_FINAL_X = 458;
const PLANE_FINAL_Y = 86;
const PLANE_FINAL_DEG = -34;
const PLANE_SIZE = 166;

export interface LogoIconSvgProps {
  /** 0 -> 1: suitcase rise & fade-in */
  suitcaseProgress?: SharedValue<number>;
  /** 0 -> 1: checkmark stroke draw */
  checkmarkProgress?: SharedValue<number>;
  /** 0 -> 1: orbit ring reveal (0..0.85) + plane release to final pose (0.85..1) */
  orbitProgress?: SharedValue<number>;
  /** Rendered width in dp (height scales by 355/550) */
  width?: number;
  /** Color of suitcase/handle/wheels (defaults to Colors.brandNavy) */
  navyColor?: string;
  /** Color of ring/airplane (defaults to Colors.brandAmber) */
  amberColor?: string;
  /** Color of separation gap & inner checkmark/stripe (defaults to Colors.background) */
  gapColor?: string;
}

/**
 * Layered vector recreation of the official Packitfy icon:
 * 1. ringBack (tapered crescent behind suitcase)
 * 2. Suitcase body, handle, wheels, left stripe (navyColor)
 * 3. Checkmark (gapColor)
 * 4. Separation gap (gapColor) + ringFront (tapered crescent fill, amberColor)
 * 5. Airplane (amberColor)
 */
export default function LogoIconSvg({
  suitcaseProgress,
  checkmarkProgress,
  orbitProgress,
  width = LOGO_WIDTH,
  navyColor = Colors.brandNavy,
  amberColor = Colors.brandAmber,
  gapColor = Colors.background,
}: LogoIconSvgProps) {
  const height = Math.round((width * 355) / 550);
  const scale = width / 550;

  const suitcaseContainerStyle = useAnimatedStyle(() => {
    if (!suitcaseProgress) {
      return { opacity: 1, transform: [{ translateY: 0 }] };
    }
    const p = suitcaseProgress.value;
    return {
      opacity: Math.min(1, p * 1.6),
      transform: [{ translateY: (1 - p) * 40 }],
    };
  });

  const checkmarkProps = useAnimatedProps(() => {
    const p = checkmarkProgress ? checkmarkProgress.value : 1;
    return {
      strokeDashoffset: CHECKMARK_LENGTH * (1 - p),
    };
  });

  const orbitMaskProps = useAnimatedProps(() => {
    const p = orbitProgress ? Math.min(1, orbitProgress.value / 0.85) : 1;
    return {
      strokeDashoffset: ORBIT_MASK_LENGTH * (1 - p),
    };
  });

  const planeAnimatedStyle = useAnimatedStyle(() => {
    const planeBox = PLANE_SIZE * scale;
    const half = planeBox / 2;

    if (!orbitProgress) {
      return {
        opacity: 1,
        transform: [
          { translateX: PLANE_FINAL_X * scale - half },
          { translateY: PLANE_FINAL_Y * scale - half },
          { rotate: `${PLANE_FINAL_DEG}deg` },
        ],
      };
    }

    const p = orbitProgress.value;
    if (p <= 0.001) {
      return {
        opacity: 0,
        transform: [
          { translateX: PLANE_FINAL_X * scale - half },
          { translateY: PLANE_FINAL_Y * scale - half },
          { rotate: '0deg' },
        ],
      };
    }

    const cosT = Math.cos(ORBIT_TILT_RAD);
    const sinT = Math.sin(ORBIT_TILT_RAD);

    if (p <= 0.85) {
      const u = p / 0.85;
      const theta = THETA_START + (THETA_END - THETA_START) * u;
      const ex = ORBIT_RX * Math.cos(theta);
      const ey = ORBIT_RY * Math.sin(theta);
      const x = ORBIT_CX + ex * cosT - ey * sinT;
      const y = ORBIT_CY + ex * sinT + ey * cosT;

      const dex = -ORBIT_RX * Math.sin(theta) * (THETA_END - THETA_START);
      const dey = ORBIT_RY * Math.cos(theta) * (THETA_END - THETA_START);
      const dx = dex * cosT - dey * sinT;
      const dy = dex * sinT + dey * cosT;
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;

      return {
        opacity: Math.min(1, p * 12),
        transform: [
          { translateX: x * scale - half },
          { translateY: y * scale - half },
          { rotate: `${angleDeg}deg` },
        ],
      };
    }

    const releaseT = (p - 0.85) / 0.15;
    const eased = 1 - Math.pow(1 - releaseT, 2);

    const exEnd = ORBIT_RX * Math.cos(THETA_END);
    const eyEnd = ORBIT_RY * Math.sin(THETA_END);
    const startX = ORBIT_CX + exEnd * cosT - eyEnd * sinT;
    const startY = ORBIT_CY + exEnd * sinT + eyEnd * cosT;

    const dexEnd = -ORBIT_RX * Math.sin(THETA_END) * (THETA_END - THETA_START);
    const deyEnd = ORBIT_RY * Math.cos(THETA_END) * (THETA_END - THETA_START);
    const dxEnd = dexEnd * cosT - deyEnd * sinT;
    const dyEnd = dexEnd * sinT + deyEnd * cosT;
    const startDeg = (Math.atan2(dyEnd, dxEnd) * 180) / Math.PI;

    let deltaDeg = PLANE_FINAL_DEG - startDeg;
    while (deltaDeg > 180) deltaDeg -= 360;
    while (deltaDeg < -180) deltaDeg += 360;

    return {
      opacity: 1,
      transform: [
        { translateX: (startX + (PLANE_FINAL_X - startX) * eased) * scale - half },
        { translateY: (startY + (PLANE_FINAL_Y - startY) * eased) * scale - half },
        { rotate: `${startDeg + deltaDeg * eased}deg` },
      ],
    };
  });

  const planeBoxPx = PLANE_SIZE * scale;
  const ringMask = orbitProgress ? 'url(#orbitMask)' : undefined;

  return (
    <View style={[styles.container, { width, height }]}>
      <Animated.View style={[styles.svgWrap, { width, height }, suitcaseContainerStyle]}>
        <Svg
          width={width}
          height={height}
          viewBox={LOGO_VIEWBOX}
          style={styles.svgOverflow}
        >
          {orbitProgress && (
            <Defs>
              <Mask id="orbitMask">
                <AnimatedPath
                  d={ORBIT_MASK_LINE.d}
                  stroke="#FFFFFF"
                  strokeWidth={42}
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={ORBIT_MASK_LENGTH}
                  animatedProps={orbitMaskProps}
                />
              </Mask>
            </Defs>
          )}

          {/* Layer 1: ringBack (behind suitcase) */}
          <G mask={ringMask}>
            <Path d={RING_BACK_LEFT_FILL} fill={amberColor} />
            <Path d={RING_BACK_RIGHT_FILL} fill={amberColor} />
          </G>

          {/* Layer 2: Suitcase + handle + wheels + left stripe */}
          <G transform="translate(239, 194) rotate(-11)">
            <Path
              d="M -46 -86 L -46 -124 Q -46 -144 -26 -144 L 26 -144 Q 46 -144 46 -124 L 46 -86"
              stroke={navyColor}
              strokeWidth={22}
              fill="none"
              strokeLinecap="butt"
            />
            <Rect
              x={-106}
              y={-88}
              width={212}
              height={178}
              rx={28}
              fill={navyColor}
            />
            <Path
              d="M -66 -48 L -66 52"
              stroke={gapColor}
              strokeWidth={11}
              strokeLinecap="round"
            />
            <Circle cx={-56} cy={98} r={18} fill={navyColor} />
            <Circle cx={56} cy={98} r={18} fill={navyColor} />

            {/* Layer 3: Checkmark */}
            <AnimatedPath
              d="M -34 -2 L -6 26 L 54 -24"
              stroke={gapColor}
              strokeWidth={22}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
              strokeDasharray={CHECKMARK_LENGTH}
              animatedProps={checkmarkProps}
            />
          </G>

          {/* Layer 4: Separation gap (only over suitcase) + ringFront */}
          <G mask={ringMask}>
            <Path
              d={RING_FRONT_GAP_FILL}
              fill={gapColor}
              stroke={gapColor}
              strokeWidth={10}
              strokeLinejoin="round"
            />
            <Path d={RING_FRONT_FILL} fill={amberColor} />
          </G>
        </Svg>
      </Animated.View>

      {/* Layer 5: Airplane */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.planeOverlay,
          { width: planeBoxPx, height: planeBoxPx },
          planeAnimatedStyle,
        ]}
      >
        <Svg
          width={planeBoxPx}
          height={planeBoxPx}
          viewBox="-75 -75 150 150"
          style={styles.svgOverflow}
        >
          <Path
            d="M 62 0 C 62 -7 44 -11 16 -11 L -18 -62 L -36 -62 L -16 -10 L -42 -7 L -56 -28 L -66 -28 L -58 0 L -66 28 L -56 28 L -42 7 L -16 10 L -36 62 L -18 62 L 16 11 C 44 11 62 7 62 0 Z"
            fill={amberColor}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'visible',
  },
  svgWrap: {
    overflow: 'visible',
  },
  svgOverflow: {
    overflow: 'visible',
  },
  planeOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'visible',
  },
});
