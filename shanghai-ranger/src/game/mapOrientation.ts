/** Use the inverse of the camera rotation used for the player's input. */
export function screenVector(x: number, z: number, heading: number) {
  const angle = -heading * Math.PI / 180;
  return { x: x * Math.cos(angle) - z * Math.sin(angle), y: x * Math.sin(angle) + z * Math.cos(angle) };
}

export function movementArrow(facing: number, heading: number) {
  const { x, y } = screenVector(Math.sin(facing), Math.cos(facing), heading);
  return Math.atan2(x, -y) * 180 / Math.PI;
}
