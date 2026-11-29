import { describe, expect, it } from 'vitest';
import { movementArrow, screenVector } from './mapOrientation';

describe('camera-aligned map', () => {
  it.each([0, .65, -1.43, Math.PI])('keeps each joystick direction at yaw %s', yaw => {
    for (const [right, down, arrow] of [[0, -1, 0], [1, 0, 90], [0, 1, 180], [-1, 0, -90]]) {
      const x = right * Math.cos(yaw) + down * Math.sin(yaw);
      const z = -right * Math.sin(yaw) + down * Math.cos(yaw);
      const heading = -yaw * 180 / Math.PI;
      const projected = screenVector(x, z, heading);
      expect(projected.x).toBeCloseTo(right);
      expect(projected.y).toBeCloseTo(down);
      const angle = movementArrow(Math.atan2(x, z), heading);
      expect(Math.cos(angle * Math.PI / 180)).toBeCloseTo(Math.cos(arrow * Math.PI / 180));
      expect(Math.sin(angle * Math.PI / 180)).toBeCloseTo(Math.sin(arrow * Math.PI / 180));
    }
  });
});
